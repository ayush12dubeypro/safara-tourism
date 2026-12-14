export const vibrationAdapter = {
  supported: () => 'vibrate' in navigator,
  pulse: () => {
    if ('userActivation' in navigator && !navigator.userActivation.isActive) return false;
    return navigator.vibrate?.([180, 100, 180, 100, 180, 250, 450, 150, 450, 150, 450, 250, 180, 100, 180]);
  },
  stop: () => {
    if ('userActivation' in navigator && !navigator.userActivation.isActive) return false;
    return navigator.vibrate?.(0);
  },
};

class AudioAdapter {
  private context: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private interval: number | null = null;
  async start() {
    if (this.oscillator) return;
    const AudioCtx = window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.context = new AudioCtx();
    await this.context.resume().catch(() => undefined);
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = 'sawtooth'; gain.gain.value = 0.18; oscillator.frequency.value = 720;
    oscillator.connect(gain); gain.connect(this.context.destination); oscillator.start();
    let high = false;
    this.interval = window.setInterval(() => { if (this.context) oscillator.frequency.linearRampToValueAtTime(high ? 720 : 1320, this.context.currentTime + .35); high = !high; }, 420);
    this.oscillator = oscillator;
  }
  stop() {
    if (this.interval !== null) window.clearInterval(this.interval);
    this.interval = null;
    try { this.oscillator?.stop(); } catch { /* already stopped */ }
    this.oscillator = null;
    this.context?.close().catch(() => undefined);
    this.context = null;
  }
}
export const audioAdapter = new AudioAdapter();

class TorchAdapter {
  private stream: MediaStream | null = null;
  private track: MediaStreamTrack | null = null;
  hardware = false;
  async on() {
    if (!navigator.mediaDevices?.getUserMedia) return { active: false, fallback: true };
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
      this.track = this.stream.getVideoTracks()[0];
      const capabilities = this.track.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
      if (!capabilities?.torch) return { active: false, fallback: true };
      await this.track.applyConstraints({ advanced: [{ torch: true } as MediaTrackConstraintSet] });
      this.hardware = true;
      return { active: true, fallback: false };
    } catch { this.off(); return { active: false, fallback: true }; }
  }
  off() { this.track?.stop(); this.stream?.getTracks().forEach((track) => track.stop()); this.track = null; this.stream = null; this.hardware = false; }
}
export const torchAdapter = new TorchAdapter();

export async function batterySnapshot(): Promise<number | null> {
  const nav = navigator as Navigator & { getBattery?: () => Promise<{ level: number }> };
  try { return nav.getBattery ? Math.round((await nav.getBattery()).level * 100) : null; } catch { return null; }
}

export function networkSnapshot() {
  const connection = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection;
  return navigator.onLine ? connection?.effectiveType?.toUpperCase() || 'Online' : 'Offline';
}
