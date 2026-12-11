export type AreaId =
  | 'AA-140'
  | 'AA-160'
  | 'AA-170'
  | 'AA-220'
  | 'AA-320'
  | 'AA-330'
  | 'AA-410/420';

export interface CollectionPoint {
  id: string;
  code: string;
  oldCode: string;
  area: AreaId;
  material: string;
  /** Scheduled hours of the day (0-23) */
  hours: number[];
  /** Optional weekday restriction (0=Dom, 1=Seg, 2=Ter, 3=Qua, 4=Qui, 5=Sex, 6=Sáb). Undefined/empty = every day */
  weekdays?: number[];
  /** Collected on demand / reagent prep instead of fixed hourly clock */
  isFreeTime: boolean;
  /** Whether this point is active in monitoring & alerts */
  enabled: boolean;
  /** Optional operational note */
  note?: string;
}

export type PreAlertMinutesOption = 5 | 10 | 15 | 20;
export type AlertDurationMinutesOption = 1 | 2 | 5 | 10;

export interface AlertSettings {
  preAlertMinutes: PreAlertMinutesOption;
  alertDurationMinutes: AlertDurationMinutesOption;
  voiceEnabled: boolean;
  muted: boolean;
  volume: number; // 0 to 1
  repeatBeepUntilConfirm: boolean;
}

export type ActiveTab = 'agora' | 'grade24h' | 'horario-livre';

export type AlertPhase = 'normal' | 'pre-alert' | 'collecting';

export interface BahiaTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** 0 = Domingo ... 6 = Sábado */
  weekday: number;
  formattedTime: string;
  formattedDate: string;
  weekdayName: string;
}

export interface NextCollectionInfo {
  targetHour: number;
  daysAhead: number;
  targetWeekday: number;
  remainingSeconds: number;
  points: CollectionPoint[];
  areas: AreaId[];
  slotKey: string;
}

export interface ActiveAlertState {
  phase: AlertPhase;
  isSimulation: boolean;
  /** HH:00 hour being collected or alerted */
  targetHour: number;
  areas: AreaId[];
  points: CollectionPoint[];
  /** Epoch ms when the collecting alert started */
  startedAtMs: number;
  /** Epoch ms when the collecting alert auto-expires */
  expiresAtMs: number;
  /** Slot key like YYYY-MM-DD-HH to avoid re-triggering after confirm */
  slotKey: string;
}
