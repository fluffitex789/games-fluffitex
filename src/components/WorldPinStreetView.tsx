import { useEffect, useRef, useState } from 'react';
import { Button } from '@base-ui/react/button';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Compass, Loader2, RefreshCw } from 'lucide-react';
import type { TranslationCopy } from '../i18n/translations.ts';

type WorldPinStreetViewProps = {
  locationId: string;
  lat: number;
  lng: number;
  heading: number;
  copy: TranslationCopy;
  onSkipSpot: () => void;
  onSpotResolved?: (resolvedLat: number, resolvedLng: number) => void;
};

export function WorldPinStreetView({
  locationId,
  lat,
  lng,
  heading,
  copy,
  onSkipSpot,
  onSpotResolved,
}: WorldPinStreetViewProps) {
  const streetViewLib = useMapsLibrary('streetView');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panoramaRef = useRef<InstanceType<NonNullable<typeof streetViewLib>['StreetViewPanorama']> | null>(null);
  const initialPanoRef = useRef<{ panoId: string; heading: number } | null>(null);
  const onSpotResolvedRef = useRef(onSpotResolved);
  onSpotResolvedRef.current = onSpotResolved;

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retryCounter, setRetryCounter] = useState(0);

  useEffect(() => {
    if (!streetViewLib || !containerRef.current) return;

    let cancelled = false;
    setStatus('loading');
    initialPanoRef.current = null;

    const svService = new streetViewLib.StreetViewService();

    svService
      .getPanorama({
        location: { lat, lng },
        radius: 5000,
        source: streetViewLib.StreetViewSource.OUTDOOR,
      })
      .then(
        (response: {
          data?: {
            location?: {
              pano?: string;
              latLng?: { lat: () => number; lng: () => number };
            };
          };
        }) => {
          if (cancelled || !containerRef.current) return;
          const panoData = response.data;
          const panoId = panoData?.location?.pano;
          const resolvedLatLng = panoData?.location?.latLng;

          if (!panoId) {
            setStatus('error');
            return;
          }

          if (resolvedLatLng) {
            onSpotResolvedRef.current?.(resolvedLatLng.lat(), resolvedLatLng.lng());
          }

        initialPanoRef.current = { panoId, heading };

        if (!panoramaRef.current) {
          panoramaRef.current = new streetViewLib.StreetViewPanorama(containerRef.current, {
            pano: panoId,
            pov: { heading, pitch: 2 },
            zoom: 1,
            addressControl: false,
            showRoadLabels: false,
            enableCloseButton: false,
            fullscreenControl: true,
            motionTracking: false,
            motionTrackingControl: false,
            linksControl: true,
            panControl: true,
            zoomControl: true,
          });
        } else {
          panoramaRef.current.setPano(panoId);
          panoramaRef.current.setPov({ heading, pitch: 2 });
          panoramaRef.current.setZoom(1);
          panoramaRef.current.setVisible(true);
        }

        setStatus('ready');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : String(err);
        if (
          code.includes('OVER_QUERY_LIMIT') ||
          code.includes('RESOURCE_EXHAUSTED') ||
          code.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [streetViewLib, locationId, lat, lng, heading, retryCounter]);

  const handleResetToStart = () => {
    const pano = panoramaRef.current;
    const init = initialPanoRef.current;
    if (!pano || !init) return;
    pano.setPano(init.panoId);
    pano.setPov({ heading: init.heading, pitch: 2 });
    pano.setZoom(1);
  };

  return (
    <div
      data-testid="street-view-stage"
      className="relative h-[380px] w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] sm:h-[460px] lg:h-[640px]"
    >
      <div ref={containerRef} className="h-full w-full" />

      {status === 'ready' && (
        <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2">
          <Button
            onClick={handleResetToStart}
            className="pointer-events-auto cursor-pointer inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-sm transition-colors hover:border-[var(--text-primary)]"
          >
            <Compass className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{copy.worldPin.resetView}</span>
          </Button>
        </div>
      )}

      {status === 'loading' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[var(--bg-surface)]/90 px-6 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            {copy.worldPin.loadingStreetView}
          </p>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 bg-[var(--bg-surface)] px-6 text-center">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              {copy.worldPin.streetViewErrorTitle}
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {copy.worldPin.streetViewErrorBody}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              onClick={() => setRetryCounter((n) => n + 1)}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--text-primary)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{copy.worldPin.retryRound}</span>
            </Button>
            <Button
              onClick={onSkipSpot}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              <span>{copy.worldPin.skipRound}</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
