'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StepList } from './StepList';
import { useNavigationStore } from '@/lib/store/navigationStore';
import { formatDuration, formatDistance, formatETA, cn } from '@/lib/utils';
import { getManeuverIcon } from '@/lib/maps/routing';
import { formatNavigationInstruction, getCurrentStep, getNextStep } from '@/lib/maps/navigation';
import {
  Navigation,
  X,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  AlertTriangle,
} from 'lucide-react';

interface NavigationPanelProps {
  onClose?: () => void;
  className?: string;
}

export function NavigationPanel({ onClose, className }: NavigationPanelProps) {
  const { navigationState, stopNavigation } = useNavigationStore();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const currentStep = navigationState ? getCurrentStep(navigationState) : null;
  const nextStep = navigationState ? getNextStep(navigationState) : null;

  const handleClose = () => {
    stopNavigation();
    onClose?.();
  };

  if (!navigationState?.isNavigating || !navigationState.currentRoute) {
    return null;
  }

  return (
    <div className={cn('navigation-panel', className)}>
      {/* Top Bar - Current Step */}
      <div className="bg-primary text-primary-foreground p-4 rounded-t-lg">
        <div className="flex items-center justify-between mb-3">
          <Badge variant="secondary" className="bg-white/20 text-white">
            <Navigation className="h-3 w-3 mr-1" />
            Navigating
          </Badge>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white hover:bg-white/20"
              onClick={() => setIsMuted(!isMuted)}
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white hover:bg-white/20"
              onClick={handleClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {currentStep && (
          <div className="flex items-start gap-4">
            <div className="text-4xl">
              {getManeuverIcon(currentStep.maneuver)}
            </div>
            <div className="flex-1">
              <p className="text-2xl font-bold mb-1">
                {formatDistance(currentStep.distance.value)}
              </p>
              <p className="text-white/90">
                {formatNavigationInstruction(currentStep)}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Next Step Preview */}
      {nextStep && (
        <div className="bg-card border-b border-border p-3 flex items-center gap-3">
          <span className="text-xl">{getManeuverIcon(nextStep.maneuver)}</span>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-muted-foreground truncate">
              Then {formatNavigationInstruction(nextStep).toLowerCase()}
            </p>
          </div>
          <span className="text-sm font-medium">
            {formatDistance(nextStep.distance.value)}
          </span>
        </div>
      )}

      {/* ETA Bar */}
      <div className="bg-card p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-2xl font-bold">
                {formatDuration(navigationState.remainingDuration)}
              </p>
              <p className="text-sm text-muted-foreground">
                {formatDistance(navigationState.remainingDistance)}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Arrival</p>
            <p className="text-xl font-bold flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {navigationState.estimatedArrival?.toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
        </div>
      </div>

      {/* Expandable Steps List */}
      <div className="bg-card rounded-b-lg">
        <button
          type="button"
          className="w-full p-3 flex items-center justify-between hover:bg-accent transition-colors"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <span className="text-sm font-medium">
            {navigationState.currentRoute.steps.length - navigationState.currentStepIndex - 1} steps
            remaining
          </span>
          {isExpanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>

        {isExpanded && (
          <div className="max-h-60 overflow-y-auto border-t border-border">
            <StepList
              steps={navigationState.currentRoute.steps}
              currentStepIndex={navigationState.currentStepIndex}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// Compact version for overlay on map
export function NavigationOverlay({ className }: { className?: string }) {
  const { navigationState } = useNavigationStore();

  const currentStep = navigationState ? getCurrentStep(navigationState) : null;

  if (!navigationState?.isNavigating || !currentStep) {
    return null;
  }

  return (
    <div className={cn('bg-primary text-primary-foreground p-4 rounded-lg shadow-xl', className)}>
      <div className="flex items-center gap-4">
        <div className="text-3xl">{getManeuverIcon(currentStep.maneuver)}</div>
        <div className="flex-1">
          <p className="text-xl font-bold">{formatDistance(currentStep.distance.value)}</p>
          <p className="text-sm text-white/80 truncate">
            {formatNavigationInstruction(currentStep)}
          </p>
        </div>
      </div>
    </div>
  );
}

