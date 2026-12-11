import { AreaId } from '../types/collection';

let sharedAudioCtx: AudioContext | null = null;
let speechTimeoutId: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {
      // Ignored if called prior to user interaction
    });
  }
  return sharedAudioCtx;
}

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function scheduleTone(
  ctx: AudioContext,
  startTime: number,
  duration: number,
  frequency: number,
  peakGain: number,
  type: OscillatorType = 'sine'
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.001, peakGain),
    startTime + 0.015
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/** 1 gentle beep for Pre-Alert ("Coleta chegando") */
export function playPreAlertBeep(volume: number, muted: boolean): void {
  if (muted || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;
  const gain = Math.min(0.45, Math.max(0.02, volume * 0.35));
  scheduleTone(ctx, now, 0.42, 659.25, gain, 'sine');
}

/** 3 firm industrial beeps for Collection Moment ("HORA DA COLETA") */
export function playCollectionBeeps(volume: number, muted: boolean): void {
  if (muted || volume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.02;
  const gain = Math.min(0.65, Math.max(0.05, volume * 0.55));
  const spacing = 0.28;

  for (let i = 0; i < 3; i++) {
    const start = now + i * spacing;
    scheduleTone(ctx, start, 0.19, 880, gain, 'triangle');
    scheduleTone(ctx, start, 0.19, 1318.5, gain * 0.25, 'sine');
  }
}

function formatAreasSpeech(areas: AreaId[]): string {
  const spoken = areas.map((a) =>
    a === 'AA-410/420' ? 'AA-410 e AA-420' : a
  );
  if (spoken.length === 0) return 'nenhuma área selecionada';
  if (spoken.length === 1) return spoken[0];
  if (spoken.length === 2) return `${spoken[0]} e ${spoken[1]}`;
  return `${spoken.slice(0, -1).join(', ')} e ${spoken[spoken.length - 1]}`;
}

function formatTimeSpeech(time: string): string {
  const [hStr, mStr] = time.split(':');
  const hour = Number(hStr);
  const minute = Number(mStr ?? '0');
  let base: string;
  if (hour === 0) base = minute > 0 ? 'das 0 horas' : 'da meia-noite';
  else if (hour === 1) base = 'da 1 hora';
  else base = `das ${hour} horas`;
  if (minute > 0) {
    if (hour === 0) base = 'da meia-noite';
    return `${base} e ${minute} ${minute === 1 ? 'minuto' : 'minutos'}`;
  }
  return base;
}

export function stopSpeech(): void {
  if (speechTimeoutId !== null) {
    window.clearTimeout(speechTimeoutId);
    speechTimeoutId = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis errors
    }
  }
}

/** Speaks Portuguese announcement via Web Speech API */
export function announceCollection(
  hour: string,
  areas: AreaId[],
  volume: number,
  muted: boolean,
  voiceEnabled: boolean,
  delayMs = 950
): void {
  if (muted || !voiceEnabled || volume <= 0 || areas.length === 0) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  stopSpeech();

  const text = `Atenção, hora da coleta ${formatTimeSpeech(hour)}: ${formatAreasSpeech(areas)}.`;

  const speak = () => {
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      utterance.rate = 1.02;
      utterance.pitch = 1.0;
      utterance.volume = Math.min(1, Math.max(0.05, volume));

      const voices = window.speechSynthesis.getVoices();
      const ptBrVoice =
        voices.find((v) => v.lang.toLowerCase() === 'pt-br') ||
        voices.find((v) => v.lang.toLowerCase().startsWith('pt'));
      if (ptBrVoice) {
        utterance.voice = ptBrVoice;
      }

      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignore browser speech blocks
    }
  };

  if (delayMs > 0) {
    speechTimeoutId = window.setTimeout(speak, delayMs);
  } else {
    speak();
  }
}
