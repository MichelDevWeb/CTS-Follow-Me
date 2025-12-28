import type { Incident, IncidentType, IncidentSeverity, Coordinates } from '@/types';

// Mock incident data - in production, this would come from an API
const mockIncidents: Incident[] = [
  {
    id: 'inc-1',
    type: 'accident',
    severity: 'major',
    location: { lat: 10.7769, lng: 106.7009 }, // Ho Chi Minh City center
    title: 'Multi-vehicle collision',
    description: 'Traffic backed up for 2km. Emergency services on scene.',
    reportedAt: new Date(Date.now() - 30 * 60 * 1000),
    updatedAt: new Date(Date.now() - 5 * 60 * 1000),
    isActive: true,
    affectedRoads: ['Nguyen Hue', 'Le Loi'],
  },
  {
    id: 'inc-2',
    type: 'construction',
    severity: 'moderate',
    location: { lat: 10.7829, lng: 106.6989 },
    title: 'Road maintenance',
    description: 'Lane closure until 6pm. Expect delays.',
    reportedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    updatedAt: new Date(Date.now() - 60 * 60 * 1000),
    isActive: true,
    affectedRoads: ['Hai Ba Trung'],
  },
  {
    id: 'inc-3',
    type: 'hazard',
    severity: 'minor',
    location: { lat: 10.7719, lng: 106.6939 },
    title: 'Debris on road',
    description: 'Scattered debris in right lane. Drive with caution.',
    reportedAt: new Date(Date.now() - 15 * 60 * 1000),
    updatedAt: new Date(Date.now() - 10 * 60 * 1000),
    isActive: true,
  },
];

export async function fetchIncidents(
  center: Coordinates,
  radiusKm: number = 10
): Promise<Incident[]> {
  // In production, this would be an API call
  // For now, return mock data filtered by distance
  return mockIncidents.filter((incident) => {
    const distance = calculateDistanceKm(center, incident.location);
    return distance <= radiusKm && incident.isActive;
  });
}

export async function fetchIncidentById(id: string): Promise<Incident | null> {
  return mockIncidents.find((inc) => inc.id === id) || null;
}

export async function reportIncident(
  incident: Omit<Incident, 'id' | 'reportedAt' | 'updatedAt' | 'verifiedCount'>
): Promise<Incident> {
  // In production, this would POST to an API
  const newIncident: Incident = {
    ...incident,
    id: `inc-${Date.now()}`,
    reportedAt: new Date(),
    updatedAt: new Date(),
  };
  return newIncident;
}

function calculateDistanceKm(point1: Coordinates, point2: Coordinates): number {
  const R = 6371; // Earth's radius in km
  const lat1 = (point1.lat * Math.PI) / 180;
  const lat2 = (point2.lat * Math.PI) / 180;
  const deltaLat = ((point2.lat - point1.lat) * Math.PI) / 180;
  const deltaLng = ((point2.lng - point1.lng) * Math.PI) / 180;

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export function getIncidentIcon(type: IncidentType): string {
  const icons: Record<IncidentType, string> = {
    accident: '🚗',
    closure: '🚧',
    hazard: '⚠️',
    construction: '🏗️',
  };
  return icons[type];
}

export function getIncidentColor(type: IncidentType): string {
  const colors: Record<IncidentType, string> = {
    accident: '#ef4444',
    closure: '#8b5cf6',
    hazard: '#f59e0b',
    construction: '#6366f1',
  };
  return colors[type];
}

export function getSeverityColor(severity: IncidentSeverity): string {
  const colors: Record<IncidentSeverity, string> = {
    minor: '#22c55e',
    moderate: '#eab308',
    major: '#f97316',
    severe: '#ef4444',
  };
  return colors[severity];
}

export function formatIncidentTime(date: Date): string {
  if (!date || typeof date !== 'object') return '';
  
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hr ago`;
  return date.toLocaleDateString();

  return '';
}

