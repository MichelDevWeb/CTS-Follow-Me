'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Map, { 
  Marker, 
  Source, 
  Layer, 
  NavigationControl,
  GeolocateControl,
  ScaleControl,
  FullscreenControl,
  type MapRef,
  type ViewStateChangeEvent,
} from 'react-map-gl';
import { useMapStore } from '@/lib/store/mapStore';
import { useRouteStore } from '@/lib/store/routeStore';
import { 
  DEFAULT_CENTER, 
  DEFAULT_ZOOM,
  TERRAIN_SOURCE,
  decodePolyline,
  calculateBounds,
  getMapboxToken,
  getMapStyle,
} from '@/lib/maps/mapbox';
import { Loader2 } from 'lucide-react';
import type { Incident } from '@/types';
import 'mapbox-gl/dist/mapbox-gl.css';

interface MapContainerProps {
  onMapReady?: (map: mapboxgl.Map) => void;
  incidents?: Incident[];
  onIncidentClick?: (incident: Incident) => void;
}

export function MapContainer({ onMapReady, incidents = [], onIncidentClick }: MapContainerProps) {
  const mapRef = useRef<MapRef>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const onMapReadyRef = useRef(onMapReady);

  const { 
    center, 
    zoom, 
    pitch,
    bearing,
    showTrafficLayer, 
    show3DBuildings,
    showTerrain,
    theme,
    setCenter, 
    setZoom,
    setPitch,
    setBearing,
  } = useMapStore();
  
  const { origin, destination, routes, selectedRouteId } = useRouteStore();

  const mapboxToken = getMapboxToken();
  const mapStyle = getMapStyle(theme);
  const is3DMode = show3DBuildings || showTerrain;

  useEffect(() => {
    onMapReadyRef.current = onMapReady;
  }, [onMapReady]);

  // Handle map load
  const handleMapLoad = useCallback(() => {
    setIsLoading(false);
    if (mapRef.current) {
      const map = mapRef.current.getMap();
      
      // Add terrain source for 3D
      if (!map.getSource('mapbox-dem')) {
        map.addSource('mapbox-dem', {
          type: 'raster-dem',
          url: TERRAIN_SOURCE,
          tileSize: 512,
          maxzoom: 14,
        });
      }
      
      // Configure lighting for 3D buildings
      map.setLight({
        anchor: 'viewport',
        color: theme === 'dark' ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 1)',
        intensity: theme === 'dark' ? 0.4 : 0.6,
        position: [1.15, 210, 30],
      });
      
      onMapReadyRef.current?.(map);
    }
  }, [theme]);

  // Handle terrain toggle with better 3D settings
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current.getMap();
    
    if (showTerrain) {
      // Enhanced terrain with better exaggeration for visibility
      map.setTerrain({ 
        source: 'mapbox-dem', 
        exaggeration: 2.0 // Increased for better visibility
      });
    } else {
      map.setTerrain(null);
    }
  }, [showTerrain]);

  // Update lighting when theme changes
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current.getMap();
    
    map.setLight({
      anchor: 'viewport',
      color: theme === 'dark' ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 1)',
      intensity: theme === 'dark' ? 0.4 : 0.6,
      position: [1.15, 210, 30],
    });
  }, [theme]);

  // Auto-adjust pitch when 3D mode is enabled
  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;
    
    if (is3DMode && pitch < 45) {
      // Smoothly transition to 3D view
      map.easeTo({
        pitch: 60,
        duration: 1000,
      });
    }
  }, [is3DMode, pitch]);

  // Handle map move
  const handleMove = useCallback((evt: ViewStateChangeEvent) => {
    setCenter({ lat: evt.viewState.latitude, lng: evt.viewState.longitude });
    setZoom(evt.viewState.zoom);
    setPitch(evt.viewState.pitch);
    setBearing(evt.viewState.bearing);
  }, [setCenter, setZoom, setPitch, setBearing]);

  // Fit bounds when origin/destination change
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;

    if (origin && destination) {
      const bounds = calculateBounds([origin.coordinates, destination.coordinates]);
      map.fitBounds(bounds, {
        padding: { top: 100, bottom: 100, left: 50, right: 50 },
        duration: 1000,
      });
    } else if (origin) {
      map.flyTo({
        center: [origin.coordinates.lng, origin.coordinates.lat],
        zoom: 16,
        duration: 1000,
      });
    } else if (destination) {
      map.flyTo({
        center: [destination.coordinates.lng, destination.coordinates.lat],
        zoom: 16,
        duration: 1000,
      });
    }
  }, [origin, destination]);

  // Generate route GeoJSON
  const getRouteGeoJSON = useCallback(() => {
    if (routes.length === 0) return null;

    const features = routes.map((route) => {
      const isSelected = route.id === selectedRouteId;
      const coordinates = route.geometry 
        ? route.geometry.coordinates 
        : decodePolyline(route.polyline);

      return {
        type: 'Feature' as const,
        properties: {
          id: route.id,
          isSelected,
        },
        geometry: {
          type: 'LineString' as const,
          coordinates,
        },
      };
    });

    return {
      type: 'FeatureCollection' as const,
      features,
    };
  }, [routes, selectedRouteId]);

  if (!mapboxToken) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-card rounded-lg border border-border">
        <div className="text-center">
          <p className="text-destructive mb-2">Mapbox access token not configured</p>
          <p className="text-sm text-muted-foreground">
            Please add NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN to your environment variables.
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-card rounded-lg border border-border">
        <div className="text-center">
          <p className="text-destructive mb-2">{error}</p>
          <p className="text-sm text-muted-foreground">
            Please check your Mapbox configuration.
          </p>
        </div>
      </div>
    );
  }

  const routeGeoJSON = getRouteGeoJSON();

  return (
    <div className="relative w-full h-full">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-card/80 z-10 rounded-lg">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}
      
      <Map
        ref={mapRef}
        mapboxAccessToken={mapboxToken}
        initialViewState={{
          longitude: center.lng || DEFAULT_CENTER[0],
          latitude: center.lat || DEFAULT_CENTER[1],
          zoom: zoom || DEFAULT_ZOOM,
          pitch: pitch,
          bearing: bearing,
        }}
        pitch={pitch}
        bearing={bearing}
        style={{ width: '100%', height: '100%', borderRadius: '0.5rem' }}
        mapStyle={mapStyle}
        onLoad={handleMapLoad}
        onMove={handleMove}
        onError={(e) => setError(e.error?.message || 'Map error')}
        antialias={true}
        reuseMaps={true}
        optimizeForTerrain={showTerrain}
        fog={{
          color: theme === 'dark' ? 'rgb(17, 24, 39)' : 'rgb(249, 250, 251)',
          'high-color': theme === 'dark' ? 'rgb(31, 41, 55)' : 'rgb(243, 244, 246)',
          'horizon-blend': is3DMode ? 0.1 : 0.02,
          'space-color': theme === 'dark' ? 'rgb(3, 7, 18)' : 'rgb(229, 231, 235)',
          'star-intensity': theme === 'dark' && is3DMode ? 0.8 : theme === 'dark' ? 0.4 : 0,
        }}
        projection={{ name: 'globe' }}
      >
        {/* Navigation Controls */}
        <NavigationControl position="top-right" visualizePitch={is3DMode} />
        <GeolocateControl
          position="top-right"
          trackUserLocation
          showUserHeading
          showAccuracyCircle={false}
        />
        <ScaleControl position="bottom-left" />
        <FullscreenControl position="top-right" />

        {/* Enhanced Sky Layer for 3D mode */}
        {is3DMode && (
          <Layer
            id="sky"
            type="sky"
            paint={{
              'sky-type': 'atmosphere',
              'sky-atmosphere-sun': [0.0, 0.0],
              'sky-atmosphere-sun-intensity': theme === 'dark' ? 10 : 15,
              'sky-atmosphere-color': theme === 'dark' 
                ? 'rgba(135, 206, 250, 0.5)' 
                : 'rgba(135, 206, 250, 0.3)',
              'sky-atmosphere-halo-color': theme === 'dark'
                ? 'rgba(255, 255, 255, 0.8)'
                : 'rgba(255, 255, 255, 1)',
            }}
          />
        )}

        {/* Enhanced 3D Buildings Layer with better styling */}
        {show3DBuildings && (
          <Layer
            id="3d-buildings"
            source="composite"
            source-layer="building"
            filter={['==', 'extrude', 'true']}
            type="fill-extrusion"
            minzoom={14}
            paint={{
              'fill-extrusion-color': theme === 'dark' 
                ? [
                    'interpolate',
                    ['linear'],
                    ['get', 'height'],
                    0, '#1f2937',
                    50, '#374151',
                    100, '#4b5563',
                    200, '#6b7280',
                    300, '#9ca3af',
                  ]
                : [
                    'interpolate',
                    ['linear'],
                    ['get', 'height'],
                    0, '#f3f4f6',
                    50, '#e5e7eb',
                    100, '#d1d5db',
                    200, '#9ca3af',
                    300, '#6b7280',
                  ],
              'fill-extrusion-height': ['get', 'height'],
              'fill-extrusion-base': ['get', 'min_height'],
              'fill-extrusion-opacity': theme === 'dark' ? 0.9 : 0.8,
              'fill-extrusion-vertical-gradient': true,
            }}
          />
        )}

        {/* Enhanced Traffic Layer with better styling */}
        {showTrafficLayer && (
          <Source
            id="mapbox-traffic"
            type="vector"
            url="mapbox://mapbox.mapbox-traffic-v1"
          >
            {/* Traffic glow effect for better visibility */}
            <Layer
              id="traffic-layer-glow"
              type="line"
              source="mapbox-traffic"
              source-layer="traffic"
              layout={{
                'line-join': 'round',
                'line-cap': 'round',
              }}
              paint={{
                'line-width': [
                  'interpolate',
                  ['exponential', 1.5],
                  ['zoom'],
                  12, 4,
                  18, 12,
                ],
                'line-color': [
                  'match',
                  ['get', 'congestion'],
                  'low', '#4ade80',
                  'moderate', '#facc15',
                  'heavy', '#f97316',
                  'severe', '#ef4444',
                  '#9ca3af'
                ],
                'line-opacity': 0.3,
                'line-blur': 2,
              }}
            />
            {/* Main traffic layer */}
            <Layer
              id="traffic-layer"
              type="line"
              source="mapbox-traffic"
              source-layer="traffic"
              layout={{
                'line-join': 'round',
                'line-cap': 'round',
              }}
              paint={{
                'line-width': [
                  'interpolate',
                  ['exponential', 1.5],
                  ['zoom'],
                  12, 3,
                  18, 10,
                ],
                'line-color': [
                  'match',
                  ['get', 'congestion'],
                  'low', '#22c55e',
                  'moderate', '#eab308',
                  'heavy', '#f97316',
                  'severe', '#ef4444',
                  '#9ca3af'
                ],
                'line-opacity': 0.9,
              }}
            />
          </Source>
        )}

        {/* Route Lines with Glow Effect */}
        {routeGeoJSON && (
          <Source id="routes" type="geojson" data={routeGeoJSON}>
            {/* Route glow (behind) */}
            <Layer
              id="route-glow"
              type="line"
              filter={['==', ['get', 'isSelected'], true]}
              paint={{
                'line-color': '#3b82f6',
                'line-width': 12,
                'line-opacity': 0.3,
                'line-blur': 4,
              }}
              layout={{
                'line-cap': 'round',
                'line-join': 'round',
              }}
            />
            {/* Alternative routes */}
            <Layer
              id="route-alternative"
              type="line"
              filter={['==', ['get', 'isSelected'], false]}
              paint={{
                'line-color': theme === 'dark' ? '#6b7280' : '#9ca3af',
                'line-width': 5,
                'line-opacity': 0.7,
              }}
              layout={{
                'line-cap': 'round',
                'line-join': 'round',
              }}
            />
            {/* Selected route */}
            <Layer
              id="route-selected"
              type="line"
              filter={['==', ['get', 'isSelected'], true]}
              paint={{
                'line-color': '#3b82f6',
                'line-width': 6,
                'line-opacity': 1,
              }}
              layout={{
                'line-cap': 'round',
                'line-join': 'round',
              }}
            />
            {/* Route direction arrows */}
            <Layer
              id="route-arrows"
              type="symbol"
              filter={['==', ['get', 'isSelected'], true]}
              layout={{
                'symbol-placement': 'line',
                'symbol-spacing': 100,
                'icon-image': 'arrow-small',
                'icon-size': 0.5,
                'icon-allow-overlap': true,
              }}
            />
          </Source>
        )}

        {/* Origin Marker with Pulse */}
        {origin && (
          <Marker
            longitude={origin.coordinates.lng}
            latitude={origin.coordinates.lat}
            anchor="center"
          >
            <div className="relative">
              {/* Pulse animation */}
              <div className="absolute inset-0 -m-2 animate-ping rounded-full bg-green-500/30" />
              <div className="relative w-5 h-5 rounded-full bg-green-500 border-2 border-white shadow-lg" />
            </div>
          </Marker>
        )}

        {/* Destination Marker */}
        {destination && (
          <Marker
            longitude={destination.coordinates.lng}
            latitude={destination.coordinates.lat}
            anchor="bottom"
          >
            <div className="relative drop-shadow-lg">
              <svg width="36" height="44" viewBox="0 0 36 44" fill="none">
                <path 
                  d="M18 0C8.059 0 0 8.059 0 18C0 31.5 18 44 18 44S36 31.5 36 18C36 8.059 27.941 0 18 0Z" 
                  fill="#ef4444"
                />
                <circle cx="18" cy="18" r="8" fill="white"/>
                <circle cx="18" cy="18" r="4" fill="#ef4444"/>
              </svg>
            </div>
          </Marker>
        )}

        {/* Incident Markers */}
        {incidents.map((incident) => (
          <Marker
            key={incident.id}
            longitude={incident.location.lng}
            latitude={incident.location.lat}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              onIncidentClick?.(incident);
            }}
          >
            <div className="cursor-pointer hover:scale-110 transition-transform drop-shadow-lg group">
              <div className="relative">
                {/* Pulse for severe incidents */}
                {incident.severity === 'severe' && (
                  <div className="absolute inset-0 -m-1 animate-ping rounded-full bg-red-500/40" />
                )}
                <svg width="32" height="40" viewBox="0 0 32 40" fill="none">
                  <path 
                    d="M16 0C7.163 0 0 7.163 0 16C0 28 16 40 16 40C16 40 32 28 32 16C32 7.163 24.837 0 16 0Z" 
                    fill={getIncidentColor(incident.type)}
                  />
                  <circle cx="16" cy="16" r="9" fill="white"/>
                  <text 
                    x="16" 
                    y="21" 
                    textAnchor="middle" 
                    fill={getIncidentColor(incident.type)} 
                    fontSize="14" 
                    fontWeight="bold"
                  >
                    {getIncidentIcon(incident.type)}
                  </text>
                </svg>
              </div>
              {/* Tooltip on hover */}
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-card rounded text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity shadow-lg border border-border">
                {incident.title}
              </div>
            </div>
          </Marker>
        ))}
      </Map>
    </div>
  );
}

function getIncidentColor(type: string): string {
  const colors: Record<string, string> = {
    accident: '#ef4444',
    closure: '#8b5cf6',
    hazard: '#f59e0b',
    construction: '#6366f1',
  };
  return colors[type] || '#6b7280';
}

function getIncidentIcon(type: string): string {
  const icons: Record<string, string> = {
    accident: '!',
    closure: '×',
    hazard: '⚠',
    construction: '🔧',
  };
  return icons[type] || '!';
}
