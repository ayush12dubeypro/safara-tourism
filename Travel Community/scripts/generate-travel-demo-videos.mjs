import fs from 'fs';
import path from 'path';

const OUTPUT_FILE = path.resolve('src/features/shorts/data/travel-demo-videos.json');
const COVERR_SEARCH_URL = 'https://coverr.co/api/videos?query=';

const TARGET_COUNT = 120;
const REGIONS = {
  INDIA: [
    'India', 'Goa', 'Kerala', 'Jaipur', 'Udaipur', 'Kashmir', 
    'Delhi', 'Mumbai', 'Himalayas', 'Temple', 'Taj Mahal'
  ],
  INTERNATIONAL: [
    'Bali', 'Maldives', 'Dubai', 'Tokyo', 'Paris', 'Switzerland', 
    'Thailand', 'London', 'New York', 'Rome', 'Island', 'Mountain'
  ]
};

const CATEGORIES = [
  'Beaches', 'Mountains', 'Adventure', 'Nature', 'Waterfalls', 'Road Trips', 
  'Food', 'Culture', 'Heritage', 'Wildlife', 'Spiritual', 'City Travel', 
  'Luxury', 'Budget', 'Nightlife', 'Camping', 'Hiking', 'Photography'
];

const CREATORS = [
  '@roamingrahul', '@journeyswithmaya', '@hiddenindia', '@weekendnomad', 
  '@mountainstories', '@beachtrail', '@foodtripindia', '@wanderwithpriya',
  '@globetrotter_sam', '@lens_of_leo'
];

async function searchCoverr(query) {
  try {
    console.log(`Fetching query: ${query}...`);
    const res = await fetch(`${COVERR_SEARCH_URL}${encodeURIComponent(query)}`, {
      signal: AbortSignal.timeout(5000)
    });
    const data = await res.json();
    console.log(`Found ${data.hits?.length || 0} hits for ${query}`);
    return data.hits || [];
  } catch (error) {
    console.error(`Error fetching for query "${query}":`, error);
    return [];
  }
}

async function validateUrl(url) {
  try {
    const res = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(4000) });
    return res.ok;
  } catch {
    return false;
  }
}

function generateMetadata(videoRow, category, destination) {
  const isIndia = REGIONS.INDIA.includes(destination);
  const uploaderName = 'Coverr';
  
  // Construct direct CDN mp4 URL (1080p usually exists)
  const videoUrl = `https://cdn.coverr.co/videos/${videoRow.base_filename}/1080p.mp4`;
  
  return {
    id: `demo-${videoRow.id || Math.random().toString(36).substr(2, 9)}`,
    videoUrl: videoUrl,
    thumbnailUrl: videoRow.poster,
    title: videoRow.title,
    caption: videoRow.description || `Exploring ${destination}. #travel`,
    destination: destination,
    state: isIndia ? 'India' : 'International',
    country: isIndia ? 'India' : 'Global',
    category: category,
    hashtags: [`#${destination.replace(/\s+/g, '')}`, `#${category.replace(/\s+/g, '')}`, '#Travel', '#Coverr'],
    provider: 'coverr',
    providerMediaId: videoRow.id,
    sourcePageUrl: `https://coverr.co/videos/${videoRow.slug}`,
    creator: {
      name: uploaderName,
      profileUrl: 'https://coverr.co/'
    },
    demoCreator: {
      username: CREATORS[Math.floor(Math.random() * CREATORS.length)]
    },
    likesCount: Math.floor(Math.random() * 20000) + 100,
    commentsCount: Math.floor(Math.random() * 500) + 10,
    savesCount: Math.floor(Math.random() * 2000) + 50,
    sharesCount: Math.floor(Math.random() * 1000) + 20,
    viewsCount: Math.floor(Math.random() * 500000) + 5000
  };
}

async function run() {
  console.log('Generating 100+ unique travel videos dataset from Coverr...');
  const videos = new Map();

  // Fetch India videos
  for (const query of REGIONS.INDIA) {
    if (videos.size >= 70) break;
    const rows = await searchCoverr(query);
    for (const row of rows) {
      if (videos.size >= 70) break;
      if (!videos.has(row.id)) {
        const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
        videos.set(row.id, generateMetadata(row, category, query));
      }
    }
  }

  // Fetch International videos
  for (const query of REGIONS.INTERNATIONAL) {
    if (videos.size >= 150) break;
    const rows = await searchCoverr(query);
    for (const row of rows) {
      if (videos.size >= 150) break;
      if (!videos.has(row.id)) {
        const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
        videos.set(row.id, generateMetadata(row, category, query));
      }
    }
  }
  
  // If we still need more videos, just search 'travel'
  if (videos.size < 120) {
     const rows = await searchCoverr('travel');
     for (const row of rows) {
       if (videos.size >= 150) break;
       if (!videos.has(row.id)) {
         videos.set(row.id, generateMetadata(row, 'Adventure', 'Global'));
       }
     }
  }

  console.log(`Found ${videos.size} candidate videos. Validating URLs...`);
  
  const validVideos = [];
  const entries = Array.from(videos.values());
  
  // Validate concurrently in batches of 10
  for (let i = 0; i < entries.length; i += 10) {
    const batch = entries.slice(i, i + 10);
    const results = await Promise.all(
      batch.map(async (v) => {
        const isValid = await validateUrl(v.videoUrl);
        return { video: v, isValid };
      })
    );
    
    for (const res of results) {
      if (res.isValid) {
        validVideos.push(res.video);
      }
    }
    console.log(`Validated ${Math.min(i + 10, entries.length)} / ${entries.length}. Valid so far: ${validVideos.length}`);
  }

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(validVideos, null, 2));

  console.log('---------------------------------');
  console.log(`Travel video records: ${validVideos.length}`);
  console.log(`Unique video URLs: ${new Set(validVideos.map(v => v.videoUrl)).size}`);
  console.log(`India videos: ${validVideos.filter(v => v.country === 'India').length}`);
  console.log(`International videos: ${validVideos.filter(v => v.country !== 'India').length}`);
  console.log(`Saved to ${OUTPUT_FILE}`);
}

run();
