import { NextRequest, NextResponse } from 'next/server';
import type { Location, RouteOption, RouteType } from '@/types';

// Mapbox Directions API types
interface MapboxDirectionsResponse {
  code: string;
  message?: string;
  routes: Array<{
    distance: number;
    duration: number;
    duration_typical?: number;
    geometry: {
      coordinates: [number, number][];
      type: string;
    };
    legs: Array<{
      distance: number;
      duration: number;
      duration_typical?: number;
      steps: Array<{
        distance: number;
        duration: number;
        geometry: {
          coordinates: [number, number][];
          type: string;
        };
        maneuver: {
          instruction: string;
          location: [number, number];
          modifier?: string;
          type: string;
        };
        name: string;
      }>;
      summary: string;
    }>;
    weight: number;
    weight_name: string;
  }>;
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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { origin, destination, avoidTolls, avoidHighways } = body as {
      origin: Location;
      destination: Location;
      avoidTolls?: boolean;
      avoidHighways?: boolean;
    };

    if (!origin || !destination) {
      return NextResponse.json(
        { error: 'Origin and destination are required' },
        { status: 400 }
      );
    }

    const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!accessToken) {
      return NextResponse.json(
        { error: 'Mapbox access token not configured' },
        { status: 500 }
      );
    }

    // Build the request URL
    const coordinates = `${origin.coordinates.lng},${origin.coordinates.lat};${destination.coordinates.lng},${destination.coordinates.lat}`;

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
    if (avoidTolls) exclude.push('toll');
    if (avoidHighways) exclude.push('motorway');
    if (exclude.length > 0) {
      params.append('exclude', exclude.join(','));
    }

    const response = await fetch(
      `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${coordinates}?${params}`
    );

    if (!response.ok) {
      throw new Error('Failed to fetch directions from Mapbox');
    }

    const data: MapboxDirectionsResponse = await response.json();

    if (data.code !== 'Ok') {
      return NextResponse.json(
        { error: `Directions API error: ${data.message || data.code}` },
        { status: 400 }
      );
    }

    // Convert to our RouteOption format
    const routes: RouteOption[] = data.routes.map((route, index) => {
      const leg = route.legs[0];
      const type: RouteType = index === 0 ? 'fastest' : index === 1 ? 'shortest' : 'safest';

      return {
        id: `route-${type}-${index}`,
        type,
        polyline: '',
        geometry: route.geometry,
        distance: formatDistance(route.distance),
        duration: formatDuration(route.duration_typical || route.duration),
        durationInTraffic: route.duration_typical
          ? formatDuration(route.duration)
          : undefined,
        steps: leg.steps.map((step, stepIndex) => ({
          id: `step-${stepIndex}`,
          instructions: step.maneuver.instruction,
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
          polyline: '',
        })),
        warnings: [],
        copyrights: '© Mapbox',
      };
    });

    // Sort by duration (fastest first)
    routes.sort((a, b) => {
      const aDuration = a.durationInTraffic?.value || a.duration.value;
      const bDuration = b.durationInTraffic?.value || b.duration.value;
      return aDuration - bDuration;
    });

    return NextResponse.json({ routes });
  } catch (error) {
    console.error('Route calculation error:', error);
    return NextResponse.json(
      { error: 'Failed to calculate routes' },
      { status: 500 }
    );
  }
}
