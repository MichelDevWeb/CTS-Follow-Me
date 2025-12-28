'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { MapContainer } from '@/components/map/MapContainer';
import { 
  TrafficLayerControl, 
  TrafficLegend, 
  MapStyleSelector, 
  Toggle3DMode,
  MapControlsPanel,
} from '@/components/map/TrafficLayer';
import { DestinationSearch } from '@/components/search/DestinationSearch';
import { RouteDisplay } from '@/components/routes/RouteDisplay';
import { NavigationPanel, NavigationOverlay } from '@/components/navigation/NavigationPanel';
import { IncidentList, IncidentDetailsModal } from '@/components/incidents/IncidentMarkers';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useRouteStore } from '@/lib/store/routeStore';
import { useMapStore } from '@/lib/store/mapStore';
import { useNavigationStore } from '@/lib/store/navigationStore';
import { useIncidents } from '@/lib/hooks/useRoutes';
import { useSocket } from '@/lib/socket/client';
import { createClient } from '@/lib/supabase/client';
import type { Incident, RouteOption } from '@/types';
import {
  Navigation,
  ArrowLeftRight,
  LogOut,
  Menu,
  X,
  Wifi,
  WifiOff,
  MapPin,
  Settings,
  Sparkles,
} from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const supabase = createClient();
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showMapControls, setShowMapControls] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  const { origin, destination, swapLocations, routes } = useRouteStore();
  const { center, showIncidents, theme } = useMapStore();
  const { navigationState, startNavigation } = useNavigationStore();
  const { isConnected } = useSocket();

  // Fetch incidents based on map center
  const { data: incidents = [], isLoading: incidentsLoading } = useIncidents(
    showIncidents ? center : null
  );

  // Check authentication
  useEffect(() => {
    async function checkAuth() {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      setIsLoading(false);
    }
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.push('/auth/login');
  };

  const handleStartNavigation = useCallback((route: RouteOption) => {
    startNavigation(route);
  }, [startNavigation]);

  const handleIncidentClick = useCallback((incident: Incident) => {
    setSelectedIncident(incident);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  const isNavigating = navigationState?.isNavigating;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside
        className={`${
          isSidebarOpen ? 'w-96' : 'w-0'
        } transition-all duration-300 bg-card border-r border-border flex-shrink-0 overflow-hidden`}
      >
        <div className="w-96 h-full flex flex-col">
          {/* Header */}
          <header className="p-4 border-b border-border">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20">
                  <Navigation className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h1 className="font-bold text-lg flex items-center gap-2">
                    AI Traffic Agent
                    <Sparkles className="h-4 w-4 text-yellow-500" />
                  </h1>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {isConnected ? (
                      <>
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                        </span>
                        <span>Live Data</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="h-3 w-3 text-red-500" />
                        <span>Offline</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {user && (
                  <Button variant="ghost" size="icon" onClick={handleSignOut} title="Sign out">
                    <LogOut className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Search Inputs */}
            <div className="space-y-2">
              <DestinationSearch
                type="origin"
                placeholder="Choose starting point"
                value={origin}
              />
              <div className="flex items-center gap-2">
                <div className="flex-1 border-l-2 border-dashed border-border ml-4 h-4" />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={swapLocations}
                  disabled={!origin && !destination}
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </Button>
              </div>
              <DestinationSearch
                type="destination"
                placeholder="Choose destination"
                value={destination}
              />
            </div>
          </header>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar">
            {/* Navigation Panel (when navigating) */}
            {isNavigating && (
              <NavigationPanel
                onClose={() => useNavigationStore.getState().stopNavigation()}
              />
            )}

            {/* Routes */}
            {!isNavigating && (origin || destination) && (
              <RouteDisplay onStartNavigation={handleStartNavigation} />
            )}

            {/* Incidents */}
            {showIncidents && !isNavigating && (
              <IncidentList
                incidents={incidents}
                onIncidentClick={handleIncidentClick}
              />
            )}

            {/* Empty State */}
            {!origin && !destination && !isNavigating && (
              <Card className="bg-gradient-to-br from-card to-muted/30 border-dashed">
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                    <MapPin className="h-8 w-8 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">Plan Your Route</h3>
                  <p className="text-sm text-muted-foreground">
                    Enter a starting point and destination to get AI-powered route suggestions
                    with real-time traffic information.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Footer */}
          <footer className="p-4 border-t border-border bg-muted/30">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>© 2025 AI Traffic Agent</span>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {routes.length} routes
                </Badge>
                <Badge 
                  variant="outline" 
                  className={`text-xs ${incidents.length > 0 ? 'border-orange-500/50 text-orange-400' : ''}`}
                >
                  {incidents.length} incidents
                </Badge>
              </div>
            </div>
          </footer>
        </div>
      </aside>

      {/* Main Content - Map */}
      <main className="flex-1 relative">
        {/* Toggle Sidebar Button */}
        <Button
          variant="secondary"
          size="icon"
          className="absolute top-4 left-4 z-20 shadow-lg"
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        >
          {isSidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>

        {/* Map Controls - Top Right */}
        <div className="absolute top-4 right-4 z-10 flex gap-2">
          <TrafficLayerControl />
          <Toggle3DMode />
          <MapStyleSelector />
          <Button
            variant="outline"
            size="sm"
            className="shadow-lg"
            onClick={() => setShowMapControls(!showMapControls)}
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>

        {/* Extended Map Controls Panel */}
        {showMapControls && (
          <div className="absolute top-16 right-4 z-10">
            <MapControlsPanel className="w-64" />
          </div>
        )}

        {/* Traffic Legend */}
        <div className="absolute bottom-4 right-4 z-10">
          <TrafficLegend />
        </div>

        {/* Map Info Badge */}
        <div className="absolute bottom-4 left-4 z-10">
          <Badge 
            variant="secondary" 
            className="bg-card/90 backdrop-blur-sm shadow-lg px-3 py-1"
          >
            {theme.charAt(0).toUpperCase() + theme.slice(1)} Mode
          </Badge>
        </div>

        {/* Navigation Overlay (when navigating) */}
        {isNavigating && (
          <NavigationOverlay className="absolute top-4 left-1/2 -translate-x-1/2 z-10 w-96" />
        )}

        {/* Map */}
        <div className="w-full h-full">
          <MapContainer
            incidents={showIncidents ? incidents : []}
            onIncidentClick={handleIncidentClick}
          />
        </div>
      </main>

      {/* Incident Details Modal */}
      {selectedIncident && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedIncident(null)}
        >
          <div onClick={(e) => e.stopPropagation()}>
            <IncidentDetailsModal
              incident={selectedIncident}
              onClose={() => setSelectedIncident(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
