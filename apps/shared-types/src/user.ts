export interface User {
  id?: string;
  username?: string;
  phone?: string;
  email?: string;
  nickname?: string;
  avatar?: string;
  password?: string;
  status?: number;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserLoggedCacheItem {
  account?: string;
  password?: string;
  lastLoginDate: number;
}
