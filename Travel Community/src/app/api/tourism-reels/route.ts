import { NextResponse } from 'next/server';

const TOURISM_TOPICS = [
  'India heritage palace',
  'Goa beach coast',
  'Himalayas mountain trek',
  'Kerala backwaters nature',
  'scenic railway mountain train',
  'Jaipur monument architecture',
];

const NON_TOURISM_BLOCKLIST = /\b(fish market|tuna|digging|sewing|pottery|banana|football|laundromat|grocer|vegetable|surgery|news|lecture|interview|parliament|gaming|prank|roast|reaction|stocks|crypto)\b/i;

const CURATED_FALLBACK_REELS = [
  {
    id: 'safara-rail-scenic-1',
    videoUrl: '/videos/trains.mp4',
    thumbnailUrl: '/destinations/Manali.png',
    caption: 'Scenic Western & Konkan railway routes across mist-covered ghats and coastal bridges.',
    hashtags: ['#IndianRailways', '#ScenicRoute', '#TravelIndia', '#Tourism'],
    category: 'Scenic Rail',
    destination: 'Konkan Coast & Ghats',
    country: 'India',
    creator: '@safara_rails',
  },
  {
    id: 'safara-aerial-india-2',
    videoUrl: '/videos/hero.mp4',
    thumbnailUrl: '/destinations/Goa.png',
    caption: 'Golden hour coastal horizons, heritage forts, and peaceful getaway trails.',
    hashtags: ['#GoaCoast', '#TourismOnly', '#ExploreIndia'],
    category: 'Coastal Heritage',
    destination: 'Goa & Konkan',
    country: 'India',
    creator: '@safara_explorer',
  },
];

async function fetchYoutubeTourismShorts(query: string, apiKey: string) {
  const searchQuery = `${query} travel tourism vlog india`;
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=short&videoEmbeddable=true&safeSearch=strict&maxResults=12&q=${encodeURIComponent(searchQuery)}&key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { next: { revalidate: 300 } });
  if (!res.ok) return [];
  const data = await res.json();
  const items = Array.isArray(data?.items) ? data.items : [];
  return items
    .map((item: any) => {
      const videoId = item?.id?.videoId;
      const snippet = item?.snippet;
      if (!videoId || !snippet) return null;
      const combined = `${snippet.title || ''} ${snippet.description || ''}`;
      if (NON_TOURISM_BLOCKLIST.test(combined)) return null;
      return {
        id: `yt-${videoId}`,
        youtubeId: videoId,
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnailUrl: snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || '/destinations/Manali.png',
        caption: snippet.title,
        hashtags: ['#YouTubeTravel', '#TourismOnly', '#ExploreIndia'],
        category: 'YouTube Tourism',
        destination: query.split(' ')[0] || 'India',
        country: 'India',
        creator: `@${String(snippet.channelTitle || 'travel_vlog').replace(/\s+/g, '_').toLowerCase()}`,
      };
    })
    .filter(Boolean);
}

async function fetchWikimediaTravelVideos(query: string) {
  const endpoint = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(`filetype:video ${query}`)}&gsrlimit=10&prop=videoinfo|info&viprop=url|mime|thumburl&iiurlwidth=720&format=json&origin=*`;
  const res = await fetch(endpoint, { headers: { 'User-Agent': 'SAFARA-Travel-Reels/1.0' } });
  if (!res.ok) return [];
  const json = await res.json();
  const pages = Object.values(json?.query?.pages || {}) as any[];
  return pages
    .map((p: any) => {
      const info = p?.videoinfo?.[0];
      const url = String(info?.url || '');
      const mime = String(info?.mime || '');
      const title = String(p?.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ');
      if (!url || !/(video\/mp4|video\/webm)/i.test(mime)) return null;
      if (NON_TOURISM_BLOCKLIST.test(title)) return null;
      return {
        id: `wiki-${p.pageid}`,
        videoUrl: url,
        thumbnailUrl: info?.thumburl || '/destinations/Kerala.png',
        caption: `${title} — Live travel & tourism clip searched online`,
        hashtags: ['#LiveTourism', '#TravelSearch', '#SafaraReels'],
        category: 'Tourism Live',
        destination: query.split(' ')[0] || 'India',
        country: 'India',
        creator: '@wikimedia_travel',
      };
    })
    .filter(Boolean);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim() || TOURISM_TOPICS[Math.floor(Math.random() * TOURISM_TOPICS.length)];
  const youtubeKey = process.env.YOUTUBE_API_KEY?.trim() || '';
  const pexelsKey = process.env.PEXELS_API_KEY?.trim() || '';

  if (youtubeKey) {
    try {
      const ytReels = await fetchYoutubeTourismShorts(query, youtubeKey);
      if (ytReels.length > 0) {
        return NextResponse.json({
          live: true,
          source: 'youtube-data-api-v3',
          query,
          reels: [...ytReels, ...CURATED_FALLBACK_REELS],
        });
      }
    } catch {
      /* fall through */
    }
  }

  if (pexelsKey) {
    try {
      const res = await fetch(
        `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&orientation=portrait&per_page=8`,
        {
          headers: { Authorization: pexelsKey },
          next: { revalidate: 300 },
        },
      );
      const data = await res.json();
      const videos = Array.isArray(data?.videos) ? data.videos : [];
      const pexelsReels = videos
        .map((v: any) => {
          const hd = (v.video_files || []).find((f: any) => f.quality === 'hd' && f.file_type === 'video/mp4') || v.video_files?.[0];
          if (!hd?.link) return null;
          return {
            id: `pexels-${v.id}`,
            videoUrl: hd.link,
            thumbnailUrl: v.image,
            caption: `${query} — Live curated tourism highlight`,
            hashtags: ['#LiveTourism', '#TravelIndia', '#SafaraReels'],
            category: 'Tourism Live',
            destination: query.split(' ')[0] || 'India',
            country: 'India',
            creator: `@${v.user?.name || 'travel_creator'}`.replace(/\s+/g, '_').toLowerCase(),
          };
        })
        .filter(Boolean);

      if (pexelsReels.length > 0) {
        return NextResponse.json({
          live: true,
          source: 'pexels-tourism-api',
          query,
          reels: [...pexelsReels, ...CURATED_FALLBACK_REELS],
        });
      }
    } catch {
      /* fall through to open internet search */
    }
  }

  try {
    const wikiReels = await fetchWikimediaTravelVideos(query);
    return NextResponse.json({
      live: wikiReels.length > 0,
      source: wikiReels.length > 0 ? 'internet-travel-search' : 'curated-tourism-local',
      query,
      reels: [...CURATED_FALLBACK_REELS, ...wikiReels],
    });
  } catch {
    return NextResponse.json({
      live: false,
      source: 'curated-tourism-local',
      query,
      reels: CURATED_FALLBACK_REELS,
    });
  }
}
