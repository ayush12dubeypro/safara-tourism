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

  useEffect(() => {
    const listener = (muted: boolean) => setIsMuted(muted);
    muteListeners.add(listener);
    return () => { muteListeners.delete(listener); };
  }, []);

  const toggleMute = useCallback((e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setGlobalMuted(!globalMutedState);
  }, []);

  // Ensure audio element syncs with active state
  useEffect(() => {
    if (!audioRef.current || audioMode !== 'soundtrack') return;
    
    if (isActive && !isMuted) {
      audioRef.current.play().catch(err => {
        if (err.name !== 'AbortError') console.log('Audio play prevented', err);
      });
    } else {
      audioRef.current.pause();
      if (!isActive) {
        audioRef.current.currentTime = 0;
      }
    }
  }, [isActive, isMuted, audioMode]);

  const syncPlay = () => {
    if (audioMode === 'soundtrack' && !isMuted && audioRef.current) {
      audioRef.current.play().catch(e => {
        if (e.name !== 'AbortError') console.log('Audio sync play prevented', e);
      });
    }
  };

  const syncPause = () => {
    if (audioMode === 'soundtrack' && audioRef.current) {
      audioRef.current.pause();
    }
  };

  return {
    isMuted,
    toggleMute,
    audioRef,
    syncPlay,
    syncPause,
    shouldRenderAudio: audioMode === 'soundtrack' && isActive // only render DOM node when active to save memory
  };
}
