import { getDB } from '../../shorts/services/idb';
import { CommunityPost, CommunityReview, TravelerProfile } from '../types/community.types';
import { CURRENT_USER } from '../../shorts/services/current-user.service';

export const communityService = {
  // --- FORUM POSTS ---
  async getPosts(): Promise<CommunityPost[]> {
    const db = await getDB();
    if (!db) return [];
    const posts = await db.getAllFromIndex('community_posts', 'by-created');
    return posts.reverse();
  },

  async getPostById(id: string): Promise<CommunityPost | null> {
    const db = await getDB();
    if (!db) return null;
    return (await db.get('community_posts', id)) || null;
  },

  async createPost(post: Omit<CommunityPost, 'id' | 'authorId' | 'createdAt' | 'likesCount' | 'commentsCount' | 'viewsCount' | 'likedByCurrentUser' | 'savedByCurrentUser'>): Promise<CommunityPost | null> {
    const db = await getDB();
    if (!db) return null;

    const newPost: CommunityPost = {
      ...post,
      id: `post-${Date.now()}`,
      authorId: CURRENT_USER.id,
      likesCount: 0,
      commentsCount: 0,
      viewsCount: 0,
      likedByCurrentUser: false,
      savedByCurrentUser: false,
      createdAt: new Date().toISOString()
    };

    await db.put('community_posts', newPost);
    return newPost;
  },

  async likePost(postId: string): Promise<void> {
    const db = await getDB();
    if (!db) return;
    const post = await db.get('community_posts', postId);
    if (!post) return;

    const likeId = `${postId}_${CURRENT_USER.id}`;
    const existing = await db.get('likes', likeId);

    const tx = db.transaction(['community_posts', 'likes'], 'readwrite');
    if (!existing) {
      post.likesCount += 1;
      post.likedByCurrentUser = true;
      await tx.objectStore('likes').put({
        id: likeId,
        targetId: postId,
        userId: CURRENT_USER.id,
        type: 'post',
        createdAt: new Date().toISOString()
      });
    } else {
      post.likesCount = Math.max(0, post.likesCount - 1);
      post.likedByCurrentUser = false;
      await tx.objectStore('likes').delete(likeId);
    }
    await tx.objectStore('community_posts').put(post);
    await tx.done;
  },

  // --- REVIEWS ---
  async getReviews(): Promise<CommunityReview[]> {
    const db = await getDB();
    if (!db) return [];
    const reviews = await db.getAllFromIndex('community_reviews', 'by-created');
    return reviews.reverse();
  },

  async createReview(review: Omit<CommunityReview, 'id' | 'authorId' | 'createdAt' | 'helpfulCount' | 'markedHelpfulByCurrentUser'>): Promise<CommunityReview | null> {
    const db = await getDB();
    if (!db) return null;

    const newReview: CommunityReview = {
      ...review,
      id: `review-${Date.now()}`,
      authorId: CURRENT_USER.id,
      helpfulCount: 0,
      markedHelpfulByCurrentUser: false,
      createdAt: new Date().toISOString()
    };

    await db.put('community_reviews', newReview);
    return newReview;
  },

  async markReviewHelpful(reviewId: string): Promise<void> {
    const db = await getDB();
    if (!db) return;
    const review = await db.get('community_reviews', reviewId);
    if (!review) return;

    const likeId = `${reviewId}_${CURRENT_USER.id}`;
    const existing = await db.get('likes', likeId);

    const tx = db.transaction(['community_reviews', 'likes'], 'readwrite');
    if (!existing) {
      review.helpfulCount += 1;
      review.markedHelpfulByCurrentUser = true;
      await tx.objectStore('likes').put({
        id: likeId,
        targetId: reviewId,
        userId: CURRENT_USER.id,
        type: 'post', // reusing post type for helpful marks
        createdAt: new Date().toISOString()
      });
    } else {
      review.helpfulCount = Math.max(0, review.helpfulCount - 1);
      review.markedHelpfulByCurrentUser = false;
      await tx.objectStore('likes').delete(likeId);
    }
    await tx.objectStore('community_reviews').put(review);
    await tx.done;
  },

  // --- PROFILES & CONNECT ---
  async getTravelers(): Promise<TravelerProfile[]> {
    const db = await getDB();
    if (!db) return [];
    return await db.getAll('traveler_profiles');
  },

  async getProfile(userId: string): Promise<TravelerProfile | null> {
    const db = await getDB();
    if (!db) return null;
    return (await db.get('traveler_profiles', userId)) || null;
  }
};
