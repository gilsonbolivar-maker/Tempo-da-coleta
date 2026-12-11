import { Check } from 'lucide-react';

interface DoneToggleProps {
  doneAt?: string;
  onToggle: () => void;
  label: string;
  disabled?: boolean;
}

/** Checkbox-style button to mark a collection as done (click again to undo). */
export function DoneToggle({ doneAt, onToggle, label, disabled }: DoneToggleProps) {
  const done = doneAt !== undefined;
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={done}
      aria-label={done ? 'Desmarcar coleta de ' + label : 'Marcar coleta de ' + label + ' como realizada'}
      title={done ? 'Realizada às ' + doneAt + ' — toque para desmarcar' : 'Marcar como realizada'}
      className={
        'min-h-[32px] px-2 rounded-md border text-[11px] font-semibold font-mono tabular-nums flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ' +
        (done
          ? 'border-emerald-500/60 bg-emerald-600/20 text-emerald-200 hover:bg-emerald-600/30'
          : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-emerald-500/60 hover:text-emerald-200')
      }
    >
      <span
        aria-hidden="true"
        className={
          'w-3.5 h-3.5 rounded-[4px] border flex items-center justify-center ' +
          (done ? 'border-emerald-400 bg-emerald-500 text-emerald-950' : 'border-slate-500')
        }
      >
        {done && <Check className="w-3 h-3" strokeWidth={3} />}
      </span>
      <span>{done ? '✓ ' + doneAt : 'Realizada'}</span>
    </button>
  );
}

interface SlotDoneActionsProps {
  done: number;
  total: number;
  onMarkAll: () => void;
  onUnmarkAll: () => void;
}

/** Counter "3/10 realizadas" + "Marcar todas" / "Desmarcar" for one time slot. */
export function SlotDoneActions({ done, total, onMarkAll, onUnmarkAll }: SlotDoneActionsProps) {
  if (total === 0) return null;
  const allDone = done === total;
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <span
        className={
          'font-mono text-[11px] tabular-nums whitespace-nowrap ' +
          (allDone ? 'text-emerald-300' : 'text-slate-400')
        }
      >
        {done}/{total} realizadas
      </span>
      {allDone ? (
        <button
          type="button"
          onClick={onUnmarkAll}
          className="min-h-[28px] px-2 rounded border border-slate-700 bg-slate-900 text-[11px] font-medium text-slate-300 hover:border-slate-500 cursor-pointer whitespace-nowrap"
        >
          Desmarcar
        </button>
      ) : (
        <button
          type="button"
          onClick={onMarkAll}
          className="min-h-[28px] px-2 rounded border border-emerald-500/50 bg-emerald-600/15 text-[11px] font-medium text-emerald-200 hover:bg-emerald-600/25 cursor-pointer whitespace-nowrap"
        >
          Marcar todas
        </button>
      )}
      {!allDone && done > 0 && (
        <button
          type="button"
          onClick={onUnmarkAll}
          className="min-h-[28px] px-2 rounded border border-slate-700 bg-slate-900 text-[11px] font-medium text-slate-300 hover:border-slate-500 cursor-pointer whitespace-nowrap"
        >
          Desmarcar
        </button>
      )}
    </div>
  );
}
