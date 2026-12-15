'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { TravelShort } from '../types/shorts.types';
import { shortsService } from '../services/shorts.service';
import ShortVideo from './ShortVideo';
import UploadShort from './UploadShort';

export default function ShortsFeed() {
  const [shorts, setShorts] = useState<TravelShort[]>([]);
  const [activeTab, setActiveTab] = useState<'For You' | 'Following' | 'Nearby'>('For You');
  const [searchTopic, setSearchTopic] = useState('India heritage travel');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [page, setPage] = useState(1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadFeed = useCallback(async (pageNum: number, currentShorts: TravelShort[], tabOverride = activeTab, topicOverride = searchTopic) => {
    setIsLoadingMore(true);
    let liveReels: TravelShort[] = [];
    if (pageNum === 1) {
      try {
        const q = tabOverride === 'Nearby' ? 'India scenic railway Goa Manali Kerala' : topicOverride;
        const res = await fetch(`/api/tourism-reels?q=${encodeURIComponent(q)}&t=${Date.now()}`);
        const json = await res.json();
        if (Array.isArray(json?.reels)) {
          liveReels = json.reels.map((r: any) => ({
            id: r.id,
            creatorId: r.creator || '@safara_tourism',
            videoUrl: r.videoUrl,
            youtubeId: r.youtubeId,
            thumbnailUrl: r.thumbnailUrl,
            audioMode: r.youtubeId ? ('original' as const) : ('soundtrack' as const),
            audioUrl: '',
            audio: { title: 'SAFARA Tourism Audio', artist: 'SAFARA Originals', provider: r.youtubeId ? 'YouTube' : 'WebAudio' },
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
    const feed = await shortsService.getFeed(tabOverride, pageNum, 10);
    const seenIds = new Set(liveReels.map((r) => r.id));
    const combined = pageNum === 1 ? [...liveReels, ...feed.filter((f) => !seenIds.has(f.id))] : feed;

    if (combined.length === 0) {
      if (pageNum === 1) setShorts([]);
      setHasMore(false);
    } else {
      const nextList = pageNum === 1 ? combined : [...currentShorts, ...combined];
      setShorts(nextList);
      setHasMore(feed.length >= 10);
      if (pageNum === 1 && combined.length > 0) {
        setActiveVideoId(combined[0].id);
        containerRef.current?.scrollTo({ top: 0 });
      } else if (currentShorts.length === 0 && combined.length > 0 && !activeVideoId) {
        setActiveVideoId(combined[0].id);
      }
    }
    setIsLoadingMore(false);
  }, [activeTab, searchTopic, activeVideoId]);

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
    <div className="h-[100dvh] w-full bg-zinc-950 flex justify-center overflow-hidden">
      <div className="relative h-full w-full max-w-[460px] bg-black overflow-hidden sm:border-x sm:border-white/15">
      {showUpload && (
        <UploadShort 
          onClose={() => setShowUpload(false)} 
          onUploadComplete={() => {
            setShowUpload(false);
            setPage(1);
            setHasMore(true);
            void loadFeed(1, [], activeTab, searchTopic);
          }} 
        />
      )}

      {/* Top Navigation (contained cleanly inside portrait reel frame so buttons never clip or overflow) */}
      <div className="absolute top-3 left-3 right-3 z-40 flex flex-wrap justify-between items-center gap-2 py-2 px-3 rounded-full bg-black/65 backdrop-blur-md border border-white/15 pointer-events-auto">
        <button
          type="button"
          onClick={() => {
            const topics = ['India heritage palace', 'Goa coastal beach', 'Himalayas trek', 'Kerala backwaters', 'Konkan railway'];
            const next = topics[(topics.indexOf(searchTopic) + 1) % topics.length];
            setSearchTopic(next);
            setPage(1);
            setHasMore(true);
            void loadFeed(1, [], activeTab, next);
          }}
          aria-label="Refresh tourism shorts from internet"
          title="Refresh tourism videos from internet"
          className="text-white p-1.5 rounded-full bg-white/15 hover:bg-white/25 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${isLoadingMore ? 'animate-spin' : ''}`} />
        </button>
        <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold text-white/80">
          {(['For You', 'Following', 'Nearby'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setActiveTab(tab);
                setPage(1);
                setHasMore(true);
                void loadFeed(1, [], tab, searchTopic);
              }}
              className={`px-2 py-0.5 rounded-full transition-colors whitespace-nowrap ${activeTab === tab ? 'bg-white text-black' : 'hover:text-white'}`}
            >
              {tab}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setShowUpload(true)} aria-label="Upload travel short" className="text-white p-1.5 rounded-full bg-white/15 hover:bg-white/25">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
        </button>
      </div>

      {/* Explicit Vertical Navigation Arrows positioned left-middle inside frame */}
      <div className="absolute left-3 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-2">
        <button type="button" onClick={() => scrollBySlide(-1)} aria-label="Previous short" className="p-2 rounded-full bg-black/55 text-white hover:bg-black/80 border border-white/25">
          <ChevronUp className="w-5 h-5" />
        </button>
        <button type="button" onClick={() => scrollBySlide(1)} aria-label="Next short" className="p-2 rounded-full bg-black/55 text-white hover:bg-black/80 border border-white/25">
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
    </div>
  );
}
