import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Coordinates, MapState, MapTheme } from '@/types';

// Re-export MapTheme for convenience
export type { MapTheme };

interface MapStoreState extends MapState {
  // Actions
  setCenter: (center: Coordinates) => void;
  setZoom: (zoom: number) => void;
  setPitch: (pitch: number) => void;
  setBearing: (bearing: number) => void;
  toggleTrafficLayer: () => void;
  setShowTrafficLayer: (show: boolean) => void;
  toggleIncidents: () => void;
  toggle3DBuildings: () => void;
  toggleTerrain: () => void;
  setTheme: (theme: MapTheme) => void;
  toggleTheme: () => void;
  enable3DMode: () => void;
  disable3DMode: () => void;
  setSelectedRouteId: (id: string | null) => void;
  resetMap: () => void;
}

const defaultState: MapState = {
  center: { lat: 10.7769, lng: 106.7009 }, // Ho Chi Minh City
  zoom: 13,
  pitch: 0,
  bearing: 0,
  showTrafficLayer: true,
  showIncidents: true,
  show3DBuildings: false,
  showTerrain: false,
  theme: 'dark',
  selectedRouteId: null,
};

export const useMapStore = create<MapStoreState>()(
  persist(
    (set) => ({
      ...defaultState,

      setCenter: (center) => set({ center }),

      setZoom: (zoom) => set({ zoom }),

      setPitch: (pitch) => set({ pitch }),

      setBearing: (bearing) => set({ bearing }),

      toggleTrafficLayer: () =>
        set((state) => ({ showTrafficLayer: !state.showTrafficLayer })),

      setShowTrafficLayer: (show) => set({ showTrafficLayer: show }),

      toggleIncidents: () =>
        set((state) => ({ showIncidents: !state.showIncidents })),

      toggle3DBuildings: () =>
        set((state) => ({ show3DBuildings: !state.show3DBuildings })),

      toggleTerrain: () =>
        set((state) => ({ showTerrain: !state.showTerrain })),

      setTheme: (theme) => set({ theme }),

      toggleTheme: () =>
        set((state) => {
          const themes: MapTheme[] = ['dark', 'light', 'satellite', 'streets'];
          const currentIndex = themes.indexOf(state.theme);
          const nextIndex = (currentIndex + 1) % themes.length;
          return { theme: themes[nextIndex] };
        }),

      enable3DMode: () => set({ show3DBuildings: true, showTerrain: true, pitch: 60 }),

      disable3DMode: () => set({ show3DBuildings: false, showTerrain: false, pitch: 0 }),

      setSelectedRouteId: (id) => set({ selectedRouteId: id }),

      resetMap: () => set(defaultState),
    }),
    {
      name: 'traffic-agent-map',
      partialize: (state) => ({
        showTrafficLayer: state.showTrafficLayer,
        showIncidents: state.showIncidents,
        theme: state.theme,
        show3DBuildings: state.show3DBuildings,
        showTerrain: state.showTerrain,
        pitch: state.pitch,
        bearing: state.bearing,
      }),
    }
  )
);

