import { useRef } from 'react';
import { ArrowDownToLine, Pencil } from 'lucide-react';
import { DoneToggle, SlotDoneActions } from './DoneControls';
import { slotEntryKey } from '../utils/done';
import { AreaId, BahiaTimeParts, CollectionPoint } from '../types/collection';
import {
  extractUniqueAreas,
  formatShortTime,
  formatWeekdaysLabel,
  isAreaSelected,
  timeToMinutes,
} from '../utils/time';

export type ShiftViewMode = 'atual' | '00-08' | '08-16' | '16-00' | '24h';
export type ShiftId = '00-08' | '08-16' | '16-00';

export const SHIFT_VIEW_OPTIONS: { id: ShiftViewMode; label: string }[] = [
  { id: 'atual', label: 'Turno atual' },
  { id: '00-08', label: '00h–08h' },
  { id: '08-16', label: '08h–16h' },
  { id: '16-00', label: '16h–00h' },
  { id: '24h', label: '24h' },
];

export function currentShiftOf(hour: number): ShiftId {
  if (hour < 8) return '00-08';
  if (hour < 16) return '08-16';
  return '16-00';
}

export function shiftLabel(shift: ShiftId): string {
  return shift === '00-08' ? '00h–08h' : shift === '08-16' ? '08h–16h' : '16h–00h';
}

function inShift(slotTime: string, shift: ShiftId): boolean {
  const m = timeToMinutes(slotTime);
  if (shift === '00-08') return m < 8 * 60;
  if (shift === '08-16') return m >= 8 * 60 && m < 16 * 60;
  return m >= 16 * 60;
}

interface Timeline24hProps {
  time: BahiaTimeParts;
  points: CollectionPoint[];
  selectedAreas: AreaId[];
  nextTime: string | null;
  editMode: boolean;
  shiftMode: ShiftViewMode;
  onShiftModeChange: (mode: ShiftViewMode) => void;
  onToggleEnabled: (id: string) => void;
  onEditPoint: (point: CollectionPoint) => void;
  /** entryKey -> "HH:MM" marked today (Bahia) */
  doneEntries?: Record<string, string>;
  onToggleDone?: (slotTime: string, point: CollectionPoint) => void;
  onMarkSlot?: (slotTime: string, slotPoints: CollectionPoint[], done: boolean) => void;
}

export function Timeline24h({
  time,
  points,
  selectedAreas,
  nextTime,
  editMode,
  shiftMode,
  onShiftModeChange,
  onToggleEnabled,
  onEditPoint,
  doneEntries,
  onToggleDone,
  onMarkSlot,
}: Timeline24hProps) {
  const currentRef = useRef<HTMLDivElement | null>(null);

  const scrollToCurrent = () => {
    currentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const visiblePoints = points.filter(
    (p) => !p.isFreeTime && isAreaSelected(p.area, selectedAreas)
  );

  // Rows: every whole hour plus any custom HH:MM used by the points
  const rowSet = new Set<string>();
  for (let h = 0; h < 24; h++) rowSet.add(String(h).padStart(2, '0') + ':00');
  for (const p of visiblePoints) for (const t of p.times) rowSet.add(t);
  let rows = Array.from(rowSet).sort();

  const shift: ShiftId | null =
    shiftMode === '24h'
      ? null
      : shiftMode === 'atual'
        ? currentShiftOf(time.hour)
        : shiftMode;
  if (shift) rows = rows.filter((t) => inShift(t, shift));

  const nowTime =
    String(time.hour).padStart(2, '0') + ':' + String(time.minute).padStart(2, '0');
  // Current row = latest row at or before now
  let currentRow: string | null = null;
  for (const t of rows) if (t <= nowTime) currentRow = t;
  if (currentRow === null && rows.length > 0 && shift === null) currentRow = null;

  const scheduledToday = (p: CollectionPoint) =>
    !p.weekdays || p.weekdays.length === 0 || p.weekdays.includes(time.weekday);

  const pointsAt = (slotTime: string) =>
    visiblePoints.filter((p) => {
      if (!editMode && !p.enabled) return false;
      return p.times.includes(slotTime);
    });

  // Shift summary
  let total = 0;
  let done = 0;
  for (const t of rows) {
    for (const p of pointsAt(t)) {
      if (!p.enabled || !scheduledToday(p)) continue;
      total++;
      if (doneEntries && doneEntries[slotEntryKey(t, p.id)] !== undefined) done++;
    }
  }

  return (
    <div className="space-y-3">
      {/* Shift filter chips */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label="Filtrar grade por turno"
      >
        {SHIFT_VIEW_OPTIONS.map((opt) => {
          const active = shiftMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onShiftModeChange(opt.id)}
              aria-pressed={active}
              className={
                'min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ' +
                (active
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'bg-[#121722] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white')
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-400">
          {shift ? (
            <>
              <span className="font-semibold text-slate-200">Turno {shiftLabel(shift)}</span>
              {shiftMode === 'atual' ? ' (atual)' : ''} ·{' '}
              <span className={done === total && total > 0 ? 'text-emerald-300' : ''}>
                {done}/{total} realizadas
              </span>
            </>
          ) : (
            <>Grade diária (00h–23h) · {done}/{total} realizadas</>
          )}
          {' · '}
          {time.weekdayName}
        </p>
        <button
          type="button"
          onClick={scrollToCurrent}
          className="min-h-[32px] px-2.5 py-1 rounded-md border border-slate-700 bg-[#121722] hover:border-violet-400 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowDownToLine className="w-3.5 h-3.5 text-violet-400" />
          Ir para {formatShortTime(nowTime)}
        </button>
      </div>

      <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#11151E] overflow-hidden">
        {rows.length === 0 && (
          <div className="px-3 py-3 text-xs text-slate-500">Nenhum horário neste turno.</div>
        )}
        {rows.map((slotTime) => {
          const isCurrent = slotTime === currentRow;
          const isNext = nextTime === slotTime && !isCurrent;
          const isCustom = !slotTime.endsWith(':00');
          const hourPoints = pointsAt(slotTime);
          const activeTodayPoints = hourPoints.filter((p) => p.enabled && scheduledToday(p));
          const areas = extractUniqueAreas(activeTodayPoints);
          const countable = activeTodayPoints;

          return (
            <div
              key={slotTime}
              ref={isCurrent ? currentRef : undefined}
              className={
                'px-3 py-2.5 sm:px-4 transition-colors ' +
                (isCurrent
                  ? 'bg-violet-950/35 ring-1 ring-inset ring-violet-500/60'
                  : isNext
                    ? 'bg-slate-900/60'
                    : '')
              }
            >
              <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
                {/* Time column */}
                <div className="flex flex-wrap items-center justify-between gap-y-1 sm:w-44 sm:shrink-0">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={
                        'font-mono text-sm sm:text-base font-bold tabular-nums ' +
                        (isCurrent
                          ? 'text-violet-300'
                          : isNext
                            ? 'text-slate-100'
                            : hourPoints.length > 0
                              ? isCustom
                                ? 'text-violet-200'
                                : 'text-slate-200'
                              : 'text-slate-500')
                      }
                    >
                      {isCustom ? slotTime : formatShortTime(slotTime)}
                    </span>
                    {isCurrent && (
                      <span className="text-[11px] font-medium text-violet-300">Agora</span>
                    )}
                    {isNext && (
                      <span className="text-[11px] font-medium text-slate-300">Próxima</span>
                    )}
                  </div>

                  {areas.length > 0 && (
                    <span className="sm:hidden text-[11px] font-mono text-slate-400">
                      {areas.join(' · ')}
                    </span>
                  )}
                  {onMarkSlot && doneEntries && countable.length > 0 && (
                    <div className="mt-1 w-full sm:w-auto">
                      <SlotDoneActions
                        done={countable.filter((p) => doneEntries[slotEntryKey(slotTime, p.id)] !== undefined).length}
                        total={countable.length}
                        onMarkAll={() => onMarkSlot(slotTime, countable, true)}
                        onUnmarkAll={() => onMarkSlot(slotTime, countable, false)}
                      />
                    </div>
                  )}
                </div>

                {/* Points list */}
                <div className="flex-1 min-w-0">
                  {hourPoints.length === 0 ? (
                    <span className="text-xs text-slate-600">Sem coletas programadas</span>
                  ) : (
                    <div className="space-y-1.5">
                      {hourPoints.map((point) => {
                        const today = scheduledToday(point);
                        return (
                          <div
                            key={slotTime + '-' + point.id}
                            className={
                              'flex items-start justify-between gap-2 text-xs leading-snug ' +
                              (!point.enabled || !today ? 'opacity-50' : '')
                            }
                          >
                            <div className="min-w-0 flex-1">
                              <span className="font-mono font-semibold text-slate-100 tabular-nums">
                                {point.code}
                              </span>
                              {point.oldCode && (
                                <>
                                  <span className="mx-1.5 text-slate-600">·</span>
                                  <span className="font-mono text-slate-400">{point.oldCode}</span>
                                </>
                              )}
                              <span className="mx-1.5 text-slate-600">·</span>
                              <span className="font-mono text-violet-400">{point.area}</span>
                              {point.material && (
                                <>
                                  <span className="mx-1.5 text-slate-600">—</span>
                                  <span className="text-slate-300">{point.material}</span>
                                </>
                              )}
                              {point.weekdays && point.weekdays.length > 0 && (
                                <span className="ml-1.5 text-[11px] text-slate-400">
                                  ({formatWeekdaysLabel(point.weekdays)}
                                  {!today ? ' — fora de hoje' : ''})
                                </span>
                              )}
                            </div>

                            {(editMode || (onToggleDone && point.enabled)) && (
                              <div className="flex items-center gap-1 shrink-0">
                                {onToggleDone && point.enabled && (
                                  <DoneToggle
                                    doneAt={doneEntries?.[slotEntryKey(slotTime, point.id)]}
                                    onToggle={() => onToggleDone(slotTime, point)}
                                    label={point.code + ' das ' + slotTime}
                                  />
                                )}
                                {editMode && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => onToggleEnabled(point.id)}
                                      className={
                                        'px-2 py-0.5 text-[11px] rounded border cursor-pointer whitespace-nowrap ' +
                                        (point.enabled
                                          ? 'border-violet-500/50 bg-violet-600/20 text-violet-200'
                                          : 'border-slate-700 bg-slate-900 text-slate-400')
                                      }
                                    >
                                      {point.enabled ? 'Ativo' : 'Inativo'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onEditPoint(point)}
                                      aria-label={'Editar ' + point.code}
                                      className="p-1 rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-violet-400 hover:text-white cursor-pointer"
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
