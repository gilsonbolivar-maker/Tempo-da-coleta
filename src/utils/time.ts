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

export function formatHourLabel(hour: number): string {
  return `${pad2(hour)}:00`;
}

export function formatShortHour(hour: number): string {
  return `${pad2(hour)}h`;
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

export function isPointScheduledAt(
  point: CollectionPoint,
  hour: number,
  weekday: number,
  selectedAreas: AreaId[]
): boolean {
  if (!point.enabled || point.isFreeTime) return false;
  if (!isAreaSelected(point.area, selectedAreas)) return false;
  if (!point.hours.includes(hour)) return false;
  if (point.weekdays && point.weekdays.length > 0) {
    return point.weekdays.includes(weekday);
  }
  return true;
}

export function getPointsForHour(
  points: CollectionPoint[],
  hour: number,
  weekday: number,
  selectedAreas: AreaId[],
  includeDisabled = false
): CollectionPoint[] {
  return points.filter((p) => {
    if (p.isFreeTime) return false;
    if (!includeDisabled && !p.enabled) return false;
    if (!isAreaSelected(p.area, selectedAreas)) return false;
    if (!p.hours.includes(hour)) return false;
    if (p.weekdays && p.weekdays.length > 0 && !p.weekdays.includes(weekday)) {
      return false;
    }
    return true;
  });
}

export function extractUniqueAreas(points: CollectionPoint[]): AreaId[] {
  const present = new Set(points.map((p) => p.area));
  return AREA_LIST.filter((a) => present.has(a));
}

export function buildSlotKey(
  time: BahiaTimeParts,
  daysAhead: number,
  targetHour: number
): string {
  const d = new Date(Date.UTC(time.year, time.month - 1, time.day + daysAhead));
  const y = d.getUTCFullYear();
  const m = pad2(d.getUTCMonth() + 1);
  const day = pad2(d.getUTCDate());
  return `${y}-${m}-${day}-${pad2(targetHour)}`;
}

export function findNextCollection(
  time: BahiaTimeParts,
  points: CollectionPoint[],
  selectedAreas: AreaId[]
): NextCollectionInfo | null {
  // Scan from 1 hour ahead up to 7 days (168 hours)
  for (let offsetHours = 1; offsetHours <= 168; offsetHours++) {
    const totalHours = time.hour + offsetHours;
    const daysAhead = Math.floor(totalHours / 24);
    const candidateHour = totalHours % 24;
    const candidateWeekday = (time.weekday + daysAhead) % 7;

    const slotPoints = getPointsForHour(
      points,
      candidateHour,
      candidateWeekday,
      selectedAreas,
      false
    );

    if (slotPoints.length > 0) {
      const remainingSeconds =
        offsetHours * 3600 - (time.minute * 60 + time.second);

      return {
        targetHour: candidateHour,
        daysAhead,
        targetWeekday: candidateWeekday,
        remainingSeconds: Math.max(0, remainingSeconds),
        points: slotPoints,
        areas: extractUniqueAreas(slotPoints),
        slotKey: buildSlotKey(time, daysAhead, candidateHour),
      };
    }
  }

  return null;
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
