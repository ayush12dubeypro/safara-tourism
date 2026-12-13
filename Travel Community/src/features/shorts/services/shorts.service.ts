import { getDB } from './idb';
import { TravelShort, User, Comment } from '../types/shorts.types';
import { CURRENT_USER } from './current-user.service';

export const shortsService = {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async getFeed(
    type: 'For You' | 'Following' | 'Nearby' | 'Trending' = 'For You',
    page: number = 1,
    limit: number = 10
  ): Promise<TravelShort[]> {
    const db = await getDB();
    if (!db) return [];
    
    // In a real app, this would query based on type. 
    // For local dev, we just return all shorts sorted by createdAt desc, with pagination.
    const allShorts = await db.getAllFromIndex('shorts', 'by-created');
    const sorted = allShorts.reverse(); // Newest first
    const startIndex = (page - 1) * limit;
    return sorted.slice(startIndex, startIndex + limit);
  },

  async likeShort(shortId: string): Promise<void> {
    const db = await getDB();
    if (!db) return;
    
    const short = await db.get('shorts', shortId);
    if (!short) return;
    
    const likeId = `${shortId}_${CURRENT_USER.id}`;
    const existing = await db.get('likes', likeId);
    
    const tx = db.transaction(['shorts', 'likes'], 'readwrite');
    if (!existing) {
      short.likesCount += 1;
      short.likedByCurrentUser = true;
      await tx.objectStore('likes').put({
        id: likeId,
        targetId: shortId,
        userId: CURRENT_USER.id,
        type: 'short',
        createdAt: new Date().toISOString()
      });
    } else {
      short.likesCount = Math.max(0, short.likesCount - 1);
      short.likedByCurrentUser = false;
      await tx.objectStore('likes').delete(likeId);
    }
    await tx.objectStore('shorts').put(short);
    await tx.done;
  },

  async saveShort(shortId: string): Promise<void> {
    const db = await getDB();
    if (!db) return;
    
    const short = await db.get('shorts', shortId);
    if (!short) return;
    
    const saveId = `${shortId}_${CURRENT_USER.id}`;
    const existing = await db.get('saves', saveId);
    
    const tx = db.transaction(['shorts', 'saves'], 'readwrite');
    if (!existing) {
      short.savesCount += 1;
      short.savedByCurrentUser = true;
      await tx.objectStore('saves').put({
        id: saveId,
        targetId: shortId,
        userId: CURRENT_USER.id,
        type: 'short',
        createdAt: new Date().toISOString()
      });
    } else {
      short.savesCount = Math.max(0, short.savesCount - 1);
      short.savedByCurrentUser = false;
      await tx.objectStore('saves').delete(saveId);
    }
    await tx.objectStore('shorts').put(short);
    await tx.done;
  },

  async getComments(shortId: string): Promise<Comment[]> {
    const db = await getDB();
    if (!db) return [];
    
    const comments = await db.getAllFromIndex('comments', 'by-target', shortId);
    return comments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async addComment(shortId: string, text: string): Promise<Comment | null> {
    const db = await getDB();
    if (!db) return null;
    
    const comment: Comment = {
      id: `comment-${Date.now()}`,
      targetId: shortId,
      targetType: 'short',
      userId: CURRENT_USER.id,
      text,
      likesCount: 0,
      likedByCurrentUser: false,
      createdAt: new Date().toISOString()
    };
    
    const tx = db.transaction(['comments', 'shorts'], 'readwrite');
    await tx.objectStore('comments').put(comment);
    
    const short = await tx.objectStore('shorts').get(shortId);
    if (short) {
      short.commentsCount += 1;
      await tx.objectStore('shorts').put(short);
    }
    
    await tx.done;
    return comment;
  },
  
  async getUser(userId: string): Promise<User | null> {
    const db = await getDB();
    if (!db) return null;
    return await db.get('users', userId) || null;
  },
  
  async toggleFollow(creatorId: string): Promise<boolean> {
    const db = await getDB();
    if (!db) return false;
    
    const followId = `${CURRENT_USER.id}_${creatorId}`;
    const existing = await db.get('follows', followId);
    
    const tx = db.transaction(['follows', 'users'], 'readwrite');
    const creator = await tx.objectStore('users').get(creatorId);
    let isFollowing = false;
    
    if (creator) {
      if (!existing) {
        creator.followersCount += 1;
        await tx.objectStore('follows').put({
          id: followId,
          followerId: CURRENT_USER.id,
          creatorId,
          createdAt: new Date().toISOString()
        });
        isFollowing = true;
      } else {
        creator.followersCount = Math.max(0, creator.followersCount - 1);
        await tx.objectStore('follows').delete(followId);
        isFollowing = false;
      }
      await tx.objectStore('users').put(creator);
    }
    await tx.done;
    return isFollowing;
  },
  
  async isFollowing(creatorId: string): Promise<boolean> {
    const db = await getDB();
    if (!db) return false;
    
    const followId = `${CURRENT_USER.id}_${creatorId}`;
    const existing = await db.get('follows', followId);
    return !!existing;
  }
};
