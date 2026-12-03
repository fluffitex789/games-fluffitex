import { useEffect, useRef } from 'react';
import {
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  ColorScheme,
  Map as GoogleMap,
  type MapMouseEvent,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import type { LatLngLiteral, VoteSlot } from '../engine/geoStreamEngine.ts';

export const PIN_SLOT_COLORS: Record<VoteSlot, { bg: string; ring: string }> = {
  1: { bg: '#FF6542', ring: '#FFFFFF' },
  2: { bg: '#2E5EAA', ring: '#FFFFFF' },
  3: { bg: '#2A7B5C', ring: '#FFFFFF' },
};

type WorldPinMapProps = {
  mode: 'solo' | 'streamer';
  pins: Partial<Record<VoteSlot, LatLngLiteral>>;
  activeSlot: VoteSlot;
  selectedWinningSlot: VoteSlot | null;
  targetLocation: LatLngLiteral | null;
  isRevealed: boolean;
  isDarkTheme: boolean;
  onPlacePin: (slot: VoteSlot, coords: LatLngLiteral) => void;
};

function RevealOverlay({
  guessCoords,
  targetCoords,
  isRevealed,
}: {
  guessCoords: LatLngLiteral | null;
  targetCoords: LatLngLiteral | null;
  isRevealed: boolean;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const coreLib = useMapsLibrary('core');
  const polylineRef = useRef<{ setMap: (m: null) => void } | null>(null);

  useEffect(() => {
    if (!map || !mapsLib || !coreLib) return;

    if (!isRevealed || !targetCoords) {
      polylineRef.current?.setMap(null);
      polylineRef.current = null;
      return;
    }

    if (guessCoords) {
      const line = new mapsLib.Polyline({
        path: [guessCoords, targetCoords],
        geodesic: true,
        strokeColor: '#171717',
        strokeOpacity: 0,
        icons: [
          {
            icon: {
              path: 'M 0,-1 0,1',
              strokeOpacity: 0.9,
              strokeColor: '#FF6542',
              scale: 3,
            },
            offset: '0',
            repeat: '14px',
          },
        ],
        map,
      });
      polylineRef.current = line;

      const bounds = new coreLib.LatLngBounds();
      bounds.extend(guessCoords);
      bounds.extend(targetCoords);
      map.fitBounds(bounds, 48);
    } else {
      map.panTo(targetCoords);
      map.setZoom(6);
    }

    return () => {
      polylineRef.current?.setMap(null);
      polylineRef.current = null;
    };
  }, [
    map,
    mapsLib,
    coreLib,
    isRevealed,
    guessCoords?.lat,
    guessCoords?.lng,
    targetCoords?.lat,
    targetCoords?.lng,
  ]);

  return null;
}

export function WorldPinMap({
  mode,
  pins,
  activeSlot,
  selectedWinningSlot,
  targetLocation,
  isRevealed,
  isDarkTheme,
  onPlacePin,
}: WorldPinMapProps) {
  const handleMapClick = (ev: MapMouseEvent) => {
    if (isRevealed || !ev.detail.latLng) return;
    const slotToPlace: VoteSlot = mode === 'solo' ? 1 : activeSlot;
    onPlacePin(slotToPlace, {
      lat: ev.detail.latLng.lat,
      lng: ev.detail.latLng.lng,
    });
  };

  const winningPinCoords =
    selectedWinningSlot != null
      ? (pins[selectedWinningSlot] ?? null)
      : (pins[1] ?? pins[2] ?? pins[3] ?? null);

  return (
    <div
      data-testid="world-pin-map"
      className="h-[270px] w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] sm:h-[300px]"
    >
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={{ lat: 24, lng: 12 }}
        defaultZoom={2}
        minZoom={2}
        gestureHandling="greedy"
        disableDefaultUI
        zoomControl
        colorScheme={isDarkTheme ? ColorScheme.DARK : ColorScheme.LIGHT}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        onClick={handleMapClick}
        style={{ width: '100%', height: '100%' }}
      >
        {([1, 2, 3] as VoteSlot[]).map((slot) => {
          const coords = pins[slot];
          if (!coords) return null;
          if (mode === 'solo' && slot !== 1) return null;

          const isWinner = isRevealed && selectedWinningSlot === slot;
          const colors = PIN_SLOT_COLORS[slot];
          const label = mode === 'solo' ? '?' : String(slot);

          return (
            <AdvancedMarker
              key={slot}
              position={coords}
              draggable={!isRevealed}
              anchorPoint={AdvancedMarkerAnchorPoint.BOTTOM}
              zIndex={isWinner ? 30 : activeSlot === slot ? 20 : 10}
              onDragEnd={(ev) => {
                if (isRevealed || !ev.latLng) return;
                onPlacePin(slot, { lat: ev.latLng.lat(), lng: ev.latLng.lng() });
              }}
            >
              <div className="flex flex-col items-center select-none">
                <div
                  className="font-mono-tabular flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold text-white shadow-md transition-transform"
                  style={{
                    backgroundColor: colors.bg,
                    borderColor: colors.ring,
                    transform: isWinner || activeSlot === slot ? 'scale(1.12)' : 'scale(1)',
                  }}
                >
                  {label}
                </div>
                <div
                  className="h-2 w-0.5"
                  style={{ backgroundColor: colors.bg }}
                />
              </div>
            </AdvancedMarker>
          );
        })}

        {isRevealed && targetLocation && (
          <AdvancedMarker
            position={targetLocation}
            anchorPoint={AdvancedMarkerAnchorPoint.BOTTOM}
            zIndex={40}
          >
            <div className="flex flex-col items-center select-none">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#171717] text-xs font-bold text-white shadow-lg">
                ★
              </div>
              <div className="h-2.5 w-0.5 bg-[#171717]" />
            </div>
          </AdvancedMarker>
        )}

        <RevealOverlay
          guessCoords={winningPinCoords}
          targetCoords={targetLocation}
          isRevealed={isRevealed}
        />
      </GoogleMap>
    </div>
  );
}
