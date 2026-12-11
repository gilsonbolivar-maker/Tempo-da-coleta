import { useState } from 'react';
import { X } from 'lucide-react';
import { CollectionPoint } from '../types/collection';
import { WEEKDAY_SHORT_PT, formatShortHour } from '../utils/time';

interface PointEditorModalProps {
  point: CollectionPoint;
  onSave: (updated: CollectionPoint) => void;
  onClose: () => void;
}

export function PointEditorModal({
  point,
  onSave,
  onClose,
}: PointEditorModalProps) {
  const [enabled, setEnabled] = useState(point.enabled);
  const [isFreeTime, setIsFreeTime] = useState(point.isFreeTime);
  const [hours, setHours] = useState<number[]>([...point.hours]);
  const [weekdays, setWeekdays] = useState<number[]>(
    point.weekdays ? [...point.weekdays] : []
  );

  const toggleHour = (h: number) => {
    setHours((prev) =>
      prev.includes(h)
        ? prev.filter((item) => item !== h)
        : [...prev, h].sort((a, b) => a - b)
    );
  };

  const toggleWeekday = (d: number) => {
    setWeekdays((prev) =>
      prev.includes(d)
        ? prev.filter((item) => item !== d)
        : [...prev, d].sort((a, b) => a - b)
    );
  };

  // Switching to fixed time with no hours selected: suggest the 8/8h cycle
  const handleToggleFreeTime = () => {
    setIsFreeTime((prev) => {
      if (prev && hours.length === 0) {
        setHours([0, 8, 16]);
      }
      return !prev;
    });
  };

  const missingHours = !isFreeTime && hours.length === 0;

  const handleSave = () => {
    if (missingHours) return;
    onSave({
      ...point,
      enabled,
      isFreeTime,
      hours: isFreeTime ? [] : hours,
      weekdays:
        weekdays.length === 0 || weekdays.length === 7 ? undefined : weekdays,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="point-editor-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#11151E] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="point-editor-title"
              className="font-mono text-sm font-bold text-white truncate"
            >
              Editar {point.code} ({point.oldCode})
            </h2>
            <p className="text-xs text-slate-400 truncate">
              {point.area} · {point.material}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar editor"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto">
          {/* Status & Mode */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEnabled((v) => !v)}
              className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                enabled
                  ? 'border-violet-500 bg-violet-600/20 text-violet-100'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {enabled ? 'Ponto ativo' : 'Ponto desativado'}
            </button>

            <button
              type="button"
              onClick={handleToggleFreeTime}
              className={`min-h-[40px] px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                isFreeTime
                  ? 'border-violet-500 bg-violet-600/20 text-violet-100'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              {isFreeTime ? 'Horário livre' : 'Horário fixo'}
            </button>
          </div>

          {!isFreeTime && (
            <>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-300">
                    Horários programados (Bahia)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setHours([0, 4, 8, 12, 16, 20])}
                      className="text-[11px] text-violet-400 hover:text-violet-300 cursor-pointer"
                    >
                      4/4h
                    </button>
                    <button
                      type="button"
                      onClick={() => setHours([0, 8, 16])}
                      className="text-[11px] text-violet-400 hover:text-violet-300 cursor-pointer"
                    >
                      8/8h
                    </button>
                    <button
                      type="button"
                      onClick={() => setHours([])}
                      className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      Limpar
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {Array.from({ length: 24 }, (_, h) => {
                    const selected = hours.includes(h);
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => toggleHour(h)}
                        className={`min-h-[34px] rounded border font-mono text-xs tabular-nums transition-colors cursor-pointer ${
                          selected
                            ? 'bg-violet-600 border-violet-500 text-white font-semibold'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                        }`}
                      >
                        {formatShortHour(h)}
                      </button>
                    );
                  })}
                </div>
                {missingHours && (
                  <p
                    role="alert"
                    className="mt-2 rounded-md border border-amber-500/50 bg-amber-950/30 px-2.5 py-1.5 text-[11px] text-amber-200"
                  >
                    Marque pelo menos um horário. Um ponto de horário fixo sem
                    horas não aparece em nenhuma coleta.
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-300">
                    Dias da semana
                  </span>
                  <button
                    type="button"
                    onClick={() => setWeekdays([])}
                    className="text-[11px] text-violet-400 hover:text-violet-300 cursor-pointer"
                  >
                    Todos os dias
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAY_SHORT_PT.map((label, idx) => {
                    const active =
                      weekdays.length === 0 || weekdays.includes(idx);
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => {
                          if (weekdays.length === 0) {
                            setWeekdays([idx]);
                          } else {
                            toggleWeekday(idx);
                          }
                        }}
                        className={`min-h-[34px] rounded border text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-violet-600/25 border-violet-500 text-violet-100'
                            : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {weekdays.length === 0 || weekdays.length === 7
                    ? 'Ativo todos os dias da semana.'
                    : 'Ativo somente nos dias selecionados.'}
                </p>
              </div>
            </>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-end gap-2 bg-[#0E121A]">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 py-1.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={missingHours}
            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white cursor-pointer"
          >
            Salvar alterações
          </button>
        </div>
      </div>
    </div>
  );
}
