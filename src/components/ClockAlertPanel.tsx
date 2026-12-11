import { AlertTriangle, BellRing, CheckCircle2, Clock } from 'lucide-react';
import {
  ActiveAlertState,
  BahiaTimeParts,
  NextCollectionInfo,
} from '../types/collection';
import { formatCountdown, formatTimeLabel } from '../utils/time';

interface ClockAlertPanelProps {
  time: BahiaTimeParts;
  nextCollection: NextCollectionInfo | null;
  activeAlert: ActiveAlertState | null;
  preAlertMinutes: number;
  nowMs: number;
  onConfirmCollection: () => void;
  onAdvanceSimulationToCollect: () => void;
  onCancelSimulation: () => void;
}

export function ClockAlertPanel({
  time,
  nextCollection,
  activeAlert,
  preAlertMinutes,
  nowMs,
  onConfirmCollection,
  onAdvanceSimulationToCollect,
  onCancelSimulation,
}: ClockAlertPanelProps) {
  const isCollecting = activeAlert?.phase === 'collecting';
  const isPreAlert = activeAlert?.phase === 'pre-alert';

  const autoExpireSeconds =
    isCollecting && activeAlert
      ? Math.max(0, Math.ceil((activeAlert.expiresAtMs - nowMs) / 1000))
      : 0;

  const isNextDay = (nextCollection?.daysAhead ?? 0) > 0;

  return (
    <section
      aria-live="polite"
      className={`rounded-xl border p-4 sm:p-5 transition-colors ${
        isCollecting
          ? 'animate-ura-flash-card border-violet-300'
          : isPreAlert
            ? 'animate-ura-prealert border-violet-500'
            : 'border-slate-800 bg-[#11151E]'
      }`}
    >
      {/* Timezone & Date metadata line */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-400">
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>{time.weekdayName}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{time.formattedDate}</span>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          America/Bahia (UTC-3)
        </span>
      </div>

      {/* Main Digital Clock */}
      <div className="mt-2.5 sm:mt-3">
        <div
          className={`font-mono font-extrabold tracking-tight tabular-nums leading-none select-none ${
            isCollecting ? 'text-white' : 'text-slate-50'
          }`}
          style={{ fontSize: 'clamp(2.45rem, 8vw, 4.5rem)' }}
        >
          {time.formattedTime}
        </div>
      </div>

      {/* State Banner / Countdown */}
      {isCollecting && activeAlert ? (
        <div className="mt-4 pt-4 border-t border-violet-300/30 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-6 h-6 text-violet-200 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-lg sm:text-2xl font-bold tracking-tight text-white leading-tight">
                HORA DA COLETA — {formatTimeLabel(activeAlert.targetTime)}
              </div>
              <div className="mt-1 text-sm text-violet-100 font-medium">
                Áreas:{' '}
                <span className="font-mono font-semibold">
                  {activeAlert.areas.join(' · ')}
                </span>
                {activeAlert.isSimulation && (
                  <span className="ml-2 text-xs text-violet-200/90">
                    (Simulação de teste)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <button
              type="button"
              onClick={onConfirmCollection}
              className="min-h-[48px] px-5 py-2.5 rounded-lg bg-white text-violet-950 hover:bg-violet-100 font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              Confirmar coleta
            </button>

            <span className="text-xs font-mono tabular-nums text-violet-100/90">
              Alerta encerra automaticamente em{' '}
              {formatCountdown(autoExpireSeconds)}
            </span>
          </div>
        </div>
      ) : isPreAlert && activeAlert ? (
        <div className="mt-4 pt-4 border-t border-violet-500/30 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 text-violet-200">
              <BellRing className="w-5 h-5 text-violet-300 shrink-0" />
              <span className="text-sm sm:text-base font-bold tracking-tight">
                Coleta chegando
              </span>
            </div>
            <span className="text-xs font-mono text-violet-300">
              Pré-aviso ({preAlertMinutes} min)
            </span>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-sm text-slate-200">
              Coleta das{' '}
              <strong className="font-mono text-white">
                {formatTimeLabel(activeAlert.targetTime)}
              </strong>{' '}
              em
            </span>
            <span className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-violet-200">
              {activeAlert.isSimulation
                ? formatCountdown(
                    Math.max(
                      0,
                      Math.ceil((activeAlert.startedAtMs + 3500 - nowMs) / 1000)
                    )
                  )
                : formatCountdown(nextCollection?.remainingSeconds ?? 0)}
            </span>
          </div>

          <div className="text-xs sm:text-sm text-violet-200/90">
            Áreas que vão entrar:{' '}
            <span className="font-mono font-semibold text-white">
              {activeAlert.areas.join(' · ')}
            </span>
          </div>

          {activeAlert.isSimulation && (
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onAdvanceSimulationToCollect}
                className="min-h-[36px] px-3 py-1.5 rounded-md bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Disparar Hora da Coleta agora
              </button>
              <button
                type="button"
                onClick={onCancelSimulation}
                className="min-h-[36px] px-3 py-1.5 rounded-md border border-slate-700 bg-slate-900/80 hover:border-slate-500 text-slate-300 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Cancelar teste
              </button>
            </div>
          )}
        </div>
      ) : nextCollection ? (
        <div className="mt-4 pt-4 border-t border-slate-800/90 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-slate-300">
              Próxima coleta em
            </span>
            <span className="text-xs font-mono text-slate-400">
              {isNextDay ? 'Amanhã / próximo dia · ' : 'Hoje · '}
              {formatTimeLabel(nextCollection.targetTime)}
            </span>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-violet-400">
              {formatCountdown(nextCollection.remainingSeconds)}
            </div>
            <div className="text-xs font-mono text-slate-300">
              {nextCollection.areas.join(' · ')}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 pt-4 border-t border-slate-800/90 text-sm text-slate-400">
          Nenhuma coleta programada ativa para o filtro selecionado.
        </div>
      )}
    </section>
  );
}
