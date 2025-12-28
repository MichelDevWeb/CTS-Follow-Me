import type { RouteOption, RouteStep, Coordinates, NavigationState } from '@/types';

export function initializeNavigation(route: RouteOption): NavigationState {
  return {
    isNavigating: true,
    currentRoute: route,
    currentStepIndex: 0,
    remainingDistance: route.distance.value,
    remainingDuration: route.durationInTraffic?.value || route.duration.value,
    estimatedArrival: new Date(
      Date.now() + (route.durationInTraffic?.value || route.duration.value) * 1000
    ),
  };
}

export function updateNavigationProgress(
  state: NavigationState,
  currentPosition: Coordinates
): NavigationState {
  if (!state.currentRoute || !state.isNavigating) return state;

  const steps = state.currentRoute.steps;
  const currentStep = steps[state.currentStepIndex];

  if (!currentStep) {
    return { ...state, isNavigating: false };
  }

  // Calculate distance to end of current step
  const distanceToStepEnd = calculateDistance(currentPosition, currentStep.endLocation);

  // If close enough to step end, advance to next step
  if (distanceToStepEnd < 30) {
    const nextStepIndex = state.currentStepIndex + 1;

    if (nextStepIndex >= steps.length) {
      // Navigation complete
      return {
        ...state,
        isNavigating: false,
        currentStepIndex: steps.length - 1,
        remainingDistance: 0,
        remainingDuration: 0,
      };
    }

    // Calculate remaining distance and duration from next step onwards
    const remainingSteps = steps.slice(nextStepIndex);
    const remainingDistance = remainingSteps.reduce((sum, s) => sum + s.distance.value, 0);
    const remainingDuration = remainingSteps.reduce((sum, s) => sum + s.duration.value, 0);

    return {
      ...state,
      currentStepIndex: nextStepIndex,
      remainingDistance,
      remainingDuration,
      estimatedArrival: new Date(Date.now() + remainingDuration * 1000),
    };
  }

  // Update remaining values based on current position
  const remainingSteps = steps.slice(state.currentStepIndex);
  const remainingDistance =
    distanceToStepEnd +
    remainingSteps.slice(1).reduce((sum, s) => sum + s.distance.value, 0);

  // Estimate remaining duration based on distance ratio
  const currentStepProgress = 1 - distanceToStepEnd / currentStep.distance.value;
  const currentStepRemainingDuration = currentStep.duration.value * (1 - currentStepProgress);
  const remainingDuration =
    currentStepRemainingDuration +
    remainingSteps.slice(1).reduce((sum, s) => sum + s.duration.value, 0);

  return {
    ...state,
    remainingDistance,
    remainingDuration: Math.round(remainingDuration),
    estimatedArrival: new Date(Date.now() + remainingDuration * 1000),
  };
}

export function getCurrentStep(state: NavigationState): RouteStep | null {
  if (!state.currentRoute) return null;
  return state.currentRoute.steps[state.currentStepIndex] || null;
}

export function getNextStep(state: NavigationState): RouteStep | null {
  if (!state.currentRoute) return null;
  return state.currentRoute.steps[state.currentStepIndex + 1] || null;
}

export function getUpcomingSteps(state: NavigationState, count: number = 3): RouteStep[] {
  if (!state.currentRoute) return [];
  return state.currentRoute.steps.slice(
    state.currentStepIndex + 1,
    state.currentStepIndex + 1 + count
  );
}

// Haversine formula for calculating distance between two points
function calculateDistance(point1: Coordinates, point2: Coordinates): number {
  const R = 6371000; // Earth's radius in meters
  const lat1 = (point1.lat * Math.PI) / 180;
  const lat2 = (point2.lat * Math.PI) / 180;
  const deltaLat = ((point2.lat - point1.lat) * Math.PI) / 180;
  const deltaLng = ((point2.lng - point1.lng) * Math.PI) / 180;

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export function isOffRoute(
  currentPosition: Coordinates,
  state: NavigationState,
  thresholdMeters: number = 50
): boolean {
  if (!state.currentRoute) return false;

  const currentStep = getCurrentStep(state);
  if (!currentStep) return false;

  // Check distance to current step's start and end
  const distanceToStart = calculateDistance(currentPosition, currentStep.startLocation);
  const distanceToEnd = calculateDistance(currentPosition, currentStep.endLocation);

  // Simple check: if too far from both start and end, likely off route
  const stepLength = currentStep.distance.value;
  const maxAllowedDistance = Math.max(thresholdMeters, stepLength * 0.3);

  return distanceToStart > maxAllowedDistance && distanceToEnd > maxAllowedDistance;
}

export function formatNavigationInstruction(step: RouteStep): string {
  // Strip HTML tags from instructions
  const cleanInstruction = step.instructions.replace(/<[^>]*>/g, '');
  return cleanInstruction;
}

