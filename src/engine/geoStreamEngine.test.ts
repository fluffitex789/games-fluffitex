import test from 'node:test';
import assert from 'node:assert/strict';
import { GEO_SEED_LOCATIONS } from '../data/geoLocations.ts';
import {
  calculateGeoScore,
  calculateHaversineKm,
  parseChatVote,
  parseYouTubeLiveInput,
  sanitizeTwitchChannel,
  selectMatchLocations,
  tallyChatVotes,
} from './geoStreamEngine.ts';

test('calculateHaversineKm computes accurate geodesic distances', () => {
  const sameSpot = calculateHaversineKm(
    { lat: 53.5459, lng: 9.9912 },
    { lat: 53.5459, lng: 9.9912 },
  );
  assert.equal(sameSpot, 0);

  // Hamburg to Berlin ~255 km
  const hhToBer = calculateHaversineKm(
    { lat: 53.5511, lng: 9.9937 },
    { lat: 52.52, lng: 13.405 },
  );
  assert.ok(hhToBer > 245 && hhToBer < 265);
});

test('calculateGeoScore follows GeoGuessr exponential decay curve', () => {
  assert.equal(calculateGeoScore(0), 5000);
  assert.equal(calculateGeoScore(0.1), 5000);
  assert.ok(calculateGeoScore(50) > 4800);
  assert.ok(calculateGeoScore(1500) < 2000 && calculateGeoScore(1500) > 1500);
  assert.ok(calculateGeoScore(15000) < 10);
});

test('parseChatVote extracts valid 1, 2, 3 votes and rejects noise', () => {
  assert.equal(parseChatVote('1'), 1);
  assert.equal(parseChatVote(' 2 '), 2);
  assert.equal(parseChatVote('3!'), 3);
  assert.equal(parseChatVote('!2'), 2);
  assert.equal(parseChatVote('#3'), 3);
  assert.equal(parseChatVote('111'), 1);
  assert.equal(parseChatVote('vote 2'), 2);
  assert.equal(parseChatVote('!pin 3'), 3);
  assert.equal(parseChatVote('2 definitely'), 2);

  assert.equal(parseChatVote(''), null);
  assert.equal(parseChatVote('4'), null);
  assert.equal(parseChatVote('1 or 2'), null);
  assert.equal(parseChatVote('Route 66 in 2024'), null);
  assert.equal(parseChatVote('Looks like Japan!'), null);
  assert.equal(parseChatVote('123'), null);
});

test('tallyChatVotes aggregates unique chatter votes and identifies leader or tie', () => {
  const tally = tallyChatVotes({
    alice: 2,
    bob: 2,
    charlie: 1,
    dave: 3,
  });

  assert.deepEqual(tally.counts, { 1: 1, 2: 2, 3: 1 });
  assert.equal(tally.totalVotes, 4);
  assert.equal(tally.leader, 2);
  assert.equal(tally.isTie, false);
  assert.equal(tally.percentages[2], 50);

  const tied = tallyChatVotes({
    alice: 1,
    bob: 3,
  });
  assert.equal(tied.isTie, true);
  assert.deepEqual(tied.tiedSlots, [1, 3]);
});

test('selectMatchLocations avoids recent repeats and picks unique countries', () => {
  const recent = GEO_SEED_LOCATIONS.slice(0, 10).map((l) => l.id);
  const picked = selectMatchLocations(GEO_SEED_LOCATIONS, 5, recent);
  assert.equal(picked.length, 5);
  const countries = new Set(picked.map((l) => l.countryEn));
  assert.equal(countries.size, 5);
  for (const loc of picked) {
    assert.equal(recent.includes(loc.id), false);
  }
});

test('sanitizeTwitchChannel and parseYouTubeLiveInput normalize user inputs cleanly', () => {
  assert.equal(sanitizeTwitchChannel('https://www.twitch.tv/Papaplatte?ref=home'), 'papaplatte');
  assert.equal(sanitizeTwitchChannel('@MontanaBlack88'), 'montanablack88');
  assert.equal(sanitizeTwitchChannel('  fluffitex_tv '), 'fluffitex_tv');

  assert.deepEqual(parseYouTubeLiveInput('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), {
    videoId: 'dQw4w9WgXcQ',
    searchQuery: '',
  });
  assert.deepEqual(parseYouTubeLiveInput('https://youtube.com/live/jfKfPfyJRdk?feature=share'), {
    videoId: 'jfKfPfyJRdk',
    searchQuery: '',
  });
  assert.deepEqual(parseYouTubeLiveInput('geoguessr livestream deutsch'), {
    videoId: null,
    searchQuery: 'geoguessr livestream deutsch',
  });
});
