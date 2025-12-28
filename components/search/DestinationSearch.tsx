'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { searchPlaces, getPlaceDetails, getCurrentLocation, type PlacePrediction } from '@/lib/maps/places';
import { useRouteStore } from '@/lib/store/routeStore';
import { debounce } from '@/lib/utils';
import { Search, MapPin, Navigation, Loader2, X } from 'lucide-react';
import type { Location } from '@/types';

interface DestinationSearchProps {
  type: 'origin' | 'destination';
  placeholder?: string;
  value?: Location | null;
  onChange?: (location: Location | null) => void;
  className?: string;
}

export function DestinationSearch({
  type,
  placeholder,
  value,
  onChange,
  className,
}: DestinationSearchProps) {
  const [query, setQuery] = useState(value?.address || '');
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { setOrigin, setDestination } = useRouteStore();

  const defaultPlaceholder = type === 'origin' ? 'Choose starting point' : 'Choose destination';

  // Debounced search function
  const searchDebounced = useMemo(
    () =>
      debounce(async (searchQuery: string) => {
        if (searchQuery.length < 2) {
          setPredictions([]);
          return;
        }

        setIsLoading(true);
        try {
          const results = await searchPlaces(searchQuery);
          setPredictions(results);
        } catch {
          setPredictions([]);
        } finally {
          setIsLoading(false);
        }
      }, 300),
    []
  );

  useEffect(() => {
    searchDebounced(query);
  }, [query, searchDebounced]);

  // Update query when value changes externally
  useEffect(() => {
    if (value?.address) {
      setQuery(value.address);
    }
  }, [value?.address]);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setIsFocused(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectPlace = async (prediction: PlacePrediction) => {
    setIsLoading(true);
    try {
      // Mapbox provides coordinates in the prediction, use them for place details
      const location = await getPlaceDetails(prediction.placeId, prediction.center);
      if (location) {
        setQuery(location.address);
        onChange?.(location);
        
        if (type === 'origin') {
          setOrigin(location);
        } else {
          setDestination(location);
        }
      } else if (prediction.center) {
        // Fallback: use prediction data directly
        const fallbackLocation: Location = {
          coordinates: { lng: prediction.center[0], lat: prediction.center[1] },
          address: prediction.description,
          placeId: prediction.placeId,
          name: prediction.mainText,
        };
        setQuery(fallbackLocation.address);
        onChange?.(fallbackLocation);
        
        if (type === 'origin') {
          setOrigin(fallbackLocation);
        } else {
          setDestination(fallbackLocation);
        }
      }
    } finally {
      setIsLoading(false);
      setIsFocused(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    setIsGettingLocation(true);
    try {
      const location = await getCurrentLocation();
      if (location) {
        setQuery(location.address);
        onChange?.(location);
        
        if (type === 'origin') {
          setOrigin(location);
        } else {
          setDestination(location);
        }
      }
    } finally {
      setIsGettingLocation(false);
      setIsFocused(false);
    }
  };

  const handleClear = () => {
    setQuery('');
    setPredictions([]);
    onChange?.(null);
    
    if (type === 'origin') {
      setOrigin(null);
    } else {
      setDestination(null);
    }
    
    inputRef.current?.focus();
  };

  return (
    <div className={`relative ${className}`}>
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 z-10">
          {type === 'origin' ? (
            <div className="w-3 h-3 rounded-full bg-green-500 ring-2 ring-green-500/30" />
          ) : (
            <div className="w-3 h-3 rounded-full bg-red-500 ring-2 ring-red-500/30" />
          )}
        </div>
        <Input
          ref={inputRef}
          type="text"
          placeholder={placeholder || defaultPlaceholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          className="pl-10 pr-10"
        />
        {query && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8"
            onClick={handleClear}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Dropdown */}
      {isFocused && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-xl overflow-hidden z-50 max-h-80 overflow-y-auto"
        >
          {/* Current Location Option */}
          <button
            type="button"
            className="w-full px-4 py-3 flex items-center gap-3 hover:bg-accent transition-colors border-b border-border"
            onClick={handleUseCurrentLocation}
            disabled={isGettingLocation}
          >
            {isGettingLocation ? (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            ) : (
              <Navigation className="h-5 w-5 text-primary" />
            )}
            <span className="font-medium">Use current location</span>
          </button>

          {/* Loading State */}
          {isLoading && (
            <div className="px-4 py-3 flex items-center gap-3">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              <span className="text-sm text-muted-foreground">Searching...</span>
            </div>
          )}

          {/* Predictions */}
          {predictions.map((prediction) => (
            <button
              key={prediction.placeId}
              type="button"
              className="w-full px-4 py-3 flex items-start gap-3 hover:bg-accent transition-colors border-b border-border last:border-0"
              onClick={() => handleSelectPlace(prediction)}
            >
              <MapPin className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
              <div className="text-left">
                <p className="font-medium">{prediction.mainText}</p>
                <p className="text-sm text-muted-foreground">{prediction.secondaryText}</p>
              </div>
            </button>
          ))}

          {/* No Results */}
          {!isLoading && query.length >= 2 && predictions.length === 0 && (
            <div className="px-4 py-6 text-center text-muted-foreground">
              <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No places found</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

