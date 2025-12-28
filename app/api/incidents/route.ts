import { NextRequest, NextResponse } from 'next/server';
import type { Incident, IncidentType, IncidentSeverity } from '@/types';

// TomTom Traffic Incidents API Response Type
interface TomTomIncident {
  id: string;
  type: string;
  geometry: {
    type: string;
    coordinates: number[] | number[][];
  };
  properties: {
    iconCategory: number;
    magnitudeOfDelay: number;
    events: Array<{
      code: number;
      description: string;
    }>;
    startTime: string;
    endTime: string;
    from: string;
    to: string;
    length: number;
    delay: number;
    roadNumbers: string[];
  };
}

// Map TomTom icon categories to our incident types
function mapTomTomToIncidentType(iconCategory: number): IncidentType {
  // TomTom icon categories:
  // 0: Unknown, 1: Accident, 2: Fog, 3: Dangerous Conditions, 4: Rain
  // 5: Ice, 6: Jam, 7: Lane Closed, 8: Road Closed, 9: Road Works
  // 10: Wind, 11: Flooding, 14: Broken Down Vehicle
  const typeMap: Record<number, IncidentType> = {
    1: 'accident',
    6: 'hazard', // Jam
    7: 'closure', // Lane closed
    8: 'closure', // Road closed
    9: 'construction', // Road works
    11: 'hazard', // Flooding
    14: 'accident', // Broken down vehicle
  };
  return typeMap[iconCategory] || 'hazard';
}

// Map delay magnitude to severity
function mapDelayToSeverity(delay: number, magnitudeOfDelay: number): IncidentSeverity {
  if (magnitudeOfDelay >= 4 || delay > 1800) return 'severe';
  if (magnitudeOfDelay >= 3 || delay > 900) return 'major';
  if (magnitudeOfDelay >= 2 || delay > 300) return 'moderate';
  return 'minor';
}

// Fetch real incidents from TomTom Traffic API
async function fetchTomTomIncidents(
  lat: number,
  lng: number,
  radius: number
): Promise<Incident[]> {
  const apiKey = process.env.TOMTOM_API_KEY;
  
  if (!apiKey) {
    console.warn('TomTom API key not configured, using Mapbox traffic data');
    return [];
  }

  try {
    // Calculate bounding box
    const latOffset = radius / 111.32; // km to degrees
    const lngOffset = radius / (111.32 * Math.cos(lat * Math.PI / 180));
    
    const bbox = `${lng - lngOffset},${lat - latOffset},${lng + lngOffset},${lat + latOffset}`;
    
    const response = await fetch(
      `https://api.tomtom.com/traffic/services/5/incidentDetails?key=${apiKey}&bbox=${bbox}&fields={incidents{type,geometry{type,coordinates},properties{iconCategory,magnitudeOfDelay,events,startTime,endTime,from,to,length,delay,roadNumbers}}}&language=en-US&timeValidityFilter=present`,
      { next: { revalidate: 60 } } // Cache for 1 minute
    );

    if (!response.ok) {
      throw new Error(`TomTom API error: ${response.status}`);
    }

    const data = await response.json();
    
    if (!data.incidents || !Array.isArray(data.incidents)) {
      return [];
    }

    return data.incidents.map((inc: TomTomIncident, index: number): Incident => {
      // Get coordinates - handle both point and line geometries
      let coords: number[] = [];
      if (inc.geometry.type === 'Point') {
        coords = inc.geometry.coordinates as number[];
      } else if (Array.isArray(inc.geometry.coordinates[0])) {
        // LineString - take first point
        coords = inc.geometry.coordinates[0] as number[];
      }

      const type = mapTomTomToIncidentType(inc.properties.iconCategory);
      const severity = mapDelayToSeverity(
        inc.properties.delay || 0,
        inc.properties.magnitudeOfDelay || 0
      );

      return {
        id: inc.id || `tomtom-${index}`,
        type,
        severity,
        location: {
          lng: coords[0] || lng,
          lat: coords[1] || lat,
        },
        title: inc.properties.events?.[0]?.description || getDefaultTitle(type),
        description: `${inc.properties.from || ''} to ${inc.properties.to || ''}`.trim() || undefined,
        reportedAt: new Date(inc.properties.startTime || Date.now()),
        updatedAt: new Date(),
        isActive: true,
        affectedRoads: inc.properties.roadNumbers || [],
      };
    });
  } catch (error) {
    console.error('Error fetching TomTom incidents:', error);
    return [];
  }
}

// Fetch real-time incidents from Mapbox Traffic Tiles
async function fetchMapboxTrafficIncidents(
  lat: number,
  lng: number,
  radius: number
): Promise<Incident[]> {
  const accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  
  if (!accessToken) {
    return [];
  }

  try {
    const incidents: Incident[] = [];
    
    // Calculate bounding box
    const latOffset = radius / 111.32; // km to degrees
    const lngOffset = radius / (111.32 * Math.cos(lat * Math.PI / 180));
    const bbox = `${lng - lngOffset},${lat - latOffset},${lng + lngOffset},${lat + latOffset}`;
    
    // Use Mapbox Directions API with traffic annotations to detect incidents
    // Sample multiple routes in the area to detect congestion patterns
    const samplePoints = generateSamplePoints(lat, lng, radius, 12);
    
    for (let i = 0; i < samplePoints.length; i++) {
      const point = samplePoints[i];
      
      try {
        // Use driving-traffic profile to get real-time traffic data
        const response = await fetch(
          `https://api.mapbox.com/directions/v5/mapbox/driving-traffic/${lng},${lat};${point.lng},${point.lat}?access_token=${accessToken}&annotations=congestion_numeric,congestion,speed&overview=full&alternatives=false`,
          { 
            next: { revalidate: 60 }, // Cache for 1 minute
            headers: {
              'Accept': 'application/json',
            }
          }
        );

        if (!response.ok) continue;

        const data = await response.json();
        
        if (data.routes?.[0]?.legs?.[0]) {
          const leg = data.routes[0].legs[0];
          const congestionNumeric = leg.annotation?.congestion_numeric;
          const congestion = leg.annotation?.congestion;
          const speed = leg.annotation?.speed;
          const geometry = data.routes[0].geometry;
          
          if (congestionNumeric && Array.isArray(congestionNumeric) && geometry?.coordinates) {
            // Analyze congestion patterns to identify incidents
            congestionNumeric.forEach((level: number, index: number) => {
              // Level 0 = free flow, 1 = light, 2 = moderate, 3 = heavy, 4 = severe
              if (level >= 3) { // Heavy or severe congestion
                const coords = geometry.coordinates[index] || geometry.coordinates[Math.floor(index / 2)];
                if (coords && coords.length >= 2) {
                  const severity: IncidentSeverity = level >= 4 ? 'severe' : level >= 3.5 ? 'major' : 'moderate';
                  
                  incidents.push({
                    id: `mapbox-traffic-${point.lat.toFixed(4)}-${point.lng.toFixed(4)}-${index}-${Date.now()}`,
                    type: 'hazard',
                    severity,
                    location: { lat: coords[1], lng: coords[0] },
                    title: level >= 4 ? 'Severe Traffic Congestion' : 'Heavy Traffic',
                    description: `Traffic congestion detected. Speed: ${speed?.[index] || 'N/A'} km/h`,
                    reportedAt: new Date(),
                    updatedAt: new Date(),
                    isActive: true,
                  });
                }
              }
            });
          }
          
          // Check for significant delays (duration vs duration_in_traffic)
          const duration = leg.duration || 0;
          const durationInTraffic = leg.duration_in_traffic || duration;
          const delaySeconds = durationInTraffic - duration;
          
          if (delaySeconds > 300) { // More than 5 minutes delay
            const midPoint = Math.floor(geometry.coordinates.length / 2);
            const coords = geometry.coordinates[midPoint];
            
            if (coords && coords.length >= 2) {
              const severity: IncidentSeverity = delaySeconds > 1800 ? 'severe' : delaySeconds > 900 ? 'major' : 'moderate';
              
              incidents.push({
                id: `mapbox-delay-${point.lat.toFixed(4)}-${point.lng.toFixed(4)}-${Date.now()}`,
                type: 'hazard',
                severity,
                location: { lat: coords[1], lng: coords[0] },
                title: 'Traffic Delay',
                description: `Expected delay: ${Math.round(delaySeconds / 60)} minutes`,
                reportedAt: new Date(),
                updatedAt: new Date(),
                isActive: true,
              });
            }
          }
        }
      } catch (error) {
        // Continue to next point if this one fails
        continue;
      }
    }

    // Deduplicate incidents that are too close together
    return deduplicateIncidents(incidents, 0.3); // 300m minimum distance
  } catch (error) {
    console.error('Error fetching Mapbox traffic incidents:', error);
    return [];
  }
}

function generateSamplePoints(
  centerLat: number,
  centerLng: number,
  radiusKm: number,
  numPoints: number
): Array<{ lat: number; lng: number }> {
  const points: Array<{ lat: number; lng: number }> = [];
  
  for (let i = 0; i < numPoints; i++) {
    const angle = (2 * Math.PI * i) / numPoints;
    const latOffset = (radiusKm / 111.32) * Math.sin(angle);
    const lngOffset = (radiusKm / (111.32 * Math.cos(centerLat * Math.PI / 180))) * Math.cos(angle);
    
    points.push({
      lat: centerLat + latOffset,
      lng: centerLng + lngOffset,
    });
  }
  
  return points;
}

function getSegmentCoordinates(geometry: { coordinates: number[][] }, index: number): number[] | null {
  if (!geometry?.coordinates || index >= geometry.coordinates.length) {
    return null;
  }
  return geometry.coordinates[index];
}

function deduplicateIncidents(incidents: Incident[], minDistanceKm: number): Incident[] {
  const result: Incident[] = [];
  
  for (const incident of incidents) {
    const isDuplicate = result.some((existing) => {
      const distance = calculateDistance(
        existing.location.lat,
        existing.location.lng,
        incident.location.lat,
        incident.location.lng
      );
      return distance < minDistanceKm;
    });
    
    if (!isDuplicate) {
      result.push(incident);
    }
  }
  
  return result;
}

function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function getDefaultTitle(type: IncidentType): string {
  const titles: Record<IncidentType, string> = {
    accident: 'Traffic Incident',
    closure: 'Road Closure',
    hazard: 'Road Hazard',
    construction: 'Road Construction',
  };
  return titles[type];
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = parseFloat(searchParams.get('lat') || '10.7769');
    const lng = parseFloat(searchParams.get('lng') || '106.7009');
    const radius = parseFloat(searchParams.get('radius') || '10');

    // Use Mapbox Traffic Tiles for real-time incident detection
    // This uses Mapbox's real-time traffic data to identify congestion and delays
    let incidents = await fetchMapboxTrafficIncidents(lat, lng, radius);
    
    // Optionally try TomTom if configured (for additional incident types)
    const tomTomIncidents = await fetchTomTomIncidents(lat, lng, radius);
    
    // Merge and deduplicate
    const allIncidents = [...incidents, ...tomTomIncidents];
    incidents = deduplicateIncidents(allIncidents, 0.2); // 200m minimum distance

    // Sort by severity (most severe first)
    const severityOrder: Record<IncidentSeverity, number> = { 
      severe: 0, 
      major: 1, 
      moderate: 2, 
      minor: 3 
    };
    
    incidents.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

    return NextResponse.json({ 
      incidents,
      source: incidents.length > 0 ? 'live' : 'none',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Incidents fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch incidents', incidents: [] },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, severity, location, title, description } = body;

    if (!type || !severity || !location || !title) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // In production, this would save to a database
    const newIncident: Incident = {
      id: `user-${Date.now()}`,
      type,
      severity,
      location,
      title,
      description,
      reportedAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
    };

    // TODO: Save to Supabase database

    return NextResponse.json({ incident: newIncident }, { status: 201 });
  } catch (error) {
    console.error('Incident creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create incident' },
      { status: 500 }
    );
  }
}
