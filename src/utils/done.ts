import { BahiaTimeParts } from '../types/collection';
import { pad2 } from './time';

/**
 * Coletas realizadas, por data da Bahia.
 * day -> entryKey -> "HH:MM" (hora da Bahia em que foi marcada)
 * entryKey: "<hora>|<id do ponto>" para coletas com horário; "livre|<id do ponto>" para horário livre.
 */
export type DoneLog = Record<string, Record<string, string>>;

export const STORAGE_DONE_KEY = 'ura_relogio_done_v1';

export function dateKeyOf(time: BahiaTimeParts, daysAhead = 0): string {
  const d = new Date(Date.UTC(time.year, time.month - 1, time.day + daysAhead));
  return (
    d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate())
  );
}

/** "HH:MM|pointId" (old logs used "<hour>|pointId", migrated on load). */
export function slotEntryKey(slotTime: string, pointId: string): string {
  return slotTime + '|' + pointId;
}

function migrateEntryKey(key: string): string {
  const m = key.match(/^(\d{1,2})\|(.+)$/);
  if (m) return m[1].padStart(2, '0') + ':00|' + m[2];
  return key;
}

export function freeEntryKey(pointId: string): string {
  return 'livre|' + pointId;
}

export function timeLabel(time: BahiaTimeParts): string {
  return pad2(time.hour) + ':' + pad2(time.minute);
}

/** Keeps only today and yesterday (Bahia). */
export function pruneDoneLog(log: DoneLog, todayKey: string): DoneLog {
  const [y, m, d] = todayKey.split('-').map(Number);
  const minDay = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  const out: DoneLog = {};
  for (const day of Object.keys(log)) {
    // keep yesterday, today and tomorrow (the next slot can fall on the next day)
    if (day >= minDay) out[day] = log[day];
  }
  return out;
}

export function loadDoneLog(): DoneLog {
  try {
    const raw = localStorage.getItem(STORAGE_DONE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const out: DoneLog = {};
      for (const [day, entries] of Object.entries(parsed)) {
        if (entries && typeof entries === 'object' && !Array.isArray(entries)) {
          const clean: Record<string, string> = {};
          for (const [k, v] of Object.entries(entries as Record<string, unknown>)) {
            if (typeof v === 'string') clean[migrateEntryKey(k)] = v;
          }
          out[day] = clean;
        }
      }
      return out;
    }
  } catch {
    // Ignore corrupted storage
  }
  return {};
}

export function saveDoneLog(log: DoneLog): void {
  try {
    localStorage.setItem(STORAGE_DONE_KEY, JSON.stringify(log));
  } catch {
    // Ignore quota errors
  }
}
