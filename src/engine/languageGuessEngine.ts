import {
  LANGUAGE_POOL,
  type ElevenLabsModelId,
  type LanguageEntry,
} from '../data/languages.ts';
import { SENTENCE_POOL, type SentenceEntry } from '../data/sentences.ts';
import type { LanguageGuessProgress, RoundOption } from './gameTypes.ts';

export const DEFAULT_PROGRESS: LanguageGuessProgress = {
  score: 0,
  highScore: 0,
  totalRounds: 0,
  correctRounds: 0,
  currentStreak: 0,
  bestStreak: 0,
};

export const POINTS_PER_CORRECT = 100;
export const STREAK_BONUS_INTERVAL = 3;
export const STREAK_BONUS_POINTS = 50;

export function filterPlayableLanguages(
  supportedLanguageIdsByModel: Partial<Record<ElevenLabsModelId, string[]>>,
): LanguageEntry[] {
  const activeModels = Object.keys(supportedLanguageIdsByModel) as ElevenLabsModelId[];
  if (activeModels.length === 0) {
    return [];
  }

  return LANGUAGE_POOL.filter((lang) => {
    const hasSentence = SENTENCE_POOL.some((s) => s.languageCode === lang.code);
    if (!hasSentence) {
      return false;
    }
    return lang.supportedModels.some((modelId) => {
      const modelLangs = supportedLanguageIdsByModel[modelId];
      if (!modelLangs) return false;
      return modelLangs.includes(lang.elevenLabsLanguageId);
    });
  });
}

export function resolveModelForLanguage(
  language: LanguageEntry,
  supportedLanguageIdsByModel: Partial<Record<ElevenLabsModelId, string[]>>,
): ElevenLabsModelId | null {
  // Prefer eleven_multilingual_v2 for languages it supports natively (low latency, stable narration),
  // and use eleven_v3 for extended languages (or if v2 is unavailable).
  const preferredOrder: ElevenLabsModelId[] = ['eleven_multilingual_v2', 'eleven_v3'];
  for (const modelId of preferredOrder) {
    if (!language.supportedModels.includes(modelId)) continue;
    const supported = supportedLanguageIdsByModel[modelId];
    if (supported && supported.includes(language.elevenLabsLanguageId)) {
      return modelId;
    }
  }
  return null;
}

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function selectRoundPrompt(
  playableLanguages: readonly LanguageEntry[],
  recentSentenceIds: readonly string[],
  recentLanguageCodes: readonly string[],
  rng: () => number = Math.random,
): { language: LanguageEntry; sentence: SentenceEntry } {
  if (playableLanguages.length === 0) {
    throw new Error('No playable languages available.');
  }

  const playableCodes = new Set(playableLanguages.map((l) => l.code));
  const eligibleSentences = SENTENCE_POOL.filter((s) => playableCodes.has(s.languageCode));

  if (eligibleSentences.length === 0) {
    throw new Error('No eligible sentences available for playable languages.');
  }

  const recentSet = new Set(recentSentenceIds);
  const recentLangSet = new Set(recentLanguageCodes.slice(-3));

  // First try: sentence not recently played AND language not in last 3 rounds
  let candidates = eligibleSentences.filter(
    (s) => !recentSet.has(s.id) && !recentLangSet.has(s.languageCode),
  );

  // Second try: sentence not recently played
  if (candidates.length === 0) {
    candidates = eligibleSentences.filter((s) => !recentSet.has(s.id));
  }

  // Fallback: avoid immediate previous language if possible
  if (candidates.length === 0) {
    const lastLang = recentLanguageCodes[recentLanguageCodes.length - 1];
    candidates = eligibleSentences.filter((s) => s.languageCode !== lastLang);
  }

  if (candidates.length === 0) {
    candidates = eligibleSentences;
  }

  const chosenSentence = candidates[Math.floor(rng() * candidates.length)];
  const chosenLanguage = playableLanguages.find((l) => l.code === chosenSentence.languageCode);

  if (!chosenLanguage) {
    throw new Error(`Missing language entry for ${chosenSentence.languageCode}`);
  }

  return {
    language: chosenLanguage,
    sentence: chosenSentence,
  };
}

export function buildAnswerChoices(
  correctLanguage: LanguageEntry,
  pool: readonly LanguageEntry[],
  optionCount = 4,
  rng: () => number = Math.random,
): RoundOption[] {
  const distractors = shuffleArray(
    pool.filter((l) => l.code !== correctLanguage.code),
    rng,
  ).slice(0, Math.max(0, optionCount - 1));

  const combined = shuffleArray([correctLanguage, ...distractors], rng);

  return combined.map((lang) => ({
    code: lang.code,
    nameEn: lang.nameEn,
    nameDe: lang.nameDe,
    nativeName: lang.nativeName,
  }));
}

export function evaluateAnswerProgress(
  isCorrect: boolean,
  current: LanguageGuessProgress,
): {
  pointsEarned: number;
  streakBonusEarned: number;
  nextProgress: LanguageGuessProgress;
} {
  const totalRounds = current.totalRounds + 1;

  if (!isCorrect) {
    return {
      pointsEarned: 0,
      streakBonusEarned: 0,
      nextProgress: {
        ...current,
        totalRounds,
        currentStreak: 0,
      },
    };
  }

  const currentStreak = current.currentStreak + 1;
  const bestStreak = Math.max(current.bestStreak, currentStreak);
  const streakBonusEarned =
    currentStreak % STREAK_BONUS_INTERVAL === 0 ? STREAK_BONUS_POINTS : 0;
  const pointsEarned = POINTS_PER_CORRECT + streakBonusEarned;
  const score = current.score + pointsEarned;
  const highScore = Math.max(current.highScore, score);
  const correctRounds = current.correctRounds + 1;

  return {
    pointsEarned,
    streakBonusEarned,
    nextProgress: {
      score,
      highScore,
      totalRounds,
      correctRounds,
      currentStreak,
      bestStreak,
    },
  };
}

export function calculateAccuracy(progress: Pick<LanguageGuessProgress, 'totalRounds' | 'correctRounds'>): number {
  if (progress.totalRounds <= 0) return 0;
  return Math.round((progress.correctRounds / progress.totalRounds) * 100);
}

export function parseStoredProgress(raw: string | null): LanguageGuessProgress {
  if (!raw) return { ...DEFAULT_PROGRESS };
  try {
    const parsed = JSON.parse(raw) as Partial<LanguageGuessProgress>;
    const toNonNegativeInt = (v: unknown) =>
      typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;

    const totalRounds = toNonNegativeInt(parsed.totalRounds);
    const correctRounds = Math.min(totalRounds, toNonNegativeInt(parsed.correctRounds));
    const score = toNonNegativeInt(parsed.score);
    const highScore = Math.max(score, toNonNegativeInt(parsed.highScore));
    const currentStreak = toNonNegativeInt(parsed.currentStreak);
    const bestStreak = Math.max(currentStreak, toNonNegativeInt(parsed.bestStreak));

    return {
      score,
      highScore,
      totalRounds,
      correctRounds,
      currentStreak,
      bestStreak,
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}
