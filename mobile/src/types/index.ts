// Shared TypeScript interfaces — used across API, screens, and hooks

export interface User {
  _id: string;
  email: string;
  name: string;
  provider?: 'email' | 'google' | 'apple';
  createdAt: string;
}

export interface GeoPoint {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude] — GeoJSON order
}

export interface Ride {
  _id: string;
  title: string;
  date: string;        // ISO string
  location: GeoPoint;
  distanceKm?: number;
  creatorId: { _id: string; name: string } | string;
  participants: Array<{ _id: string; name: string } | string>;
  createdAt: string;
}

export interface ApiResponse<T> {
  data: T;
  meta?: {
    page: number;
    limit: number;
    hasMore: boolean;
  };
}
