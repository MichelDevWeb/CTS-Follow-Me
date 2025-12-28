import type { Location } from '@/types';
import { getMapboxToken } from './mapbox';

export interface PlacePrediction {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
  center?: [number, number]; // [lng, lat]
}

export async function searchPlaces(
  query: string,
  location?: { lat: number; lng: number }
): Promise<PlacePrediction[]> {
  if (!query || query.length < 2) return [];

  const accessToken = getMapboxToken();
  if (!accessToken) return [];

  const params = new URLSearchParams({
    access_token: accessToken,
    autocomplete: 'true',
    limit: '5',
    types: 'place,address,poi',
  });

  if (location) {
    params.append('proximity', `${location.lng},${location.lat}`);
  }

  try {
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?${params}`
    );

    if (!response.ok) {
      return [];
    }

    const data = await response.json();

    return (data.features || []).map((feature: {
      id: string;
      place_name: string;
      text: string;
      context?: Array<{ text: string }>;
      center: [number, number];
    }) => ({
      placeId: feature.id,
      description: feature.place_name,
      mainText: feature.text,
      secondaryText: feature.context?.map(c => c.text).join(', ') || '',
      center: feature.center,
    }));
  } catch {
    return [];
  }
}

export async function getPlaceDetails(placeId: string, center?: [number, number]): Promise<Location | null> {
  const accessToken = getMapboxToken();
  if (!accessToken) return null;

  // If we already have coordinates from the search, use them
  if (center) {
    const reverseResult = await reverseGeocode(center[1], center[0]);
    if (reverseResult) {
      return {
        ...reverseResult,
        placeId,
      };
    }
  }

  // If no coordinates provided, we can't look up by Mapbox place ID directly
  // Return null to trigger the fallback in the caller
  return null;
}

export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<Location | null> {
  const accessToken = getMapboxToken();
  if (!accessToken) return null;

  const params = new URLSearchParams({
    access_token: accessToken,
    types: 'address,place,poi',
    limit: '1',
  });

  try {
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json?${params}`
    );

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const feature = data.features?.[0];

    if (!feature) {
      return {
        coordinates: { lat, lng },
        address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
      };
    }

    return {
      coordinates: { lat, lng },
      address: feature.place_name,
      placeId: feature.id,
      name: feature.text,
    };
  } catch {
    return {
      coordinates: { lat, lng },
      address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
    };
  }
}

export async function getCurrentLocation(): Promise<Location | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(null);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const location = await reverseGeocode(latitude, longitude);
        resolve(location);
      },
      () => {
        resolve(null);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000,
      }
    );
  });
}
