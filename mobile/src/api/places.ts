import Constants from 'expo-constants';

const API_KEY =
  (Constants.expoConfig?.extra as { googleMapsApiKey?: string } | undefined)?.googleMapsApiKey ?? '';

export type PlaceSuggestion = {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
};

export type PlaceLocation = {
  lat: number;
  lng: number;
  description: string;
};

export async function autocompletePlaces(query: string, signal?: AbortSignal): Promise<PlaceSuggestion[]> {
  if (!API_KEY || query.trim().length < 3) return [];
  const url = new URL('https://maps.googleapis.com/maps/api/place/autocomplete/json');
  url.searchParams.set('input', query);
  url.searchParams.set('types', '(cities)');
  url.searchParams.set('key', API_KEY);
  const res = await fetch(url.toString(), { signal });
  if (!res.ok) return [];
  const json = (await res.json()) as {
    status: string;
    predictions?: Array<{
      place_id: string;
      description: string;
      structured_formatting?: { main_text?: string; secondary_text?: string };
    }>;
  };
  if (json.status !== 'OK' || !json.predictions) return [];
  return json.predictions.slice(0, 5).map((p) => ({
    placeId: p.place_id,
    description: p.description,
    mainText: p.structured_formatting?.main_text ?? p.description,
    secondaryText: p.structured_formatting?.secondary_text ?? '',
  }));
}

export async function getPlaceLocation(placeId: string): Promise<PlaceLocation | null> {
  if (!API_KEY) return null;
  const url = new URL('https://maps.googleapis.com/maps/api/place/details/json');
  url.searchParams.set('place_id', placeId);
  url.searchParams.set('fields', 'geometry,name,formatted_address');
  url.searchParams.set('key', API_KEY);
  const res = await fetch(url.toString());
  if (!res.ok) return null;
  const json = (await res.json()) as {
    status: string;
    result?: {
      geometry?: { location?: { lat: number; lng: number } };
      name?: string;
      formatted_address?: string;
    };
  };
  if (json.status !== 'OK' || !json.result?.geometry?.location) return null;
  return {
    lat: json.result.geometry.location.lat,
    lng: json.result.geometry.location.lng,
    description: json.result.formatted_address ?? json.result.name ?? '',
  };
}
