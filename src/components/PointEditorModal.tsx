import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { AREA_LIST } from '../data/defaultSchedule';
import { AreaId, CollectionPoint } from '../types/collection';
import { WEEKDAY_SHORT_PT, hourToTime, sortTimes } from '../utils/time';
import { normalizeTimeString } from '../utils/schedule';

interface PointEditorModalProps {
  point: CollectionPoint;
  /** true when creating a new point */
  isNew?: boolean;
  /** Areas available in the area selector */
  areas: AreaId[];
  onSave: (updated: CollectionPoint) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

const CUSTOM_AREA = '__custom__';

export function PointEditorModal({
  point,
  isNew = false,
  areas,
  onSave,
  onDelete,
  onClose,
}: PointEditorModalProps) {
  const [code, setCode] = useState(point.code);
  const [oldCode, setOldCode] = useState(point.oldCode);
  const [material, setMaterial] = useState(point.material);
  const knownAreas = Array.from(new Set([...AREA_LIST, ...areas]));
  const [areaChoice, setAreaChoice] = useState<string>(
    knownAreas.includes(point.area) ? point.area : CUSTOM_AREA
  );
  const [customArea, setCustomArea] = useState(
    knownAreas.includes(point.area) ? '' : point.area
  );
  const [enabled, setEnabled] = useState(point.enabled);
  const [isFreeTime, setIsFreeTime] = useState(point.isFreeTime);
  const [times, setTimes] = useState<string[]>([...point.times]);
  const [newTime, setNewTime] = useState('');
  const [timeError, setTimeError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [weekdays, setWeekdays] = useState<number[]>(
    point.weekdays ? [...point.weekdays] : []
  );

  const area: AreaId = areaChoice === CUSTOM_AREA ? customArea.trim() : areaChoice;

  const toggleHour = (h: number) => {
    const t = hourToTime(h);
    setTimes((prev) =>
      prev.includes(t) ? prev.filter((item) => item !== t) : sortTimes([...prev, t])
    );
  };

  const addTime = () => {
    const t = normalizeTimeString(newTime);
    if (!t) {
      setTimeError('Informe um horário válido (HH:MM).');
      return;
    }
    if (times.includes(t)) {
      setTimeError(t + ' já está na lista.');
      return;
    }
    setTimes((prev) => sortTimes([...prev, t]));
    setNewTime('');
    setTimeError(null);
  };

  const removeTime = (t: string) => {
    setTimes((prev) => prev.filter((item) => item !== t));
  };

  const toggleWeekday = (d: number) => {
    setWeekdays((prev) =>
      prev.includes(d)
        ? prev.filter((item) => item !== d)
        : [...prev, d].sort((a, b) => a - b)
    );
  };

  // Switching to fixed time with no times selected: suggest the 8/8h cycle
  const handleToggleFreeTime = () => {
    setIsFreeTime((prev) => {
      if (prev && times.length === 0) {
        setTimes(['00:00', '08:00', '16:00']);
      }
      return !prev;
    });
  };

  const missingHours = !isFreeTime && times.length === 0;
  const missingCode = code.trim().length === 0;
  const missingArea = area.length === 0;
  const canSave = !missingHours && !missingCode && !missingArea;

  const handleSave = () => {
    if (!canSave) return;
    onSave({
      ...point,
      code: code.trim(),
      oldCode: oldCode.trim(),
      material: material.trim(),
      area,
      enabled,
      isFreeTime,
      times: isFreeTime ? [] : sortTimes(times),
      weekdays:
        weekdays.length === 0 || weekdays.length === 7 ? undefined : weekdays,
    });
  };

  const inputCls =
    'w-full min-h-[38px] rounded-md border border-slate-700 bg-[#0B0E14] px-2.5 py-1.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-violet-400 focus:outline-none';
  const labelCls = 'block text-xs font-medium text-slate-300 mb-1';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="point-editor-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#11151E] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="point-editor-title"
              className="font-mono text-sm font-bold text-white truncate"
            >
              {isNew ? 'Novo ponto / coleta' : 'Editar ' + point.code + (point.oldCode ? ' (' + point.oldCode + ')' : '')}
            </h2>
            {!isNew && (
              <p className="text-xs text-slate-400 truncate">
                {point.area} · {point.material}
              </p>
            )}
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
          {/* Identification */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls} htmlFor="pe-code">Código / nome</label>
              <input
                id="pe-code"
                className={inputCls}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ex.: AP-1699"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="pe-old">Código antigo (opcional)</label>
              <input
                id="pe-old"
                className={inputCls}
                value={oldCode}
                onChange={(e) => setOldCode(e.target.value)}
                placeholder="Ex.: Pto-19B"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="pe-area">Área</label>
              <select
                id="pe-area"
                className={inputCls}
                value={areaChoice}
                onChange={(e) => setAreaChoice(e.target.value)}
              >
                {knownAreas.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
                <option value={CUSTOM_AREA}>Outra área…</option>
              </select>
            </div>
            <div>
              {areaChoice === CUSTOM_AREA ? (
                <>
                  <label className={labelCls} htmlFor="pe-custom-area">Nome da área</label>
                  <input
                    id="pe-custom-area"
                    className={inputCls}
                    value={customArea}
                    onChange={(e) => setCustomArea(e.target.value)}
                    placeholder="Ex.: AA-630"
                  />
                </>
              ) : (
                <>
                  <label className={labelCls} htmlFor="pe-material">Material / local</label>
                  <input
                    id="pe-material"
                    className={inputCls}
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    placeholder="Ex.: Licor filtrado"
                  />
                </>
              )}
            </div>
            {areaChoice === CUSTOM_AREA && (
              <div className="col-span-2">
                <label className={labelCls} htmlFor="pe-material2">Material / local</label>
                <input
                  id="pe-material2"
                  className={inputCls}
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  placeholder="Ex.: Licor filtrado"
                />
              </div>
            )}
          </div>

          {/* Status & Mode */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEnabled((v) => !v)}
              className={
                'min-h-[40px] px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ' +
                (enabled
                  ? 'border-violet-500 bg-violet-600/20 text-violet-100'
                  : 'border-slate-700 bg-slate-900 text-slate-400')
              }
            >
              {enabled ? 'Ponto ativo' : 'Ponto desativado'}
            </button>

            <button
              type="button"
              onClick={handleToggleFreeTime}
              className={
                'min-h-[40px] px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ' +
                (isFreeTime
                  ? 'border-violet-500 bg-violet-600/20 text-violet-100'
                  : 'border-slate-700 bg-slate-900 text-slate-300')
              }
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
                  <button
                    type="button"
                    onClick={() => setTimes([])}
                    className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    Limpar todos
                  </button>
                </div>

                {/* Chips with delete */}
                {times.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 mb-2.5" aria-label="Horários do ponto">
                    {times.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 rounded-full border border-violet-500/60 bg-violet-600/20 pl-2.5 pr-1 py-0.5 font-mono text-xs text-violet-100 tabular-nums"
                      >
                        {t}
                        <button
                          type="button"
                          onClick={() => removeTime(t)}
                          aria-label={'Excluir horário ' + t}
                          title={'Excluir horário ' + t}
                          className="w-5 h-5 rounded-full flex items-center justify-center text-violet-200 hover:bg-rose-600/60 hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mb-2.5 text-[11px] text-slate-500">Nenhum horário.</p>
                )}

                {/* Add custom time */}
                <div className="flex items-center gap-1.5 mb-1">
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => {
                      setNewTime(e.target.value);
                      setTimeError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTime();
                      }
                    }}
                    aria-label="Novo horário"
                    className="min-h-[38px] flex-1 min-w-0 rounded-md border border-slate-700 bg-[#0B0E14] px-2.5 py-1.5 font-mono text-sm text-slate-100 focus:border-violet-400 focus:outline-none [color-scheme:dark]"
                  />
                  <button
                    type="button"
                    onClick={addTime}
                    className="min-h-[38px] px-3 rounded-md border border-violet-500/60 bg-violet-600/25 text-xs font-semibold text-violet-100 hover:bg-violet-600/40 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Adicionar horário
                  </button>
                </div>
                {timeError && (
                  <p role="alert" className="mb-1 text-[11px] text-rose-300">{timeError}</p>
                )}

                <div className="mt-2.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-slate-400">Atalho: horas cheias</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setTimes(['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'])}
                        className="text-[11px] text-violet-400 hover:text-violet-300 cursor-pointer"
                      >
                        4/4h
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimes(['00:00', '08:00', '16:00'])}
                        className="text-[11px] text-violet-400 hover:text-violet-300 cursor-pointer"
                      >
                        8/8h
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {Array.from({ length: 24 }, (_, h) => {
                      const selected = times.includes(hourToTime(h));
                      return (
                        <button
                          key={h}
                          type="button"
                          onClick={() => toggleHour(h)}
                          aria-pressed={selected}
                          className={
                            'min-h-[32px] rounded border font-mono text-xs tabular-nums transition-colors cursor-pointer ' +
                            (selected
                              ? 'bg-violet-600 border-violet-500 text-white font-semibold'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200')
                          }
                        >
                          {hourToTime(h)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {missingHours && (
                  <p
                    role="alert"
                    className="mt-2 rounded-md border border-amber-500/50 bg-amber-950/30 px-2.5 py-1.5 text-[11px] text-amber-200"
                  >
                    Marque pelo menos um horário. Um ponto de horário fixo sem
                    horários não aparece em nenhuma coleta.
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
                        className={
                          'min-h-[34px] rounded border text-[11px] font-medium transition-colors cursor-pointer ' +
                          (active
                            ? 'bg-violet-600/25 border-violet-500 text-violet-100'
                            : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300')
                        }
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

          {/* Delete point */}
          {!isNew && onDelete && (
            <div className="pt-2 border-t border-slate-800">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="w-full min-h-[38px] px-3 rounded-lg border border-slate-800 bg-[#0D1119] hover:border-rose-500/60 text-xs font-medium text-slate-300 hover:text-rose-200 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir ponto
                </button>
              ) : (
                <div className="rounded-lg border border-rose-500/50 bg-rose-950/30 p-3 space-y-2">
                  <p className="text-xs text-rose-100">
                    Excluir {point.code} da grade? “Restaurar padrão” traz de volta os pontos originais.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onDelete(point.id)}
                      className="flex-1 min-h-[36px] rounded bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
                    >
                      Confirmar exclusão
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="flex-1 min-h-[36px] rounded border border-slate-700 bg-slate-900 text-xs font-medium text-slate-300 cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}
            </div>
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
            disabled={!canSave}
            className="min-h-[38px] px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-white cursor-pointer"
          >
            {isNew ? 'Adicionar ponto' : 'Salvar alterações'}
          </button>
        </div>
      </div>
    </div>
  );
}
