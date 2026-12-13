'use client';

import { useEffect, useRef, useState } from 'react';
import { TravelShort } from '../types/shorts.types';
import VideoOverlay from './VideoOverlay';
import VideoActions from './VideoActions';
import CommentsSheet from './CommentsSheet';
import DestinationSheet from './DestinationSheet';
import { Play, Volume2, VolumeX, Volume } from 'lucide-react';
import { useShortAudio } from '../hooks/useShortAudio';

interface ShortVideoProps {
  short: TravelShort;
  isActive: boolean;
}

export default function ShortVideo({ short, isActive }: ShortVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showDestination, setShowDestination] = useState(false);

  // Use our new clean audio architecture
  const { 
    isMuted, 
    toggleMute, 
    audioRef, 
    syncPlay, 
    syncPause,
    shouldRenderAudio
  } = useShortAudio(short.audioMode, short.audioUrl, isActive);

  useEffect(() => {
    if (!videoRef.current) return;
    
    if (isActive) {
      videoRef.current.play().catch((err) => {
        if (err.name !== 'AbortError') {
          console.log("Autoplay prevented:", err);
        }
      });
    } else {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [isActive]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
  };

  const handleVideoPlay = () => {
    setIsPlaying(true);
    syncPlay();
  };

  const handleVideoPause = () => {
    setIsPlaying(false);
    syncPause();
  };

  // Determine if video should be muted
  // If silent or soundtrack mode, the video itself is ALWAYS muted
  // If original mode, the video respects the global mute state
  const isVideoMuted = short.audioMode !== 'original' || isMuted;

  return (
    <div className="relative w-full h-full bg-gray-900 overflow-hidden cursor-pointer" onClick={togglePlay}>
      <video
        ref={videoRef}
        src={short.videoUrl}
        poster={short.thumbnailUrl}
        className="object-cover w-full h-full"
        loop
        playsInline
        muted={isVideoMuted}
        onPlay={handleVideoPlay}
        onPause={handleVideoPause}
      />
      
      {shouldRenderAudio && (
        <audio 
          ref={audioRef}
          src={short.audioUrl}
          loop
          muted={isMuted}
          className="hidden"
        />
      )}
      
      {/* Play indicator when paused */}
      {!isPlaying && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
          <Play className="w-16 h-16 text-white/70 fill-white/70" />
        </div>
      )}
      
      {/* Sound toggle hidden but clickable area */}
      {short.audioMode !== 'silent' && (
        <button 
          onClick={toggleMute}
          className="absolute top-16 right-4 z-10 bg-black/40 rounded-full p-2 text-white"
          title={isMuted ? 'Unmute' : 'Mute'}
        >
          {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      )}

      {/* Overlays */}
      <VideoOverlay short={short} onOpenDestination={(e) => { e.stopPropagation(); setShowDestination(true); }} />
      <VideoActions short={short} onOpenComments={(e) => { e.stopPropagation(); setShowComments(true); }} />

      {/* Comments Sheet */}
      {showComments && (
        <div className="absolute inset-0 z-30 pointer-events-none">
          <div className="absolute inset-0 bg-black/50 pointer-events-auto" onClick={(e) => { e.stopPropagation(); setShowComments(false); }} />
          <CommentsSheet short={short} onClose={() => setShowComments(false)} />
        </div>
      )}

      {/* Destination Sheet */}
      {showDestination && short.destination && (
        <div className="absolute inset-0 z-30 pointer-events-none">
          <div className="absolute inset-0 bg-black/50 pointer-events-auto" onClick={(e) => { e.stopPropagation(); setShowDestination(false); }} />
          <DestinationSheet destination={short.destination} onClose={() => setShowDestination(false)} />
        </div>
      )}
    </div>
  );
}
