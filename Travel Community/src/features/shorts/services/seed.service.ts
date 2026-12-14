import { getDB } from './idb';
import demoShortsData from '../data/travel-demo-videos.json';
import { CURRENT_USER } from './current-user.service';
import { TravelShort, User, Destination } from '../types/shorts.types';
import { CommunityPost, CommunityReview, TravelerProfile } from '../../community/types/community.types';
import { demoDestinations, demoUsers, demoCommunityPosts, demoCommunityReviews, demoTravelerProfiles } from '../../community/data/community-demo-data';

const seedUsers: User[] = [
  CURRENT_USER,
  ...demoUsers
];

const seedDestinations: Destination[] = demoDestinations;

const NON_TOURISM_BLOCKLIST = /\b(fish|tuna|market|digging|sewing|pottery|clay pot|banana|football|cutting|laundry|laundromat|grocer|vegetable|stall|car driving)\b/i;
const TOURISM_KEYWORDS = /\b(beach|temple|palace|fort|mountain|himalaya|waterfall|taj|kerala|goa|manali|jaipur|ladakh|valley|sunset|island|heritage|river|coast|scenic|festival|india|rail|train|backwater)\b/i;

const CURATED_LOCAL_SHORTS: TravelShort[] = [
  {
    id: 'safara-rail-hero',
    creatorId: '@safara_rails',
    videoUrl: '/videos/trains.mp4',
    thumbnailUrl: '/destinations/Manali.png',
    audioMode: 'soundtrack',
    audioUrl: '',
    audio: { title: 'SAFARA Travel Acoustic', artist: 'SAFARA Originals', provider: 'WebAudio' },
    caption: 'Scenic Indian Railway routes across coastal bridges, tunnels, and monsoon valleys.',
    hashtags: ['#ScenicTrain', '#IncredibleIndia', '#TravelTourism'],
    category: 'Scenic Rail',
    destination: { id: 'dest-konkan', name: 'Konkan Railway & Mumbai', country: 'India' },
    likesCount: 4120,
    commentsCount: 184,
    savesCount: 620,
    sharesCount: 145,
    likedByCurrentUser: false,
    savedByCurrentUser: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'safara-coastal-hero',
    creatorId: '@safara_explorer',
    videoUrl: '/videos/hero.mp4',
    thumbnailUrl: '/destinations/Goa.png',
    audioMode: 'soundtrack',
    audioUrl: '',
    audio: { title: 'Coastal Breeze Chord', artist: 'SAFARA Originals', provider: 'WebAudio' },
    caption: 'Explore golden horizons, island beaches, and heritage landmarks safely with SAFARA.',
    hashtags: ['#Goa', '#IslandTravel', '#SafeTourism'],
    category: 'Beach & Heritage',
    destination: { id: 'dest-goa', name: 'Goa Coast', country: 'India' },
    likesCount: 3890,
    commentsCount: 142,
    savesCount: 510,
    sharesCount: 118,
    likedByCurrentUser: false,
    savedByCurrentUser: false,
    createdAt: new Date(Date.now() - 3_600_000).toISOString(),
  },
];

const filteredSeedShorts: TravelShort[] = (demoShortsData as any[])
  .filter((d) => {
    const text = `${d.title || ''} ${d.caption || ''} ${d.destination || ''}`;
    return !NON_TOURISM_BLOCKLIST.test(text) && TOURISM_KEYWORDS.test(text);
  })
  .map((d) => ({
    id: d.id,
    creatorId: d.demoCreator.username,
    videoUrl: d.videoUrl,
    thumbnailUrl: d.thumbnailUrl,
    audioMode: 'soundtrack',
    audioUrl: '',
    audio: { title: d.audio?.title || 'Ambient Travel Acoustic', artist: 'SAFARA Originals', provider: 'WebAudio' },
    caption: d.caption,
    hashtags: d.hashtags,
    category: d.category,
    destination: {
      id: `dest-${d.destination.toLowerCase().replace(/\s+/g, '-')}`,
      name: d.destination,
      country: d.country,
    },
    likesCount: d.likesCount,
    commentsCount: d.commentsCount,
    savesCount: d.savesCount,
    sharesCount: d.sharesCount,
    likedByCurrentUser: false,
    savedByCurrentUser: false,
    createdAt: new Date(Date.now() - Math.floor(Math.random() * 1000000000)).toISOString(),
  }));

const seedShorts: TravelShort[] = [...CURATED_LOCAL_SHORTS, ...filteredSeedShorts];

const seedCommunityPosts: CommunityPost[] = demoCommunityPosts;
const seedCommunityReviews: CommunityReview[] = demoCommunityReviews;
const seedTravelerProfiles: TravelerProfile[] = demoTravelerProfiles;

export async function seedDatabase() {
  const db = await getDB();
  if (!db) return;

  // Always re-seed shorts to ensure we have the 150+ dataset
  console.log('Seeding database with 150+ travel videos...');
  
  const tx = db.transaction(['users', 'destinations', 'shorts', 'community_posts', 'community_reviews', 'traveler_profiles'], 'readwrite');
  
  for (const user of seedUsers) {
    await tx.objectStore('users').put(user);
  }
  
  for (const dest of seedDestinations) {
    await tx.objectStore('destinations').put(dest);
  }

  await tx.objectStore('shorts').clear(); // clear old shorts
  for (const short of seedShorts) {
    await tx.objectStore('shorts').put(short);
  }

  // Force re-seed community content for the demo
  await tx.objectStore('community_posts').clear();
  for (const post of seedCommunityPosts) {
    await tx.objectStore('community_posts').put(post);
  }

  await tx.objectStore('community_reviews').clear();
  for (const review of seedCommunityReviews) {
    await tx.objectStore('community_reviews').put(review);
  }

  await tx.objectStore('traveler_profiles').clear();
  for (const profile of seedTravelerProfiles) {
    await tx.objectStore('traveler_profiles').put(profile);
  }
  
  await tx.done;
  console.log('Database seeded successfully.');
}
