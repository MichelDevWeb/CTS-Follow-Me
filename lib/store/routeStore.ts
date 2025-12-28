import { create } from 'zustand';
import type { Location, RouteOption } from '@/types';
import { calculateRoute } from '@/lib/maps/routing';

interface RouteStoreState {
  origin: Location | null;
  destination: Location | null;
  routes: RouteOption[];
  selectedRouteId: string | null;
  isLoadingRoutes: boolean;
  error: string | null;
  avoidTolls: boolean;
  avoidHighways: boolean;

  // Actions
  setOrigin: (location: Location | null) => void;
  setDestination: (location: Location | null) => void;
  calculateRoutes: () => Promise<void>;
  selectRoute: (id: string) => void;
  clearRoutes: () => void;
  setAvoidTolls: (avoid: boolean) => void;
  setAvoidHighways: (avoid: boolean) => void;
  swapLocations: () => void;
  reset: () => void;
}

export const useRouteStore = create<RouteStoreState>((set, get) => ({
  origin: null,
  destination: null,
  routes: [],
  selectedRouteId: null,
  isLoadingRoutes: false,
  error: null,
  avoidTolls: false,
  avoidHighways: false,

  setOrigin: (location) => {
    set({ origin: location });
    // Auto-calculate routes if both points are set
    const { destination } = get();
    if (location && destination) {
      get().calculateRoutes();
    }
  },

  setDestination: (location) => {
    set({ destination: location });
    // Auto-calculate routes if both points are set
    const { origin } = get();
    if (origin && location) {
      get().calculateRoutes();
    }
  },

  calculateRoutes: async () => {
    const { origin, destination, avoidTolls, avoidHighways } = get();

    if (!origin || !destination) {
      set({ routes: [], selectedRouteId: null, error: null });
      return;
    }

    set({ isLoadingRoutes: true, error: null });

    try {
      const routes = await calculateRoute({
        origin,
        destination,
        avoidTolls,
        avoidHighways,
      });

      set({
        routes,
        selectedRouteId: routes[0]?.id || null,
        isLoadingRoutes: false,
      });
    } catch (error) {
      set({
        routes: [],
        selectedRouteId: null,
        isLoadingRoutes: false,
        error: error instanceof Error ? error.message : 'Failed to calculate routes',
      });
    }
  },

  selectRoute: (id) => set({ selectedRouteId: id }),

  clearRoutes: () => set({ routes: [], selectedRouteId: null, error: null }),

  setAvoidTolls: (avoid) => {
    set({ avoidTolls: avoid });
    get().calculateRoutes();
  },

  setAvoidHighways: (avoid) => {
    set({ avoidHighways: avoid });
    get().calculateRoutes();
  },

  swapLocations: () => {
    const { origin, destination } = get();
    set({
      origin: destination,
      destination: origin,
    });
    if (origin && destination) {
      get().calculateRoutes();
    }
  },

  reset: () =>
    set({
      origin: null,
      destination: null,
      routes: [],
      selectedRouteId: null,
      isLoadingRoutes: false,
      error: null,
    }),
}));

