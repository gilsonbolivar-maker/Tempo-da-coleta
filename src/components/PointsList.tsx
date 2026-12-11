import { Pencil } from 'lucide-react';
import { DoneToggle } from './DoneControls';
import { CollectionPoint } from '../types/collection';
import { formatWeekdaysLabel } from '../utils/time';

interface PointsListProps {
  points: CollectionPoint[];
  editMode?: boolean;
  isAlertActive?: boolean;
  onToggleEnabled?: (id: string) => void;
  onEditPoint?: (point: CollectionPoint) => void;
  emptyMessage?: string;
  /** entryKey -> "HH:MM" of collections marked done for the displayed slot */
  doneEntries?: Record<string, string>;
  doneKeyOf?: (point: CollectionPoint) => string;
  onToggleDone?: (point: CollectionPoint) => void;
}

export function PointsList({
  points,
  editMode = false,
  isAlertActive = false,
  onToggleEnabled,
  onEditPoint,
  emptyMessage = 'Nenhum ponto programado para este filtro.',
  doneEntries,
  doneKeyOf,
  onToggleDone,
}: PointsListProps) {
  if (points.length === 0) {
    return (
      <div className="rounded-lg border border-slate-800 bg-[#11151E] p-4 text-sm text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-2">
      {points.map((point) => {
        const weekdayText =
          point.weekdays && point.weekdays.length > 0
            ? formatWeekdaysLabel(point.weekdays)
            : null;

        return (
          <div
            key={point.id}
            className={`rounded-lg border px-3 py-2.5 transition-colors ${
              isAlertActive
                ? 'border-violet-400/50 bg-[#150E24]/90'
                : point.enabled
                  ? 'border-slate-800 bg-[#11151E] hover:border-slate-700'
                  : 'border-slate-800/60 bg-[#0D1017] opacity-55'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span
                    className={`font-mono text-sm font-bold tracking-tight tabular-nums ${
                      isAlertActive ? 'text-violet-200' : 'text-slate-100'
                    }`}
                  >
                    {point.code}
                  </span>
                  <span className="text-xs text-slate-400 font-mono tabular-nums">
                    {point.oldCode}
                  </span>
                  <span aria-hidden="true" className="text-slate-600 text-xs">
                    ·
                  </span>
                  <span
                    className={`text-xs font-mono font-medium ${
                      isAlertActive ? 'text-violet-300' : 'text-violet-400'
                    }`}
                  >
                    {point.area}
                  </span>
                </div>

                <p className="mt-1 text-sm text-slate-200 leading-snug break-words">
                  {point.material}
                </p>

                {(weekdayText || point.note) && (
                  <p className="mt-1 text-xs text-slate-400">
                    {[weekdayText, point.note].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>

              {(editMode || (onToggleDone && doneKeyOf)) && (
                <div className="flex items-center gap-1.5 shrink-0">
                  {onToggleDone && doneKeyOf && point.enabled && (
                    <DoneToggle
                      doneAt={doneEntries?.[doneKeyOf(point)]}
                      onToggle={() => onToggleDone(point)}
                      label={point.code}
                    />
                  )}
                  {editMode && (<>
                  {onToggleEnabled && (
                    <button
                      type="button"
                      onClick={() => onToggleEnabled(point.id)}
                      aria-pressed={point.enabled}
                      title={point.enabled ? 'Desativar ponto' : 'Ativar ponto'}
                      className={`min-h-[30px] px-2 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        point.enabled
                          ? 'bg-violet-600/20 border-violet-500/60 text-violet-200 hover:bg-violet-600/30'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {point.enabled ? 'Ativo' : 'Inativo'}
                    </button>
                  )}
                  {onEditPoint && (
                    <button
                      type="button"
                      onClick={() => onEditPoint(point)}
                      aria-label={`Editar ${point.code}`}
                      className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-violet-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                  </>)}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
