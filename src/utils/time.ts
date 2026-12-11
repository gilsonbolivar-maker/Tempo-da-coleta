import {
  AreaId,
  BahiaTimeParts,
  CollectionPoint,
  NextCollectionInfo,
} from '../types/collection';
import { AREA_LIST } from '../data/defaultSchedule';

const WEEKDAY_NAMES_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export const WEEKDAY_SHORT_PT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const bahiaFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Bahia',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

export function getBahiaTimeParts(date: Date = new Date()): BahiaTimeParts {
  const parts = bahiaFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }

  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const rawHour = Number(map.hour);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(map.minute);
  const second = Number(map.second);

  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const pad = (n: number) => String(n).padStart(2, '0');

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekday,
    formattedTime: `${pad(hour)}:${pad(minute)}:${pad(second)}`,
    formattedDate: `${pad(day)}/${pad(month)}/${year}`,
    weekdayName: WEEKDAY_NAMES_PT[weekday] ?? '',
  };
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** "04:30" -> "04:30" (kept for call sites) */
export function formatTimeLabel(t: string): string {
  return t;
}

/** "04:00" -> "04h", "04:30" -> "04h30" */
export function formatShortTime(t: string): string {
  const [h, m] = t.split(':');
  return m === '00' ? `${h}h` : `${h}h${m}`;
}

export function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function isValidTime(t: unknown): t is string {
  return typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}

export function sortTimes(times: string[]): string[] {
  return Array.from(new Set(times)).sort();
}

export function hourToTime(h: number): string {
  return `${pad2(h)}:00`;
}


export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

export function isAreaSelected(
  area: AreaId,
  selectedAreas: AreaId[]
): boolean {
  return selectedAreas.length === 0 || selectedAreas.includes(area);
}

export function getPointsForTime(
  points: CollectionPoint[],
  slotTime: string,
  weekday: number,
  selectedAreas: AreaId[],
  includeDisabled = false
): CollectionPoint[] {
  return points.filter((p) => {
    if (p.isFreeTime) return false;
    if (!includeDisabled && !p.enabled) return false;
    if (!isAreaSelected(p.area, selectedAreas)) return false;
    if (!p.times.includes(slotTime)) return false;
    if (p.weekdays && p.weekdays.length > 0 && !p.weekdays.includes(weekday)) {
      return false;
    }
    return true;
  });
}

/** All distinct scheduled "HH:MM" values (optionally only enabled points). */
export function collectSlotTimes(
  points: CollectionPoint[],
  selectedAreas: AreaId[],
  includeDisabled = false
): string[] {
  const set = new Set<string>();
  for (const p of points) {
    if (p.isFreeTime) continue;
    if (!includeDisabled && !p.enabled) continue;
    if (!isAreaSelected(p.area, selectedAreas)) continue;
    for (const t of p.times) set.add(t);
  }
  return Array.from(set).sort();
}

export function extractUniqueAreas(points: CollectionPoint[]): AreaId[] {
  const present = new Set(points.map((p) => p.area));
  const known = AREA_LIST.filter((a) => present.has(a));
  const custom = Array.from(present)
    .filter((a) => !AREA_LIST.includes(a))
    .sort();
  return [...known, ...custom];
}

export function dateKeyWithOffset(time: BahiaTimeParts, daysAhead: number): string {
  const d = new Date(Date.UTC(time.year, time.month - 1, time.day + daysAhead));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** "YYYY-MM-DD-HH:MM" */
export function buildSlotKey(
  time: BahiaTimeParts,
  daysAhead: number,
  targetTime: string
): string {
  return `${dateKeyWithOffset(time, daysAhead)}-${targetTime}`;
}

/** Accepts old keys "YYYY-MM-DD-HH" saved before HH:MM support. */
export function isSlotConfirmed(confirmed: string[], slotKey: string): boolean {
  if (confirmed.includes(slotKey)) return true;
  if (slotKey.endsWith(':00')) {
    return confirmed.includes(slotKey.slice(0, -3));
  }
  return false;
}

export function findNextCollection(
  time: BahiaTimeParts,
  points: CollectionPoint[],
  selectedAreas: AreaId[]
): NextCollectionInfo | null {
  const nowSec = time.hour * 3600 + time.minute * 60 + time.second;
  const slotTimes = collectSlotTimes(points, selectedAreas, false);
  // Scan today (slots strictly after now) and the next 7 days
  for (let daysAhead = 0; daysAhead <= 7; daysAhead++) {
    const weekday = (time.weekday + daysAhead) % 7;
    for (const slotTime of slotTimes) {
      const slotSec = timeToMinutes(slotTime) * 60;
      if (daysAhead === 0 && slotSec <= nowSec) continue;
      const slotPoints = getPointsForTime(points, slotTime, weekday, selectedAreas, false);
      if (slotPoints.length === 0) continue;
      return {
        targetTime: slotTime,
        daysAhead,
        targetWeekday: weekday,
        remainingSeconds: Math.max(0, daysAhead * 86400 + slotSec - nowSec),
        points: slotPoints,
        areas: extractUniqueAreas(slotPoints),
        slotKey: buildSlotKey(time, daysAhead, slotTime),
      };
    }
  }
  return null;
}

export interface DueSlot {
  slotTime: string;
  daysAhead: number; // 0 = today, -1 = yesterday (window crossing midnight)
  slotKey: string;
  points: CollectionPoint[];
  /** Seconds elapsed since the slot started */
  elapsedSeconds: number;
}

/**
 * Latest slot whose alert window [start, start + duration) contains now.
 * Looks at today and yesterday (for windows that cross midnight).
 */
export function findDueSlot(
  time: BahiaTimeParts,
  points: CollectionPoint[],
  selectedAreas: AreaId[],
  durationMinutes: number
): DueSlot | null {
  const nowSec = time.hour * 3600 + time.minute * 60 + time.second;
  const windowSec = durationMinutes * 60;
  const slotTimes = collectSlotTimes(points, selectedAreas, false);
  let best: DueSlot | null = null;
  for (const daysAhead of [-1, 0]) {
    const weekday = (time.weekday + daysAhead + 7) % 7;
    for (const slotTime of slotTimes) {
      const elapsed = nowSec - daysAhead * 86400 - timeToMinutes(slotTime) * 60;
      if (elapsed < 0 || elapsed >= windowSec) continue;
      const slotPoints = getPointsForTime(points, slotTime, weekday, selectedAreas, false);
      if (slotPoints.length === 0) continue;
      if (!best || elapsed < best.elapsedSeconds) {
        best = {
          slotTime,
          daysAhead,
          slotKey: buildSlotKey(time, daysAhead, slotTime),
          points: slotPoints,
          elapsedSeconds: elapsed,
        };
      }
    }
  }
  return best;
}

export function formatWeekdaysLabel(weekdays?: number[]): string {
  if (!weekdays || weekdays.length === 0 || weekdays.length === 7) {
    return 'Todos os dias';
  }
  return weekdays
    .slice()
    .sort((a, b) => a - b)
    .map((d) => WEEKDAY_SHORT_PT[d])
    .join(', ');
}
