// User Types
export interface User {
  id: string;
  email: string;
  phone?: string;
  preferences: UserPreferences;
  createdAt: Date;
}

export interface UserPreferences {
  avoidTolls: boolean;
  avoidHighways: boolean;
  preferredRouteType: RouteType;
  darkMode: boolean;
  units: 'metric' | 'imperial';
}

// Location Types
export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Location {
  coordinates: Coordinates;
  address: string;
  placeId?: string;
  name?: string;
}

// Route Types
export type RouteType = 'fastest' | 'shortest' | 'safest';

// GeoJSON geometry for Mapbox routes
export interface RouteGeometry {
  type: string;
  coordinates: [number, number][];
}

export interface RouteOption {
  id: string;
  type: RouteType;
  polyline: string;
  geometry?: RouteGeometry; // Mapbox provides GeoJSON geometry
  distance: {
    value: number; // meters
    text: string;
  };
  duration: {
    value: number; // seconds
    text: string;
  };
  durationInTraffic?: {
    value: number;
    text: string;
  };
  steps: RouteStep[];
  warnings?: string[];
  copyrights?: string;
}

export interface RouteStep {
  id: string;
  instructions: string;
  distance: {
    value: number;
    text: string;
  };
  duration: {
    value: number;
    text: string;
  };
  startLocation: Coordinates;
  endLocation: Coordinates;
  maneuver?: string;
  polyline: string;
}

export interface RouteRequest {
  origin: Location;
  destination: Location;
  routeType?: RouteType;
  avoidTolls?: boolean;
  avoidHighways?: boolean;
  departureTime?: Date;
}

// Incident Types
export type IncidentType = 'accident' | 'closure' | 'hazard' | 'construction';
export type IncidentSeverity = 'minor' | 'moderate' | 'major' | 'severe';

export interface Incident {
  id: string;
  type: IncidentType;
  severity: IncidentSeverity;
  location: Coordinates;
  title: string;
  description?: string;
  reportedAt: Date;
  updatedAt: Date;
  isActive: boolean;
  affectedRoads?: string[];
}

// Traffic Types
export type TrafficLevel = 'free' | 'light' | 'moderate' | 'heavy' | 'severe';

export interface TrafficSegment {
  id: string;
  polyline: string;
  level: TrafficLevel;
  speed: number; // km/h or mph based on units
  freeFlowSpeed: number;
  delay: number; // seconds
}

export interface TrafficUpdate {
  timestamp: Date;
  segments: TrafficSegment[];
  incidents: Incident[];
}

// Navigation Types
export interface NavigationState {
  isNavigating: boolean;
  currentRoute: RouteOption | null;
  currentStepIndex: number;
  remainingDistance: number;
  remainingDuration: number;
  estimatedArrival: Date | null;
}

// Map Types
export type MapTheme = 'dark' | 'light' | 'satellite' | 'streets';

export interface MapState {
  center: Coordinates;
  zoom: number;
  pitch: number;
  bearing: number;
  showTrafficLayer: boolean;
  showIncidents: boolean;
  show3DBuildings: boolean;
  showTerrain: boolean;
  theme: MapTheme;
  selectedRouteId: string | null;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

// Socket Event Types
export interface SocketEvents {
  'traffic:update': TrafficUpdate;
  'incident:new': Incident;
  'incident:update': Incident;
  'incident:resolved': { id: string };
  'route:reroute': { routeId: string; newRoute: RouteOption };
}
