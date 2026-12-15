export type TravelShort = {
  id: string;
  creatorId: string;
  videoUrl: string;
  youtubeId?: string;
  thumbnailUrl?: string;
  
  audioMode: "original" | "soundtrack" | "silent";
  audioUrl?: string;
  audio?: {
    id?: string;
    title?: string;
    artist?: string;
    provider?: string;
    sourceUrl?: string;
  };

  caption: string;
  destination?: {
    id: string;
    name: string;
    city?: string;
    state?: string;
    country: string;
    latitude?: number;
    longitude?: number;
  };
  hashtags: string[];
  category?: string;
  likesCount: number;
  commentsCount: number;
  savesCount: number;
  sharesCount: number;
  likedByCurrentUser: boolean;
  savedByCurrentUser: boolean;
  createdAt: string;
};

export type User = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl?: string;
  followersCount: number;
  followingCount: number;
};

export type Comment = {
  id: string;
  targetId: string;
  targetType: 'short' | 'post' | 'review';
  userId: string;
  text: string;
  likesCount: number;
  likedByCurrentUser: boolean;
  createdAt: string;
  replyToId?: string;
};

export type Destination = {
  id: string;
  name: string;
  state?: string;
  country: string;
  latitude?: number;
  longitude?: number;
  bestSeason?: string;
  averageCost?: string;
  recommendedDuration?: string;
  rating?: number;
};
