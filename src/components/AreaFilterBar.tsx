import { AREA_LIST } from '../data/defaultSchedule';
import { AreaId } from '../types/collection';

interface AreaFilterBarProps {
  selectedAreas: AreaId[];
  onSelectAll: () => void;
  onToggleArea: (area: AreaId) => void;
}

export function AreaFilterBar({
  selectedAreas,
  onSelectAll,
  onToggleArea,
}: AreaFilterBarProps) {
  const isAll = selectedAreas.length === 0;

  return (
    <div
      className="flex flex-wrap items-center gap-1.5"
      role="group"
      aria-label="Filtrar por área da URA"
    >
      <button
        type="button"
        onClick={onSelectAll}
        aria-pressed={isAll}
        className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
          isAll
            ? 'bg-violet-600 border-violet-500 text-white'
            : 'bg-[#121722] border-slate-800 text-slate-300 hover:border-slate-600 hover:text-white'
        }`}
      >
        Todas
      </button>

      {AREA_LIST.map((area) => {
        const active = selectedAreas.includes(area);
        return (
          <button
            key={area}
            type="button"
            onClick={() => onToggleArea(area)}
            aria-pressed={active}
            className={`min-h-[34px] px-2.5 py-1 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
              active
                ? 'bg-violet-600/25 border-violet-400 text-violet-100'
                : 'bg-[#121722] border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
            }`}
          >
            {area}
          </button>
        );
      })}
    </div>
  );
}
