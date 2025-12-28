import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDistance(meters: number, units: 'metric' | 'imperial' = 'metric'): string {
  if (units === 'imperial') {
    const miles = meters * 0.000621371;
    if (miles < 0.1) {
      const feet = Math.round(meters * 3.28084);
      return `${feet} ft`;
    }
    return `${miles.toFixed(1)} mi`;
  }
  
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${Math.round(seconds)} sec`;
  }
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  
  if (hours === 0) {
    return `${minutes} min`;
  }
  
  return `${hours} hr ${minutes} min`;
}

export function formatETA(durationSeconds: number): string {
  const eta = new Date(Date.now() + durationSeconds * 1000);
  return eta.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function getTrafficColor(level: string): string {
  const colors: Record<string, string> = {
    free: '#22c55e',
    light: '#84cc16',
    moderate: '#eab308',
    heavy: '#f97316',
    severe: '#ef4444',
  };
  return colors[level] || colors.moderate;
}

export function getIncidentColor(type: string): string {
  const colors: Record<string, string> = {
    accident: '#ef4444',
    closure: '#8b5cf6',
    hazard: '#f59e0b',
    construction: '#6366f1',
  };
  return colors[type] || '#6b7280';
}

export function getSeverityLabel(severity: string): string {
  const labels: Record<string, string> = {
    minor: 'Minor',
    moderate: 'Moderate',
    major: 'Major',
    severe: 'Severe',
  };
  return labels[severity] || 'Unknown';
}

export function debounce<TArgs extends unknown[]>(
  func: (...args: TArgs) => void | Promise<void>,
  wait: number
): (...args: TArgs) => void {
  let timeout: NodeJS.Timeout | null = null;
  
  return (...args: TArgs) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

export function throttle<T extends (...args: unknown[]) => unknown>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}

