import { LanguageCode, LearningItem } from '../types/curriculum';

class AudioPlaybackService {
  private audioCtx: AudioContext | null = null;
  private activeHtmlAudio: HTMLAudioElement | null = null;
  private soundEnabled = true;

  setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
    if (!enabled) {
      this.stopAll();
    }
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        this.audioCtx = new Ctx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  stopAll(): void {
    if (this.activeHtmlAudio) {
      this.activeHtmlAudio.pause();
      this.activeHtmlAudio.currentTime = 0;
      this.activeHtmlAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Plays a learning item's pronunciation:
   * 1. Custom uploaded offline audio clip (Data URL stored in IndexedDB)
   * 2. Static asset path if reachable
   * 3. Browser Web Speech API (en-US / ur-PK)
   */
  async playLearningItem(item: LearningItem): Promise<void> {
    if (!this.soundEnabled) return;
    this.stopAll();

    if (item.customAudioDataUrl) {
      const played = await this.playAudioUrl(item.customAudioDataUrl);
      if (played) return;
    }

    if (item.audioAssetPath && (item.audioAssetPath.startsWith('http') || item.audioAssetPath.startsWith('data:'))) {
      const played = await this.playAudioUrl(item.audioAssetPath);
      if (played) return;
    }

    this.speakText(item.phonicsPrompt || item.label, item.language);
  }

  /**
   * Speaks a friendly bilingual tracing prompt when a child opens a letter, word, or number.
   * Cancels any prior speech immediately so rapid navigation never overlaps.
   */
  async playTracingPrompt(item: LearningItem, linkedWord?: LearningItem): Promise<void> {
    if (!this.soundEnabled) return;
    this.stopAll();

    if (item.customAudioDataUrl) {
      const played = await this.playAudioUrl(item.customAudioDataUrl);
      if (played) return;
    }

    if (item.language === 'ur') {
      const wordText = linkedWord?.symbol || item.label;
      if (item.moduleType === 'alphabet') {
        const prompt = wordText
          ? `آؤ حرف ${item.symbol} لکھیں۔ ${item.symbol} سے ${wordText}`
          : `آؤ حرف ${item.symbol} لکھیں`;
        this.speakText(prompt, 'ur');
      } else if (item.moduleType === 'counting') {
        this.speakText(`آؤ گنتی ${item.label || item.symbol} لکھیں`, 'ur');
      } else {
        this.speakText(`آؤ لفظ ${item.symbol} لکھیں`, 'ur');
      }
      return;
    }

    if (item.moduleType === 'alphabet') {
      const wordText = linkedWord?.label || item.label;
      const prompt = wordText
        ? `Can you trace the letter ${item.symbol}? ${item.symbol} is for ${wordText}.`
        : `Can you trace the letter ${item.symbol}?`;
      this.speakText(prompt, 'en');
    } else if (item.moduleType === 'counting') {
      this.speakText(`Can you trace the number ${item.label || item.symbol}?`, 'en');
    } else {
      this.speakText(`Can you trace the word ${item.label || item.symbol}?`, 'en');
    }
  }

  private playAudioUrl(url: string): Promise<boolean> {
    return new Promise((resolve) => {
      try {
        const audio = new Audio(url);
        this.activeHtmlAudio = audio;
        audio.onended = () => resolve(true);
        audio.onerror = () => resolve(false);
        const promise = audio.play();
        if (promise) {
          promise.then(() => resolve(true)).catch(() => resolve(false));
        } else {
          resolve(true);
        }
      } catch {
        resolve(false);
      }
    });
  }

  speakText(text: string, language: LanguageCode): void {
    if (!this.soundEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const targetPrefix = language === 'ur' ? 'ur' : 'en';
      const preferredVoice =
        voices.find((v) => v.lang.toLowerCase().startsWith(language === 'ur' ? 'ur-pk' : 'en-us')) ||
        voices.find((v) => v.lang.toLowerCase().startsWith(targetPrefix));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }
      utterance.lang = language === 'ur' ? 'ur-PK' : 'en-US';
      utterance.rate = language === 'ur' ? 0.82 : 0.86;
      utterance.pitch = 1.05;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Fallback gracefully if speech synthesis is blocked
    }
  }

  /**
   * Warm wooden marimba tap tone for tactile Montessori feedback.
   */
  playWoodTap(pitchStep = 0): void {
    if (!this.soundEnabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const pentatonic = [329.63, 369.99, 440.0, 493.88, 554.37, 659.25, 739.99, 880.0];
    const freq = pentatonic[Math.abs(pitchStep) % pentatonic.length];
    this.playMarimbaNote(ctx, freq, ctx.currentTime, 0.16, 0.14);
  }

  playPuckTick(progressRatio: number): void {
    if (!this.soundEnabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const pentatonic = [392.0, 440.0, 493.88, 587.33, 659.25, 783.99];
    const idx = Math.min(pentatonic.length - 1, Math.max(0, Math.floor(progressRatio * pentatonic.length)));
    this.playMarimbaNote(ctx, pentatonic[idx], ctx.currentTime, 0.09, 0.055);
  }

  playDotPop(): void {
    if (!this.soundEnabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playMarimbaNote(ctx, 587.33, now, 0.14, 0.14);
    this.playMarimbaNote(ctx, 880.0, now + 0.055, 0.18, 0.12);
  }

  playStrokeSuccess(strokeIndex = 0): void {
    if (!this.soundEnabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const baseNotes = [440, 493.88, 554.37, 659.25, 739.99];
    const freq = baseNotes[strokeIndex % baseNotes.length];
    const now = ctx.currentTime;
    this.playMarimbaNote(ctx, freq, now, 0.22, 0.16);
    this.playMarimbaNote(ctx, freq * 1.25, now + 0.08, 0.24, 0.12);
  }

  playCelebration(): void {
    if (!this.soundEnabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    notes.forEach((freq, idx) => {
      this.playMarimbaNote(ctx, freq, now + idx * 0.09, 0.34, 0.14);
    });
  }

  playGentleNudge(): void {
    if (!this.soundEnabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playMarimbaNote(ctx, 261.63, now, 0.16, 0.09);
  }

  /**
   * Procedural Montessori sound cues matched to interactive SVG object categories.
   */
  playVisualEffectCue(visualKey: string): void {
    if (!this.soundEnabled) return;
    const ctx = this.getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (visualKey) {
      case 'sun':
      case 'star':
      case 'moon':
      case 'rainbow': {
        const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
        notes.forEach((freq, idx) => {
          this.playMarimbaNote(ctx, freq, now + idx * 0.06, 0.28, 0.09);
        });
        break;
      }
      case 'fish':
      case 'whale':
      case 'pond':
      case 'boat':
      case 'duck':
      case 'soap': {
        [0, 0.11, 0.22].forEach((offset, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const start = now + offset;
          osc.type = 'sine';
          const base = 360 + i * 110;
          osc.frequency.setValueAtTime(base, start);
          osc.frequency.exponentialRampToValueAtTime(base * 1.9, start + 0.09);
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.exponentialRampToValueAtTime(0.11, start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.13);
        });
        break;
      }
      case 'rain':
      case 'cloud':
      case 'umbrella': {
        [783.99, 659.25, 880, 739.99].forEach((freq, idx) => {
          this.playMarimbaNote(ctx, freq, now + idx * 0.085, 0.14, 0.09);
        });
        break;
      }
      case 'ball':
      case 'frog':
      case 'rabbit':
      case 'balloon': {
        [0, 0.14].forEach((offset, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const start = now + offset;
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(220 + i * 60, start);
          osc.frequency.exponentialRampToValueAtTime(440 + i * 90, start + 0.08);
          osc.frequency.exponentialRampToValueAtTime(280 + i * 40, start + 0.15);
          gain.gain.setValueAtTime(0.001, start);
          gain.gain.exponentialRampToValueAtTime(0.13, start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.18);
        });
        break;
      }
      case 'train':
      case 'car': {
        this.playMarimbaNote(ctx, 440, now, 0.22, 0.13);
        this.playMarimbaNote(ctx, 554.37, now + 0.02, 0.24, 0.1);
        this.playMarimbaNote(ctx, 440, now + 0.22, 0.26, 0.12);
        this.playMarimbaNote(ctx, 554.37, now + 0.24, 0.28, 0.09);
        break;
      }
      case 'butterfly':
      case 'bird':
      case 'bee':
      case 'parrot':
      case 'kite': {
        [659.25, 783.99, 659.25, 880].forEach((freq, idx) => {
          this.playMarimbaNote(ctx, freq, now + idx * 0.055, 0.12, 0.085);
        });
        break;
      }
      case 'xylophone':
      case 'drum':
      case 'clock': {
        [392, 440, 493.88, 587.33].forEach((freq, idx) => {
          this.playMarimbaNote(ctx, freq, now + idx * 0.075, 0.18, 0.11);
        });
        break;
      }
      default: {
        this.playMarimbaNote(ctx, 523.25, now, 0.18, 0.11);
        this.playMarimbaNote(ctx, 659.25, now + 0.08, 0.22, 0.11);
        break;
      }
    }
  }

  private playMarimbaNote(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    gainPeak: number
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }
}

export const audioService = new AudioPlaybackService();
