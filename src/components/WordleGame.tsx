import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Delete,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import {
  buildWordleShareGrid,
  evaluateWordleGuess,
  isValidWordleGuess,
  type KeyEvaluation,
  mergeKeyboardStates,
  parseWordleStats,
  pickRandomWordleWord,
  recordWordleResult,
  type TileEvaluation,
  WORDLE_MAX_ATTEMPTS,
  WORDLE_WORD_LENGTH,
  type WordleLanguage,
  type WordleStats,
} from '../engine/wordleEngine.ts';
import type { Locale, TranslationCopy } from '../i18n/translations.ts';
import { playCorrectChime, playUiClick, playWrongChime } from '../services/soundEffects.ts';
import { KitBadge, KitButton, KitCard, KitSegmentedGroup } from './ui-kit/AdaptiveUI.tsx';
import { useUiKit } from './ui-kit/UiKitContext.tsx';

const WORDLE_STATS_STORAGE_KEY = 'fluffitex_wordle_stats_v1';

const KEYBOARD_ROWS: Record<WordleLanguage, string[][]> = {
  en: [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
  ],
  de: [
    ['Q', 'W', 'E', 'R', 'T', 'Z', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Y', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
  ],
};

type GamePhase = 'title' | 'playing' | 'won' | 'lost';

type WordleGameProps = {
  copy: TranslationCopy;
  locale: Locale;
  soundEnabled: boolean;
  onBackToGames: () => void;
  autostart: boolean;
  onActiveTypingChange?: (isTyping: boolean) => void;
};

function loadStats(): WordleStats {
  if (typeof window === 'undefined') return parseWordleStats(null);
  return parseWordleStats(window.localStorage.getItem(WORDLE_STATS_STORAGE_KEY));
}

export function WordleGame({
  copy,
  locale,
  soundEnabled,
  onBackToGames,
  autostart,
  onActiveTypingChange,
}: WordleGameProps) {
  const { uiKit } = useUiKit();
  const [wordLang, setWordLang] = useState<WordleLanguage>(locale === 'de' ? 'de' : 'en');
  const [phase, setPhase] = useState<GamePhase>('title');
  const [targetWord, setTargetWord] = useState<string>(() =>
    pickRandomWordleWord(locale === 'de' ? 'de' : 'en'),
  );
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [shakeRow, setShakeRow] = useState<boolean>(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [stats, setStats] = useState<WordleStats>(loadStats);

  const recentWordsRef = useRef<string[]>([]);
  const autostartRef = useRef<boolean>(false);

  // Sync body dataset state + notify App when physical typing is active
  useEffect(() => {
    const mapped =
      phase === 'title' ? 'title' : phase === 'playing' ? 'playing' : 'gameover';
    document.body.dataset.state = mapped;
    onActiveTypingChange?.(phase === 'playing');
    return () => {
      delete document.body.dataset.state;
      onActiveTypingChange?.(false);
    };
  }, [phase, onActiveTypingChange]);

  const showTempMessage = useCallback((msg: string) => {
    setFeedbackMsg(msg);
    setShakeRow(true);
    window.setTimeout(() => setShakeRow(false), 400);
    window.setTimeout(() => {
      setFeedbackMsg((prev) => (prev === msg ? null : prev));
    }, 1800);
  }, []);

  const startNewRound = useCallback(
    (langOverride?: WordleLanguage) => {
      playUiClick(soundEnabled);
      const activeLang = langOverride ?? wordLang;
      const nextWord = pickRandomWordleWord(activeLang, recentWordsRef.current);
      recentWordsRef.current = [...recentWordsRef.current, nextWord].slice(-25);

      setTargetWord(nextWord);
      setGuesses([]);
      setCurrentGuess('');
      setFeedbackMsg(null);
      setCopied(false);
      setPhase('playing');
    },
    [soundEnabled, wordLang],
  );

  // ?game=wordle&autostart=1 support
  useEffect(() => {
    if (autostart && !autostartRef.current) {
      autostartRef.current = true;
      startNewRound();
    }
  }, [autostart, startNewRound]);

  // Enter / Space starts from Title screen
  useEffect(() => {
    if (phase !== 'title') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startNewRound();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, startNewRound]);

  const evaluationsByRow = useMemo<TileEvaluation[][]>(
    () => guesses.map((g) => evaluateWordleGuess(g, targetWord)),
    [guesses, targetWord],
  );

  const keyboardStates = useMemo<Record<string, KeyEvaluation>>(() => {
    let map: Record<string, KeyEvaluation> = {};
    guesses.forEach((guess, idx) => {
      map = mergeKeyboardStates(map, guess, evaluationsByRow[idx] ?? []);
    });
    return map;
  }, [guesses, evaluationsByRow]);

  const submitCurrentGuess = useCallback(() => {
    if (phase !== 'playing') return;

    if (currentGuess.length < WORDLE_WORD_LENGTH) {
      playWrongChime(soundEnabled);
      showTempMessage(copy.wordle.notEnoughLetters);
      return;
    }

    if (!isValidWordleGuess(currentGuess, wordLang)) {
      playWrongChime(soundEnabled);
      showTempMessage(copy.wordle.notInWordList);
      return;
    }

    const nextGuesses = [...guesses, currentGuess];
    const isWin = currentGuess === targetWord;
    const isLoss = !isWin && nextGuesses.length >= WORDLE_MAX_ATTEMPTS;

    setGuesses(nextGuesses);
    setCurrentGuess('');
    setFeedbackMsg(null);

    if (isWin) {
      playCorrectChime(soundEnabled);
      setPhase('won');
      setStats((prev) => {
        const next = recordWordleResult(prev, true, nextGuesses.length);
        try {
          window.localStorage.setItem(WORDLE_STATS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
    } else if (isLoss) {
      playWrongChime(soundEnabled);
      setPhase('lost');
      setStats((prev) => {
        const next = recordWordleResult(prev, false, WORDLE_MAX_ATTEMPTS);
        try {
          window.localStorage.setItem(WORDLE_STATS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
    } else {
      playUiClick(soundEnabled);
    }
  }, [
    phase,
    currentGuess,
    wordLang,
    guesses,
    targetWord,
    soundEnabled,
    showTempMessage,
    copy.wordle.notEnoughLetters,
    copy.wordle.notInWordList,
  ]);

  const handleVirtualKey = useCallback(
    (key: string) => {
      if (phase !== 'playing') return;
      if (key === 'ENTER') {
        submitCurrentGuess();
        return;
      }
      if (key === 'BACK' || key === 'BACKSPACE') {
        setCurrentGuess((prev) => prev.slice(0, -1));
        return;
      }
      if (/^[A-Z]$/.test(key)) {
        setCurrentGuess((prev) =>
          prev.length < WORDLE_WORD_LENGTH ? `${prev}${key}` : prev,
        );
      }
    },
    [phase, submitCurrentGuess],
  );

  // Physical keyboard support while playing
  useEffect(() => {
    if (phase !== 'playing') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      // Shift+T is reserved for UI kit switching mid-game
      if (e.shiftKey && e.key.toUpperCase() === 'T') return;

      if (e.key === 'Enter') {
        e.preventDefault();
        submitCurrentGuess();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleVirtualKey('BACK');
        return;
      }
      const upper = e.key.toUpperCase();
      if (/^[A-Z]$/.test(upper)) {
        e.preventDefault();
        handleVirtualKey(upper);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, submitCurrentGuess, handleVirtualKey]);

  const handleCopyShare = async () => {
    const shareText = buildWordleShareGrid(guesses, targetWord, phase === 'won', wordLang);
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Ignore clipboard failure
    }
  };

  const winRate = stats.played > 0 ? Math.round((stats.won / stats.played) * 100) : 0;
  const rows = KEYBOARD_ROWS[wordLang];

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 py-4 sm:px-8 sm:py-6">
      {/* Compact Game HUD Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div className="flex items-center gap-3">
          <KitButton variant="outline" size="sm" onClick={onBackToGames}>
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{copy.wordle.backToGames}</span>
          </KitButton>
          <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
            03 · {copy.wordle.title}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          {phase !== 'title' && (
            <div>
              <span className="text-[var(--text-secondary)]">{copy.wordle.guessesLabel}: </span>
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {guesses.length} / {WORDLE_MAX_ATTEMPTS}
              </span>
            </div>
          )}
          <div>
            <span className="text-[var(--text-secondary)]">{copy.wordle.streakLabel}: </span>
            <span className="font-mono-tabular font-semibold text-[var(--accent)]">
              {stats.currentStreak}
            </span>
          </div>
          <div>
            <span className="text-[var(--text-secondary)]">{copy.wordle.bestLabel}: </span>
            <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {stats.bestStreak}
            </span>
          </div>
        </div>
      </div>

      {phase === 'title' ? (
        /* Title / Mode Screen */
        <KitCard as="section" className="mx-auto w-full max-w-2xl p-6 sm:p-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono-tabular text-xs font-medium tracking-[0.12em] text-[var(--text-secondary)]">
              GAME 03 · {copy.wordle.poweredBy}
            </p>
            <KitBadge variant="secondary">
              {uiKit === 'shadcn' ? 'shadcn/ui' : 'Base UI'}
            </KitBadge>
          </div>

          <h1 className="font-display mt-3 text-balance text-4xl font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-5xl">
            {copy.wordle.title}
          </h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-[var(--text-secondary)]">
            {copy.wordle.subtitle}
          </p>

          {/* Word Dictionary Selector */}
          <div className="mt-7 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              {copy.wordle.wordLanguageLabel}
            </p>
            <KitSegmentedGroup
              value={wordLang}
              onValueChange={(val) => {
                playUiClick(soundEnabled);
                setWordLang(val);
              }}
              options={[
                { value: 'en', label: 'English (5-Letter)' },
                { value: 'de', label: 'Deutsch (5 Buchstaben)' },
              ]}
            />
          </div>

          {/* Mode Cards: Solo Available + Twitch Chat Coming Soon */}
          <div className="mt-6 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              {copy.wordle.modeLabel}
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col justify-between rounded-[var(--ui-radius)] border-2 border-[var(--accent)] bg-[var(--bg-canvas)] p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-[var(--text-primary)]">
                      {copy.wordle.soloMode}
                    </span>
                    <Sparkles className="h-4 w-4 text-[var(--accent)]" />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {copy.wordle.soloDesc}
                  </p>
                </div>
                <div className="mt-3">
                  <KitBadge variant="accent">{copy.gamesSection.available}</KitBadge>
                </div>
              </div>

              <div
                aria-disabled="true"
                className="flex flex-col justify-between rounded-[var(--ui-radius)] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 p-4 opacity-80"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-bold text-[var(--text-primary)]">
                      {copy.wordle.twitchMode}
                    </span>
                    <Users className="h-4 w-4 text-[var(--text-secondary)]" />
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {copy.wordle.twitchDesc}
                  </p>
                </div>
                <div className="mt-3">
                  <KitBadge variant="outline">{copy.wordle.comingSoonBadge}</KitBadge>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-6">
            <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
              6 TRIES · {stats.played} {copy.wordle.playedLabel} · {winRate}% {copy.wordle.winRateLabel}
            </span>
            <KitButton
              variant="accent"
              size="lg"
              data-start="true"
              onClick={() => startNewRound()}
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{copy.wordle.startGame}</span>
            </KitButton>
          </div>
        </KitCard>
      ) : (
        /* Active Wordle Solo Stage */
        <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-3">
          {/* Sub-bar: Dictionary switcher & New Word */}
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <div className="w-36 sm:w-40">
              <KitSegmentedGroup
                value={wordLang}
                onValueChange={(val) => {
                  setWordLang(val);
                  startNewRound(val);
                }}
                options={[
                  { value: 'en', label: 'EN' },
                  { value: 'de', label: 'DE' },
                ]}
              />
            </div>

            <div className="flex items-center gap-2">
              {phase === 'playing' && (
                <span className="hidden font-mono-tabular text-[11px] text-[var(--text-secondary)] sm:inline">
                  {copy.wordle.uiShortcutHint}
                </span>
              )}
              <KitButton
                variant="outline"
                size="sm"
                onClick={() => startNewRound()}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{copy.wordle.newWord}</span>
              </KitButton>
            </div>
          </div>

          {/* Non-blocking Validation Message Slot (fixed height prevents layout shift) */}
          <div className="flex h-6 items-center justify-center">
            {feedbackMsg && (
              <div
                role="status"
                aria-live="polite"
                className="font-mono-tabular rounded-md bg-[var(--text-primary)] px-3 py-0.5 text-xs font-semibold text-[var(--bg-canvas)] shadow-sm"
              >
                {feedbackMsg}
              </div>
            )}
          </div>

          {/* 6x5 Wordle Grid */}
          <div
            data-testid="wordle-grid"
            className="grid grid-rows-6 gap-1.5"
          >
            {Array.from({ length: WORDLE_MAX_ATTEMPTS }).map((_, rowIdx) => {
              const isSubmitted = rowIdx < guesses.length;
              const isActiveRow = rowIdx === guesses.length && phase === 'playing';
              const rowText = isSubmitted
                ? guesses[rowIdx]
                : isActiveRow
                  ? currentGuess
                  : '';
              const rowEval = evaluationsByRow[rowIdx];

              return (
                <div
                  key={rowIdx}
                  className={`grid grid-cols-5 gap-1.5 ${
                    isActiveRow && shakeRow ? 'wordle-row-shake' : ''
                  }`}
                >
                  {Array.from({ length: WORDLE_WORD_LENGTH }).map((__, colIdx) => {
                    const char = rowText[colIdx] ?? '';
                    const state = isSubmitted ? rowEval?.[colIdx] : undefined;

                    let tileClasses =
                      'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]';

                    if (!isSubmitted && char) {
                      tileClasses =
                        'wordle-tile-pop border-[var(--text-primary)] bg-[var(--bg-surface)] text-[var(--text-primary)]';
                    } else if (state === 'correct') {
                      tileClasses =
                        'wordle-tile-reveal border-[#2A7B5C] bg-[#2A7B5C] text-white';
                    } else if (state === 'present') {
                      tileClasses =
                        'wordle-tile-reveal border-[#C87D28] bg-[#C87D28] text-white';
                    } else if (state === 'absent') {
                      tileClasses =
                        'wordle-tile-reveal border-[var(--text-secondary)]/45 bg-[var(--text-secondary)]/85 text-white dark:bg-[#3A3A3D] dark:border-[#3A3A3D]';
                    }

                    return (
                      <div
                        key={colIdx}
                        data-tile-state={state ?? (char ? 'filled' : 'empty')}
                        style={
                          isSubmitted
                            ? { animationDelay: `${colIdx * 90}ms` }
                            : undefined
                        }
                        className={`font-mono-tabular flex h-12 w-12 select-none items-center justify-center rounded-[var(--ui-radius)] border-2 text-xl font-bold tracking-tight transition-colors duration-200 sm:h-13.5 sm:w-13.5 sm:text-2xl ${tileClasses}`}
                      >
                        {char}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

          {/* Victory / Game Over Card */}
          {(phase === 'won' || phase === 'lost') && (
            <KitCard
              as="section"
              data-testid="wordle-outcome"
              className="w-full p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Trophy
                    className={`h-5 w-5 ${
                      phase === 'won' ? 'text-[#2A7B5C]' : 'text-[var(--text-secondary)]'
                    }`}
                  />
                  <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                    {phase === 'won' ? copy.wordle.victoryTitle : copy.wordle.defeatTitle}
                  </h2>
                </div>
                <KitBadge variant={phase === 'won' ? 'accent' : 'secondary'}>
                  {copy.wordle.answerWasLabel}: {targetWord}
                </KitBadge>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
                  <p className="font-mono-tabular text-lg font-bold text-[var(--text-primary)]">
                    {stats.played}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {copy.wordle.playedLabel}
                  </p>
                </div>
                <div className="rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
                  <p className="font-mono-tabular text-lg font-bold text-[var(--text-primary)]">
                    {winRate}%
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {copy.wordle.winRateLabel}
                  </p>
                </div>
                <div className="rounded-[var(--ui-radius)] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
                  <p className="font-mono-tabular text-lg font-bold text-[var(--accent)]">
                    {stats.currentStreak}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {copy.wordle.streakLabel}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                <KitButton variant="outline" size="sm" onClick={handleCopyShare}>
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? copy.wordle.copiedResult : copy.wordle.copyResult}</span>
                </KitButton>
                <KitButton
                  variant="accent"
                  size="sm"
                  data-start="true"
                  onClick={() => startNewRound()}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{copy.wordle.playAgain}</span>
                </KitButton>
              </div>
            </KitCard>
          )}

          {/* On-Screen Interactive Keyboard */}
          <div
            data-testid="wordle-keyboard"
            className="flex w-full flex-col gap-1.5 pt-1"
          >
            {rows.map((rowKeys, idx) => (
              <div key={idx} className="flex justify-center gap-1 sm:gap-1.5">
                {rowKeys.map((key) => {
                  const keyState = keyboardStates[key] ?? 'unused';
                  const isWide = key === 'ENTER' || key === 'BACK';

                  let keyColors =
                    'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--text-primary)]/50';
                  if (keyState === 'correct') {
                    keyColors = 'border border-[#2A7B5C] bg-[#2A7B5C] text-white';
                  } else if (keyState === 'present') {
                    keyColors = 'border border-[#C87D28] bg-[#C87D28] text-white';
                  } else if (keyState === 'absent') {
                    keyColors =
                      'border border-[var(--text-secondary)]/30 bg-[var(--text-secondary)]/75 text-white dark:bg-[#323236]';
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={phase !== 'playing'}
                      aria-label={
                        key === 'BACK'
                          ? 'Backspace'
                          : key === 'ENTER'
                            ? copy.wordle.keyboardEnter
                            : key
                      }
                      onClick={() => handleVirtualKey(key)}
                      className={`font-mono-tabular flex h-11 cursor-pointer select-none items-center justify-center rounded-[var(--ui-radius)] font-semibold transition-colors duration-150 disabled:cursor-default disabled:opacity-60 ${
                        isWide
                          ? 'px-2 text-[11px] sm:px-3.5 sm:text-xs'
                          : 'flex-1 max-w-[44px] text-sm sm:text-base'
                      } ${keyColors}`}
                    >
                      {key === 'BACK' ? (
                        <Delete className="h-4 w-4" />
                      ) : key === 'ENTER' ? (
                        copy.wordle.keyboardEnter
                      ) : (
                        key
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
