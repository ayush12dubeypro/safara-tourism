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

function normalizeAudioMode(value: string): TravelShort['audioMode'] {
  return value === 'original' || value === 'soundtrack' ? value : 'silent';
}

const seedShorts: TravelShort[] = demoShortsData.map((d) => ({
  id: d.id,
  creatorId: d.demoCreator.username,
  videoUrl: d.videoUrl,
  thumbnailUrl: d.thumbnailUrl,
  audioMode: normalizeAudioMode(d.audioMode),
  audioUrl: d.audioUrl,
  audio: d.audio,
  caption: d.caption,
  hashtags: d.hashtags,
  category: d.category,
  destination: {
    id: `dest-${d.destination.toLowerCase().replace(/\s+/g, '-')}`,
    name: d.destination,
    country: d.country
  },
  likesCount: d.likesCount,
  commentsCount: d.commentsCount,
  savesCount: d.savesCount,
  sharesCount: d.sharesCount,
  likedByCurrentUser: false,
  savedByCurrentUser: false,
  createdAt: new Date(Date.now() - Math.floor(Math.random() * 1000000000)).toISOString()
}));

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
