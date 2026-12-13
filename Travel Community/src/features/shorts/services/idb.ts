import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { TravelShort, User, Comment, Destination } from '../types/shorts.types';
import { CommunityPost, CommunityReview, TravelerProfile } from '../../community/types/community.types';

export interface SafariShortsDB extends DBSchema {
  users: {
    key: string;
    value: User;
  };
  shorts: {
    key: string;
    value: TravelShort;
    indexes: { 'by-creator': string; 'by-created': string };
  };
  comments: {
    key: string;
    value: Comment;
    indexes: { 'by-target': string; 'by-created': string; };
  };
  likes: {
    key: string; // targetId_userId
    value: { id: string; targetId: string; userId: string; type: 'short' | 'comment' | 'post'; createdAt: string };
    indexes: { 'by-target': string; 'by-user': string };
  };
  saves: {
    key: string; // targetId_userId
    value: { id: string; targetId: string; userId: string; type: 'short' | 'post' | 'review'; createdAt: string };
    indexes: { 'by-target': string; 'by-user': string };
  };
  follows: {
    key: string; // followerId_creatorId
    value: { id: string; followerId: string; creatorId: string; createdAt: string };
    indexes: { 'by-follower': string; 'by-creator': string };
  };
  destinations: {
    key: string;
    value: Destination;
  };
  community_posts: {
    key: string;
    value: CommunityPost;
    indexes: { 'by-created': string; 'by-category': string };
  };
  community_reviews: {
    key: string;
    value: CommunityReview;
    indexes: { 'by-created': string; 'by-destination': string };
  };
  traveler_profiles: {
    key: string;
    value: TravelerProfile;
  };
  connections: {
    key: string; // senderId_receiverId
    value: { id: string; senderId: string; receiverId: string; status: 'requested' | 'connected'; createdAt: string };
    indexes: { 'by-user': string };
  };
}


let dbPromise: Promise<IDBPDatabase<SafariShortsDB>> | null = null;
const DB_NAME = 'safara_db';
const DB_VERSION = 6;

export async function getDB() {
  if (typeof window === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = openDB<SafariShortsDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, newVersion, transaction) {
        if (!db.objectStoreNames.contains('users')) db.createObjectStore('users', { keyPath: 'id' });
        
        if (!db.objectStoreNames.contains('shorts')) {
          const shortsStore = db.createObjectStore('shorts', { keyPath: 'id' });
          shortsStore.createIndex('by-creator', 'creatorId');
          shortsStore.createIndex('by-created', 'createdAt');
        }

        if (!db.objectStoreNames.contains('comments')) {
          const commentsStore = db.createObjectStore('comments', { keyPath: 'id' });
          commentsStore.createIndex('by-target', 'targetId');
          commentsStore.createIndex('by-created', 'createdAt');
        } else {
          // Migration: if comments store exists but missing the new index
          const commentsStore = transaction.objectStore('comments');
          const legacyCommentsStore = commentsStore as unknown as {
            indexNames: DOMStringList;
            deleteIndex(name: string): void;
          };
          // We used to have 'by-short', delete it if present
          if (legacyCommentsStore.indexNames.contains('by-short')) {
            legacyCommentsStore.deleteIndex('by-short');
          }
          if (!commentsStore.indexNames.contains('by-target')) {
            commentsStore.createIndex('by-target', 'targetId');
          }
        }

        if (!db.objectStoreNames.contains('likes')) {
          const likesStore = db.createObjectStore('likes', { keyPath: 'id' });
          likesStore.createIndex('by-target', 'targetId');
          likesStore.createIndex('by-user', 'userId');
        }

        if (!db.objectStoreNames.contains('saves')) {
          const savesStore = db.createObjectStore('saves', { keyPath: 'id' });
          savesStore.createIndex('by-target', 'targetId');
          savesStore.createIndex('by-user', 'userId');
        }

        if (!db.objectStoreNames.contains('follows')) {
          const followsStore = db.createObjectStore('follows', { keyPath: 'id' });
          followsStore.createIndex('by-follower', 'followerId');
          followsStore.createIndex('by-creator', 'creatorId');
        }
        
        if (!db.objectStoreNames.contains('destinations')) {
          db.createObjectStore('destinations', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('community_posts')) {
          const postsStore = db.createObjectStore('community_posts', { keyPath: 'id' });
          postsStore.createIndex('by-created', 'createdAt');
          postsStore.createIndex('by-category', 'category');
        }

        if (!db.objectStoreNames.contains('community_reviews')) {
          const reviewsStore = db.createObjectStore('community_reviews', { keyPath: 'id' });
          reviewsStore.createIndex('by-created', 'createdAt');
          reviewsStore.createIndex('by-destination', 'destinationId');
        }

        if (!db.objectStoreNames.contains('traveler_profiles')) {
          db.createObjectStore('traveler_profiles', { keyPath: 'id' });
        }

        if (!db.objectStoreNames.contains('connections')) {
          const connectionsStore = db.createObjectStore('connections', { keyPath: 'id' });
          connectionsStore.createIndex('by-user', 'senderId');
        }
      },
    });
  }
  return dbPromise;
}
