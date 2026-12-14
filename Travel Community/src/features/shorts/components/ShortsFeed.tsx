'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { TravelShort } from '../types/shorts.types';
import { shortsService } from '../services/shorts.service';
import ShortVideo from './ShortVideo';
import UploadShort from './UploadShort';

export default function ShortsFeed() {
  const [shorts, setShorts] = useState<TravelShort[]>([]);
  const [activeTab, setActiveTab] = useState<'For You' | 'Following' | 'Nearby'>('For You');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [page, setPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadFeed = useCallback(async (pageNum: number, currentShorts: TravelShort[]) => {
    if (isLoadingMore || !hasMore) return;
    setIsLoadingMore(true);
    let liveReels: TravelShort[] = [];
    if (pageNum === 1) {
      try {
        const res = await fetch('/api/tourism-reels');
        const json = await res.json();
        if (Array.isArray(json?.reels)) {
          liveReels = json.reels.map((r: any) => ({
            id: r.id,
            creatorId: r.creator || '@safara_tourism',
            videoUrl: r.videoUrl,
            thumbnailUrl: r.thumbnailUrl,
            audioMode: 'soundtrack' as const,
            audioUrl: '',
            audio: { title: 'SAFARA Tourism Audio', artist: 'SAFARA Originals', provider: 'WebAudio' },
            caption: r.caption,
            hashtags: r.hashtags || ['#TourismOnly'],
            category: r.category || 'Tourism',
            destination: {
              id: `dest-${String(r.destination || 'india').toLowerCase().replace(/\s+/g, '-')}`,
              name: r.destination || 'India',
              country: r.country || 'India',
            },
            likesCount: 2450,
            commentsCount: 92,
            savesCount: 410,
            sharesCount: 74,
            likedByCurrentUser: false,
            savedByCurrentUser: false,
            createdAt: new Date().toISOString(),
          }));
        }
      } catch {
        /* fallback cleanly to filtered IndexedDB tourism reels */
      }
    }
    const feed = await shortsService.getFeed('For You', pageNum, 10);
    const seenIds = new Set(liveReels.map((r) => r.id));
    const combined = pageNum === 1 ? [...liveReels, ...feed.filter((f) => !seenIds.has(f.id))] : feed;

    if (combined.length === 0) {
      setHasMore(false);
    } else {
      setShorts([...currentShorts, ...combined]);
      if (currentShorts.length === 0 && combined.length > 0 && !activeVideoId) {
        setActiveVideoId(combined[0].id);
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
    const windowHeight = container.clientHeight || 1;
    const activeIndex = Math.max(0, Math.min(shorts.length - 1, Math.round(scrollPosition / windowHeight)));
    if (shorts[activeIndex] && shorts[activeIndex].id !== activeVideoId) {
      setActiveVideoId(shorts[activeIndex].id);
    }
    if (activeIndex >= shorts.length - 3 && !isLoadingMore && hasMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      loadFeed(nextPage, shorts);
    }
  }, [shorts, activeVideoId, isLoadingMore, hasMore, page, loadFeed]);

  const scrollBySlide = useCallback((direction: -1 | 1) => {
    const container = containerRef.current;
    if (!container) return;
    const currentIndex = shorts.findIndex((s) => s.id === activeVideoId);
    const nextIndex = Math.max(0, Math.min(shorts.length - 1, (currentIndex === -1 ? 0 : currentIndex) + direction));
    container.scrollTo({ top: nextIndex * container.clientHeight, behavior: 'smooth' });
  }, [shorts, activeVideoId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); scrollBySlide(1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); scrollBySlide(-1); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scrollBySlide]);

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

      {/* Top Navigation (positioned cleanly inside pointer-safe zone below layout header) */}
      <div className="absolute top-14 left-0 right-0 z-40 flex justify-between items-center py-2 px-4 bg-gradient-to-b from-black/70 to-transparent pointer-events-auto">
        <div className="w-8" />
        <div className="flex gap-4 text-sm font-semibold text-white/80">
          {(['For You', 'Following', 'Nearby'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`drop-shadow-md transition-colors ${activeTab === tab ? 'text-white underline underline-offset-4' : 'hover:text-white'}`}
            >
              {tab}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setShowUpload(true)} aria-label="Upload travel short" className="text-white drop-shadow-md p-1 rounded-full bg-black/40 hover:bg-black/60">
          <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
        </button>
      </div>

      {/* Explicit Vertical Navigation Arrows positioned left-middle to avoid the right-side action rail */}
      <div className="absolute left-3 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-2">
        <button type="button" onClick={() => scrollBySlide(-1)} aria-label="Previous short" className="p-2 rounded-full bg-black/50 text-white hover:bg-black/80 border border-white/20">
          <ChevronUp className="w-5 h-5" />
        </button>
        <button type="button" onClick={() => scrollBySlide(1)} aria-label="Next short" className="p-2 rounded-full bg-black/50 text-white hover:bg-black/80 border border-white/20">
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>

      <div 
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory hide-scrollbar relative"
      >
        <style dangerouslySetInnerHTML={{__html: `
          .hide-scrollbar::-webkit-scrollbar { display: none; }
          .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        `}} />
        
        {shorts.map((short) => (
          <div key={short.id} className="h-[100dvh] w-full shrink-0 snap-start relative">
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
