import { NextResponse } from 'next/server';

const TOURISM_TOPICS = [
  'India travel palace',
  'Goa beach coastline',
  'Himalayas mountain trek',
  'Kerala backwaters nature',
  'scenic train mountains',
];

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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim() || TOURISM_TOPICS[Math.floor(Math.random() * TOURISM_TOPICS.length)];
  const pexelsKey = process.env.PEXELS_API_KEY?.trim() || '';

  if (!pexelsKey) {
    return NextResponse.json({
      live: false,
      source: 'curated-tourism-local',
      note: 'Set PEXELS_API_KEY in Travel Community/.env.local for unlimited live HD Pexels tourism reels.',
      reels: CURATED_FALLBACK_REELS,
    });
  }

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
    const reels = videos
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

    return NextResponse.json({
      live: reels.length > 0,
      source: 'pexels-tourism-api',
      reels: reels.length ? reels : CURATED_FALLBACK_REELS,
    });
  } catch {
    return NextResponse.json({
      live: false,
      source: 'curated-tourism-fallback',
      reels: CURATED_FALLBACK_REELS,
    });
  }
}
