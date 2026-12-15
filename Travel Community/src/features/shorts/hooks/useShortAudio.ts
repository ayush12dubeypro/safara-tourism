import { useEffect, useState, useRef, useCallback } from 'react';

// Global state for mute preference across all shorts
let globalMutedState = true;
if (typeof window !== 'undefined') {
  const saved = localStorage.getItem('safara-shorts-muted');
  if (saved !== null) {
    globalMutedState = saved === 'true';
  }
}
const muteListeners = new Set<(muted: boolean) => void>();

const setGlobalMuted = (muted: boolean) => {
  globalMutedState = muted;
  if (typeof window !== 'undefined') {
    localStorage.setItem('safara-shorts-muted', String(muted));
  }
  muteListeners.forEach(l => l(muted));
};

export function useShortAudio(audioMode: 'original' | 'soundtrack' | 'silent', audioUrl?: string, isActive = false) {
  const [isMuted, setIsMuted] = useState(globalMutedState);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ambientCtxRef = useRef<AudioContext | null>(null);

  const intervalRef = useRef<number | null>(null);

  const stopAmbient = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (ambientCtxRef.current) {
      ambientCtxRef.current.close().catch(() => {});
      ambientCtxRef.current = null;
    }
  }, []);

  const startAmbientFallback = useCallback(() => {
    if (typeof window === 'undefined' || ambientCtxRef.current) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      ambientCtxRef.current = ctx;
      const notes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63];
      let step = 0;
      const playNote = () => {
        if (!ambientCtxRef.current || ambientCtxRef.current.state === 'closed') return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(notes[step % notes.length], now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.03, now + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.9);
        step += 1;
      };
      playNote();
      intervalRef.current = window.setInterval(playNote, 950);
    } catch {
      /* AudioContext unavailable */
    }
  }, []);

  useEffect(() => {
    const listener = (muted: boolean) => setIsMuted(muted);
    muteListeners.add(listener);
    return () => {
      muteListeners.delete(listener);
      stopAmbient();
    };
  }, [stopAmbient]);

  const toggleMute = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const nextMuted = !globalMutedState;
    setGlobalMuted(nextMuted);
    if (!nextMuted && isActive) {
      if (ambientCtxRef.current?.state === 'suspended') {
        void ambientCtxRef.current.resume().catch(() => {});
      } else {
        startAmbientFallback();
      }
    } else if (nextMuted) {
      stopAmbient();
    }
  }, [isActive, startAmbientFallback, stopAmbient]);

  // Ensure audio element syncs with active state, falling back to warm ambient chord if external MP3 fails
  useEffect(() => {
    if (audioMode !== 'soundtrack') return;
    if (isActive && !isMuted) {
      if (audioRef.current) {
        audioRef.current.play().catch(() => {
          startAmbientFallback();
        });
      } else {
        startAmbientFallback();
      }
    } else {
      audioRef.current?.pause();
      stopAmbient();
      if (!isActive && audioRef.current) {
        audioRef.current.currentTime = 0;
      }
    }
  }, [isActive, isMuted, audioMode, startAmbientFallback, stopAmbient]);

  const syncPlay = () => {
    if (audioMode === 'soundtrack' && !isMuted) {
      if (audioRef.current) {
        audioRef.current.play().catch(() => startAmbientFallback());
      } else {
        startAmbientFallback();
      }
    }
  };

  const syncPause = () => {
    if (audioMode === 'soundtrack') {
      audioRef.current?.pause();
      stopAmbient();
    }
  };

  return {
    isMuted,
    toggleMute,
    audioRef,
    syncPlay,
    syncPause,
    shouldRenderAudio: audioMode === 'soundtrack' && Boolean(audioUrl) && isActive
  };
}
