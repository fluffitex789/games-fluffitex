import {
  CLEAN_ANSWERS_DE,
  CLEAN_ANSWERS_EN,
  CLEAN_VALID_DE,
  CLEAN_VALID_EN,
} from '../data/wordleWords.ts';

export const WORDLE_WORD_LENGTH = 5;
export const WORDLE_MAX_ATTEMPTS = 6;

export type WordleLanguage = 'en' | 'de';
export type TileEvaluation = 'correct' | 'present' | 'absent';
export type KeyEvaluation = TileEvaluation | 'unused';

export type WordleStats = {
  played: number;
  won: number;
  currentStreak: number;
  bestStreak: number;
  distribution: [number, number, number, number, number, number];
};

export const DEFAULT_WORDLE_STATS: WordleStats = {
  played: 0,
  won: 0,
  currentStreak: 0,
  bestStreak: 0,
  distribution: [0, 0, 0, 0, 0, 0],
};

export function normalizeWordleInput(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/Ä/g, 'AE')
    .replace(/Ö/g, 'OE')
    .replace(/Ü/g, 'UE')
    .replace(/ß/g, 'SS')
    .replace(/[^A-Z]/g, '');
}

/**
 * Exact official Wordle two-pass evaluation:
 * 1) Mark exact position matches as 'correct' and decrement remaining counts.
 * 2) Mark remaining letters as 'present' only if target still has unused occurrences.
 */
export function evaluateWordleGuess(guessRaw: string, targetRaw: string): TileEvaluation[] {
  const guess = normalizeWordleInput(guessRaw).slice(0, WORDLE_WORD_LENGTH);
  const target = normalizeWordleInput(targetRaw).slice(0, WORDLE_WORD_LENGTH);

  const result: TileEvaluation[] = Array(WORDLE_WORD_LENGTH).fill('absent');
  const remainingCounts: Record<string, number> = {};

  for (let i = 0; i < WORDLE_WORD_LENGTH; i += 1) {
    const tChar = target[i] ?? '';
    const gChar = guess[i] ?? '';
    if (gChar && gChar === tChar) {
      result[i] = 'correct';
    } else if (tChar) {
      remainingCounts[tChar] = (remainingCounts[tChar] ?? 0) + 1;
    }
  }

  for (let i = 0; i < WORDLE_WORD_LENGTH; i += 1) {
    if (result[i] === 'correct') continue;
    const gChar = guess[i] ?? '';
    if (gChar && (remainingCounts[gChar] ?? 0) > 0) {
      result[i] = 'present';
      remainingCounts[gChar] -= 1;
    }
  }

  return result;
}

const KEY_PRIORITY: Record<KeyEvaluation, number> = {
  unused: 0,
  absent: 1,
  present: 2,
  correct: 3,
};

export function mergeKeyboardStates(
  current: Record<string, KeyEvaluation>,
  guess: string,
  evaluations: TileEvaluation[],
): Record<string, KeyEvaluation> {
  const next = { ...current };
  for (let i = 0; i < WORDLE_WORD_LENGTH; i += 1) {
    const ch = guess[i];
    const evalState = evaluations[i];
    if (!ch || !evalState) continue;
    const existing = next[ch] ?? 'unused';
    if (KEY_PRIORITY[evalState] > KEY_PRIORITY[existing]) {
      next[ch] = evalState;
    }
  }
  return next;
}

export function isValidWordleGuess(guessRaw: string, lang: WordleLanguage): boolean {
  const clean = normalizeWordleInput(guessRaw);
  if (clean.length !== WORDLE_WORD_LENGTH) return false;
  const dict = lang === 'de' ? CLEAN_VALID_DE : CLEAN_VALID_EN;
  return dict.has(clean);
}

export function pickRandomWordleWord(
  lang: WordleLanguage,
  recentWords: string[] = [],
  rng: () => number = Math.random,
): string {
  const pool = lang === 'de' ? CLEAN_ANSWERS_DE : CLEAN_ANSWERS_EN;
  const recentSet = new Set(recentWords.map((w) => w.toUpperCase()));
  const candidates = pool.filter((w) => !recentSet.has(w));
  const activePool = candidates.length > 0 ? candidates : pool;
  const index = Math.floor(rng() * activePool.length) % activePool.length;
  return activePool[index] ?? pool[0];
}

export function buildWordleShareGrid(
  guesses: string[],
  target: string,
  won: boolean,
  lang: WordleLanguage,
): string {
  const score = won ? `${guesses.length}/${WORDLE_MAX_ATTEMPTS}` : `X/${WORDLE_MAX_ATTEMPTS}`;
  const header = `FLUFFITEX WORDLE (${lang.toUpperCase()}) ${score}`;
  const rows = guesses.map((g) =>
    evaluateWordleGuess(g, target)
      .map((s) => (s === 'correct' ? '🟩' : s === 'present' ? '🟨' : '⬜'))
      .join(''),
  );
  return [header, ...rows].join('\n');
}

export function parseWordleStats(raw: string | null): WordleStats {
  if (!raw) return { ...DEFAULT_WORDLE_STATS, distribution: [0, 0, 0, 0, 0, 0] };
  try {
    const parsed = JSON.parse(raw) as Partial<WordleStats>;
    const dist = Array.isArray(parsed.distribution) && parsed.distribution.length === 6
      ? (parsed.distribution.map((n) => (Number.isFinite(n) && n >= 0 ? Math.round(n) : 0)) as [
          number,
          number,
          number,
          number,
          number,
          number,
        ])
      : ([0, 0, 0, 0, 0, 0] as [number, number, number, number, number, number]);

    return {
      played: typeof parsed.played === 'number' && parsed.played >= 0 ? Math.round(parsed.played) : 0,
      won: typeof parsed.won === 'number' && parsed.won >= 0 ? Math.round(parsed.won) : 0,
      currentStreak:
        typeof parsed.currentStreak === 'number' && parsed.currentStreak >= 0
          ? Math.round(parsed.currentStreak)
          : 0,
      bestStreak:
        typeof parsed.bestStreak === 'number' && parsed.bestStreak >= 0
          ? Math.round(parsed.bestStreak)
          : 0,
      distribution: dist,
    };
  } catch {
    return { ...DEFAULT_WORDLE_STATS, distribution: [0, 0, 0, 0, 0, 0] };
  }
}

export function recordWordleResult(
  stats: WordleStats,
  won: boolean,
  attemptsUsed: number,
): WordleStats {
  const nextDist = [...stats.distribution] as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  if (won && attemptsUsed >= 1 && attemptsUsed <= WORDLE_MAX_ATTEMPTS) {
    nextDist[attemptsUsed - 1] += 1;
  }
  const nextStreak = won ? stats.currentStreak + 1 : 0;
  return {
    played: stats.played + 1,
    won: won ? stats.won + 1 : stats.won,
    currentStreak: nextStreak,
    bestStreak: Math.max(stats.bestStreak, nextStreak),
    distribution: nextDist,
  };
}
