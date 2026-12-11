import { useState } from 'react';
import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import {
  AlertDurationMinutesOption,
  AlertSettings,
  PreAlertMinutesOption,
} from '../types/collection';

interface SettingsModalProps {
  settings: AlertSettings;
  editMode: boolean;
  onUpdateSettings: (partial: Partial<AlertSettings>) => void;
  onToggleEditMode: () => void;
  onRestoreDefaults: () => void;
  onClose: () => void;
}

const PRE_ALERT_OPTIONS: PreAlertMinutesOption[] = [5, 10, 15, 20];
const DURATION_OPTIONS: AlertDurationMinutesOption[] = [1, 2, 5, 10];

export function SettingsModal({
  settings,
  editMode,
  onUpdateSettings,
  onToggleEditMode,
  onRestoreDefaults,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#11151E] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <h2 id="settings-title" className="text-sm font-bold text-white">
            Configurações e Edição Rápida
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md border border-slate-800 text-slate-400 hover:text-white hover:border-slate-600 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-5 overflow-y-auto">
          {/* Pre-alert timing */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Pré-aviso antes da coleta
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {PRE_ALERT_OPTIONS.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onUpdateSettings({ preAlertMinutes: min })}
                  className={`min-h-[38px] rounded-md border font-mono text-xs font-semibold transition-colors cursor-pointer ${
                    settings.preAlertMinutes === min
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {min} min
                </button>
              ))}
            </div>
          </div>

          {/* Flash duration */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              Duração máxima do pisca-pisca violeta
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {DURATION_OPTIONS.map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onUpdateSettings({ alertDurationMinutes: min })}
                  className={`min-h-[38px] rounded-md border font-mono text-xs font-semibold transition-colors cursor-pointer ${
                    settings.alertDurationMinutes === min
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {min} min
                </button>
              ))}
            </div>
          </div>

          {/* Audio & Voice controls */}
          <div className="space-y-3 pt-1 border-t border-slate-800">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                {settings.muted ? (
                  <VolumeX className="w-4 h-4 text-slate-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-violet-400" />
                )}
                <span>Volume do alarme e voz</span>
              </div>
              <span className="font-mono text-xs text-slate-300 tabular-nums">
                {settings.muted ? 'Mudo' : `${Math.round(settings.volume * 100)}%`}
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(settings.volume * 100)}
              onChange={(e) =>
                onUpdateSettings({
                  volume: Number(e.target.value) / 100,
                  muted: Number(e.target.value) === 0,
                })
              }
              aria-label="Volume do alarme"
              className="w-full accent-violet-500 cursor-pointer"
            />

            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ voiceEnabled: !settings.voiceEnabled })
                }
                className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-800 bg-[#0D1119] flex items-center justify-between text-xs font-medium text-slate-200 hover:border-slate-700 cursor-pointer"
              >
                <span>Anúncio por voz (pt-BR)</span>
                <span
                  className={`font-mono font-semibold ${
                    settings.voiceEnabled ? 'text-violet-300' : 'text-slate-500'
                  }`}
                >
                  {settings.voiceEnabled ? 'Ligado' : 'Desligado'}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({
                    repeatBeepUntilConfirm: !settings.repeatBeepUntilConfirm,
                  })
                }
                className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-800 bg-[#0D1119] flex items-center justify-between text-xs font-medium text-slate-200 hover:border-slate-700 cursor-pointer"
              >
                <span>Repetir 3 bipes a cada 30s até confirmar</span>
                <span
                  className={`font-mono font-semibold ${
                    settings.repeatBeepUntilConfirm
                      ? 'text-violet-300'
                      : 'text-slate-500'
                  }`}
                >
                  {settings.repeatBeepUntilConfirm ? 'Ligado' : 'Desligado'}
                </span>
              </button>
            </div>
          </div>

          {/* Schedule Editing & Restore */}
          <div className="space-y-2.5 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                onToggleEditMode();
                onClose();
              }}
              className={`w-full min-h-[42px] px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                editMode
                  ? 'border-violet-500 bg-violet-600/20 text-violet-100'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-violet-400'
              }`}
            >
              <span>Modo de edição rápida dos pontos</span>
              <span className="font-mono">
                {editMode ? 'Ativo' : 'Ativar'}
              </span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-800 bg-[#0D1119] hover:border-rose-500/60 text-xs font-medium text-slate-300 hover:text-rose-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar padrão da grade URA
              </button>
            ) : (
              <div className="rounded-lg border border-rose-500/50 bg-rose-950/30 p-3 space-y-2">
                <p className="text-xs text-rose-100">
                  Restaurar todos os pontos, horários e configurações ao padrão
                  inicial?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreDefaults();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="flex-1 min-h-[36px] rounded bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Confirmar restauração
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[36px] rounded border border-slate-700 bg-slate-900 text-xs font-medium text-slate-300 cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
