import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Download,
  ExternalLink,
  Plus,
  Pencil,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AreaFilterBar } from './components/AreaFilterBar';
import { SlotDoneActions } from './components/DoneControls';
import { ClockAlertPanel } from './components/ClockAlertPanel';
import { FreeTimeList } from './components/FreeTimeList';
import { InfoTab } from './components/InfoTab';
import { PointEditorModal } from './components/PointEditorModal';
import { PointsList } from './components/PointsList';
import { SettingsModal } from './components/SettingsModal';
import { ShiftViewMode, Timeline24h } from './components/Timeline24h';
import {
  AREA_LIST,
  DEFAULT_POINTS,
  DEFAULT_SETTINGS,
} from './data/defaultSchedule';
import {
  ActiveAlertState,
  ActiveTab,
  AlertSettings,
  AreaId,
  CollectionPoint,
  PreAlertMinutesOption,
} from './types/collection';
import {
  announceCollection,
  playCollectionBeeps,
  playPreAlertBeep,
  stopSpeech,
  unlockAudio,
} from './utils/audio';
import {
  buildSlotKey,
  dateKeyWithOffset,
  extractUniqueAreas,
  findDueSlot,
  findNextCollection,
  formatTimeLabel,
  getBahiaTimeParts,
  getPointsForTime,
  isAreaSelected,
  isSlotConfirmed,
} from './utils/time';
import { newPointId, normalizePoints } from './utils/schedule';
import { usePwaInstall } from './hooks/usePwaInstall';
import {
  DoneLog,
  dateKeyOf,
  freeEntryKey,
  loadDoneLog,
  pruneDoneLog,
  saveDoneLog,
  slotEntryKey,
  timeLabel,
} from './utils/done';

const STORAGE_POINTS_KEY = 'ura_relogio_points_v1';
const STORAGE_AREAS_KEY = 'ura_relogio_areas_v1';
const STORAGE_SETTINGS_KEY = 'ura_relogio_settings_v1';
const STORAGE_CONFIRMED_KEY = 'ura_relogio_confirmed_slots_v1';

/** Confirmed/expired slot keys (YYYY-MM-DD-HH), kept in localStorage so a reload does not re-trigger them. */
function loadConfirmedSlots(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_CONFIRMED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((k): k is string => typeof k === 'string');
    }
  } catch {
    // Ignore corrupted storage
  }
  return [];
}

/** Drops slot keys from days before yesterday (Bahia date given as YYYY-MM-DD). */
function pruneConfirmedSlots(slots: string[], todayKey: string): string[] {
  const [y, m, d] = todayKey.split('-').map(Number);
  const yesterday = new Date(Date.UTC(y, m - 1, d - 1));
  const minDay = yesterday.toISOString().slice(0, 10);
  return slots.filter((k) => k.slice(0, 10) >= minDay);
}

function loadStoredPoints(): CollectionPoint[] {
  try {
    const raw = localStorage.getItem(STORAGE_POINTS_KEY);
    if (!raw) return DEFAULT_POINTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      // Accepts old saved points with hours: number[] and converts to times: "HH:MM"
      const normalized = normalizePoints(parsed);
      if (normalized.length > 0) return normalized;
    }
  } catch {
    // Fallback to default
  }
  return DEFAULT_POINTS;
}

function loadStoredAreas(): AreaId[] {
  try {
    const raw = localStorage.getItem(STORAGE_AREAS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((a): a is AreaId => typeof a === 'string');
    }
  } catch {
    // Fallback to all
  }
  return [];
}

function loadStoredSettings(): AlertSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      return { ...DEFAULT_SETTINGS, ...parsed };
    }
  } catch {
    // Fallback to default
  }
  return DEFAULT_SETTINGS;
}

const STORAGE_SHIFT_KEY = 'ura_relogio_shift_view_v1';
const SHIFT_MODES: ShiftViewMode[] = ['atual', '00-08', '08-16', '16-00', '24h'];

function loadShiftMode(): ShiftViewMode {
  try {
    const raw = localStorage.getItem(STORAGE_SHIFT_KEY);
    if (raw && (SHIFT_MODES as string[]).includes(raw)) return raw as ShiftViewMode;
  } catch {
    // Ignore storage errors
  }
  return 'atual';
}

const PRE_ALERT_STEPS: PreAlertMinutesOption[] = [5, 10, 15, 20];

export default function App() {
  const [points, setPoints] = useState<CollectionPoint[]>(loadStoredPoints);
  const [selectedAreas, setSelectedAreas] = useState<AreaId[]>(loadStoredAreas);
  const [settings, setSettings] = useState<AlertSettings>(loadStoredSettings);
  const [activeTab, setActiveTab] = useState<ActiveTab>('agora');
  const [editMode, setEditMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { canInstall, install } = usePwaInstall();
  const [doneLog, setDoneLog] = useState<DoneLog>(loadDoneLog);
  const [editingPoint, setEditingPoint] = useState<CollectionPoint | null>(
    null
  );
  const [creatingPoint, setCreatingPoint] = useState(false);
  const [shiftMode, setShiftMode] = useState<ShiftViewMode>(loadShiftMode);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeAlert, setActiveAlert] = useState<ActiveAlertState | null>(null);

  const lastPreAlertSlotRef = useRef<string | null>(null);
  const confirmedSlotsRef = useRef<string[]>(loadConfirmedSlots());

  const markSlotConfirmed = useCallback((slotKey: string, todayKey: string) => {
    if (confirmedSlotsRef.current.includes(slotKey)) return;
    const next = pruneConfirmedSlots(
      [...confirmedSlotsRef.current, slotKey],
      todayKey
    );
    confirmedSlotsRef.current = next;
    try {
      localStorage.setItem(STORAGE_CONFIRMED_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }, []);
  const simTimerRef = useRef<number | null>(null);
  const repeatBeepTimerRef = useRef<number | null>(null);

  // Persist changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_POINTS_KEY, JSON.stringify(points));
    } catch {
      // Ignore quota errors
    }
  }, [points]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_AREAS_KEY, JSON.stringify(selectedAreas));
    } catch {
      // Ignore quota errors
    }
  }, [selectedAreas]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  // Unlock Web Audio on first user interaction
  useEffect(() => {
    const handleUnlock = () => unlockAudio();
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  // High-precision 500ms tick to ensure exact :00 second capture in America/Bahia
  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  const bahiaTime = useMemo(() => getBahiaTimeParts(new Date(nowMs)), [nowMs]);

  const nextCollection = useMemo(
    () => findNextCollection(bahiaTime, points, selectedAreas),
    [bahiaTime, points, selectedAreas]
  );

  // Clear simulation timer on unmount
  useEffect(() => {
    return () => {
      if (simTimerRef.current !== null) {
        window.clearTimeout(simTimerRef.current);
      }
      if (repeatBeepTimerRef.current !== null) {
        window.clearInterval(repeatBeepTimerRef.current);
      }
      stopSpeech();
    };
  }, []);

  // Main real-time alert trigger engine
  useEffect(() => {
    // Do not override an active simulation
    if (activeAlert?.isSimulation) return;

    const todayKey = dateKeyWithOffset(bahiaTime, 0);

    // 1. Active collecting alert: expire it, or move on if a newer slot started
    if (activeAlert?.phase === 'collecting') {
      if (nowMs >= activeAlert.expiresAtMs) {
        markSlotConfirmed(activeAlert.slotKey, todayKey);
        setActiveAlert(null);
        stopSpeech();
        return;
      }
      const newer = findDueSlot(
        bahiaTime,
        points,
        selectedAreas,
        settings.alertDurationMinutes
      );
      if (!newer || newer.slotKey === activeAlert.slotKey) return;
      // a newer slot started: close the previous one and fall through
      markSlotConfirmed(activeAlert.slotKey, todayKey);
      setActiveAlert(null);
      stopSpeech();
    }

    // 2. Collection window: from the slot time until the configured auto-stop
    // duration. Opening, reloading or waking the tab late in the window
    // still triggers the alert, unless this slot was already confirmed.
    const due = findDueSlot(
      bahiaTime,
      points,
      selectedAreas,
      settings.alertDurationMinutes
    );
    if (due && !isSlotConfirmed(confirmedSlotsRef.current, due.slotKey)) {
      const areas = extractUniqueAreas(due.points);
      // Keep the auto-stop tied to the slot time, not to when the page opened
      const msSinceSlotStart = due.elapsedSeconds * 1000;
      setActiveAlert({
        phase: 'collecting',
        isSimulation: false,
        targetTime: due.slotTime,
        areas,
        points: due.points,
        startedAtMs: nowMs - msSinceSlotStart,
        expiresAtMs:
          nowMs - msSinceSlotStart + settings.alertDurationMinutes * 60 * 1000,
        slotKey: due.slotKey,
      });
      playCollectionBeeps(settings.volume, settings.muted);
      announceCollection(
        due.slotTime,
        areas,
        settings.volume,
        settings.muted,
        settings.voiceEnabled
      );
      return;
    }

    // 3. Check Pre-Alert window
    if (
      nextCollection &&
      nextCollection.remainingSeconds > 0 &&
      nextCollection.remainingSeconds <= settings.preAlertMinutes * 60
    ) {
      if (
        !activeAlert ||
        activeAlert.phase !== 'pre-alert' ||
        activeAlert.slotKey !== nextCollection.slotKey
      ) {
        setActiveAlert({
          phase: 'pre-alert',
          isSimulation: false,
          targetTime: nextCollection.targetTime,
          areas: nextCollection.areas,
          points: nextCollection.points,
          startedAtMs: nowMs,
          expiresAtMs: 0,
          slotKey: nextCollection.slotKey,
        });
      }

      if (lastPreAlertSlotRef.current !== nextCollection.slotKey) {
        lastPreAlertSlotRef.current = nextCollection.slotKey;
        playPreAlertBeep(settings.volume, settings.muted);
      }
    } else if (activeAlert?.phase === 'pre-alert') {
      setActiveAlert(null);
    }
  }, [
    bahiaTime,
    nowMs,
    points,
    selectedAreas,
    nextCollection,
    activeAlert,
    settings.alertDurationMinutes,
    settings.preAlertMinutes,
    markSlotConfirmed,
    settings.volume,
    settings.muted,
    settings.voiceEnabled,
  ]);

  // Repeat 3 firm beeps every 30s while in collecting alert if enabled
  useEffect(() => {
    if (repeatBeepTimerRef.current !== null) {
      window.clearInterval(repeatBeepTimerRef.current);
      repeatBeepTimerRef.current = null;
    }

    if (
      activeAlert?.phase === 'collecting' &&
      settings.repeatBeepUntilConfirm &&
      !settings.muted
    ) {
      repeatBeepTimerRef.current = window.setInterval(() => {
        playCollectionBeeps(settings.volume, settings.muted);
      }, 30000);
    }

    return () => {
      if (repeatBeepTimerRef.current !== null) {
        window.clearInterval(repeatBeepTimerRef.current);
        repeatBeepTimerRef.current = null;
      }
    };
  }, [
    activeAlert?.phase,
    activeAlert?.slotKey,
    settings.repeatBeepUntilConfirm,
    settings.volume,
    settings.muted,
  ]);

  const handleConfirmCollection = useCallback(() => {
    if (simTimerRef.current !== null) {
      window.clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    if (activeAlert && !activeAlert.isSimulation) {
      const t = getBahiaTimeParts(new Date());
      markSlotConfirmed(activeAlert.slotKey, dateKeyWithOffset(t, 0));
    }
    setActiveAlert(null);
    stopSpeech();
  }, [activeAlert, markSlotConfirmed]);

  const triggerSimulatedCollecting = useCallback(
    (
      targetTime: string,
      simPoints: CollectionPoint[],
      simAreas: AreaId[]
    ) => {
      if (simTimerRef.current !== null) {
        window.clearTimeout(simTimerRef.current);
        simTimerRef.current = null;
      }
      const now = Date.now();
      setActiveAlert({
        phase: 'collecting',
        isSimulation: true,
        targetTime,
        areas: simAreas,
        points: simPoints,
        startedAtMs: now,
        expiresAtMs: now + settings.alertDurationMinutes * 60 * 1000,
        slotKey: `sim-${now}`,
      });
      playCollectionBeeps(settings.volume, settings.muted);
      announceCollection(
        targetTime,
        simAreas,
        settings.volume,
        settings.muted,
        settings.voiceEnabled
      );
    },
    [
      settings.alertDurationMinutes,
      settings.volume,
      settings.muted,
      settings.voiceEnabled,
    ]
  );

  const handleTestAlert = useCallback(() => {
    unlockAudio();
    if (simTimerRef.current !== null) {
      window.clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    stopSpeech();

    // If already in simulation, cancel it cleanly
    if (activeAlert?.isSimulation) {
      setActiveAlert(null);
      return;
    }

    // Build sample payload respecting current filter (or fallback to 12h AA-160/AA-170)
    let simPoints = nextCollection?.points ?? [];
    let simTime = nextCollection?.targetTime ?? '12:00';

    if (simPoints.length === 0) {
      const filteredEnabled = points.filter(
        (p) =>
          p.enabled &&
          !p.isFreeTime &&
          p.times.length > 0 &&
          isAreaSelected(p.area, selectedAreas)
      );
      if (filteredEnabled.length > 0) {
        simTime = filteredEnabled[0].times[0] ?? '12:00';
        simPoints = filteredEnabled.filter((p) => p.times.includes(simTime));
      } else {
        simTime = '12:00';
        simPoints = points.filter((p) => p.times.includes('12:00')).slice(0, 6);
      }
    }

    const simAreas = extractUniqueAreas(simPoints);
    const now = Date.now();

    // Phase 1: Soft violet pre-alert + 1 soft beep, then auto-escalate in 3.5s
    setActiveTab('agora');
    setActiveAlert({
      phase: 'pre-alert',
      isSimulation: true,
      targetTime: simTime,
      areas: simAreas,
      points: simPoints,
      startedAtMs: now,
      expiresAtMs: 0,
      slotKey: `sim-pre-${now}`,
    });
    playPreAlertBeep(settings.volume, settings.muted);

    simTimerRef.current = window.setTimeout(() => {
      triggerSimulatedCollecting(simTime, simPoints, simAreas);
    }, 3500);
  }, [
    activeAlert?.isSimulation,
    nextCollection,
    points,
    selectedAreas,
    settings.volume,
    settings.muted,
    triggerSimulatedCollecting,
  ]);

  const handleAdvanceSimulation = useCallback(() => {
    if (!activeAlert?.isSimulation) return;
    triggerSimulatedCollecting(
      activeAlert.targetTime,
      activeAlert.points,
      activeAlert.areas
    );
  }, [activeAlert, triggerSimulatedCollecting]);

  const handleCancelSimulation = useCallback(() => {
    if (simTimerRef.current !== null) {
      window.clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    setActiveAlert(null);
    stopSpeech();
  }, []);

  const handleSelectAllAreas = () => setSelectedAreas([]);

  const handleToggleArea = (area: AreaId) => {
    setSelectedAreas((prev) => {
      if (prev.includes(area)) {
        return prev.filter((a) => a !== area);
      }
      const next = [...prev, area];
      if (next.length === allAreas.length) return [];
      return next;
    });
  };

  const handleTogglePointEnabled = (id: string) => {
    setPoints((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  };

  const handleSavePoint = (updated: CollectionPoint) => {
    setPoints((prev) =>
      prev.some((p) => p.id === updated.id)
        ? prev.map((p) => (p.id === updated.id ? updated : p))
        : [...prev, updated]
    );
    setEditingPoint(null);
    setCreatingPoint(false);
  };

  const handleDeletePoint = (id: string) => {
    setPoints((prev) => prev.filter((p) => p.id !== id));
    setEditingPoint(null);
  };

  const handleShiftModeChange = (mode: ShiftViewMode) => {
    setShiftMode(mode);
    try {
      localStorage.setItem(STORAGE_SHIFT_KEY, mode);
    } catch {
      // Ignore storage errors
    }
  };

  const allAreas = useMemo(() => {
    const present = new Set(points.map((p) => p.area));
    const custom = Array.from(present)
      .filter((a) => !AREA_LIST.includes(a))
      .sort();
    return [...AREA_LIST, ...custom];
  }, [points]);

  const handleUpdateSettings = (partial: Partial<AlertSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (next.muted) {
        stopSpeech();
      }
      return next;
    });
  };

  const handleRestoreDefaults = () => {
    setPoints(DEFAULT_POINTS);
    setSelectedAreas([]);
    setSettings(DEFAULT_SETTINGS);
    setEditMode(false);
    confirmedSlotsRef.current = [];
    try {
      localStorage.removeItem(STORAGE_CONFIRMED_KEY);
    } catch {
      // Ignore storage errors
    }
    lastPreAlertSlotRef.current = null;
    setActiveAlert(null);
    stopSpeech();
  };

  const isCollecting = activeAlert?.phase === 'collecting';

  // Coletas realizadas (marcadas pelo operador), guardadas por data da Bahia
  const todayKey = dateKeyOf(bahiaTime);
  useEffect(() => {
    setDoneLog((prev) => {
      const pruned = pruneDoneLog(prev, todayKey);
      return Object.keys(pruned).length === Object.keys(prev).length ? prev : pruned;
    });
  }, [todayKey]);

  useEffect(() => {
    saveDoneLog(doneLog);
  }, [doneLog]);

  const agoraSlot = useMemo(() => {
    if (isCollecting && activeAlert && !activeAlert.isSimulation) {
      // slotKey is YYYY-MM-DD-HH:MM (a window can belong to yesterday after midnight)
      return { day: activeAlert.slotKey.slice(0, 10), time: activeAlert.targetTime };
    }
    if (nextCollection) {
      return {
        day: dateKeyOf(bahiaTime, nextCollection.daysAhead),
        time: nextCollection.targetTime,
      };
    }
    return null;
  }, [isCollecting, activeAlert, nextCollection, bahiaTime, todayKey]);

  const agoraDone = agoraSlot ? doneLog[agoraSlot.day] ?? {} : {};
  const setDoneEntries = (
    day: string,
    keys: string[],
    done: boolean | 'toggle'
  ) => {
    if (keys.length === 0) return;
    const stamp = timeLabel(getBahiaTimeParts(new Date()));
    setDoneLog((prev) => {
      const pruned = pruneDoneLog(prev, dateKeyOf(getBahiaTimeParts(new Date())));
      const dayEntries = { ...(pruned[day] ?? {}) };
      for (const key of keys) {
        const makeDone = done === 'toggle' ? dayEntries[key] === undefined : done;
        if (makeDone) dayEntries[key] = stamp;
        else delete dayEntries[key];
      }
      return { ...pruned, [day]: dayEntries };
    });
  };

  const handleToggleDoneAgora = (point: CollectionPoint) => {
    if (!agoraSlot) return;
    setDoneEntries(agoraSlot.day, [slotEntryKey(agoraSlot.time, point.id)], 'toggle');
  };

  const handleMarkAgoraSlot = (done: boolean) => {
    if (!agoraSlot) return;
    setDoneEntries(
      agoraSlot.day,
      agoraCountable.map((p) => slotEntryKey(agoraSlot.time, p.id)),
      done
    );
  };

  const handleToggleDoneTimeline = (slotTime: string, point: CollectionPoint) => {
    setDoneEntries(todayKey, [slotEntryKey(slotTime, point.id)], 'toggle');
  };

  const handleMarkTimelineSlot = (
    slotTime: string,
    slotPoints: CollectionPoint[],
    done: boolean
  ) => {
    setDoneEntries(todayKey, slotPoints.map((p) => slotEntryKey(slotTime, p.id)), done);
  };

  const handleToggleDoneFree = (point: CollectionPoint) => {
    setDoneEntries(todayKey, [freeEntryKey(point.id)], 'toggle');
  };

  // Points to display in the "Agora" view
  const displayedPoints = useMemo(() => {
    if (isCollecting && activeAlert) {
      return activeAlert.points;
    }
    if (editMode) {
      // In edit mode on "Agora" tab, show next collection points plus any disabled points for that hour
      if (!nextCollection) {
        return points.filter(
          (p) => !p.isFreeTime && isAreaSelected(p.area, selectedAreas)
        );
      }
      return getPointsForTime(
        points,
        nextCollection.targetTime,
        nextCollection.targetWeekday,
        selectedAreas,
        true
      );
    }
    return nextCollection?.points ?? [];
  }, [isCollecting, activeAlert, editMode, nextCollection, points, selectedAreas]);

  const agoraCountable = displayedPoints.filter((p) => p.enabled);
  const agoraDoneCount = agoraSlot
    ? agoraCountable.filter(
        (p) => agoraDone[slotEntryKey(agoraSlot.time, p.id)] !== undefined
      ).length
    : 0;

  const pointsHeading = useMemo(() => {
    if (isCollecting && activeAlert) {
      return `Pontos para coletar agora — ${formatTimeLabel(activeAlert.targetTime)}`;
    }
    if (nextCollection) {
      return `Pontos da próxima coleta — ${formatTimeLabel(nextCollection.targetTime)}`;
    }
    return 'Pontos programados';
  }, [isCollecting, activeAlert, nextCollection]);

  return (
    <div
      className={`min-h-screen transition-colors ${
        isCollecting ? 'animate-ura-flash-bg' : 'bg-[#0B0E14]'
      } text-slate-100`}
    >
      <div className="max-w-6xl mx-auto px-3 py-3 sm:px-5 sm:py-4 space-y-3 sm:space-y-4">
        {/* Top Industrial Control Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800/80">
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap truncate">
              Relógio de Coletas URA
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 min-w-0 max-w-full">
            <a
              href="https://gilsonbolivar-maker.github.io/Letreiro-da-coleta/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Abrir o Letreiro de Coletas em nova janela"
              title="Abrir o Letreiro de Coletas em nova janela"
              className="min-h-[36px] px-2.5 py-1.5 rounded-md border border-yellow-400/70 bg-yellow-400/10 text-yellow-300 hover:bg-yellow-400/20 hover:border-yellow-400 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>Letreiro</span>
            </a>
            {canInstall && (
              <button
                type="button"
                onClick={install}
                aria-label="Instalar o aplicativo"
                title="Instalar o aplicativo"
                className="min-h-[36px] px-2.5 py-1.5 rounded-md border border-violet-500/60 bg-violet-600/20 text-violet-200 hover:bg-violet-600/35 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Instalar</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => handleUpdateSettings({ muted: !settings.muted })}
              aria-pressed={settings.muted}
              aria-label={settings.muted ? 'Ativar som' : 'Silenciar som'}
              title={settings.muted ? 'Ativar som' : 'Silenciar som'}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-md border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                settings.muted
                  ? 'border-rose-500/50 bg-rose-950/40 text-rose-200'
                  : 'border-slate-700 bg-[#121722] text-slate-200 hover:border-slate-500'
              }`}
            >
              {settings.muted ? (
                <VolumeX className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-violet-400 shrink-0" />
              )}
              <span className="hidden sm:inline">
                {settings.muted ? 'Mudo' : 'Som'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleTestAlert}
              className={`min-h-[36px] px-2.5 py-1.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeAlert?.isSimulation
                  ? 'border-violet-300 bg-violet-600 text-white'
                  : 'border-violet-500/60 bg-violet-600/20 text-violet-200 hover:bg-violet-600/35'
              }`}
            >
              <Bell className="w-3.5 h-3.5 shrink-0" />
              <span>
                {activeAlert?.isSimulation ? 'Parar teste' : 'Testar alerta'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Configurações e edição"
              title="Configurações e edição"
              className="min-h-[36px] min-w-[36px] px-2 py-1.5 rounded-md border border-slate-700 bg-[#121722] text-slate-300 hover:border-slate-500 hover:text-white flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span className="hidden md:inline text-xs font-medium">
                Ajustes
              </span>
            </button>
          </div>
        </header>

        {/* Area Filter Chips */}
        <AreaFilterBar
          areas={allAreas}
          selectedAreas={selectedAreas}
          onSelectAll={handleSelectAllAreas}
          onToggleArea={handleToggleArea}
        />

        {/* Navigation Tabs + Quick Edit Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav
            className="flex items-center gap-1 p-1 rounded-lg bg-[#11151E] border border-slate-800"
            aria-label="Visualizações do relógio"
          >
            {(
              [
                { id: 'agora', label: 'Agora' },
                { id: 'grade24h', label: 'Grade' },
                { id: 'horario-livre', label: 'Livre' },
                { id: 'info', label: 'Info' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[34px] px-2 sm:px-3.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
          {editMode && (
            <button
              type="button"
              onClick={() => setCreatingPoint(true)}
              className="min-h-[34px] px-2.5 py-1 rounded-md border border-violet-500/60 bg-violet-600/20 text-violet-100 hover:bg-violet-600/35 text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Novo ponto / coleta</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            aria-pressed={editMode}
            className={`min-h-[34px] px-2.5 py-1 rounded-md border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              editMode
                ? 'border-violet-400 bg-violet-600/25 text-violet-100'
                : 'border-slate-800 bg-[#11151E] text-slate-300 hover:border-slate-600'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{editMode ? 'Concluir edição' : 'Editar grade'}</span>
          </button>
          </div>
        </div>

        {/* Main Content View */}
        {activeTab === 'agora' && (
          <main className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left / Primary Column: Clock + Alert Panel + Compact Audio/Pre-Alert Controls */}
            <div className="lg:col-span-5 space-y-3">
              <ClockAlertPanel
                time={bahiaTime}
                nextCollection={nextCollection}
                activeAlert={activeAlert}
                preAlertMinutes={settings.preAlertMinutes}
                nowMs={nowMs}
                onConfirmCollection={handleConfirmCollection}
                onAdvanceSimulationToCollect={handleAdvanceSimulation}
                onCancelSimulation={handleCancelSimulation}
              />

              {/* Compact Operator Quick Controls */}
              <div className="rounded-xl border border-slate-800 bg-[#11151E] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-400">
                    Pré-aviso
                  </span>
                  <div className="flex items-center gap-1">
                    {PRE_ALERT_STEPS.map((min) => (
                      <button
                        key={min}
                        type="button"
                        onClick={() =>
                          handleUpdateSettings({ preAlertMinutes: min })
                        }
                        className={`min-h-[28px] px-2 rounded border font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                          settings.preAlertMinutes === min
                            ? 'bg-violet-600 border-violet-500 text-white'
                            : 'bg-[#0B0E14] border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {min}m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateSettings({
                        voiceEnabled: !settings.voiceEnabled,
                      })
                    }
                    aria-pressed={settings.voiceEnabled}
                    className={`min-h-[30px] px-2.5 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      settings.voiceEnabled
                        ? 'border-violet-500/60 bg-violet-600/20 text-violet-200'
                        : 'border-slate-800 bg-[#0B0E14] text-slate-400'
                    }`}
                  >
                    Voz pt-BR: {settings.voiceEnabled ? 'Ligada' : 'Desligada'}
                  </button>

                  <div className="flex items-center gap-2 flex-1 max-w-[170px]">
                    <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={settings.muted ? 0 : Math.round(settings.volume * 100)}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        handleUpdateSettings({
                          volume: val / 100,
                          muted: val === 0,
                        });
                      }}
                      aria-label="Volume"
                      className="w-full accent-violet-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right / Secondary Column: Upcoming / Active Sample Points */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  className={`text-sm font-semibold ${
                    isCollecting ? 'text-violet-100' : 'text-slate-200'
                  }`}
                >
                  {pointsHeading}
                </h2>
                {agoraSlot && (
                  <SlotDoneActions
                    done={agoraDoneCount}
                    total={agoraCountable.length}
                    onMarkAll={() => handleMarkAgoraSlot(true)}
                    onUnmarkAll={() => handleMarkAgoraSlot(false)}
                  />
                )}
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {displayedPoints.filter((p) => p.enabled).length}{' '}
                  {displayedPoints.filter((p) => p.enabled).length === 1
                    ? 'ponto'
                    : 'pontos'}
                </span>
              </div>

              <PointsList
                points={displayedPoints}
                editMode={editMode}
                isAlertActive={isCollecting}
                onToggleEnabled={handleTogglePointEnabled}
                onEditPoint={setEditingPoint}
                doneEntries={agoraDone}
                doneKeyOf={
                  agoraSlot
                    ? (p: CollectionPoint) => slotEntryKey(agoraSlot.time, p.id)
                    : undefined
                }
                onToggleDone={agoraSlot ? handleToggleDoneAgora : undefined}
              />
            </div>
          </main>
        )}

        {activeTab === 'grade24h' && (
          <main>
            <Timeline24h
              time={bahiaTime}
              points={points}
              selectedAreas={selectedAreas}
              nextTime={nextCollection?.daysAhead === 0 ? nextCollection.targetTime : null}
              editMode={editMode}
              shiftMode={shiftMode}
              onShiftModeChange={handleShiftModeChange}
              onToggleEnabled={handleTogglePointEnabled}
              onEditPoint={setEditingPoint}
              doneEntries={doneLog[todayKey] ?? {}}
              onToggleDone={handleToggleDoneTimeline}
              onMarkSlot={handleMarkTimelineSlot}
            />
          </main>
        )}

        {activeTab === 'horario-livre' && (
          <main>
            <FreeTimeList
              points={points}
              selectedAreas={selectedAreas}
              editMode={editMode}
              onToggleEnabled={handleTogglePointEnabled}
              onEditPoint={setEditingPoint}
              doneEntries={doneLog[todayKey] ?? {}}
              onToggleDone={handleToggleDoneFree}
            />
          </main>
        )}

        {activeTab === 'info' && (
          <main>
            <InfoTab points={points} selectedAreas={selectedAreas} />
          </main>
        )}
      </div>

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          editMode={editMode}
          onUpdateSettings={handleUpdateSettings}
          onToggleEditMode={() => setEditMode((v) => !v)}
          onRestoreDefaults={handleRestoreDefaults}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {creatingPoint && (
        <PointEditorModal
          isNew
          point={{
            id: newPointId(),
            code: '',
            oldCode: '',
            area: selectedAreas[0] ?? 'AA-160',
            material: '',
            times: [],
            isFreeTime: false,
            enabled: true,
          }}
          areas={allAreas}
          onSave={handleSavePoint}
          onClose={() => setCreatingPoint(false)}
        />
      )}

      {editingPoint && (
        <PointEditorModal
          point={editingPoint}
          areas={allAreas}
          onSave={handleSavePoint}
          onDelete={handleDeletePoint}
          onClose={() => setEditingPoint(null)}
        />
      )}
    </div>
  );
}
