import { useRef } from 'react';
import { ArrowDownToLine, Pencil } from 'lucide-react';
import { DoneToggle, SlotDoneActions } from './DoneControls';
import { slotEntryKey } from '../utils/done';
import { AreaId, BahiaTimeParts, CollectionPoint } from '../types/collection';
import {
  extractUniqueAreas,
  formatShortHour,
  formatWeekdaysLabel,
  isAreaSelected,
} from '../utils/time';

interface Timeline24hProps {
  time: BahiaTimeParts;
  points: CollectionPoint[];
  selectedAreas: AreaId[];
  nextHour: number | null;
  editMode: boolean;
  onToggleEnabled: (id: string) => void;
  onEditPoint: (point: CollectionPoint) => void;
  /** entryKey -> "HH:MM" marked today (Bahia) */
  doneEntries?: Record<string, string>;
  onToggleDone?: (hour: number, point: CollectionPoint) => void;
  onMarkSlot?: (hour: number, slotPoints: CollectionPoint[], done: boolean) => void;
}

export function Timeline24h({
  time,
  points,
  selectedAreas,
  nextHour,
  editMode,
  onToggleEnabled,
  onEditPoint,
  doneEntries,
  onToggleDone,
  onMarkSlot,
}: Timeline24hProps) {
  const currentHourRef = useRef<HTMLDivElement | null>(null);

  const scrollToCurrentHour = () => {
    currentHourRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-400">
          Grade diária (00h–23h) · {time.weekdayName}
        </p>
        <button
          type="button"
          onClick={scrollToCurrentHour}
          className="min-h-[32px] px-2.5 py-1 rounded-md border border-slate-700 bg-[#121722] hover:border-violet-400 text-xs font-medium text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowDownToLine className="w-3.5 h-3.5 text-violet-400" />
          Ir para {formatShortHour(time.hour)}
        </button>
      </div>

      <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#11151E] overflow-hidden">
        {hours.map((hour) => {
          const isCurrent = hour === time.hour;
          const isNext = nextHour === hour && !isCurrent;

          // Points whose hours array includes `hour` and matches selectedAreas
          const hourPoints = points.filter((p) => {
            if (p.isFreeTime) return false;
            if (!isAreaSelected(p.area, selectedAreas)) return false;
            if (!editMode && !p.enabled) return false;
            return p.hours.includes(hour);
          });

          const activeTodayPoints = hourPoints.filter((p) => {
            if (!p.enabled) return false;
            if (p.weekdays && p.weekdays.length > 0) {
              return p.weekdays.includes(time.weekday);
            }
            return true;
          });

          const areas = extractUniqueAreas(activeTodayPoints);
          const countable = activeTodayPoints;

          return (
            <div
              key={hour}
              ref={isCurrent ? currentHourRef : undefined}
              className={`px-3 py-2.5 sm:px-4 transition-colors ${
                isCurrent
                  ? 'bg-violet-950/35 ring-1 ring-inset ring-violet-500/60'
                  : isNext
                    ? 'bg-slate-900/60'
                    : ''
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4">
                {/* Hour column */}
                <div className="flex flex-wrap items-center justify-between gap-y-1 sm:w-44 sm:shrink-0">
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`font-mono text-sm sm:text-base font-bold tabular-nums ${
                        isCurrent
                          ? 'text-violet-300'
                          : isNext
                            ? 'text-slate-100'
                            : hourPoints.length > 0
                              ? 'text-slate-200'
                              : 'text-slate-500'
                      }`}
                    >
                      {formatShortHour(hour)}
                    </span>
                    {isCurrent && (
                      <span className="text-[11px] font-medium text-violet-300">
                        Hora atual
                      </span>
                    )}
                    {isNext && (
                      <span className="text-[11px] font-medium text-slate-300">
                        Próxima
                      </span>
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
                        done={countable.filter((p) => doneEntries[slotEntryKey(hour, p.id)] !== undefined).length}
                        total={countable.length}
                        onMarkAll={() => onMarkSlot(hour, countable, true)}
                        onUnmarkAll={() => onMarkSlot(hour, countable, false)}
                      />
                    </div>
                  )}
                </div>

                {/* Points list */}
                <div className="flex-1 min-w-0">
                  {hourPoints.length === 0 ? (
                    <span className="text-xs text-slate-600">
                      Sem coletas programadas
                    </span>
                  ) : (
                    <div className="space-y-1.5">
                      {hourPoints.map((point) => {
                        const scheduledToday =
                          !point.weekdays ||
                          point.weekdays.length === 0 ||
                          point.weekdays.includes(time.weekday);

                        return (
                          <div
                            key={`${hour}-${point.id}`}
                            className={`flex items-start justify-between gap-2 text-xs leading-snug ${
                              !point.enabled || !scheduledToday
                                ? 'opacity-50'
                                : ''
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <span className="font-mono font-semibold text-slate-100 tabular-nums">
                                {point.code}
                              </span>
                              <span className="mx-1.5 text-slate-600">·</span>
                              <span className="font-mono text-slate-400">
                                {point.oldCode}
                              </span>
                              <span className="mx-1.5 text-slate-600">·</span>
                              <span className="font-mono text-violet-400">
                                {point.area}
                              </span>
                              <span className="mx-1.5 text-slate-600">—</span>
                              <span className="text-slate-300">
                                {point.material}
                              </span>
                              {point.weekdays && point.weekdays.length > 0 && (
                                <span className="ml-1.5 text-[11px] text-slate-400">
                                  ({formatWeekdaysLabel(point.weekdays)}
                                  {!scheduledToday ? ' — fora de hoje' : ''})
                                </span>
                              )}
                            </div>

                            {(editMode || (onToggleDone && point.enabled)) && (
                              <div className="flex items-center gap-1 shrink-0">
                                {onToggleDone && point.enabled && (
                                  <DoneToggle
                                    doneAt={doneEntries?.[slotEntryKey(hour, point.id)]}
                                    onToggle={() => onToggleDone(hour, point)}
                                    label={point.code + ' das ' + hour + 'h'}
                                  />
                                )}
                                {editMode && (<>
                                <button
                                  type="button"
                                  onClick={() => onToggleEnabled(point.id)}
                                  className={`px-2 py-0.5 text-[11px] rounded border cursor-pointer whitespace-nowrap ${
                                    point.enabled
                                      ? 'border-violet-500/50 bg-violet-600/20 text-violet-200'
                                      : 'border-slate-700 bg-slate-900 text-slate-400'
                                  }`}
                                >
                                  {point.enabled ? 'Ativo' : 'Inativo'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onEditPoint(point)}
                                  aria-label={`Editar ${point.code}`}
                                  className="p-1 rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-violet-400 hover:text-white cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                </>)}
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
