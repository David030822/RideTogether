import { apiClient } from './client';

export const BIKE_TYPES = ['road', 'gravel', 'mtb', 'e-bike'] as const;
export type BikeType = (typeof BIKE_TYPES)[number];

export type Bike = {
  _id: string;
  ownerId: string;
  name: string;
  brand: string;
  model: string;
  type: BikeType;
  frameMaterial: string | null;
  groupset: string | null;
  shifting: string | null;
  weightKg: number | null;
  image: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateBikePayload = {
  name: string;
  brand: string;
  model: string;
  type: BikeType;
  frameMaterial?: string | null;
  groupset?: string | null;
  shifting?: string | null;
  weightKg?: number | null;
  image?: string | null;
};

export type UpdateBikePayload = Partial<CreateBikePayload>;

export async function listBikes(): Promise<Bike[]> {
  const { data } = await apiClient.get<Bike[]>('/bikes');
  return data;
}

export async function getBike(id: string): Promise<Bike> {
  const { data } = await apiClient.get<Bike>(`/bikes/${id}`);
  return data;
}

export async function createBike(payload: CreateBikePayload): Promise<Bike> {
  const { data } = await apiClient.post<Bike>('/bikes', payload);
  return data;
}

export async function updateBike(id: string, payload: UpdateBikePayload): Promise<Bike> {
  const { data } = await apiClient.patch<Bike>(`/bikes/${id}`, payload);
  return data;
}

export async function deleteBike(id: string): Promise<void> {
  await apiClient.delete(`/bikes/${id}`);
}
