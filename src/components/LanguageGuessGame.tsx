import { useCallback, useEffect, useRef, useState } from 'react';
import { Popover } from '@base-ui/react/popover';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { Tooltip } from '@base-ui/react/tooltip';
import { KitButton, KitCard } from './ui-kit/AdaptiveUI.tsx';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Languages,
  Loader2,
  Play,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  LANGUAGE_GUESS_MODES,
  type LanguageGuessModeId,
  type LanguageGuessProgress,
  type RoundOption,
  type RoundRevealPayload,
} from '../engine/gameTypes.ts';
import {
  calculateAccuracy,
  evaluateAnswerProgress,
} from '../engine/languageGuessEngine.ts';
import type { Locale, TranslationCopy } from '../i18n/translations.ts';
import { fetchRoundAudioBlobUrl } from '../services/audioCacheClient.ts';
import {
  playCorrectChime,
  playUiClick,
  playWrongChime,
} from '../services/soundEffects.ts';

type GamePhase = 'start' | 'loading' | 'playing' | 'result' | 'error';

type CapabilitiesInfo = {
  configured: boolean;
  keyValid: boolean;
  errorMessage: string | null;
  totalPoolCount: number;
  playableLanguages: Array<{
    code: string;
    nameEn: string;
    nameDe: string;
    nativeName: string;
  }>;
  supportedModels: string[];
};

type ActiveRound = {
  roundToken: string;
  audioUrl: string;
  options: RoundOption[];
};

type LanguageGuessGameProps = {
  copy: TranslationCopy;
  locale: Locale;
  soundEnabled: boolean;
  progress: LanguageGuessProgress;
  onUpdateProgress: (next: LanguageGuessProgress) => void;
  onBackToGames: () => void;
  autostart: boolean;
};

async function readJsonSafe<T>(res: Response): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  const raw = await res.text();
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('<')) {
    return {
      ok: false,
      message: `API_NON_JSON_RESPONSE (${res.status})`,
    };
  }
  try {
    return { ok: true, data: JSON.parse(trimmed) as T };
  } catch {
    return {
      ok: false,
      message: `API_INVALID_JSON (${res.status})`,
    };
  }
}

export function LanguageGuessGame({
  copy,
  locale,
  soundEnabled,
  progress,
  onUpdateProgress,
  onBackToGames,
  autostart,
}: LanguageGuessGameProps) {
  const [phase, setPhase] = useState<GamePhase>('start');
  const [selectedMode, setSelectedMode] = useState<LanguageGuessModeId>('classic');
  const [capabilities, setCapabilities] = useState<CapabilitiesInfo | null>(null);
  const [activeRound, setActiveRound] = useState<ActiveRound | null>(null);
  const [selectedOptionCode, setSelectedOptionCode] = useState<string | null>(null);
  const [reveal, setReveal] = useState<RoundRevealPayload | null>(null);
  const [lastPoints, setLastPoints] = useState<{
    pointsEarned: number;
    streakBonusEarned: number;
  }>({ pointsEarned: 0, streakBonusEarned: 0 });
  const [errorInfo, setErrorInfo] = useState<{
    code: string;
    message: string;
  } | null>(null);

  const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recentSentenceIdsRef = useRef<string[]>([]);
  const recentLanguageCodesRef = useRef<string[]>([]);
  const autostartTriggeredRef = useRef(false);

  // Sync game state attribute on body for accessibility/testing consistency
  useEffect(() => {
    const mapped =
      phase === 'start'
        ? 'title'
        : phase === 'result'
          ? 'gameover'
          : 'playing';
    document.body.dataset.state = mapped;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  // Fetch verified ElevenLabs capabilities on mount
  useEffect(() => {
    let cancelled = false;
    fetch('/api/language-guess/capabilities')
      .then(async (res) => {
        if (!res.ok) return null;
        const parsed = await readJsonSafe<CapabilitiesInfo>(res);
        return parsed.ok ? parsed.data : null;
      })
      .then((data) => {
        if (!cancelled && data) {
          setCapabilities(data);
        }
      })
      .catch(() => {
        // Handled cleanly if server unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsAudioPlaying(false);
    setAudioProgress(0);
  }, []);

  const playAudioUrl = useCallback(
    async (blobUrl: string) => {
      const audio = audioRef.current;
      if (!audio) return;
      if (audio.src !== blobUrl) {
        audio.src = blobUrl;
      }
      audio.currentTime = 0;
      setAutoplayBlocked(false);
      try {
        await audio.play();
        setIsAudioPlaying(true);
      } catch {
        setIsAudioPlaying(false);
        setAutoplayBlocked(true);
      }
    },
    [],
  );

  const startNewRound = useCallback(async () => {
    stopAudio();
    setPhase('loading');
    setErrorInfo(null);
    setSelectedOptionCode(null);
    setReveal(null);
    setAudioBlobUrl(null);
    setAutoplayBlocked(false);

    try {
      const roundRes = await fetch('/api/language-guess/round', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recentSentenceIds: recentSentenceIdsRef.current,
          recentLanguageCodes: recentLanguageCodesRef.current,
          optionCount: 4,
        }),
      });

      const parsed = await readJsonSafe<
        Partial<ActiveRound> & { error?: string; message?: string }
      >(roundRes);

      if (!parsed.ok) {
        setErrorInfo({
          code: 'API_UNAVAILABLE',
          message:
            locale === 'de'
              ? 'Der Backend-Server hat keine gültige JSON-Antwort geliefert. Bitte lade die Seite neu oder prüfe den Server.'
              : 'The backend server returned an unexpected response instead of JSON. Please reload or check the server.',
        });
        setPhase('error');
        return;
      }

      const roundBody = parsed.data;
      if (!roundRes.ok || !roundBody.roundToken || !roundBody.audioUrl || !roundBody.options) {
        setErrorInfo({
          code: roundBody.error || `HTTP_${roundRes.status}`,
          message: roundBody.message || 'Unable to start round.',
        });
        setPhase('error');
        return;
      }

      const blobUrl = await fetchRoundAudioBlobUrl(roundBody.audioUrl);

      setActiveRound({
        roundToken: roundBody.roundToken,
        audioUrl: roundBody.audioUrl,
        options: roundBody.options,
      });
      setAudioBlobUrl(blobUrl);
      setPhase('playing');

      // Trigger autoplay cleanly after state settles
      setTimeout(() => {
        playAudioUrl(blobUrl);
      }, 40);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'AUDIO_LOAD_FAILED';
      setErrorInfo({
        code: message,
        message,
      });
      setPhase('error');
    }
  }, [locale, playAudioUrl, stopAudio]);

  // ?autostart=1 support
  useEffect(() => {
    if (autostart && !autostartTriggeredRef.current) {
      autostartTriggeredRef.current = true;
      startNewRound();
    }
  }, [autostart, startNewRound]);

  const handleSelectAnswer = useCallback(
    async (optionCode: string) => {
      if (phase !== 'playing' || !activeRound || selectedOptionCode) return;
      setSelectedOptionCode(optionCode);

      try {
        const res = await fetch('/api/language-guess/answer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roundToken: activeRound.roundToken,
            selectedCode: optionCode,
          }),
        });

        const parsed = await readJsonSafe<RoundRevealPayload & { error?: string }>(res);
        if (!res.ok || !parsed.ok) {
          throw new Error(parsed.ok ? parsed.data.error || `HTTP_${res.status}` : parsed.message);
        }

        const payload = parsed.data;
        recentSentenceIdsRef.current = [
          ...recentSentenceIdsRef.current.slice(-39),
          payload.sentence.id,
        ];
        recentLanguageCodesRef.current = [
          ...recentLanguageCodesRef.current.slice(-9),
          payload.correctCode,
        ];

        const evalResult = evaluateAnswerProgress(payload.isCorrect, progress);
        onUpdateProgress(evalResult.nextProgress);
        setLastPoints({
          pointsEarned: evalResult.pointsEarned,
          streakBonusEarned: evalResult.streakBonusEarned,
        });
        setReveal(payload);
        setPhase('result');

        if (payload.isCorrect) {
          playCorrectChime(soundEnabled);
        } else {
          playWrongChime(soundEnabled);
        }
      } catch (err) {
        setErrorInfo({
          code: 'ANSWER_FAILED',
          message: err instanceof Error ? err.message : 'Could not verify answer.',
        });
        setPhase('error');
      }
    },
    [activeRound, onUpdateProgress, phase, progress, selectedOptionCode, soundEnabled],
  );

  // Keyboard shortcuts (Enter/Space on start & result, 1-4 for options, R for replay)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (phase === 'start' && (e.key === 'Enter' || e.key === ' ')) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'BUTTON') {
          e.preventDefault();
          playUiClick(soundEnabled);
          startNewRound();
        }
      } else if (phase === 'playing' && activeRound) {
        if (e.key.toLowerCase() === 'r' && audioBlobUrl) {
          e.preventDefault();
          playAudioUrl(audioBlobUrl);
        } else if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = Number(e.key) - 1;
          const opt = activeRound.options[idx];
          if (opt) {
            e.preventDefault();
            handleSelectAnswer(opt.code);
          }
        }
      } else if (phase === 'result' && (e.key === 'Enter' || e.key === ' ')) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'BUTTON') {
          e.preventDefault();
          playUiClick(soundEnabled);
          startNewRound();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeRound,
    audioBlobUrl,
    handleSelectAnswer,
    phase,
    playAudioUrl,
    soundEnabled,
    startNewRound,
  ]);

  const accuracy = calculateAccuracy(progress);
  const isMissingKeyError =
    errorInfo?.code === 'ELEVENLABS_API_KEY_MISSING' ||
    errorInfo?.code === 'ELEVENLABS_API_KEY_INVALID';

  return (
    <main className="flex-1">
      {/* Hidden native audio element driving real MP3 playback */}
      <audio
        ref={audioRef}
        preload="auto"
        onPlay={() => setIsAudioPlaying(true)}
        onPause={() => setIsAudioPlaying(false)}
        onEnded={() => {
          setIsAudioPlaying(false);
          setAudioProgress(100);
        }}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration && Number.isFinite(el.duration)) {
            setAudioProgress(Math.min(100, Math.round((el.currentTime / el.duration) * 100)));
          }
        }}
      />

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8 sm:py-12">
        {/* Top Game Navigation & Compact Score Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
          <KitButton
            variant="raw"
            onClick={() => {
              stopAudio();
              onBackToGames();
            }}
            className="cursor-pointer inline-flex items-center gap-1.5 px-0 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{copy.languageGuess.backToGames}</span>
          </KitButton>

          <dl className="flex flex-wrap items-center gap-4 text-xs sm:gap-6">
            <div className="flex items-baseline gap-1.5">
              <dt className="text-[var(--text-secondary)]">{copy.languageGuess.pointsLabel}</dt>
              <dd className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {progress.score}
              </dd>
            </div>
            <div className="flex items-baseline gap-1.5">
              <dt className="text-[var(--text-secondary)]">{copy.languageGuess.highScoreLabel}</dt>
              <dd className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {progress.highScore}
              </dd>
            </div>
            <div className="flex items-baseline gap-1.5">
              <dt className="text-[var(--text-secondary)]">{copy.languageGuess.streakLabel}</dt>
              <dd className="font-mono-tabular font-semibold text-[var(--accent)]">
                {progress.currentStreak}
              </dd>
            </div>
            <div className="flex items-baseline gap-1.5">
              <dt className="text-[var(--text-secondary)]">{copy.languageGuess.accuracyLabel}</dt>
              <dd className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {accuracy}%
              </dd>
            </div>
          </dl>
        </div>

        {/* START SCREEN */}
        {phase === 'start' && (
          <KitCard as="section" className="mt-8 p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono-tabular text-xs font-medium tracking-[0.1em] text-[var(--text-secondary)]">
                GAME 01
              </span>

              {/* Verified Language Pool Popover (Base UI) */}
              <Popover.Root>
                <Popover.Trigger className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] underline underline-offset-4 transition-colors duration-150 hover:text-[var(--text-primary)]">
                  <Languages className="h-3.5 w-3.5" />
                  <span>
                    {capabilities?.keyValid
                      ? `${capabilities.playableLanguages.length} ${copy.languageGuess.verifiedLanguagesLabel}`
                      : copy.languageGuess.viewLanguagePool}
                  </span>
                </Popover.Trigger>
                <Popover.Portal>
                  <Popover.Positioner sideOffset={8} align="end">
                    <Popover.Popup className="z-50 w-80 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-sm text-[var(--text-primary)] shadow-lg">
                      <Popover.Title className="font-display text-sm font-semibold">
                        {copy.languageGuess.languagePoolTitle}
                      </Popover.Title>
                      <Popover.Description className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {capabilities?.keyValid
                          ? copy.languageGuess.languagePoolDesc
                          : copy.languageGuess.languagePoolPending}
                      </Popover.Description>
                      {capabilities?.keyValid && capabilities.playableLanguages.length > 0 && (
                        <div className="mt-3 max-h-44 overflow-y-auto border-t border-[var(--border-hairline)] pt-2.5 text-xs text-[var(--text-secondary)]">
                          {capabilities.playableLanguages
                            .map((l) => (locale === 'de' ? l.nameDe : l.nameEn))
                            .join(' · ')}
                        </div>
                      )}
                    </Popover.Popup>
                  </Popover.Positioner>
                </Popover.Portal>
              </Popover.Root>
            </div>

            <h1 className="font-display mt-5 text-balance text-4xl font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
              {copy.languageGuess.title}
            </h1>
            <p className="mt-3 max-w-lg text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              {copy.languageGuess.subtitle}
            </p>

            {/* Extensible Game Mode Selector (Base UI ToggleGroup + Tooltip) */}
            <div className="mt-8 border-t border-[var(--border-hairline)] pt-6">
              <div className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                {copy.languageGuess.modeSectionLabel}
              </div>
              <ToggleGroup
                value={[selectedMode]}
                onValueChange={(vals) => {
                  const next = vals[0] as LanguageGuessModeId | undefined;
                  if (next === 'classic') setSelectedMode(next);
                }}
                className="mt-3 flex flex-wrap gap-2"
              >
                {LANGUAGE_GUESS_MODES.map((mode) => {
                  const label = locale === 'de' ? mode.labelDe : mode.labelEn;
                  const desc = locale === 'de' ? mode.descriptionDe : mode.descriptionEn;
                  if (mode.available) {
                    return (
                      <Tooltip.Root key={mode.id}>
                        <Tooltip.Trigger
                          render={
                            <Toggle
                              value={mode.id}
                              className="cursor-pointer rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors duration-150 data-[pressed]:border-[var(--accent)] data-[pressed]:bg-[var(--accent)]/10 data-[pressed]:text-[var(--accent)]"
                            >
                              {label}
                            </Toggle>
                          }
                        />
                        <Tooltip.Portal>
                          <Tooltip.Positioner sideOffset={6}>
                            <Tooltip.Popup className="z-50 max-w-xs rounded-md bg-[var(--text-primary)] px-3 py-1.5 text-xs text-[var(--bg-canvas)] shadow-md">
                              {desc}
                            </Tooltip.Popup>
                          </Tooltip.Positioner>
                        </Tooltip.Portal>
                      </Tooltip.Root>
                    );
                  }

                  return (
                    <Tooltip.Root key={mode.id}>
                      <Tooltip.Trigger
                        render={
                          <Toggle
                            value={mode.id}
                            disabled
                            className="cursor-not-allowed rounded-lg border border-[var(--border-hairline)] bg-transparent px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] opacity-60"
                          >
                            {label} · {copy.languageGuess.comingSoonMode}
                          </Toggle>
                        }
                      />
                      <Tooltip.Portal>
                        <Tooltip.Positioner sideOffset={6}>
                          <Tooltip.Popup className="z-50 max-w-xs rounded-md bg-[var(--text-primary)] px-3 py-1.5 text-xs text-[var(--bg-canvas)] shadow-md">
                            {desc}
                          </Tooltip.Popup>
                        </Tooltip.Positioner>
                      </Tooltip.Portal>
                    </Tooltip.Root>
                  );
                })}
              </ToggleGroup>
            </div>

            <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <KitButton
                variant="accent"
                data-start="true"
                onClick={() => {
                  playUiClick(soundEnabled);
                  startNewRound();
                }}
                className="min-h-[48px] px-7 py-3 text-base hover:-translate-y-0.5"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{copy.languageGuess.startPlaying}</span>
              </KitButton>

              <span className="text-xs text-[var(--text-secondary)]">
                {copy.languageGuess.poweredBy}
              </span>
            </div>
          </KitCard>
        )}

        {/* LOADING ROUND */}
        {phase === 'loading' && (
          <KitCard
            as="section"
            aria-live="polite"
            className="mt-8 flex min-h-[320px] flex-col items-center justify-center p-8 text-center"
          >
            <Loader2 className="h-7 w-7 animate-spin text-[var(--accent)]" />
            <p className="mt-4 font-display text-lg font-medium text-[var(--text-primary)]">
              {copy.languageGuess.loadingAudio}
            </p>
          </KitCard>
        )}

        {/* HONEST ERROR / MISSING KEY STATE */}
        {phase === 'error' && (
          <KitCard
            as="section"
            role="alert"
            className="mt-8 p-6 sm:p-10"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
              <div className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {isMissingKeyError
                    ? copy.languageGuess.apiKeyMissingTitle
                    : copy.languageGuess.audioErrorTitle}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {isMissingKeyError
                    ? copy.languageGuess.apiKeyMissingBody
                    : errorInfo?.message}
                </p>
                {isMissingKeyError && (
                  <p className="font-mono-tabular rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-primary)]">
                    {copy.languageGuess.apiKeyEnvHint}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <KitButton
                variant="accent"
                onClick={() => startNewRound()}
                className="min-h-[44px] px-5 py-2.5"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{copy.languageGuess.retryAudio}</span>
              </KitButton>
              <KitButton
                variant="outline"
                onClick={onBackToGames}
                className="min-h-[44px] px-5 py-2.5"
              >
                {copy.languageGuess.backToGames}
              </KitButton>
            </div>
          </KitCard>
        )}

        {/* PLAYING PHASE */}
        {phase === 'playing' && activeRound && (
          <KitCard as="section" className="mt-8 p-6 sm:p-10">
            {/* Audio Stage */}
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--accent)]/12 text-[var(--accent)]">
                    <Volume2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {isAudioPlaying
                        ? copy.languageGuess.playingAudio
                        : copy.languageGuess.audioReadyHint}
                    </div>
                    <div className="mt-1 h-1.5 w-44 overflow-hidden rounded-full bg-[var(--border-hairline)] sm:w-56">
                      <div
                        className="h-full bg-[var(--accent)] transition-all duration-150"
                        style={{ width: `${audioProgress}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Equalizer visualizer bars */}
                  <div
                    aria-hidden="true"
                    className="mr-2 hidden h-6 items-end gap-1 sm:flex"
                  >
                    {[0, 120, 240, 80, 180].map((delay, idx) => (
                      <span
                        key={idx}
                        style={{ animationDelay: `${delay}ms` }}
                        className={`w-1 rounded-full bg-[var(--accent)] ${
                          isAudioPlaying ? 'eq-bar h-6' : 'h-2 opacity-40'
                        }`}
                      />
                    ))}
                  </div>

                  {audioBlobUrl && (
                    <KitButton
                      variant="outline"
                      onClick={() => playAudioUrl(audioBlobUrl)}
                      className="min-h-[44px] px-4 py-2"
                    >
                      {autoplayBlocked ? (
                        <>
                          <Play className="h-4 w-4 fill-current text-[var(--accent)]" />
                          <span>{copy.languageGuess.tapToPlayAudio}</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-4 w-4" />
                          <span>{copy.languageGuess.replay}</span>
                        </>
                      )}
                    </KitButton>
                  )}
                </div>
              </div>
            </div>

            {/* Question & 4 Answer Options */}
            <h2 className="font-display mt-8 text-balance text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
              {copy.languageGuess.question}
            </h2>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeRound.options.map((option, idx) => {
                const label = locale === 'de' ? option.nameDe : option.nameEn;
                const isSubmitting = selectedOptionCode === option.code;

                return (
                  <KitButton
                    variant="raw"
                    key={option.code}
                    disabled={selectedOptionCode !== null}
                    onClick={() => handleSelectAnswer(option.code)}
                    className={`group flex min-h-[60px] w-full cursor-pointer items-center justify-between gap-3 rounded-[var(--ui-radius)] border px-5 py-3.5 text-left transition-all duration-150 disabled:cursor-wait ${
                      isSubmitting
                        ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:-translate-y-0.5 hover:border-[var(--text-primary)]'
                    }`}
                  >
                    <div>
                      <div className="font-display text-base font-semibold text-[var(--text-primary)]">
                        {label}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {option.nativeName}
                      </div>
                    </div>
                    <span className="font-mono-tabular text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                      {idx + 1}
                    </span>
                  </KitButton>
                );
              })}
            </div>
          </KitCard>
        )}

        {/* RESULT REVEAL PHASE */}
        {phase === 'result' && reveal && (
          <KitCard as="section" className="mt-8 p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                {reveal.isCorrect ? (
                  <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="h-6 w-6 text-[var(--accent)]" />
                )}
                <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
                  {reveal.isCorrect
                    ? copy.languageGuess.correctTitle
                    : copy.languageGuess.wrongTitle}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono-tabular text-sm font-semibold text-[var(--text-primary)]">
                  +{lastPoints.pointsEarned}
                </span>
                {lastPoints.streakBonusEarned > 0 && (
                  <span className="text-xs font-semibold text-[var(--accent)]">
                    {copy.languageGuess.streakBonusNote}
                  </span>
                )}
              </div>
            </div>

            {/* Revealed Language Identity */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5">
              <div className="flex items-center gap-4">
                <span className="text-4xl leading-none" aria-hidden="true">
                  {reveal.correctLanguage.flag}
                </span>
                <div>
                  <div className="font-display text-2xl font-bold text-[var(--text-primary)]">
                    {locale === 'de'
                      ? reveal.correctLanguage.nameDe
                      : reveal.correctLanguage.nameEn}
                  </div>
                  <div className="text-sm text-[var(--text-secondary)]">
                    {reveal.correctLanguage.nativeName}
                  </div>
                </div>
              </div>

              {audioBlobUrl && (
                <KitButton
                  variant="outline"
                  size="sm"
                  onClick={() => playAudioUrl(audioBlobUrl)}
                  className="min-h-[40px] px-3.5 py-2 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{copy.languageGuess.replay}</span>
                </KitButton>
              )}
            </div>

            {/* Spoken Sentence & Translations */}
            <dl className="mt-6 space-y-5 border-t border-[var(--border-hairline)] pt-6">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                  {copy.languageGuess.spokenSentenceLabel}
                </dt>
                <dd className="mt-1.5 text-lg font-medium leading-relaxed text-[var(--text-primary)]">
                  “{reveal.sentence.text}”
                </dd>
              </div>

              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                  {copy.languageGuess.germanTranslationLabel}
                </dt>
                <dd className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  {reveal.sentence.translationDe}
                </dd>
              </div>

              {locale === 'en' && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                    {copy.languageGuess.englishTranslationLabel}
                  </dt>
                  <dd className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                    {reveal.sentence.translationEn}
                  </dd>
                </div>
              )}

              <div className="border-t border-[var(--border-hairline)] pt-5">
                <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                  {copy.languageGuess.languageFactLabel}
                </dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-[var(--text-primary)]">
                  {locale === 'de'
                    ? reveal.correctLanguage.factDe
                    : reveal.correctLanguage.factEn}
                </dd>
              </div>
            </dl>

            {/* Result Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[var(--border-hairline)] pt-6">
              <KitButton
                variant="accent"
                data-start="true"
                onClick={() => {
                  playUiClick(soundEnabled);
                  startNewRound();
                }}
                className="min-h-[48px] px-6 py-3 hover:-translate-y-0.5"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{copy.languageGuess.playAgain}</span>
              </KitButton>
              <KitButton
                variant="outline"
                onClick={() => {
                  stopAudio();
                  onBackToGames();
                }}
                className="min-h-[48px] px-5 py-3"
              >
                {copy.languageGuess.backToGames}
              </KitButton>
            </div>
          </KitCard>
        )}
      </div>
    </main>
  );
}
