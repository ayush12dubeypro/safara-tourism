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

const LOCAL_POSTERS = [
  '/destinations/Manali.png',
  '/destinations/Goa.png',
  '/destinations/Kerala.png',
  '/destinations/Bali.png',
  '/destinations/Japan.png',
];

export default function ShortVideo({ short, isActive }: ShortVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [useFallbackMedia, setUseFallbackMedia] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showDestination, setShowDestination] = useState(false);

  const effectiveAudioMode = short.audioMode === 'silent' ? 'soundtrack' : short.audioMode;

  const { 
    isMuted, 
    toggleMute, 
    audioRef, 
    syncPlay, 
    syncPause,
    shouldRenderAudio
  } = useShortAudio(effectiveAudioMode, short.audioUrl, isActive);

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

  const isVideoMuted = isMuted;
  const posterIndex = Math.abs(String(short.id || '').split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)) % LOCAL_POSTERS.length;
  const resolvedVideo = useFallbackMedia ? '/videos/hero.mp4' : short.videoUrl;
  const resolvedPoster = useFallbackMedia ? LOCAL_POSTERS[posterIndex] : short.thumbnailUrl;

  return (
    <div className="relative w-full h-full bg-gray-900 overflow-hidden cursor-pointer" onClick={togglePlay}>
      {short.youtubeId ? (
        <iframe
          src={`https://www.youtube.com/embed/${short.youtubeId}?autoplay=${isActive ? 1 : 0}&mute=${isVideoMuted ? 1 : 0}&loop=1&playlist=${short.youtubeId}&playsinline=1&rel=0`}
          title={short.caption}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full border-0"
        />
      ) : (
        <video
          ref={videoRef}
          src={resolvedVideo}
          poster={resolvedPoster}
          className="object-cover w-full h-full"
          loop
          playsInline
          muted={isVideoMuted}
          onError={() => {
            if (!useFallbackMedia) setUseFallbackMedia(true);
          }}
          onPlay={handleVideoPlay}
          onPause={handleVideoPause}
        />
      )}
      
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
      
      {/* Visible Sound Toggle cleanly inside top-right corner below controls */}
      <button
        type="button"
        onClick={toggleMute}
        aria-label={isMuted ? 'Unmute short sound' : 'Mute short sound'}
        className="absolute top-16 right-3 z-30 flex items-center gap-1.5 bg-black/65 hover:bg-black/85 rounded-full px-3 py-1.5 text-xs font-semibold text-white border border-white/25"
      >
        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        <span>{isMuted ? 'Sound Off' : 'Sound On'}</span>
      </button>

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
