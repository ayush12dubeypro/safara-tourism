import { User } from '../types/shorts.types';

export const CURRENT_USER: User = {
  id: 'demo-user-1',
  username: 'traveler_ayush',
  displayName: 'Ayush',
  avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ayush',
  followersCount: 152,
  followingCount: 34,
};

export const getCurrentUser = () => CURRENT_USER;
