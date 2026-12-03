import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { APIProvider } from '@vis.gl/react-google-maps';
import { KitButton, KitCard } from './ui-kit/AdaptiveUI.tsx';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  MapPin,
  Play,
  RotateCcw,
  Trophy,
  Users,
} from 'lucide-react';
import { GEO_SEED_LOCATIONS, type GeoSeedLocation } from '../data/geoLocations.ts';
import {
  calculateGeoScore,
  calculateHaversineKm,
  formatDistanceLabel,
  type LatLngLiteral,
  selectMatchLocations,
  type VoteSlot,
  type VoteTally,
} from '../engine/geoStreamEngine.ts';
import type { Locale, TranslationCopy } from '../i18n/translations.ts';
import { playCorrectChime, playUiClick, playWrongChime } from '../services/soundEffects.ts';
import { StreamChatPanel } from './StreamChatPanel.tsx';
import { PIN_SLOT_COLORS, WorldPinMap } from './WorldPinMap.tsx';
import { WorldPinStreetView } from './WorldPinStreetView.tsx';

const TOTAL_ROUNDS = 5;
const BEST_SCORE_STORAGE_KEY = 'fluffitex_world_pin_best_v1';

type PlayMode = 'solo' | 'streamer';
type GamePhase = 'title' | 'playing' | 'round_result' | 'match_summary';

type RoundHistoryEntry = {
  roundNumber: number;
  location: GeoSeedLocation;
  resolvedCoords: LatLngLiteral;
  guessedCoords: LatLngLiteral;
  winningSlot: VoteSlot;
  distanceKm: number;
  score: number;
};

type WorldPinGameProps = {
  copy: TranslationCopy;
  locale: Locale;
  soundEnabled: boolean;
  isDarkTheme: boolean;
  onBackToGames: () => void;
  autostart: boolean;
};

function loadBestScore(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
  } catch {
    return 0;
  }
}

export function WorldPinGame({
  copy,
  locale,
  soundEnabled,
  isDarkTheme,
  onBackToGames,
  autostart,
}: WorldPinGameProps) {
  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';

  const [mode, setMode] = useState<PlayMode>('streamer');
  const [phase, setPhase] = useState<GamePhase>('title');
  const [bestScore, setBestScore] = useState<number>(loadBestScore);

  const [matchLocations, setMatchLocations] = useState<GeoSeedLocation[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [roundSeedOffset, setRoundSeedOffset] = useState(0);

  const [pins, setPins] = useState<Partial<Record<VoteSlot, LatLngLiteral>>>({});
  const [activeSlot, setActiveSlot] = useState<VoteSlot>(1);
  const [resolvedTarget, setResolvedTarget] = useState<LatLngLiteral | null>(null);
  const [chatTally, setChatTally] = useState<VoteTally>({
    counts: { 1: 0, 2: 0, 3: 0 },
    percentages: { 1: 0, 2: 0, 3: 0 },
    totalVotes: 0,
    leader: null,
    isTie: false,
    tiedSlots: [],
  });

  const [roundHistory, setRoundHistory] = useState<RoundHistoryEntry[]>([]);
  const recentIdsRef = useRef<string[]>([]);
  const autostartRef = useRef(false);

  const currentSeed = matchLocations[roundIndex] ?? null;
  const totalScore = useMemo(
    () => roundHistory.reduce((sum, entry) => sum + entry.score, 0),
    [roundHistory],
  );
  const lastResult = roundHistory[roundHistory.length - 1] ?? null;

  // Sync document.body.dataset.state cleanly
  useEffect(() => {
    const mapped =
      phase === 'title' ? 'title' : phase === 'match_summary' ? 'gameover' : 'playing';
    document.body.dataset.state = mapped;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  const startMatch = useCallback(
    (chosenMode?: PlayMode) => {
      playUiClick(soundEnabled);
      if (chosenMode) setMode(chosenMode);
      const picked = selectMatchLocations(
        GEO_SEED_LOCATIONS,
        TOTAL_ROUNDS,
        recentIdsRef.current,
      );
      recentIdsRef.current = [...recentIdsRef.current, ...picked.map((l) => l.id)].slice(-20);

      setMatchLocations(picked);
      setRoundIndex(0);
      setRoundHistory([]);
      setPins({});
      setActiveSlot(1);
      setResolvedTarget(null);
      setPhase('playing');
    },
    [soundEnabled],
  );

  // Support ?game=world-pin&autostart=1
  useEffect(() => {
    if (autostart && !autostartRef.current) {
      autostartRef.current = true;
      startMatch();
    }
  }, [autostart, startMatch]);

  // Enter / Space starts from title screen
  useEffect(() => {
    if (phase !== 'title') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startMatch();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, startMatch]);

  const handlePlacePin = useCallback(
    (slot: VoteSlot, coords: LatLngLiteral) => {
      playUiClick(soundEnabled);
      setPins((prev) => {
        const next = { ...prev, [slot]: coords };
        if (mode === 'streamer') {
          const nextUnplaced = ([1, 2, 3] as VoteSlot[]).find((s) => !next[s]);
          if (nextUnplaced) {
            setActiveSlot(nextUnplaced);
          }
        }
        return next;
      });
    },
    [mode, soundEnabled],
  );

  const handleSpotResolved = useCallback((lat: number, lng: number) => {
    setResolvedTarget({ lat, lng });
  }, []);

  const handleSkipSpot = useCallback(() => {
    playUiClick(soundEnabled);
    const usedIds = new Set(matchLocations.map((l) => l.id));
    const replacementPool = GEO_SEED_LOCATIONS.filter((l) => !usedIds.has(l.id));
    const fallback =
      replacementPool[Math.floor(Math.random() * replacementPool.length)] ??
      GEO_SEED_LOCATIONS[(roundIndex + roundSeedOffset + 7) % GEO_SEED_LOCATIONS.length];

    setMatchLocations((prev) => prev.map((loc, idx) => (idx === roundIndex ? fallback : loc)));
    setRoundSeedOffset((n) => n + 1);
    setResolvedTarget(null);
  }, [matchLocations, roundIndex, roundSeedOffset, soundEnabled]);

  // Choose best available chat leader among placed pins
  const recommendedChatSlot = useMemo<VoteSlot | null>(() => {
    const placedSlots = ([1, 2, 3] as VoteSlot[]).filter((s) => Boolean(pins[s]));
    if (placedSlots.length === 0) return null;

    if (mode === 'solo') return pins[1] ? 1 : placedSlots[0];

    // Pick placed slot with highest chat votes
    let bestSlot = placedSlots[0];
    let bestCount = -1;
    for (const s of placedSlots) {
      const c = chatTally.counts[s] ?? 0;
      if (c > bestCount) {
        bestCount = c;
        bestSlot = s;
      }
    }
    return bestSlot;
  }, [mode, pins, chatTally.counts]);

  const handleLockGuess = useCallback(
    (explicitSlot?: VoteSlot) => {
      if (!currentSeed || phase !== 'playing') return;

      const chosenSlot = explicitSlot ?? recommendedChatSlot;
      if (!chosenSlot || !pins[chosenSlot]) return;

      const guessCoords = pins[chosenSlot]!;
      const actualCoords: LatLngLiteral = resolvedTarget ?? {
        lat: currentSeed.lat,
        lng: currentSeed.lng,
      };

      const distanceKm = calculateHaversineKm(guessCoords, actualCoords);
      const score = calculateGeoScore(distanceKm);

      if (score >= 3000) {
        playCorrectChime(soundEnabled);
      } else {
        playWrongChime(soundEnabled);
      }

      const entry: RoundHistoryEntry = {
        roundNumber: roundIndex + 1,
        location: currentSeed,
        resolvedCoords: actualCoords,
        guessedCoords: guessCoords,
        winningSlot: chosenSlot,
        distanceKm,
        score,
      };

      const nextHistory = [...roundHistory, entry];
      setRoundHistory(nextHistory);
      setPhase('round_result');

      const nextTotal = nextHistory.reduce((sum, e) => sum + e.score, 0);
      if (nextTotal > bestScore) {
        setBestScore(nextTotal);
        try {
          window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(nextTotal));
        } catch {
          // Ignore storage write failure
        }
      }
    },
    [
      currentSeed,
      phase,
      recommendedChatSlot,
      pins,
      resolvedTarget,
      soundEnabled,
      roundIndex,
      roundHistory,
      bestScore,
    ],
  );

  const handleNextRound = useCallback(() => {
    playUiClick(soundEnabled);
    if (roundIndex + 1 >= TOTAL_ROUNDS) {
      setPhase('match_summary');
      return;
    }
    setRoundIndex((i) => i + 1);
    setPins({});
    setActiveSlot(1);
    setResolvedTarget(null);
    setPhase('playing');
  }, [roundIndex, soundEnabled]);

  const avgDistanceKm = useMemo(() => {
    if (roundHistory.length === 0) return 0;
    return roundHistory.reduce((sum, r) => sum + r.distanceKm, 0) / roundHistory.length;
  }, [roundHistory]);

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-10">
      {/* Compact Game Top Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-center gap-3">
          <KitButton variant="outline" size="sm" onClick={onBackToGames}>
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{copy.worldPin.backToGames}</span>
          </KitButton>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            02 · {copy.worldPin.title}
          </span>
        </div>

        <div className="flex items-center gap-5 text-xs">
          {phase !== 'title' && (
            <>
              <div>
                <span className="text-[var(--text-secondary)]">{copy.worldPin.roundLabel}: </span>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {Math.min(roundIndex + 1, TOTAL_ROUNDS)} / {TOTAL_ROUNDS}
                </span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)]">{copy.worldPin.scoreLabel}: </span>
                <span className="font-mono-tabular font-semibold text-[var(--accent)]">
                  {totalScore.toLocaleString()}
                </span>
              </div>
            </>
          )}
          <div>
            <span className="text-[var(--text-secondary)]">{copy.worldPin.bestScoreLabel}: </span>
            <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {bestScore.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Missing API Key Guard */}
      {!mapsApiKey ? (
        <KitCard as="section" className="mx-auto max-w-xl p-8 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-[var(--accent)]" />
          <h1 className="font-display mt-4 text-2xl font-bold text-[var(--text-primary)]">
            {copy.worldPin.mapsKeyMissingTitle}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {copy.worldPin.mapsKeyMissingBody}
          </p>
        </KitCard>
      ) : phase === 'title' ? (
        /* Title / Mode Screen */
        <KitCard as="section" className="mx-auto max-w-3xl p-6 sm:p-10">
          <p className="font-mono-tabular text-xs font-medium tracking-[0.12em] text-[var(--text-secondary)]">
            GAME 02 · {copy.worldPin.poweredBy}
          </p>
          <h1 className="font-display mt-3 text-balance text-4xl font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
            {copy.worldPin.title}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
            {copy.worldPin.subtitle}
          </p>

          <div className="mt-8">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              {copy.worldPin.modeLabel}
            </p>
            <ToggleGroup
              value={[mode]}
              onValueChange={(next) => {
                const chosen = next[0] as PlayMode | undefined;
                if (chosen) {
                  playUiClick(soundEnabled);
                  setMode(chosen);
                }
              }}
              className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <Toggle
                value="streamer"
                className="cursor-pointer flex flex-col items-start rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 text-left transition-colors data-[pressed]:border-[var(--accent)] data-[pressed]:bg-[var(--bg-surface)]"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="font-display text-base font-bold text-[var(--text-primary)]">
                    {copy.worldPin.streamerMode}
                  </span>
                  <Users className="h-4 w-4 text-[var(--accent)]" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {copy.worldPin.streamerDesc}
                </p>
              </Toggle>

              <Toggle
                value="solo"
                className="cursor-pointer flex flex-col items-start rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-5 text-left transition-colors data-[pressed]:border-[var(--accent)] data-[pressed]:bg-[var(--bg-surface)]"
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="font-display text-base font-bold text-[var(--text-primary)]">
                    {copy.worldPin.soloMode}
                  </span>
                  <MapPin className="h-4 w-4 text-[var(--text-primary)]" />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {copy.worldPin.soloDesc}
                </p>
              </Toggle>
            </ToggleGroup>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-6">
            <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              5 ROUNDS · TWITCH NO-LOGIN &amp; YOUTUBE OAUTH
            </span>
            <KitButton
              variant="accent"
              size="lg"
              data-start="true"
              onClick={() => startMatch()}
              className="px-6 py-3"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{copy.worldPin.startGame}</span>
            </KitButton>
          </div>
        </KitCard>
      ) : phase === 'match_summary' ? (
        /* Final 5-Round Match Summary */
        <KitCard as="section" className="mx-auto max-w-3xl p-6 sm:p-10">
          <div className="flex items-center gap-3">
            <Trophy className="h-7 w-7 text-[var(--accent)]" />
            <h1 className="font-display text-3xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
              {copy.worldPin.matchCompleteTitle}
            </h1>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">
                {copy.worldPin.totalMatchScoreLabel}
              </p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[var(--accent)]">
                {totalScore.toLocaleString()}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">
                {copy.worldPin.averageDistanceLabel}
              </p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[var(--text-primary)]">
                {formatDistanceLabel(avgDistanceKm)}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
              <p className="text-xs text-[var(--text-secondary)]">
                {copy.worldPin.bestScoreLabel}
              </p>
              <p className="font-mono-tabular mt-1 text-2xl font-bold text-[var(--text-primary)]">
                {bestScore.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              {copy.worldPin.roundBreakdownTitle}
            </h2>
            <div className="mt-3 divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
              {roundHistory.map((item) => (
                <div
                  key={item.roundNumber}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                >
                  <div>
                    <span className="font-mono-tabular mr-2 text-xs text-[var(--text-secondary)]">
                      0{item.roundNumber}.
                    </span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {locale === 'de' ? item.location.regionDe : item.location.regionEn},{' '}
                      {locale === 'de' ? item.location.countryDe : item.location.countryEn}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs">
                    <span className="font-mono-tabular text-[var(--text-secondary)]">
                      {formatDistanceLabel(item.distanceKm)}
                    </span>
                    <span className="font-mono-tabular font-semibold text-[var(--accent)]">
                      +{item.score.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-end gap-3">
            <KitButton variant="outline" onClick={onBackToGames}>
              {copy.worldPin.backToGames}
            </KitButton>
            <KitButton
              variant="accent"
              data-start="true"
              onClick={() => startMatch()}
              className="px-6 py-2.5"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{copy.worldPin.playAgain}</span>
            </KitButton>
          </div>
        </KitCard>
      ) : (
        /* Active Gameplay Split Stage: Street View + Guess Map + Live Stream Chat */
        <APIProvider
          apiKey={mapsApiKey}
          libraries={['marker', 'streetView']}
          language={locale}
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.95fr)]">
            {/* Left Stage: Interactive Street View Panorama */}
            <div className="min-w-0 space-y-3">
              {currentSeed && (
                <WorldPinStreetView
                  locationId={`${currentSeed.id}-${roundIndex}-${roundSeedOffset}`}
                  lat={currentSeed.lat}
                  lng={currentSeed.lng}
                  heading={currentSeed.heading}
                  copy={copy}
                  onSkipSpot={handleSkipSpot}
                  onSpotResolved={handleSpotResolved}
                />
              )}
            </div>

            {/* Right Control Column: Map + Pin 1/2/3 Controls + Live Chat Analyzer */}
            <div className="flex min-w-0 flex-col gap-4">
              {currentSeed && (
                <WorldPinMap
                  mode={mode}
                  pins={pins}
                  activeSlot={activeSlot}
                  selectedWinningSlot={lastResult?.winningSlot ?? recommendedChatSlot}
                  targetLocation={
                    phase === 'round_result'
                      ? (resolvedTarget ?? { lat: currentSeed.lat, lng: currentSeed.lng })
                      : null
                  }
                  isRevealed={phase === 'round_result'}
                  isDarkTheme={isDarkTheme}
                  onPlacePin={handlePlacePin}
                />
              )}

              {phase === 'playing' ? (
                <KitCard as="section" className="p-4">
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {mode === 'streamer'
                      ? copy.worldPin.pinSelectorHintStreamer
                      : copy.worldPin.pinSelectorHintSolo}
                  </p>

                  {mode === 'streamer' && (
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {([1, 2, 3] as VoteSlot[]).map((slot) => {
                        const placed = Boolean(pins[slot]);
                        const isSelected = activeSlot === slot;
                        const voteCount = chatTally.counts[slot];
                        const color = PIN_SLOT_COLORS[slot].bg;

                        return (
                          <KitButton
                            variant="raw"
                            key={slot}
                            onClick={() => {
                              playUiClick(soundEnabled);
                              setActiveSlot(slot);
                            }}
                            className={`flex items-center justify-between rounded-[var(--ui-radius)] border px-3 py-2 text-xs font-semibold transition-colors ${
                              isSelected
                                ? 'border-[var(--text-primary)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <span className="flex items-center gap-1.5">
                              <span
                                className="font-mono-tabular inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white"
                                style={{ backgroundColor: color }}
                              >
                                {slot}
                              </span>
                              <span>
                                {copy.worldPin.pinLabel} {slot}
                              </span>
                            </span>
                            <span className="font-mono-tabular text-[11px]">
                              {chatTally.totalVotes > 0
                                ? voteCount
                                : placed
                                  ? '✓'
                                  : '—'}
                            </span>
                          </KitButton>
                        );
                      })}
                    </div>
                  )}

                  {/* Lock In Guess Action */}
                  <div className="mt-3 flex flex-col gap-2">
                    {mode === 'streamer' ? (
                      <>
                        <KitButton
                          variant="accent"
                          disabled={!recommendedChatSlot}
                          onClick={() => handleLockGuess()}
                          className="w-full py-2.5"
                        >
                          <Check className="h-4 w-4" />
                          <span>
                            {recommendedChatSlot
                              ? chatTally.totalVotes > 0
                                ? `${copy.worldPin.lockWinningPin} (${copy.worldPin.pinLabel} ${recommendedChatSlot})`
                                : `${copy.worldPin.lockPinPrefix} ${recommendedChatSlot}`
                              : copy.worldPin.placePinsFirst}
                          </span>
                        </KitButton>

                        {([1, 2, 3] as VoteSlot[]).some((s) => Boolean(pins[s])) && (
                          <div className="grid grid-cols-3 gap-2">
                            {([1, 2, 3] as VoteSlot[]).map((slot) => (
                              <KitButton
                                variant="outline"
                                size="sm"
                                key={slot}
                                disabled={!pins[slot]}
                                onClick={() => handleLockGuess(slot)}
                                className="px-2 py-1.5 text-[11px]"
                              >
                                {copy.worldPin.lockPinPrefix} {slot}
                              </KitButton>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <KitButton
                        variant="accent"
                        disabled={!pins[1]}
                        onClick={() => handleLockGuess(1)}
                        className="w-full py-2.5"
                      >
                        <Check className="h-4 w-4" />
                        <span>
                          {pins[1] ? copy.worldPin.lockSoloGuess : copy.worldPin.pinSelectorHintSolo}
                        </span>
                      </KitButton>
                    )}
                  </div>
                </KitCard>
              ) : (
                /* Round Reveal Card */
                lastResult && (
                  <KitCard as="section" className="p-5">
                    <p className="text-xs font-medium text-[var(--text-secondary)]">
                      {copy.worldPin.revealActualTitle}
                    </p>
                    <h2 className="font-display mt-1 text-xl font-bold text-[var(--text-primary)]">
                      {locale === 'de'
                        ? `${lastResult.location.regionDe}, ${lastResult.location.countryDe}`
                        : `${lastResult.location.regionEn}, ${lastResult.location.countryEn}`}
                    </h2>

                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {copy.worldPin.distanceAwayLabel}
                        </p>
                        <p className="font-mono-tabular mt-0.5 text-base font-bold text-[var(--text-primary)]">
                          {formatDistanceLabel(lastResult.distanceKm)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {copy.worldPin.pointsEarnedLabel}
                        </p>
                        <p className="font-mono-tabular mt-0.5 text-base font-bold text-[var(--accent)]">
                          +{lastResult.score.toLocaleString()}
                        </p>
                      </div>
                      {mode === 'streamer' && (
                        <div className="col-span-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 sm:col-span-1">
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {copy.worldPin.winningChatChoiceLabel}
                          </p>
                          <p className="font-mono-tabular mt-0.5 text-base font-bold text-[var(--text-primary)]">
                            {copy.worldPin.pinLabel} {lastResult.winningSlot}
                          </p>
                        </div>
                      )}
                    </div>

                    <KitButton
                      variant="primary"
                      onClick={handleNextRound}
                      className="mt-4 w-full py-2.5"
                    >
                      {roundIndex + 1 >= TOTAL_ROUNDS
                        ? copy.worldPin.finishMatch
                        : copy.worldPin.nextRound}
                    </KitButton>
                  </KitCard>
                )
              )}

              {/* Live Twitch / YouTube Chat Analyzer (visible during Streamer mode) */}
              {mode === 'streamer' && (
                <StreamChatPanel
                  copy={copy}
                  roundKey={`round-${roundIndex}-${roundSeedOffset}`}
                  isRoundLocked={phase !== 'playing'}
                  onTallyChange={setChatTally}
                />
              )}
            </div>
          </div>
        </APIProvider>
      )}
    </main>
  );
}
