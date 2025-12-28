import { create } from 'zustand';
import type { RouteOption, NavigationState, Coordinates } from '@/types';
import { initializeNavigation, updateNavigationProgress } from '@/lib/maps/navigation';

interface NavigationStoreState {
  navigationState: NavigationState | null;
  watchId: number | null;
  currentPosition: Coordinates | null;

  // Actions
  startNavigation: (route: RouteOption) => void;
  stopNavigation: () => void;
  updatePosition: (position: Coordinates) => void;
  pauseNavigation: () => void;
  resumeNavigation: () => void;
}

export const useNavigationStore = create<NavigationStoreState>((set, get) => ({
  navigationState: null,
  watchId: null,
  currentPosition: null,

  startNavigation: (route) => {
    const state = initializeNavigation(route);
    set({ navigationState: state });

    // Start watching position
    if ('geolocation' in navigator) {
      const id = navigator.geolocation.watchPosition(
        (position) => {
          const coords: Coordinates = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          get().updatePosition(coords);
        },
        (error) => {
          console.error('Geolocation error:', error);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 5000,
          timeout: 10000,
        }
      );
      set({ watchId: id });
    }
  },

  stopNavigation: () => {
    const { watchId } = get();
    if (watchId !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchId);
    }
    set({
      navigationState: null,
      watchId: null,
      currentPosition: null,
    });
  },

  updatePosition: (position) => {
    const { navigationState } = get();
    set({ currentPosition: position });

    if (navigationState) {
      const updatedState = updateNavigationProgress(navigationState, position);
      set({ navigationState: updatedState });
    }
  },

  pauseNavigation: () => {
    const { watchId, navigationState } = get();
    if (watchId !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchId);
    }
    if (navigationState) {
      set({
        navigationState: { ...navigationState, isNavigating: false },
        watchId: null,
      });
    }
  },

  resumeNavigation: () => {
    const { navigationState } = get();
    if (navigationState?.currentRoute) {
      // Restart position watching
      if ('geolocation' in navigator) {
        const id = navigator.geolocation.watchPosition(
          (position) => {
            const coords: Coordinates = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            };
            get().updatePosition(coords);
          },
          (error) => {
            console.error('Geolocation error:', error);
          },
          {
            enableHighAccuracy: true,
            maximumAge: 5000,
            timeout: 10000,
          }
        );
        set({
          navigationState: { ...navigationState, isNavigating: true },
          watchId: id,
        });
      }
    }
  },
}));

