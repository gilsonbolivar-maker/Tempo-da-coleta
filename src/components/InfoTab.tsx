import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AREA_LIST } from '../data/defaultSchedule';
import { AREA_OBSERVATIONS, POINT_REFERENCE } from '../data/infoReference';
import { AreaId, CollectionPoint } from '../types/collection';
import { formatWeekdaysLabel, isAreaSelected } from '../utils/time';

interface InfoTabProps {
  points: CollectionPoint[];
  selectedAreas: AreaId[];
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function scheduleLabel(p: CollectionPoint): string {
  if (p.isFreeTime) return 'Horário livre' + (p.note ? ' — ' + p.note : '');
  if (p.times.length === 0) return 'Horário fixo sem horários definidos';
  let label = p.times.join(', ');
  if (p.weekdays && p.weekdays.length > 0 && p.weekdays.length < 7) {
    label += ' · ' + formatWeekdaysLabel(p.weekdays);
  }
  return label;
}

export function InfoTab({ points, selectedAreas }: InfoTabProps) {
  const [query, setQuery] = useState('');
  const q = norm(query.trim());
  const matches = (text: string) => q === '' || norm(text).includes(q);

  const areas = useMemo(() => {
    const present = new Set(points.map((p) => p.area));
    const custom = Array.from(present).filter((a) => !AREA_LIST.includes(a)).sort();
    return [...AREA_LIST, ...custom].filter((a) => isAreaSelected(a, selectedAreas));
  }, [points, selectedAreas]);

  const groups = areas
    .map((area) => {
      const items = points
        .filter((p) => p.area === area)
        .filter((p) => {
          const ref = POINT_REFERENCE[p.id] ?? {};
          return matches(
            [p.code, p.oldCode, p.material, p.area, ref.detail ?? '', ref.ioNote ?? '', p.note ?? '', scheduleLabel(p)].join(' ')
          );
        });
      return { area, items };
    })
    .filter((g) => g.items.length > 0);

  const observations = AREA_OBSERVATIONS.filter((obs) => {
    const areaOk =
      obs.area === 'Demais pontos'
        ? selectedAreas.length === 0
        : isAreaSelected(obs.area, selectedAreas);
    if (!areaOk) return false;
    return matches(obs.area + ' ' + obs.lines.join(' '));
  });

  const totalShown = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-200">Informações da Grade de Coleta</h2>
        <span className="font-mono text-xs text-slate-400 tabular-nums">
          {totalShown} {totalShown === 1 ? 'ponto' : 'pontos'}
        </span>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar ponto, Pto, material ou local..."
          aria-label="Buscar na grade de coleta"
          className="w-full min-h-[40px] rounded-lg border border-slate-800 bg-[#11151E] pl-8 pr-9 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Limpar busca"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {groups.length === 0 && observations.length === 0 && (
        <div className="rounded-xl border border-slate-800 bg-[#11151E] p-4 text-sm text-slate-400">
          Nenhum ponto encontrado para esta busca ou filtro.
        </div>
      )}

      {groups.map((group) => (
        <section key={group.area} className="rounded-xl border border-slate-800 bg-[#11151E] overflow-hidden">
          <div className="px-3.5 py-2 border-b border-slate-800/80 bg-[#0E121A] flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold text-violet-300">{group.area}</h3>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {group.items.length} {group.items.length === 1 ? 'ponto' : 'pontos'}
            </span>
          </div>
          <div className="divide-y divide-slate-800/70">
            {group.items.map((p) => {
              const ref = POINT_REFERENCE[p.id] ?? {};
              return (
                <div key={p.id} className={'px-3.5 py-2.5 ' + (!p.enabled ? 'opacity-60' : '')}>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-mono text-sm font-bold text-slate-100 tabular-nums">{p.code}</span>
                    {p.oldCode && <span className="font-mono text-xs text-slate-400">{p.oldCode}</span>}
                    <span
                      className={
                        'ml-auto text-[10px] font-semibold rounded px-1.5 py-0.5 border ' +
                        (p.enabled
                          ? 'border-emerald-500/40 text-emerald-300 bg-emerald-600/10'
                          : 'border-slate-700 text-slate-400 bg-slate-900')
                      }
                    >
                      {p.enabled ? 'Ativo' : 'Desativado'}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-200 leading-snug break-words">
                    {ref.detail ?? p.material}
                  </p>
                  {ref.detail && p.material && ref.detail !== p.material && (
                    <p className="mt-0.5 text-[11px] text-slate-500">No relógio: {p.material}</p>
                  )}
                  <p className="mt-1 text-xs text-slate-300">
                    <span className="text-slate-500">Horários: </span>
                    <span className="font-mono tabular-nums">{scheduleLabel(p)}</span>
                  </p>
                  {ref.ioNote && (
                    <p className="mt-1 text-[11px] text-amber-200/80 leading-snug">
                      <span className="font-semibold">Nota da IO: </span>
                      {ref.ioNote}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {observations.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-xs font-semibold text-slate-300 pt-1">
            Observações operacionais e pontos extras das IOs
          </h3>
          {observations.map((obs) => (
            <div key={obs.area} className="rounded-xl border border-slate-800 bg-[#11151E] overflow-hidden">
              <div className="px-3.5 py-2 border-b border-slate-800/80 bg-[#0E121A]">
                <h4 className="font-mono text-xs font-bold text-violet-300">{obs.area}</h4>
              </div>
              <ul className="px-3.5 py-2 space-y-1 text-xs text-slate-300 leading-snug list-disc list-inside">
                {obs.lines.map((line, i) => (
                  <li key={i} className={line.endsWith(':') ? 'list-none font-medium text-slate-200' : ''}>
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
