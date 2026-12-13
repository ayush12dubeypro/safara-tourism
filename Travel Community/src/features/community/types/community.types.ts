

export type CommunityPost = {
  id: string;
  authorId: string;
  title: string;
  content: string;
  category: string;
  destinationId?: string;
  images: string[];
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  likedByCurrentUser: boolean;
  savedByCurrentUser: boolean;
  createdAt: string;
};

export type CommunityReview = {
  id: string;
  authorId: string;
  destinationId: string;
  title: string;
  content: string;
  overallRating: number;
  safetyRating?: number;
  valueRating?: number;
  cleanlinessRating?: number;
  travelTips: string[];
  travelType: string;
  dateVisited: string;
  helpfulCount: number;
  markedHelpfulByCurrentUser: boolean;
  images: string[];
  createdAt: string;
};

export type TravelerProfile = {
  id: string; // Same as User ID
  bio: string;
  currentDestinationId?: string;
  upcomingDestinationId?: string;
  travelDates?: string;
  languages: string[];
  interests: string[];
  lookingFor: string[];
  travelerType: string;
  connectionStatus: 'none' | 'requested' | 'connected';
};
