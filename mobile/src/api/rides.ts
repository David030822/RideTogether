import { apiClient } from './client';
import type { CompleteRidePayload, CreateRidePayload, MyRidesResponse, Ride, UpdateRidePayload } from '../types/ride';

export async function createRide(payload: CreateRidePayload): Promise<Ride> {
  const { data } = await apiClient.post<Ride>('/rides', payload);
  return data;
}

export async function getNearbyRides(
  lat: number,
  lng: number,
  radiusKm: number | null = 50,
  filters?: { date?: string; startDate?: string; endDate?: string; type?: string; all?: boolean },
): Promise<Ride[]> {
  const { data } = await apiClient.get<Ride[]>('/rides/nearby', {
    params: { lat, lng, ...(radiusKm == null ? {} : { radiusKm }), ...filters },
  });
  return data;
}

export async function getMyRides(): Promise<MyRidesResponse> {
  const { data } = await apiClient.get<MyRidesResponse>('/rides/my');
  return data;
}

export async function getRide(id: string): Promise<Ride> {
  const { data } = await apiClient.get<Ride>(`/rides/${id}`);
  return data;
}

export async function getSavedRides(): Promise<Ride[]> {
  const { data } = await apiClient.get<Ride[]>('/rides/saved');
  return data;
}

export async function isRideSaved(id: string): Promise<boolean> {
  const { data } = await apiClient.get<{ saved: boolean }>(`/rides/${id}/saved`);
  return data.saved;
}

export async function saveRide(id: string): Promise<void> {
  await apiClient.post(`/rides/${id}/save`);
}

export async function unsaveRide(id: string): Promise<void> {
  await apiClient.delete(`/rides/${id}/save`);
}

export async function joinRide(id: string): Promise<Ride> {
  const { data } = await apiClient.post<Ride>(`/rides/${id}/join`);
  return data;
}

export async function leaveRide(id: string): Promise<Ride> {
  const { data } = await apiClient.delete<Ride>(`/rides/${id}/join`);
  return data;
}

export async function updateRide(id: string, payload: UpdateRidePayload): Promise<Ride> {
  const { data } = await apiClient.patch<Ride>(`/rides/${id}`, payload);
  return data;
}

export async function completeRide(id: string, payload: CompleteRidePayload): Promise<Ride> {
  const { data } = await apiClient.patch<Ride>(`/rides/${id}/complete`, payload);
  return data;
}

export async function missRide(id: string): Promise<Ride> {
  const { data } = await apiClient.patch<Ride>(`/rides/${id}/miss`);
  return data;
}

export async function deleteRide(id: string): Promise<void> {
  await apiClient.delete(`/rides/${id}`);
}
