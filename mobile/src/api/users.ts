import { apiClient } from './client';
import type { BikeType } from './bikes';

export type Gender = 'male' | 'female' | 'other';

export type UserProfile = {
  id: string;
  email: string;
  name: string;
  username: string | null;
  age: number | null;
  gender: Gender | null;
  heightCm: number | null;
  weightKg: number | null;
  ftpWatts: number | null;
  vo2Max: number | null;
  notificationsEnabled: boolean;
  publicProfile: boolean;
  showAge: boolean;
  showGender: boolean;
  showHeight: boolean;
  showWeight: boolean;
  showFtp: boolean;
  showVo2Max: boolean;
  createdAt: string;
};

export type UpdateProfilePayload = Partial<{
  name: string;
  email: string;
  username: string | null;
  age: number | null;
  gender: Gender | null;
  heightCm: number | null;
  weightKg: number | null;
  ftpWatts: number | null;
  vo2Max: number | null;
  notificationsEnabled: boolean;
  publicProfile: boolean;
  showAge: boolean;
  showGender: boolean;
  showHeight: boolean;
  showWeight: boolean;
  showFtp: boolean;
  showVo2Max: boolean;
}>;

export type RideBuddyBike = {
  id: string;
  name: string;
  brand: string;
  model: string;
  type: BikeType;
  image: string | null;
};

export type RideBuddy = {
  id: string;
  name: string;
  username: string | null;
  publicProfile: boolean;
  age: number | null;
  gender: Gender | null;
  heightCm: number | null;
  weightKg: number | null;
  ftpWatts: number | null;
  vo2Max: number | null;
  ridesTogether: number;
  kmTogether: number;
  rideCount: number;
  totalKm: number;
  friendshipStatus: FriendshipStatus;
  bike: RideBuddyBike | null;
  bikes: RideBuddyBike[];
  feedbacks: RideFeedback[];
};

export type FriendshipStatus = 'none' | 'pending_sent' | 'pending_received' | 'friends';

export type FriendSummary = {
  id: string;
  name: string;
  username: string | null;
};

export type RideFeedback = {
  id: string;
  fromUserId: string;
  fromName: string;
  rideTitle: string;
  note: string;
  effort: number | null;
  feeling: number | null;
  createdAt: string;
};

export async function getMe(): Promise<UserProfile> {
  const { data } = await apiClient.get<UserProfile>('/auth/me');
  return data;
}

export async function updateMe(payload: UpdateProfilePayload): Promise<UserProfile> {
  const { data } = await apiClient.patch<UserProfile>('/auth/me', payload);
  return data;
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiClient.post('/auth/password', { currentPassword, newPassword });
}

export async function getRideBuddies(): Promise<RideBuddy[]> {
  const { data } = await apiClient.get<RideBuddy[]>('/rides/buddies');
  return data;
}

export async function getRideBuddy(id: string): Promise<RideBuddy> {
  const { data } = await apiClient.get<RideBuddy>(`/rides/buddies/${id}`);
  return data;
}

export async function getRiderProfile(id: string): Promise<RideBuddy> {
  const { data } = await apiClient.get<RideBuddy>(`/rides/riders/${id}`);
  return data;
}

export async function getFriends(): Promise<FriendSummary[]> {
  const { data } = await apiClient.get<FriendSummary[]>('/auth/friends');
  return data;
}

export async function getFriendRequests(): Promise<FriendSummary[]> {
  const { data } = await apiClient.get<FriendSummary[]>('/auth/friend-requests');
  return data;
}

export async function sendFriendRequest(id: string): Promise<{ ok: true; status: FriendshipStatus }> {
  const { data } = await apiClient.post<{ ok: true; status: FriendshipStatus }>(`/auth/friend-requests/${id}`);
  return data;
}

export async function acceptFriendRequest(id: string): Promise<void> {
  await apiClient.post(`/auth/friend-requests/${id}/accept`);
}

export async function declineFriendRequest(id: string): Promise<void> {
  await apiClient.delete(`/auth/friend-requests/${id}`);
}

export async function getMyRideFeedbacks(): Promise<RideFeedback[]> {
  const { data } = await apiClient.get<RideFeedback[]>('/rides/feedbacks/me');
  return data;
}
