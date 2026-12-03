import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGE_POOL } from '../data/languages.ts';
import { SENTENCE_POOL } from '../data/sentences.ts';
import {
  buildAnswerChoices,
  calculateAccuracy,
  DEFAULT_PROGRESS,
  evaluateAnswerProgress,
  filterPlayableLanguages,
  parseStoredProgress,
  resolveModelForLanguage,
  selectRoundPrompt,
} from './languageGuessEngine.ts';

test('every language in pool has at least 5 sentences with translations', () => {
  for (const lang of LANGUAGE_POOL) {
    const sentences = SENTENCE_POOL.filter((s) => s.languageCode === lang.code);
    assert.ok(
      sentences.length >= 5,
      `Expected at least 5 sentences for ${lang.code}, found ${sentences.length}`,
    );
    for (const s of sentences) {
      assert.ok(s.text.trim().length > 8, `Sentence ${s.id} too short`);
      assert.ok(s.translationDe.trim().length > 8, `Sentence ${s.id} missing DE translation`);
      assert.ok(s.translationEn.trim().length > 8, `Sentence ${s.id} missing EN translation`);
    }
  }
});

test('filterPlayableLanguages filters strictly by ElevenLabs model language support', () => {
  const v2Only = filterPlayableLanguages({
    eleven_multilingual_v2: ['de', 'en', 'fr', 'ja'],
  });
  assert.deepEqual(
    v2Only.map((l) => l.code),
    ['de', 'en', 'fr', 'ja'],
  );

  // Extended languages like Welsh ('cy') or Cantonese ('yue') require eleven_v3
  const v2WithoutV3 = filterPlayableLanguages({
    eleven_multilingual_v2: ['de', 'cy', 'yue'],
  });
  assert.deepEqual(
    v2WithoutV3.map((l) => l.code),
    ['de'],
  );

  const withV3 = filterPlayableLanguages({
    eleven_multilingual_v2: ['de'],
    eleven_v3: ['de', 'cy', 'yue'],
  });
  assert.deepEqual(
    withV3.map((l) => l.code),
    ['de', 'yue', 'cy'],
  );
});

test('resolveModelForLanguage prefers eleven_multilingual_v2 when supported and falls back to eleven_v3', () => {
  const german = LANGUAGE_POOL.find((l) => l.code === 'de')!;
  const icelandic = LANGUAGE_POOL.find((l) => l.code === 'is')!;

  const support = {
    eleven_multilingual_v2: ['de', 'en'],
    eleven_v3: ['de', 'en', 'is'],
  };

  assert.equal(resolveModelForLanguage(german, support), 'eleven_multilingual_v2');
  assert.equal(resolveModelForLanguage(icelandic, support), 'eleven_v3');
  assert.equal(resolveModelForLanguage(icelandic, { eleven_multilingual_v2: ['de'] }), null);
});

test('selectRoundPrompt avoids repeating recent sentences and languages', () => {
  const subset = LANGUAGE_POOL.slice(0, 6);
  const allSentencesForFirstFive = SENTENCE_POOL.filter((s) =>
    subset.slice(0, 5).some((l) => l.code === s.languageCode),
  ).map((s) => s.id);

  const pick = selectRoundPrompt(subset, allSentencesForFirstFive, ['de', 'en', 'fr']);
  assert.equal(pick.language.code, subset[5].code);
  assert.equal(pick.sentence.languageCode, subset[5].code);
});

test('buildAnswerChoices returns unique options including the correct language', () => {
  const subset = LANGUAGE_POOL.slice(0, 10);
  const correct = subset[2];
  const choices = buildAnswerChoices(correct, subset, 4);

  assert.equal(choices.length, 4);
  const codes = choices.map((c) => c.code);
  assert.equal(new Set(codes).size, 4);
  assert.ok(codes.includes(correct.code));
});

test('scoring awards +100 per correct answer, +50 bonus every 3 consecutive wins, and resets streak on wrong answer', () => {
  let state = { ...DEFAULT_PROGRESS };

  // 1st correct: +100 (streak 1)
  let res = evaluateAnswerProgress(true, state);
  assert.equal(res.pointsEarned, 100);
  assert.equal(res.streakBonusEarned, 0);
  state = res.nextProgress;
  assert.equal(state.score, 100);
  assert.equal(state.currentStreak, 1);

  // 2nd correct: +100 (streak 2)
  res = evaluateAnswerProgress(true, state);
  assert.equal(res.pointsEarned, 100);
  assert.equal(res.streakBonusEarned, 0);
  state = res.nextProgress;
  assert.equal(state.score, 200);
  assert.equal(state.currentStreak, 2);

  // 3rd correct: +100 + 50 bonus = +150 (streak 3)
  res = evaluateAnswerProgress(true, state);
  assert.equal(res.pointsEarned, 150);
  assert.equal(res.streakBonusEarned, 50);
  state = res.nextProgress;
  assert.equal(state.score, 350);
  assert.equal(state.highScore, 350);
  assert.equal(state.currentStreak, 3);
  assert.equal(state.bestStreak, 3);

  // Wrong answer: 0 points, streak resets
  res = evaluateAnswerProgress(false, state);
  assert.equal(res.pointsEarned, 0);
  assert.equal(res.streakBonusEarned, 0);
  state = res.nextProgress;
  assert.equal(state.score, 350);
  assert.equal(state.currentStreak, 0);
  assert.equal(state.bestStreak, 3);
  assert.equal(state.totalRounds, 4);
  assert.equal(state.correctRounds, 3);
  assert.equal(calculateAccuracy(state), 75);
});

test('parseStoredProgress handles malformed or missing localStorage safely', () => {
  assert.deepEqual(parseStoredProgress(null), DEFAULT_PROGRESS);
  assert.deepEqual(parseStoredProgress('not-json{'), DEFAULT_PROGRESS);

  const sanitized = parseStoredProgress(
    JSON.stringify({
      score: 200,
      highScore: 100,
      totalRounds: 5,
      correctRounds: 99,
      currentStreak: 2,
      bestStreak: 1,
    }),
  );
  assert.equal(sanitized.highScore, 200);
  assert.equal(sanitized.correctRounds, 5);
  assert.equal(sanitized.bestStreak, 2);
});
