import type { Coordinates, IncidentType } from '@/types';

// Map styles
export const MAPBOX_DARK_STYLE = 'mapbox://styles/mapbox/dark-v11';
export const MAPBOX_LIGHT_STYLE = 'mapbox://styles/mapbox/light-v11';
export const MAPBOX_NAVIGATION_DAY = 'mapbox://styles/mapbox/navigation-day-v1';
export const MAPBOX_NAVIGATION_NIGHT = 'mapbox://styles/mapbox/navigation-night-v1';

// Default center (Ho Chi Minh City)
export const DEFAULT_CENTER: [number, number] = [106.7009, 10.7769]; // [lng, lat]
export const DEFAULT_ZOOM = 13;

// Marker colors
export const MARKER_COLORS = {
  origin: '#22c55e',
  destination: '#ef4444',
  waypoint: '#3b82f6',
};

// Incident colors
export const INCIDENT_COLORS: Record<IncidentType, string> = {
  accident: '#ef4444',
  closure: '#8b5cf6',
  hazard: '#f59e0b',
  construction: '#6366f1',
};

// Traffic colors
export const TRAFFIC_COLORS = {
  low: '#22c55e',
  moderate: '#eab308',
  heavy: '#f97316',
  severe: '#ef4444',
};

// Decode polyline from Mapbox Directions API (uses standard polyline encoding)
export function decodePolyline(encoded: string): [number, number][] {
  if (!encoded) return [];
  
  const coordinates: [number, number][] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let b: number;
    let shift = 0;
    let result = 0;

    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;

    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    const dlng = result & 1 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    coordinates.push([lng / 1e5, lat / 1e5]); // Mapbox uses [lng, lat]
  }

  return coordinates;
}

// Convert coordinates to Mapbox format
export function toMapboxCoords(coords: Coordinates): [number, number] {
  return [coords.lng, coords.lat];
}

// Convert Mapbox coordinates to our format
export function fromMapboxCoords(coords: [number, number]): Coordinates {
  return { lng: coords[0], lat: coords[1] };
}

// Calculate bounds for a set of coordinates
export function calculateBounds(
  points: Coordinates[]
): [[number, number], [number, number]] {
  if (points.length === 0) {
    return [DEFAULT_CENTER, DEFAULT_CENTER];
  }

  let minLng = points[0].lng;
  let maxLng = points[0].lng;
  let minLat = points[0].lat;
  let maxLat = points[0].lat;

  points.forEach((point) => {
    minLng = Math.min(minLng, point.lng);
    maxLng = Math.max(maxLng, point.lng);
    minLat = Math.min(minLat, point.lat);
    maxLat = Math.max(maxLat, point.lat);
  });

  return [
    [minLng, minLat], // Southwest
    [maxLng, maxLat], // Northeast
  ];
}

// Get the Mapbox access token
export function getMapboxToken(): string {
  return process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || '';
}

// Get incident color
export function getIncidentColor(type: IncidentType): string {
  return INCIDENT_COLORS[type] || '#6b7280';
}

// Terrain source for 3D mode
export const TERRAIN_SOURCE = 'mapbox://mapbox.mapbox-terrain-dem-v1';

// Get map style based on theme
export function getMapStyle(theme: 'dark' | 'light' | 'satellite' | 'streets'): string {
  const styles: Record<string, string> = {
    dark: MAPBOX_DARK_STYLE,
    light: MAPBOX_LIGHT_STYLE,
    satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
    streets: 'mapbox://styles/mapbox/streets-v12',
  };
  return styles[theme] || MAPBOX_DARK_STYLE;
}

