'use client';

import { useMapStore, type MapTheme } from '@/lib/store/mapStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Layers, 
  Activity, 
  Sun, 
  Moon, 
  Box, 
  Mountain,
  Map,
  Satellite,
  MapPin,
  MoreVertical,
  Eye,
  EyeOff,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface TrafficLayerControlProps {
  className?: string;
}

export function TrafficLayerControl({ className }: TrafficLayerControlProps) {
  const { showTrafficLayer, toggleTrafficLayer } = useMapStore();

  return (
    <Button
      variant={showTrafficLayer ? 'default' : 'outline'}
      size="sm"
      onClick={toggleTrafficLayer}
      className={cn('shadow-lg', className)}
    >
      <Layers className="h-4 w-4 mr-2" />
      Traffic
      {showTrafficLayer && (
        <Badge variant="secondary" className="ml-2 h-5 bg-green-500/20 text-green-400">
          Live
        </Badge>
      )}
    </Button>
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useMapStore();
  
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleTheme}
      className={cn('shadow-lg', className)}
    >
      {theme === 'dark' ? (
        <>
          <Moon className="h-4 w-4 mr-2" />
          Dark
        </>
      ) : (
        <>
          <Sun className="h-4 w-4 mr-2" />
          Light
        </>
      )}
    </Button>
  );
}

export function Toggle3DMode({ className }: { className?: string }) {
  const { show3DBuildings, showTerrain, enable3DMode, disable3DMode } = useMapStore();
  const is3D = show3DBuildings || showTerrain;
  
  return (
    <Button
      variant={is3D ? 'default' : 'outline'}
      size="sm"
      onClick={() => is3D ? disable3DMode() : enable3DMode()}
      className={cn('shadow-lg', className)}
    >
      <Box className="h-4 w-4 mr-2" />
      3D
      {is3D && (
        <Badge variant="secondary" className="ml-2 h-5 bg-blue-500/20 text-blue-400">
          On
        </Badge>
      )}
    </Button>
  );
}

export function MapStyleSelector({ className }: { className?: string }) {
  const { theme, setTheme } = useMapStore();
  
  const styles: { value: MapTheme; label: string; icon: React.ReactNode }[] = [
    { value: 'dark', label: 'Dark', icon: <Moon className="h-4 w-4" /> },
    { value: 'light', label: 'Light', icon: <Sun className="h-4 w-4" /> },
    { value: 'satellite', label: 'Satellite', icon: <Satellite className="h-4 w-4" /> },
    { value: 'streets', label: 'Streets', icon: <Map className="h-4 w-4" /> },
  ];
  
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={cn('shadow-lg', className)}>
          {theme === 'dark' && <Moon className="h-4 w-4 mr-2" />}
          {theme === 'light' && <Sun className="h-4 w-4 mr-2" />}
          {theme === 'satellite' && <Satellite className="h-4 w-4 mr-2" />}
          {theme === 'streets' && <Map className="h-4 w-4 mr-2" />}
          Style
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuLabel>Map Style</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {styles.map((style) => (
          <DropdownMenuItem
            key={style.value}
            onClick={() => setTheme(style.value)}
            className={cn(theme === style.value && 'bg-accent')}
          >
            {style.icon}
            <span className="ml-2">{style.label}</span>
            {theme === style.value && (
              <span className="ml-auto text-primary">✓</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MapControlsPanel({ className }: { className?: string }) {
  const { 
    showTrafficLayer, 
    showIncidents, 
    show3DBuildings, 
    showTerrain,
    theme,
    toggleTrafficLayer, 
    toggleIncidents,
    toggle3DBuildings,
    toggleTerrain,
    setTheme,
    enable3DMode,
    disable3DMode,
  } = useMapStore();
  
  const is3D = show3DBuildings || showTerrain;

  return (
    <div className={cn('bg-card/95 backdrop-blur-sm rounded-lg border border-border shadow-xl overflow-hidden', className)}>
      {/* Header */}
      <div className="px-4 py-3 border-b border-border bg-muted/50">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          Map Controls
        </h3>
      </div>
      
      {/* Controls */}
      <div className="p-3 space-y-3">
        {/* Layers Section */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Layers</p>
          <div className="space-y-1">
            <ControlRow
              icon={<Activity className="h-4 w-4" />}
              label="Traffic"
              active={showTrafficLayer}
              onClick={toggleTrafficLayer}
              badge={showTrafficLayer ? 'Live' : undefined}
              badgeColor="green"
            />
            <ControlRow
              icon={<MapPin className="h-4 w-4" />}
              label="Incidents"
              active={showIncidents}
              onClick={toggleIncidents}
            />
          </div>
        </div>
        
        {/* 3D Section */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">3D View</p>
          <div className="space-y-1">
            <ControlRow
              icon={<Box className="h-4 w-4" />}
              label="Buildings"
              active={show3DBuildings}
              onClick={toggle3DBuildings}
            />
            <ControlRow
              icon={<Mountain className="h-4 w-4" />}
              label="Terrain"
              active={showTerrain}
              onClick={toggleTerrain}
            />
          </div>
          <Button 
            variant={is3D ? 'secondary' : 'outline'} 
            size="sm" 
            className="w-full"
            onClick={() => is3D ? disable3DMode() : enable3DMode()}
          >
            {is3D ? 'Disable 3D' : 'Enable 3D Mode'}
          </Button>
        </div>
        
        {/* Theme Section */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Theme</p>
          <div className="grid grid-cols-2 gap-1">
            {(['dark', 'light', 'satellite', 'streets'] as MapTheme[]).map((t) => (
              <Button
                key={t}
                variant={theme === t ? 'default' : 'outline'}
                size="sm"
                className="capitalize"
                onClick={() => setTheme(t)}
              >
                {t === 'dark' && <Moon className="h-3 w-3 mr-1" />}
                {t === 'light' && <Sun className="h-3 w-3 mr-1" />}
                {t === 'satellite' && <Satellite className="h-3 w-3 mr-1" />}
                {t === 'streets' && <Map className="h-3 w-3 mr-1" />}
                {t}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface ControlRowProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  badge?: string;
  badgeColor?: 'green' | 'blue' | 'yellow' | 'red';
}

function ControlRow({ icon, label, active, onClick, badge, badgeColor = 'blue' }: ControlRowProps) {
  const badgeColors = {
    green: 'bg-green-500/20 text-green-400',
    blue: 'bg-blue-500/20 text-blue-400',
    yellow: 'bg-yellow-500/20 text-yellow-400',
    red: 'bg-red-500/20 text-red-400',
  };
  
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center justify-between px-3 py-2 rounded-md transition-colors',
        active ? 'bg-primary/10 text-primary' : 'hover:bg-muted'
      )}
    >
      <span className="flex items-center gap-2">
        {icon}
        <span className="text-sm font-medium">{label}</span>
        {badge && (
          <Badge variant="secondary" className={cn('h-5 text-xs', badgeColors[badgeColor])}>
            {badge}
          </Badge>
        )}
      </span>
      {active ? (
        <Eye className="h-4 w-4 text-primary" />
      ) : (
        <EyeOff className="h-4 w-4 text-muted-foreground" />
      )}
    </button>
  );
}

export function TrafficLegend({ className }: { className?: string }) {
  const levels = [
    { label: 'Free flow', color: 'bg-green-400', description: 'No delays' },
    { label: 'Moderate', color: 'bg-yellow-400', description: 'Some delays' },
    { label: 'Heavy', color: 'bg-orange-500', description: 'Significant delays' },
    { label: 'Severe', color: 'bg-red-500', description: 'Major delays' },
  ];

  return (
    <div className={cn('bg-card/95 backdrop-blur-sm rounded-lg border border-border p-4 space-y-3 shadow-lg', className)}>
      <div className="flex items-center gap-2">
        <Activity className="h-4 w-4 text-primary" />
        <span className="font-medium text-sm">Traffic Conditions</span>
      </div>
      <div className="space-y-2">
        {levels.map((level) => (
          <div key={level.label} className="flex items-center gap-3">
            <div className={cn('w-6 h-2 rounded-full', level.color)} />
            <span className="text-xs text-muted-foreground">{level.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
