'use client';

import { useEffect, useState } from 'react';
import { TravelShort, User } from '../types/shorts.types';
import { shortsService } from '../services/shorts.service';
import { MapPin } from 'lucide-react';

interface VideoOverlayProps {
  short: TravelShort;
  onOpenDestination: (e: React.MouseEvent) => void;
}

export default function VideoOverlay({ short, onOpenDestination }: VideoOverlayProps) {
  const [creator, setCreator] = useState<User | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    async function loadUser() {
      const user = await shortsService.getUser(short.creatorId);
      if (user) {
        setCreator(user);
        const following = await shortsService.isFollowing(user.id);
        setIsFollowing(following);
      }
    }
    loadUser();
  }, [short.creatorId]);

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!creator) return;
    const newState = await shortsService.toggleFollow(creator.id);
    setIsFollowing(newState);
  };

  return (
    <div className="absolute bottom-4 left-4 right-16 z-10 flex flex-col items-start text-white pointer-events-auto">
      {/* Creator Info */}
      <div className="flex items-center gap-2 mb-2">
        <div className="w-10 h-10 rounded-full bg-gray-600 overflow-hidden">
          {creator?.avatarUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={creator.avatarUrl} alt={creator.username} className="w-full h-full object-cover" />
          ) : null}
        </div>
        <span className="font-semibold text-sm">@{creator?.username || 'user'}</span>
        <button 
          onClick={handleFollow}
          className={`ml-2 px-3 py-1 rounded-full text-xs font-semibold border ${isFollowing ? 'border-gray-400 bg-transparent' : 'border-transparent bg-white text-black'}`}
        >
          {isFollowing ? 'Following' : 'Follow'}
        </button>
      </div>

      {/* Destination Tag */}
      {short.destination && (
        <button 
          onClick={onOpenDestination}
          className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-md px-2 py-1 mb-2 text-xs font-medium"
        >
          <MapPin className="w-3 h-3" />
          {short.destination.name}, {short.destination.country}
        </button>
      )}

      {/* Caption */}
      <div className="w-full pr-4 mb-1">
        <p className={`text-sm text-gray-100 ${expanded ? '' : 'line-clamp-2'}`} onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}>
          {short.caption}
        </p>
        <div className="flex flex-wrap gap-1 mt-1 mb-2">
          {short.hashtags.map((tag) => (
            <span key={tag} className="text-sm font-semibold">{tag}</span>
          ))}
        </div>
      </div>

      {/* Music Attribution for Soundtrack */}
      {short.audioMode === 'soundtrack' && short.audio && (
        <div className="flex items-center gap-2 text-xs text-white/90 font-medium">
          <span className="animate-pulse">♫</span>
          <span>{short.audio.title} — {short.audio.artist}</span>
        </div>
      )}
    </div>
  );
}
