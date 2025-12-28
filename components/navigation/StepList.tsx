'use client';

import { getManeuverIcon } from '@/lib/maps/routing';
import { formatNavigationInstruction } from '@/lib/maps/navigation';
import { formatDistance, formatDuration, cn } from '@/lib/utils';
import type { RouteStep } from '@/types';
import { CheckCircle2, Circle } from 'lucide-react';

interface StepListProps {
  steps: RouteStep[];
  currentStepIndex?: number;
  onStepClick?: (step: RouteStep, index: number) => void;
  className?: string;
}

export function StepList({ steps, currentStepIndex = 0, onStepClick, className }: StepListProps) {
  return (
    <div className={cn('divide-y divide-border', className)}>
      {steps.map((step, index) => (
        <StepItem
          key={step.id}
          step={step}
          index={index}
          isCompleted={index < currentStepIndex}
          isCurrent={index === currentStepIndex}
          onClick={() => onStepClick?.(step, index)}
        />
      ))}
    </div>
  );
}

interface StepItemProps {
  step: RouteStep;
  index: number;
  isCompleted: boolean;
  isCurrent: boolean;
  onClick?: () => void;
}

function StepItem({ step, index, isCompleted, isCurrent, onClick }: StepItemProps) {
  return (
    <button
      type="button"
      className={cn(
        'w-full p-3 flex items-start gap-3 transition-colors text-left',
        isCurrent && 'bg-primary/5',
        !isCurrent && !isCompleted && 'hover:bg-accent',
        isCompleted && 'opacity-50'
      )}
      onClick={onClick}
      disabled={isCompleted}
    >
      {/* Step Status Icon */}
      <div className="flex-shrink-0 mt-0.5">
        {isCompleted ? (
          <CheckCircle2 className="h-5 w-5 text-green-500" />
        ) : isCurrent ? (
          <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-white" />
          </div>
        ) : (
          <Circle className="h-5 w-5 text-muted-foreground" />
        )}
      </div>

      {/* Maneuver Icon */}
      <div
        className={cn(
          'text-xl flex-shrink-0',
          isCurrent ? 'text-primary' : 'text-muted-foreground'
        )}
      >
        {getManeuverIcon(step.maneuver)}
      </div>

      {/* Step Details */}
      <div className="flex-1 min-w-0">
        <p
          className={cn(
            'text-sm',
            isCurrent ? 'font-medium' : '',
            isCompleted ? 'line-through' : ''
          )}
          dangerouslySetInnerHTML={{ __html: step.instructions }}
        />
        <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
          <span>{formatDistance(step.distance.value)}</span>
          <span>•</span>
          <span>{formatDuration(step.duration.value)}</span>
        </div>
      </div>
    </button>
  );
}

// Summary component for collapsed view
export function StepSummary({ steps, className }: { steps: RouteStep[]; className?: string }) {
  const totalDistance = steps.reduce((sum, step) => sum + step.distance.value, 0);
  const totalDuration = steps.reduce((sum, step) => sum + step.duration.value, 0);

  return (
    <div className={cn('flex items-center justify-between text-sm', className)}>
      <span className="text-muted-foreground">{steps.length} steps</span>
      <div className="flex items-center gap-3">
        <span>{formatDistance(totalDistance)}</span>
        <span className="text-muted-foreground">•</span>
        <span>{formatDuration(totalDuration)}</span>
      </div>
    </div>
  );
}

