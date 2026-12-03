import test from 'node:test';
import assert from 'node:assert/strict';
import { CLEAN_ANSWERS_DE, CLEAN_ANSWERS_EN } from '../data/wordleWords';
import {
  buildWordleShareGrid,
  DEFAULT_WORDLE_STATS,
  evaluateWordleGuess,
  isValidWordleGuess,
  mergeKeyboardStates,
  parseWordleStats,
  pickRandomWordleWord,
  recordWordleResult,
} from './wordleEngine';

test('wordle EN and DE pools contain strictly 5-letter uppercase ASCII words', () => {
  assert.ok(CLEAN_ANSWERS_EN.length >= 200);
  assert.ok(CLEAN_ANSWERS_DE.length >= 200);
  for (const w of CLEAN_ANSWERS_EN) {
    assert.match(w, /^[A-Z]{5}$/, `Invalid EN word: ${w}`);
  }
  for (const w of CLEAN_ANSWERS_DE) {
    assert.match(w, /^[A-Z]{5}$/, `Invalid DE word: ${w}`);
  }
  assert.equal(isValidWordleGuess('TRAIN', 'en'), true);
  assert.equal(isValidWordleGuess('STONE', 'en'), true);
  assert.equal(isValidWordleGuess('ROATE', 'en'), true);
  assert.equal(isValidWordleGuess('ADIEU', 'en'), true);
  assert.equal(isValidWordleGuess('GAMES', 'en'), true);
  assert.equal(isValidWordleGuess('WORDS', 'en'), true);
  assert.equal(isValidWordleGuess('TRAUM', 'de'), true);
  assert.equal(isValidWordleGuess('HALLO', 'de'), true);
  assert.equal(isValidWordleGuess('HALLO', 'en'), true);
  assert.equal(isValidWordleGuess('GAMES', 'de'), true);
  assert.equal(isValidWordleGuess('GEHEN', 'de'), true);
  assert.equal(isValidWordleGuess('KÄSE', 'de'), true);
  assert.equal(isValidWordleGuess('SÜß', 'de'), true);
  assert.equal(isValidWordleGuess('SPÄT', 'de'), true);
  assert.equal(isValidWordleGuess('ZZZZZ', 'en'), false);
  assert.equal(isValidWordleGuess('QWERT', 'de'), false);
});

test('evaluateWordleGuess handles exact, present, absent, and duplicate letter counts accurately', () => {
  // Exact win
  assert.deepEqual(evaluateWordleGuess('TRAIN', 'TRAIN'), [
    'correct',
    'correct',
    'correct',
    'correct',
    'correct',
  ]);

  // Duplicate letter count check: target APPLE has two Ps (index 1, 2).
  // Guess PUPIL has P at index 0 (present) and P at index 2 (correct) -> both valid!
  assert.deepEqual(evaluateWordleGuess('PUPIL', 'APPLE'), [
    'present',
    'absent',
    'correct',
    'absent',
    'present',
  ]);

  // Guess PEPSI against APPLE: two Ps, E at index 1 (present), S absent, I absent
  // Wait: target APPLE has A(0), P(1), P(2), L(3), E(4).
  // Guess POPPY: P(0)->present (one P left at 1 after P(2) exact), O(1)->absent, P(2)->correct, P(3)->absent, Y(4)->absent
  assert.deepEqual(evaluateWordleGuess('POPPY', 'APPLE'), [
    'present',
    'absent',
    'correct',
    'absent',
    'absent',
  ]);

  // Target ROBOT vs Guess FLOOR: O(2) is correct, O(3) is present (for O at idx 1 of ROBOT), R(4) is present
  assert.deepEqual(evaluateWordleGuess('FLOOR', 'ROBOT'), [
    'absent',
    'absent',
    'present',
    'correct',
    'present',
  ]);
});

test('mergeKeyboardStates never downgrades a stronger key evaluation', () => {
  const step1 = mergeKeyboardStates({}, 'STONE', evaluateWordleGuess('STONE', 'TRAIN'));
  assert.equal(step1.T, 'present');
  assert.equal(step1.N, 'present');
  assert.equal(step1.S, 'absent');

  const step2 = mergeKeyboardStates(step1, 'TRAIN', evaluateWordleGuess('TRAIN', 'TRAIN'));
  assert.equal(step2.T, 'correct');
  assert.equal(step2.N, 'correct');
  assert.equal(step2.S, 'absent');
});

test('pickRandomWordleWord avoids recent words cleanly', () => {
  const recent = CLEAN_ANSWERS_EN.slice(0, CLEAN_ANSWERS_EN.length - 1);
  const picked = pickRandomWordleWord('en', recent, () => 0);
  assert.equal(picked, CLEAN_ANSWERS_EN[CLEAN_ANSWERS_EN.length - 1]);
});

test('buildWordleShareGrid and stats persistence work accurately', () => {
  const grid = buildWordleShareGrid(['STONE', 'TRAIN'], 'TRAIN', true, 'en');
  assert.match(grid, /^FLUFFITEX WORDLE \(EN\) 2\/6/);
  assert.ok(grid.includes('🟩🟩🟩🟩🟩'));

  const s1 = recordWordleResult(DEFAULT_WORDLE_STATS, true, 2);
  assert.equal(s1.played, 1);
  assert.equal(s1.won, 1);
  assert.equal(s1.currentStreak, 1);
  assert.equal(s1.distribution[1], 1);

  const s2 = recordWordleResult(s1, false, 6);
  assert.equal(s2.played, 2);
  assert.equal(s2.won, 1);
  assert.equal(s2.currentStreak, 0);
  assert.equal(s2.bestStreak, 1);

  const malformed = parseWordleStats('{invalid');
  assert.deepEqual(malformed, DEFAULT_WORDLE_STATS);
});
