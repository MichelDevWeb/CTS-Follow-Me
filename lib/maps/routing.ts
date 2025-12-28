import type { Location, RouteOption, RouteStep, RouteType, RouteRequest } from '@/types';
import { getMapboxToken } from './mapbox';

interface MapboxDirectionsLeg {
  distance: number;
  duration: number;
  duration_typical?: number;
  steps: MapboxDirectionsStep[];
  summary: string;
}

interface MapboxDirectionsStep {
  distance: number;
  duration: number;
  geometry: {
    coordinates: [number, number][];
    type: string;
  };
  maneuver: {
    bearing_after: number;
    bearing_before: number;
    instruction: string;
    location: [number, number];
    modifier?: string;
    type: string;
  };
  name: string;
}

interface MapboxDirectionsRoute {
  distance: number;
  duration: number;
  duration_typical?: number;
  geometry: {
    coordinates: [number, number][];
    type: string;
  };
  legs: MapboxDirectionsLeg[];
  weight: number;
  weight_name: string;
}

function formatDistance(meters: number): { value: number; text: string } {
  if (meters < 1000) {
    return { value: meters, text: `${Math.round(meters)} m` };
  }
  const km = meters / 1000;
  return { value: meters, text: `${km.toFixed(1)} km` };
}

function formatDuration(seconds: number): { value: number; text: string } {
  if (seconds < 60) {
    return { value: seconds, text: `${Math.round(seconds)} sec` };
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return { value: seconds, text: `${minutes} min` };
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return { value: seconds, text: `${hours} hr ${remainingMinutes} min` };
}

function convertStep(step: MapboxDirectionsStep, index: number): RouteStep {
  return {
    id: `step-${index}`,
    instructions: step.maneuver.instruction || '',
    distance: formatDistance(step.distance),
    duration: formatDuration(step.duration),
    startLocation: {
      lng: step.maneuver.location[0],
      lat: step.maneuver.location[1],
    },
    endLocation: {
      lng: step.geometry.coordinates[step.geometry.coordinates.length - 1]?.[0] || step.maneuver.location[0],
      lat: step.geometry.coordinates[step.geometry.coordinates.length - 1]?.[1] || step.maneuver.location[1],
    },
    maneuver: step.maneuver.type + (step.maneuver.modifier ? `-${step.maneuver.modifier}` : ''),
    polyline: '', // Mapbox provides coordinates, not polyline
  };
}

function convertRoute(
  route: MapboxDirectionsRoute,
  type: RouteType,
  index: number
): RouteOption {
  const leg = route.legs[0];

  // Calculate duration in traffic (using typical duration if available)
  const durationInTraffic = route.duration_typical 
    ? formatDuration(route.duration)
    : undefined;

  return {
    id: `route-${type}-${index}`,
    type,
    polyline: '', // We'll use geometry.coordinates instead
    geometry: route.geometry,
    distance: formatDistance(route.distance),
    duration: formatDuration(route.duration_typical || route.duration),
    durationInTraffic,
    steps: leg.steps.map((step, i) => convertStep(step, i)),
    warnings: [],
    copyrights: '© Mapbox',
  };
}

export async function calculateRoute(
  request: RouteRequest
): Promise<RouteOption[]> {
  const accessToken = getMapboxToken();
  if (!accessToken) {
    throw new Error('Mapbox access token not configured');
  }

  const coordinates = `${request.origin.coordinates.lng},${request.origin.coordinates.lat};${request.destination.coordinates.lng},${request.destination.coordinates.lat}`;

  const params = new URLSearchParams({
    access_token: accessToken,
    alternatives: 'true',
    geometries: 'geojson',
    overview: 'full',
    steps: 'true',
    annotations: 'duration,distance,congestion',
  });

  // Add exclude options
  const exclude: string[] = [];
  if (request.avoidTolls) exclude.push('toll');
  if (request.avoidHighways) exclude.push('motorway');
  if (exclude.length > 0) {
    params.append('exclude', exclude.join(','));
  }

  const response = await fetch(
    `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coordinates}?${params}`
  );

  if (!response.ok) {
    throw new Error('Failed to fetch directions from Mapbox');
  }

  const data = await response.json();

  if (data.code !== 'Ok') {
    throw new Error(`Directions request failed: ${data.message || data.code}`);
  }

  const routes = data.routes.map((route: MapboxDirectionsRoute, index: number) => {
    // Determine route type based on characteristics
    let type: RouteType = 'fastest';
    if (index === 1) type = 'shortest';
    if (index === 2) type = 'safest';

    return convertRoute(route, type, index);
  });

  // Sort by duration (fastest first)
  routes.sort((a: RouteOption, b: RouteOption) => a.duration.value - b.duration.value);

  return routes;
}

export async function calculateMultipleRouteTypes(
  origin: Location,
  destination: Location,
  avoidTolls: boolean = false,
  avoidHighways: boolean = false
): Promise<RouteOption[]> {
  const baseRequest: RouteRequest = {
    origin,
    destination,
    avoidTolls,
    avoidHighways,
  };

  try {
    const routes = await calculateRoute(baseRequest);
    return routes;
  } catch {
    return [];
  }
}

export function getManeuverIcon(maneuver: string | undefined): string {
  const icons: Record<string, string> = {
    'turn-left': '↰',
    'turn-right': '↱',
    'turn-slight left': '↖',
    'turn-slight right': '↗',
    'turn-sharp left': '↩',
    'turn-sharp right': '↪',
    'uturn': '⤺',
    'merge-left': '⤵',
    'merge-right': '⤵',
    'fork-left': '⑂',
    'fork-right': '⑂',
    'off ramp-left': '↳',
    'off ramp-right': '↲',
    'on ramp-left': '↳',
    'on ramp-right': '↲',
    'rotary': '↻',
    'roundabout': '↻',
    'depart': '🚗',
    'arrive': '🏁',
    'continue': '↑',
    'straight': '↑',
  };

  return icons[maneuver || ''] || '→';
}
