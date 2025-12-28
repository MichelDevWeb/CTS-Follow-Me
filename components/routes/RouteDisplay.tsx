'use client';

import { useRouteStore } from '@/lib/store/routeStore';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDuration, formatDistance, formatETA, cn } from '@/lib/utils';
import {
  Route,
  Clock,
  MapPin,
  Navigation,
  AlertTriangle,
  Zap,
  Shield,
  Ruler,
} from 'lucide-react';
import type { RouteOption, RouteType } from '@/types';

interface RouteDisplayProps {
  onStartNavigation?: (route: RouteOption) => void;
  className?: string;
}

export function RouteDisplay({ onStartNavigation, className }: RouteDisplayProps) {
  const { routes, selectedRouteId, selectRoute, isLoadingRoutes, origin, destination } =
    useRouteStore();

  if (!origin || !destination) {
    return null;
  }

  if (isLoadingRoutes) {
    return (
      <div className={cn('space-y-3', className)}>
        {[1, 2, 3].map((i) => (
          <Card key={i} className="bg-card/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-9 w-20" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (routes.length === 0) {
    return (
      <Card className={cn('bg-card/50', className)}>
        <CardContent className="p-6 text-center">
          <Route className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">No routes available</p>
          <p className="text-sm text-muted-foreground mt-1">
            Try adjusting your start or end points
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold flex items-center gap-2">
          <Route className="h-4 w-4 text-primary" />
          Available Routes
        </h3>
        <span className="text-sm text-muted-foreground">
          {routes.length} option{routes.length !== 1 ? 's' : ''}
        </span>
      </div>

      {routes.map((route) => (
        <RouteCard
          key={route.id}
          route={route}
          isSelected={route.id === selectedRouteId}
          onSelect={() => selectRoute(route.id)}
          onStart={() => onStartNavigation?.(route)}
        />
      ))}
    </div>
  );
}

interface RouteCardProps {
  route: RouteOption;
  isSelected: boolean;
  onSelect: () => void;
  onStart: () => void;
}

function RouteCard({ route, isSelected, onSelect, onStart }: RouteCardProps) {
  const hasTrafficDelay =
    route.durationInTraffic && route.durationInTraffic.value > route.duration.value * 1.1;

  const trafficDelay = route.durationInTraffic
    ? Math.round((route.durationInTraffic.value - route.duration.value) / 60)
    : 0;

  return (
    <Card
      className={cn(
        'cursor-pointer transition-all hover:border-primary/50',
        isSelected && 'border-primary ring-1 ring-primary/20 bg-primary/5'
      )}
      onClick={onSelect}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <div
            className={cn(
              'w-12 h-12 rounded-full flex items-center justify-center',
              isSelected ? 'bg-primary text-primary-foreground' : 'bg-secondary'
            )}
          >
            <RouteTypeIcon type={route.type} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold capitalize">{route.type}</span>
              <Badge variant={getRouteTypeBadgeVariant(route.type)} className="text-xs">
                {getRouteTypeLabel(route.type)}
              </Badge>
            </div>

            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(route.durationInTraffic?.value || route.duration.value)}
              </span>
              <span className="flex items-center gap-1">
                <Ruler className="h-3.5 w-3.5" />
                {formatDistance(route.distance.value)}
              </span>
            </div>

            {hasTrafficDelay && trafficDelay > 0 && (
              <div className="flex items-center gap-1 text-xs text-amber-500 mt-1">
                <AlertTriangle className="h-3 w-3" />
                +{trafficDelay} min due to traffic
              </div>
            )}
          </div>

          <div className="text-right">
            <p className="text-sm text-muted-foreground mb-1">ETA</p>
            <p className="font-semibold">
              {formatETA(route.durationInTraffic?.value || route.duration.value)}
            </p>
            {isSelected && (
              <Button size="sm" className="mt-2" onClick={(e) => { e.stopPropagation(); onStart(); }}>
                <Navigation className="h-3.5 w-3.5 mr-1" />
                Start
              </Button>
            )}
          </div>
        </div>

        {route.warnings && route.warnings.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border">
            {route.warnings.map((warning, i) => (
              <p key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                <AlertTriangle className="h-3 w-3 text-amber-500 mt-0.5 flex-shrink-0" />
                {warning}
              </p>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function RouteTypeIcon({ type }: { type: RouteType }) {
  switch (type) {
    case 'fastest':
      return <Zap className="h-5 w-5" />;
    case 'shortest':
      return <Ruler className="h-5 w-5" />;
    case 'safest':
      return <Shield className="h-5 w-5" />;
    default:
      return <Route className="h-5 w-5" />;
  }
}

function getRouteTypeLabel(type: RouteType): string {
  switch (type) {
    case 'fastest':
      return 'Fastest';
    case 'shortest':
      return 'Shortest';
    case 'safest':
      return 'Safest';
    default:
      return type;
  }
}

function getRouteTypeBadgeVariant(type: RouteType): 'default' | 'secondary' | 'outline' {
  switch (type) {
    case 'fastest':
      return 'default';
    case 'shortest':
      return 'secondary';
    default:
      return 'outline';
  }
}

