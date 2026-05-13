import { apiClient } from './client';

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
}>;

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
