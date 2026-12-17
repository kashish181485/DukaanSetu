import React, { useCallback, useEffect, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  type MapMouseEvent,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Crosshair, Loader2, MapPin, Search, X } from 'lucide-react';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';

export interface MapPickedPlace {
  placeId: string;
  name: string;
  address: string;
  phone: string;
  openTime?: string;
  closeTime?: string;
  lat: number;
  lng: number;
}

interface AdminMapPickerProps {
  selectedLat: number;
  selectedLng: number;
  onPlacePicked: (picked: MapPickedPlace) => void;
  onCoordinatesPicked: (lat: number, lng: number) => void;
}

const SANGRUR_CENTER = { lat: 30.2458, lng: 75.8421 };

const AUTOCOMPLETE_OPTIONS: Partial<google.maps.places.AutocompleteRequest> = {
  includedRegionCodes: ['in'],
  locationBias: {
    center: SANGRUR_CENTER,
    radius: 15000,
  },
};

function formatTime24(hour?: number, minute?: number): string | undefined {
  if (typeof hour !== 'number' || typeof minute !== 'number') return undefined;
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${hh}:${mm}`;
}

function extractDailyHours(
  openingHours?: google.maps.places.OpeningHours | null,
): { openTime?: string; closeTime?: string } {
  const firstPeriod = openingHours?.periods?.[0];
  if (!firstPeriod?.open) return {};
  const openTime = formatTime24(firstPeriod.open.hour, firstPeriod.open.minute);
  const closeTime = firstPeriod.close
    ? formatTime24(firstPeriod.close.hour, firstPeriod.close.minute)
    : undefined;
  return { openTime, closeTime };
}

interface InnerMapPickerProps {
  selectedLat: number;
  selectedLng: number;
  onPlacePicked: (picked: MapPickedPlace) => void;
  onCoordinatesPicked: (lat: number, lng: number) => void;
}

const InnerMapPicker: React.FC<InnerMapPickerProps> = ({
  selectedLat,
  selectedLng,
  onPlacePicked,
  onCoordinatesPicked,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [query, setQuery] = useState('');
  const [fetchingDetails, setFetchingDetails] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const { suggestions, isLoading, error, retry, resetSession } =
    useAutocompleteSuggestions(query, AUTOCOMPLETE_OPTIONS);

  useEffect(() => {
    if (map) {
      map.panTo({ lat: selectedLat, lng: selectedLng });
    }
  }, [map, selectedLat, selectedLng]);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;

      const place = suggestion.placePrediction.toPlace();
      setFetchingDetails(true);
      setDetailError(null);

      try {
        await place.fetchFields({
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'viewport',
            'nationalPhoneNumber',
            'regularOpeningHours',
          ],
        });

        const loc = place.location;
        if (loc) {
          const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
          const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);
          const hours = extractDailyHours(place.regularOpeningHours);

          if (map) {
            if (place.viewport) {
              map.fitBounds(place.viewport);
            } else {
              map.panTo({ lat, lng });
              map.setZoom(17);
            }
          }

          onPlacePicked({
            placeId: place.id || '',
            name: place.displayName || '',
            address: place.formattedAddress || '',
            phone: place.nationalPhoneNumber || '',
            openTime: hours.openTime,
            closeTime: hours.closeTime,
            lat,
            lng,
          });
        }

        setQuery('');
        resetSession();
      } catch (err: unknown) {
        const msg = String(err ?? '');
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setDetailError('Could not load details for this Sangrur location.');
        console.error('Place detail fetch halted:', err);
      } finally {
        setFetchingDetails(false);
      }
    },
    [placesLib, map, onPlacePicked, resetSession],
  );

  const handleMapClick = useCallback(
    (event: MapMouseEvent) => {
      const latLng = event.detail.latLng;
      if (!latLng) return;
      onCoordinatesPicked(Number(latLng.lat.toFixed(6)), Number(latLng.lng.toFixed(6)));
    },
    [onCoordinatesPicked],
  );

  return (
    <div className="space-y-3">
      {/* Sangrur Places Search Box (Places API New) */}
      <div className="relative">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a Sangrur shop or landmark on Google Maps..."
            aria-label="Search Sangrur place on Google Maps"
            className="w-full h-11 pl-10 pr-10 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-600"
          />
          {(isLoading || fetchingDetails) && (
            <Loader2 className="w-4 h-4 text-amber-700 animate-spin absolute right-9" />
          )}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                resetSession();
              }}
              aria-label="Clear map search"
              className="absolute right-2.5 p-1 text-stone-400 hover:text-stone-700"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {error && (
          <div className="mt-1.5 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 flex items-center justify-between">
            <span>Unable to fetch map suggestions right now.</span>
            <button type="button" onClick={retry} className="font-semibold underline">
              Retry
            </button>
          </div>
        )}

        {detailError && (
          <p className="mt-1.5 text-xs text-red-700">{detailError}</p>
        )}

        {suggestions.length > 0 && (
          <ul className="mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-stone-200 bg-white shadow-lg divide-y divide-stone-100 z-20 relative">
            {suggestions.map((suggestion) => {
              const pred = suggestion.placePrediction;
              if (!pred) return null;
              return (
                <li key={pred.placeId || pred.text.text}>
                  <button
                    type="button"
                    onClick={() => {
                      void handleSelectSuggestion(suggestion);
                    }}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-amber-50/70 flex items-start gap-2.5 transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span className="text-xs sm:text-sm text-stone-800 leading-snug">
                      {pred.text.text}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Interactive Admin Map (Explicit height to prevent collapse - CF2) */}
      <div className="relative h-72 sm:h-80 w-full rounded-2xl overflow-hidden border border-stone-200 bg-stone-100">
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={SANGRUR_CENTER}
          defaultZoom={14}
          gestureHandling="greedy"
          streetViewControl={false}
          mapTypeControl={false}
          onClick={handleMapClick}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          className="w-full h-full"
        >
          <AdvancedMarker position={{ lat: selectedLat, lng: selectedLng }}>
            <Pin background="#b45309" borderColor="#78350f" glyphColor="#ffffff" />
          </AdvancedMarker>
        </GoogleMap>

        <div className="absolute bottom-3 left-3 right-3 sm:right-auto bg-white/95 backdrop-blur-sm border border-stone-200 rounded-xl px-3 py-2 text-[11px] text-stone-700 shadow-sm flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Crosshair className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            Click anywhere on the Sangrur map or search above to pin storefront
          </span>
          <span className="font-mono text-[10px] text-stone-500 tabular-nums shrink-0">
            {selectedLat.toFixed(5)}, {selectedLng.toFixed(5)}
          </span>
        </div>
      </div>
    </div>
  );
};

export const AdminMapPicker: React.FC<AdminMapPickerProps> = (props) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  if (!apiKey) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        Google Maps API key is not configured in this environment. You can still enter Sangrur address and timings manually below.
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      language="en"
      region="IN"
    >
      <InnerMapPicker {...props} />
    </APIProvider>
  );
};
