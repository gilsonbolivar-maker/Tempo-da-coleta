import { Pencil } from 'lucide-react';
import { DoneToggle } from './DoneControls';
import { freeEntryKey } from '../utils/done';
import { AREA_LIST } from '../data/defaultSchedule';
import { AreaId, CollectionPoint } from '../types/collection';
import { isAreaSelected } from '../utils/time';

interface FreeTimeListProps {
  points: CollectionPoint[];
  selectedAreas: AreaId[];
  editMode: boolean;
  onToggleEnabled: (id: string) => void;
  onEditPoint: (point: CollectionPoint) => void;
  /** entryKey -> "HH:MM" marked today (Bahia) */
  doneEntries?: Record<string, string>;
  onToggleDone?: (point: CollectionPoint) => void;
}

export function FreeTimeList({
  points,
  selectedAreas,
  editMode,
  onToggleEnabled,
  onEditPoint,
  doneEntries,
  onToggleDone,
}: FreeTimeListProps) {
  // Fixed-time points left with no hours stay visible (and editable) here
  const noHourPoints = points.filter(
    (p) =>
      !p.isFreeTime &&
      p.times.length === 0 &&
      isAreaSelected(p.area, selectedAreas) &&
      (editMode || p.enabled)
  );

  const freePoints = points.filter(
    (p) =>
      p.isFreeTime &&
      isAreaSelected(p.area, selectedAreas) &&
      (editMode || p.enabled)
  );

  const grouped = AREA_LIST.map((area) => ({
    area,
    items: freePoints.filter((p) => p.area === area),
  })).filter((g) => g.items.length > 0);

  const noHoursSection = noHourPoints.length > 0 && (
    <section className="rounded-xl border border-amber-500/50 bg-[#11151E] overflow-hidden">
      <div className="px-3.5 py-2 border-b border-amber-500/30 bg-amber-950/20">
        <h3 className="text-xs font-bold text-amber-200">
          Horário fixo sem horas definidas ({noHourPoints.length})
        </h3>
        <p className="mt-0.5 text-[11px] text-amber-200/80">
          Estes pontos não entram em nenhuma coleta. Use “Editar grade” para
          marcar os horários ou voltar para horário livre.
        </p>
      </div>
      <div className="divide-y divide-slate-800/70">
        {noHourPoints.map((point) => (
          <div
            key={point.id}
            className={
              'px-3.5 py-2.5 flex items-start justify-between gap-2 ' +
              (!point.enabled ? 'opacity-50' : '')
            }
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="font-mono text-sm font-bold text-slate-100 tabular-nums">
                  {point.code}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  {point.oldCode}
                </span>
                <span className="font-mono text-xs text-violet-400">
                  {point.area}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-200 leading-snug">
                {point.material}
              </p>
            </div>
            {editMode && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleEnabled(point.id)}
                  className={
                    'min-h-[30px] px-2 text-xs font-medium rounded border cursor-pointer whitespace-nowrap ' +
                    (point.enabled
                      ? 'bg-violet-600/20 border-violet-500/60 text-violet-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400')
                  }
                >
                  {point.enabled ? 'Ativo' : 'Inativo'}
                </button>
                <button
                  type="button"
                  onClick={() => onEditPoint(point)}
                  aria-label={'Editar ' + point.code}
                  className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-violet-400 hover:text-white cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );

  if (grouped.length === 0) {
    return (
    <>
      <div className="rounded-xl border border-slate-800 bg-[#11151E] p-4 text-sm text-slate-400">
        Nenhum ponto de horário livre para o filtro selecionado.
      </div>
      {noHoursSection}
    </>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-400">
        Consulta rápida de pontos coletados por preparo de reagente ou demanda
        operacional.
      </p>

      <div className="space-y-3">
        {grouped.map((group) => (
          <section
            key={group.area}
            className="rounded-xl border border-slate-800 bg-[#11151E] overflow-hidden"
          >
            <div className="px-3.5 py-2 border-b border-slate-800/80 bg-[#0E121A] flex items-center justify-between">
              <h3 className="font-mono text-xs font-bold text-violet-300">
                {group.area}
              </h3>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                {group.items.length}{' '}
                {group.items.length === 1 ? 'ponto' : 'pontos'}
              </span>
            </div>

            <div className="divide-y divide-slate-800/70">
              {group.items.map((point) => (
                <div
                  key={point.id}
                  className={`px-3.5 py-2.5 flex items-start justify-between gap-2 ${
                    !point.enabled ? 'opacity-50' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-mono text-sm font-bold text-slate-100 tabular-nums">
                        {point.code}
                      </span>
                      <span className="font-mono text-xs text-slate-400">
                        {point.oldCode}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-200 leading-snug">
                      {point.material}
                    </p>
                    {point.note && (
                      <p className="mt-0.5 text-xs text-slate-400">
                        {point.note}
                      </p>
                    )}
                  </div>

                  {(editMode || onToggleDone) && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {onToggleDone && point.enabled && (
                        <DoneToggle
                          doneAt={doneEntries?.[freeEntryKey(point.id)]}
                          onToggle={() => onToggleDone(point)}
                          label={point.code}
                        />
                      )}
                      {editMode && (<>
                      <button
                        type="button"
                        onClick={() => onToggleEnabled(point.id)}
                        className={`min-h-[30px] px-2 text-xs font-medium rounded border cursor-pointer whitespace-nowrap ${
                          point.enabled
                            ? 'bg-violet-600/20 border-violet-500/60 text-violet-200'
                            : 'bg-slate-900 border-slate-700 text-slate-400'
                        }`}
                      >
                        {point.enabled ? 'Ativo' : 'Inativo'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditPoint(point)}
                        aria-label={`Editar ${point.code}`}
                        className="min-h-[30px] min-w-[30px] flex items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-violet-400 hover:text-white cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      </>)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      {noHoursSection}
    </div>
  );
}
