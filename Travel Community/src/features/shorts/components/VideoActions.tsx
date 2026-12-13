'use client';

import { useState } from 'react';
import { TravelShort } from '../types/shorts.types';
import { shortsService } from '../services/shorts.service';
import { Heart, MessageCircle, Bookmark, Share2, MoreHorizontal } from 'lucide-react';

interface VideoActionsProps {
  short: TravelShort;
  onOpenComments: (e: React.MouseEvent) => void;
}

export default function VideoActions({ short, onOpenComments }: VideoActionsProps) {
  const [liked, setLiked] = useState(short.likedByCurrentUser);
  const [likesCount, setLikesCount] = useState(short.likesCount);
  const [saved, setSaved] = useState(short.savedByCurrentUser);
  
  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setLiked(!liked);
    setLikesCount(liked ? likesCount - 1 : likesCount + 1);
    await shortsService.likeShort(short.id);
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setSaved(!saved);
    await shortsService.saveShort(short.id);
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.share) {
      navigator.share({
        title: `SAFARA Shorts by @${short.creatorId}`,
        text: short.caption,
        url: window.location.href,
      }).catch(console.error);
    } else {
      alert("Link copied!");
    }
  };

  return (
    <div className="absolute bottom-4 right-2 z-10 flex flex-col items-center gap-4 text-white pointer-events-auto">
      <button onClick={handleLike} className="flex flex-col items-center gap-1 group">
        <div className={`p-3 rounded-full bg-black/40 group-active:scale-90 transition-transform ${liked ? 'text-red-500' : 'text-white'}`}>
          <Heart className={liked ? "fill-current" : ""} />
        </div>
        <span className="text-xs font-semibold">{likesCount > 0 ? likesCount : 'Like'}</span>
      </button>

      <button onClick={onOpenComments} className="flex flex-col items-center gap-1 group">
        <div className="p-3 rounded-full bg-black/40 group-active:scale-90 transition-transform">
          <MessageCircle />
        </div>
        <span className="text-xs font-semibold">{short.commentsCount > 0 ? short.commentsCount : 'Comment'}</span>
      </button>

      <button onClick={handleSave} className="flex flex-col items-center gap-1 group">
        <div className={`p-3 rounded-full bg-black/40 group-active:scale-90 transition-transform ${saved ? 'text-yellow-400' : 'text-white'}`}>
          <Bookmark className={saved ? "fill-current" : ""} />
        </div>
        <span className="text-xs font-semibold">{saved ? 'Saved' : 'Save'}</span>
      </button>

      <button onClick={handleShare} className="flex flex-col items-center gap-1 group">
        <div className="p-3 rounded-full bg-black/40 group-active:scale-90 transition-transform">
          <Share2 />
        </div>
        <span className="text-xs font-semibold">Share</span>
      </button>

      <button onClick={(e) => { e.stopPropagation(); }} className="flex flex-col items-center gap-1 group mt-2">
        <div className="p-2">
          <MoreHorizontal className="w-5 h-5" />
        </div>
      </button>
    </div>
  );
}
