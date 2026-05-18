export type RideType = 'ROAD' | 'GRAVEL' | 'MTB' | 'CASUAL';

export interface RideUser {
  _id: string;
  name: string;
  email: string;
}

export interface Ride {
  _id: string;
  title: string;
  date: string;
  location: { type: 'Point'; coordinates: [number, number] };
  locationName?: string;
  distanceKm?: number;
  type: RideType;
  paceMinKph?: number;
  paceMaxKph?: number;
  maxRiders?: number;
  description?: string;
  creatorId: RideUser | string;
  participants: (RideUser | string)[];
  estimatedDurationMin?: number;
  completed?: boolean;
  missed?: boolean;
  actualDistanceKm?: number;
  actualDurationMin?: number;
  avgSpeedKph?: number;
  effort?: number;
  feeling?: number;
  completionNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRidePayload {
  title: string;
  date: string;
  lat: number;
  lng: number;
  locationName?: string;
  distanceKm?: number;
  type?: RideType;
  paceMinKph?: number;
  paceMaxKph?: number;
  maxRiders?: number;
  description?: string;
  estimatedDurationMin?: number;
}

export interface UpdateRidePayload {
  title?: string;
  date?: string;
  lat?: number;
  lng?: number;
  locationName?: string;
  distanceKm?: number;
  type?: RideType;
  paceMinKph?: number;
  paceMaxKph?: number;
  maxRiders?: number;
  description?: string;
  estimatedDurationMin?: number;
}

export interface CompleteRidePayload {
  actualDistanceKm?: number;
  actualDurationMin?: number;
  effort?: number;
  feeling?: number;
  notes?: string;
}

export interface MyRidesResponse {
  created: Ride[];
  joined: Ride[];
}
