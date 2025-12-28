'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Location, RouteOption, Incident } from '@/types';

interface CalculateRoutesParams {
  origin: Location;
  destination: Location;
  avoidTolls?: boolean;
  avoidHighways?: boolean;
}

async function calculateRoutesApi(params: CalculateRoutesParams): Promise<RouteOption[]> {
  const response = await fetch('/api/routes/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!response.ok) {
    throw new Error('Failed to calculate routes');
  }

  const data = await response.json();
  return data.routes;
}

async function fetchIncidentsApi(
  center: { lat: number; lng: number },
  radius: number = 10
): Promise<Incident[]> {
  const params = new URLSearchParams({
    lat: center.lat.toString(),
    lng: center.lng.toString(),
    radius: radius.toString(),
  });

  const response = await fetch(`/api/incidents?${params}`);

  if (!response.ok) {
    throw new Error('Failed to fetch incidents');
  }

  const data = await response.json();
  return data.incidents;
}

export function useCalculateRoutes() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: calculateRoutesApi,
    onSuccess: (routes) => {
      queryClient.setQueryData(['routes', 'current'], routes);
    },
  });
}

export function useRoutes(origin: Location | null, destination: Location | null) {
  return useQuery({
    queryKey: ['routes', origin?.placeId, destination?.placeId],
    queryFn: () => {
      if (!origin || !destination) {
        return [];
      }
      return calculateRoutesApi({ origin, destination });
    },
    enabled: !!origin && !!destination,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

export function useIncidents(center: { lat: number; lng: number } | null, radius: number = 10) {
  return useQuery({
    queryKey: ['incidents', center?.lat, center?.lng, radius],
    queryFn: () => {
      if (!center) {
        return [];
      }
      return fetchIncidentsApi(center, radius);
    },
    enabled: !!center,
    staleTime: 60 * 1000, // 1 minute
    refetchInterval: 60 * 1000, // Refetch every minute
  });
}

export function useSaveRoute() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (route: { name: string; origin: Location; destination: Location }) => {
      const response = await fetch('/api/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(route),
      });

      if (!response.ok) {
        throw new Error('Failed to save route');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['routes', 'saved'] });
    },
  });
}

export function useSavedRoutes() {
  return useQuery({
    queryKey: ['routes', 'saved'],
    queryFn: async () => {
      const response = await fetch('/api/routes');
      if (!response.ok) {
        throw new Error('Failed to fetch saved routes');
      }
      return response.json();
    },
  });
}

