import type { Ride } from '@/src/types/ride';

const DEFAULT_DURATION_MIN = 30;

export function isRideFinished(ride: Ride, now: Date = new Date()): boolean {
  const start = new Date(ride.date).getTime();
  const durationMs = (ride.estimatedDurationMin ?? DEFAULT_DURATION_MIN) * 60_000;
  return now.getTime() > start + durationMs;
}
