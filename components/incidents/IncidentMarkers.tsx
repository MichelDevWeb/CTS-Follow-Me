'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  getIncidentIcon,
  getIncidentColor,
  getSeverityColor,
  formatIncidentTime,
} from '@/lib/maps/incidents';
import { cn } from '@/lib/utils';
import type { Incident } from '@/types';
import {
  AlertTriangle,
  X,
  Clock,
  MapPin,
  ThumbsUp,
  ThumbsDown,
  Share2,
  Navigation,
} from 'lucide-react';

interface IncidentListProps {
  incidents: Incident[];
  onIncidentClick?: (incident: Incident) => void;
  onNavigateAround?: (incident: Incident) => void;
  className?: string;
}

export function IncidentList({
  incidents,
  onIncidentClick,
  onNavigateAround,
  className,
}: IncidentListProps) {
  if (incidents.length === 0) {
    return (
      <Card className={cn('bg-card/50', className)}>
        <CardContent className="p-6 text-center">
          <AlertTriangle className="h-12 w-12 mx-auto text-muted-foreground mb-3 opacity-50" />
          <p className="text-muted-foreground">No incidents nearby</p>
          <p className="text-sm text-muted-foreground mt-1">
            Roads in your area are clear
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn('space-y-3', className)}>
      <div className="flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          Nearby Incidents
        </h3>
        <Badge variant="outline">{incidents.length}</Badge>
      </div>

      {incidents.map((incident) => (
        <IncidentCard
          key={incident.id}
          incident={incident}
          onClick={() => onIncidentClick?.(incident)}
          onNavigateAround={() => onNavigateAround?.(incident)}
        />
      ))}
    </div>
  );
}

interface IncidentCardProps {
  incident: Incident;
  onClick?: () => void;
  onNavigateAround?: () => void;
  compact?: boolean;
}

export function IncidentCard({ incident, onClick, onNavigateAround, compact }: IncidentCardProps) {
  return (
    <Card
      className={cn(
        'cursor-pointer transition-all hover:border-amber-500/50',
        'border-l-4',
      )}
      style={{ borderLeftColor: getIncidentColor(incident.type) }}
      onClick={onClick}
    >
      <CardContent className={cn('p-4', compact && 'p-3')}>
        <div className="flex items-start gap-3">
          <div
            className="text-2xl flex-shrink-0"
            style={{ filter: `drop-shadow(0 0 4px ${getIncidentColor(incident.type)}40)` }}
          >
            {getIncidentIcon(incident.type)}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold truncate">{incident.title}</span>
              <Badge
                variant="outline"
                className="capitalize text-xs"
                style={{ borderColor: getSeverityColor(incident.severity), color: getSeverityColor(incident.severity) }}
              >
                {incident.severity}
              </Badge>
            </div>

            {incident.description && !compact && (
              <p className="text-sm text-muted-foreground mb-2">{incident.description}</p>
            )}

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatIncidentTime(incident.reportedAt)}
              </span>
              {incident.affectedRoads && incident.affectedRoads.length > 0 && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {incident.affectedRoads[0]}
                </span>
              )}
            </div>

            {!compact && onNavigateAround && (
              <Button
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigateAround();
                }}
              >
                <Navigation className="h-3.5 w-3.5 mr-1" />
                Navigate around
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface IncidentDetailsModalProps {
  incident: Incident;
  onClose: () => void;
  onNavigateAround?: () => void;
}

export function IncidentDetailsModal({
  incident,
  onClose,
  onNavigateAround,
}: IncidentDetailsModalProps) {
  const [hasConfirmed, setHasConfirmed] = useState(false);
  const [hasDenied, setHasDenied] = useState(false);

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div
              className="text-3xl"
              style={{ filter: `drop-shadow(0 0 6px ${getIncidentColor(incident.type)}40)` }}
            >
              {getIncidentIcon(incident.type)}
            </div>
            <div>
              <CardTitle className="text-lg">{incident.title}</CardTitle>
              <div className="flex items-center gap-2 mt-1">
                <Badge
                  variant="outline"
                  className="capitalize"
                  style={{
                    borderColor: getSeverityColor(incident.severity),
                    color: getSeverityColor(incident.severity),
                  }}
                >
                  {incident.severity}
                </Badge>
                <span className="text-xs text-muted-foreground capitalize">
                  {incident.type}
                </span>
              </div>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {incident.description && (
          <p className="text-sm text-muted-foreground">{incident.description}</p>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="text-muted-foreground">Reported</span>
            <p className="font-medium">{formatIncidentTime(incident.reportedAt)}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Last updated</span>
            <p className="font-medium">{formatIncidentTime(incident.updatedAt)}</p>
          </div>
        </div>

        {incident.affectedRoads && incident.affectedRoads.length > 0 && (
          <div>
            <span className="text-sm text-muted-foreground">Affected roads</span>
            <div className="flex flex-wrap gap-2 mt-1">
              {incident.affectedRoads.map((road) => (
                <Badge key={road} variant="secondary">
                  {road}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Verification buttons */}
        <div className="border-t border-border pt-4">
          <p className="text-sm text-muted-foreground mb-2">Is this still happening?</p>
          <div className="flex items-center gap-2">
            <Button
              variant={hasConfirmed ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setHasConfirmed(true);
                setHasDenied(false);
              }}
            >
              <ThumbsUp className="h-4 w-4 mr-1" />
              Yes
            </Button>
            <Button
              variant={hasDenied ? 'destructive' : 'outline'}
              size="sm"
              onClick={() => {
                setHasDenied(true);
                setHasConfirmed(false);
              }}
            >
              <ThumbsDown className="h-4 w-4 mr-1" />
              No
            </Button>
            <Button variant="ghost" size="sm">
              <Share2 className="h-4 w-4 mr-1" />
              Share
            </Button>
          </div>
        </div>

        {onNavigateAround && (
          <Button className="w-full" onClick={onNavigateAround}>
            <Navigation className="h-4 w-4 mr-2" />
            Navigate around this incident
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

