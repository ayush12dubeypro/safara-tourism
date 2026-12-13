'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { TravelShort } from '../types/shorts.types';
import { shortsService } from '../services/shorts.service';
import ShortVideo from './ShortVideo';
import UploadShort from './UploadShort';

export default function ShortsFeed() {
  const [shorts, setShorts] = useState<TravelShort[]>([]);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [page, setPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadFeed = useCallback(async (pageNum: number, currentShorts: TravelShort[]) => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    const feed = await shortsService.getFeed('For You', pageNum, 10);
    
    if (feed.length === 0) {
      setHasMore(false);
    } else {
      setShorts([...currentShorts, ...feed]);
      if (currentShorts.length === 0 && feed.length > 0 && !activeVideoId) {
        setActiveVideoId(feed[0].id);
      }
    }
    setIsLoadingMore(false);
  }, [activeVideoId, isLoadingMore, hasMore]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFeed(1, []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    
    const container = containerRef.current;
    const scrollPosition = container.scrollTop;
    const windowHeight = container.clientHeight;
    
    const activeIndex = Math.round(scrollPosition / windowHeight);
    if (shorts[activeIndex] && shorts[activeIndex].id !== activeVideoId) {
      setActiveVideoId(shorts[activeIndex].id);
    }

    // Load more when reaching near the end (3 videos left)
    if (activeIndex >= shorts.length - 3 && !isLoadingMore && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      loadFeed(nextPage, shorts);
    }
  }, [shorts, activeVideoId, isLoadingMore, hasMore, page, loadFeed]);

  if (shorts.length === 0) return null;

  return (
    <div className="relative h-[100dvh] w-full bg-black">
      {showUpload && (
        <UploadShort 
          onClose={() => setShowUpload(false)} 
          onUploadComplete={() => {
            setShowUpload(false);
            setPage(1);
            setHasMore(true);
            loadFeed(1, []);
          }} 
        />
      )}

      {/* Top Navigation */}
      <div className="absolute top-0 left-0 right-0 z-20 flex justify-between items-center pt-safe-top pt-6 pb-4 px-4 bg-gradient-to-b from-black/60 to-transparent pointer-events-auto">
        <div className="w-8"></div> {/* Spacer for centering */}
        <div className="flex gap-4 text-sm font-semibold text-white/80">
          <button className="text-white drop-shadow-md">For You</button>
          <button className="hover:text-white drop-shadow-md transition-colors">Following</button>
          <button className="hover:text-white drop-shadow-md transition-colors">Nearby</button>
        </div>
        <button onClick={() => setShowUpload(true)} className="text-white drop-shadow-md p-1">
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
        </button>
      </div>

      <div 
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory hide-scrollbar relative"
        style={{ scrollBehavior: 'smooth' }}
      >
        <style dangerouslySetInnerHTML={{__html: `
          .hide-scrollbar::-webkit-scrollbar { display: none; }
          .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        `}} />
        
        {shorts.map((short) => (
          <div key={short.id} className="h-full w-full snap-start relative">
            <ShortVideo 
              short={short} 
              isActive={short.id === activeVideoId} 
            />
          </div>
        ))}
      </div>
    </div>
  );
}
