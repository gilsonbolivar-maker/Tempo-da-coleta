import { AREA_LIST } from '../data/defaultSchedule';
import { CollectionPoint } from '../types/collection';
import { hourToTime, isValidTime, pad2, sortTimes } from './time';

/** Normalizes "H:MM", "HH:MM" or "HH:MM:SS" into "HH:MM"; returns null if invalid. */
export function normalizeTimeString(value: unknown): string | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 23) {
    return hourToTime(value);
  }
  if (typeof value !== 'string') return null;
  const m = value.trim().match(/^(\d{1,2})[:h](\d{2})(?::\d{2})?$/i);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return pad2(h) + ':' + pad2(min);
}

/**
 * Converts a stored point (old format with hours: number[], or new with times: "HH:MM"[])
 * into the current format. Returns null for unusable entries.
 */
export function normalizePoint(raw: unknown): CollectionPoint | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.code !== 'string') return null;
  const source: unknown[] = Array.isArray(r.times)
    ? r.times
    : Array.isArray(r.hours)
      ? r.hours
      : [];
  const times = sortTimes(
    source
      .map(normalizeTimeString)
      .filter((t): t is string => t !== null && isValidTime(t))
  );
  const weekdays = Array.isArray(r.weekdays)
    ? r.weekdays.filter((d): d is number => typeof d === 'number' && d >= 0 && d <= 6)
    : undefined;
  return {
    id: r.id,
    code: r.code,
    oldCode: typeof r.oldCode === 'string' ? r.oldCode : '',
    area: typeof r.area === 'string' && r.area.trim() ? r.area : AREA_LIST[0],
    material: typeof r.material === 'string' ? r.material : '',
    times,
    weekdays: weekdays && weekdays.length > 0 ? weekdays : undefined,
    isFreeTime: r.isFreeTime === true,
    enabled: r.enabled !== false,
    note: typeof r.note === 'string' ? r.note : undefined,
  };
}

export function normalizePoints(raw: unknown[]): CollectionPoint[] {
  return raw
    .map(normalizePoint)
    .filter((p): p is CollectionPoint => p !== null);
}

export function newPointId(): string {
  return 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
}
