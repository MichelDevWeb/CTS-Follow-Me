import { NextRequest, NextResponse } from 'next/server';

interface PlacePrediction {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
  center?: [number, number];
}

interface PlaceDetails {
  coordinates: { lat: number; lng: number };
  address: string;
  placeId: string;
  name?: string;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('query');
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');

    if (!query) {
      return NextResponse.json({ predictions: [] });
    }

    const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!accessToken) {
      return NextResponse.json(
        { error: 'Mapbox access token not configured' },
        { status: 500 }
      );
    }

    // Build geocoding request
    const params = new URLSearchParams({
      access_token: accessToken,
      autocomplete: 'true',
      limit: '5',
      types: 'place,address,poi',
    });

    if (lat && lng) {
      params.append('proximity', `${lng},${lat}`);
    }

    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?${params}`
    );

    if (!response.ok) {
      throw new Error('Failed to fetch place predictions');
    }

    const data = await response.json();

    const predictions: PlacePrediction[] = (data.features || []).map(
      (feature: {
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
      })
    );

    return NextResponse.json({ predictions });
  } catch (error) {
    console.error('Places search error:', error);
    return NextResponse.json(
      { error: 'Failed to search places' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { placeId, center } = body as { placeId: string; center?: [number, number] };

    if (!placeId && !center) {
      return NextResponse.json(
        { error: 'Place ID or center coordinates are required' },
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

    // If we have coordinates, do reverse geocoding
    if (center) {
      const params = new URLSearchParams({
        access_token: accessToken,
        types: 'address,place,poi',
        limit: '1',
      });

      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${center[0]},${center[1]}.json?${params}`
      );

      if (!response.ok) {
        throw new Error('Failed to fetch place details');
      }

      const data = await response.json();
      const feature = data.features?.[0];

      const details: PlaceDetails = {
        coordinates: {
          lng: center[0],
          lat: center[1],
        },
        address: feature?.place_name || `${center[1].toFixed(6)}, ${center[0].toFixed(6)}`,
        placeId: feature?.id || placeId,
        name: feature?.text,
      };

      return NextResponse.json({ place: details });
    }

    // If only placeId, we need to search for it
    // Mapbox place IDs are complex, return a minimal response
    return NextResponse.json(
      { error: 'Place lookup by ID requires coordinates' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Place details error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch place details' },
      { status: 500 }
    );
  }
}
