import type { GeoSeedLocation } from '../data/geoLocations.ts';

export type LatLngLiteral = {
  lat: number;
  lng: number;
};

export type VoteSlot = 1 | 2 | 3;

export type ChatPlatform = 'twitch' | 'youtube';

export type StreamChatMessage = {
  id: string;
  platform: ChatPlatform;
  username: string;
  displayName: string;
  color?: string;
  text: string;
  vote: VoteSlot | null;
  timestamp: number;
};

export type VoteTally = {
  counts: Record<VoteSlot, number>;
  percentages: Record<VoteSlot, number>;
  totalVotes: number;
  leader: VoteSlot | null;
  isTie: boolean;
  tiedSlots: VoteSlot[];
};

const EARTH_RADIUS_KM = 6371.0088;
const MAX_SCORE = 5000;
const SCORE_SCALE_KM = 1492.7;

export function calculateHaversineKm(a: LatLngLiteral, b: LatLngLiteral): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return EARTH_RADIUS_KM * c;
}

export function calculateGeoScore(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) return 0;
  if (distanceKm <= 0.15) return MAX_SCORE;
  const raw = MAX_SCORE * Math.exp(-distanceKm / SCORE_SCALE_KM);
  return Math.max(0, Math.min(MAX_SCORE, Math.round(raw)));
}

export function formatDistanceLabel(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  if (distanceKm < 100) {
    return `${distanceKm.toFixed(1)} km`;
  }
  return `${Math.round(distanceKm).toLocaleString('en-US')} km`;
}

/**
 * Extracts an unambiguous 1, 2, or 3 vote from a livestream chat message.
 * Accepts: "1", "2", "3", "!1", "#2", "1!", "111", "vote 3", "pin 2", "tip 1", "option 3", "1 ich glaube japan"
 * Rejects: multi-choice messages ("1 or 2"), larger numbers ("2025", "route 66"), or plain chat without a clear 1/2/3 vote.
 */
export function parseChatVote(rawText: string): VoteSlot | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  // 1) Pure single digit or repeated same digit with optional ! / # prefix or punctuation: "1", "!2", "#3", "111", "2!"
  const pureMatch = trimmed.match(/^[!#]?\s*([123])\1*\s*[!?.]*$/);
  if (pureMatch) {
    return Number(pureMatch[1]) as VoteSlot;
  }

  // 2) Explicit command / keyword prefix: "!vote 1", "vote 2", "pin 3", "option 1", "guess 2", "tipp 3"
  const cmdMatch = trimmed.match(
    /^(?:!?(?:vote|pin|option|guess|tip|tipp|wahl|nr|no|#)\s*[:#-]?\s*([123]))(?:\b|[!?.]|$)/i,
  );
  if (cmdMatch) {
    return Number(cmdMatch[1]) as VoteSlot;
  }

  // 3) Leading standalone digit followed by short chat reaction (e.g. "2 definitely", "1 glaube europa"),
  // provided there are no other competing numbers anywhere in the message.
  const leadingMatch = trimmed.match(/^[!#]?([123])(?:\s+[^\d]+|[!.,]+\s*[^\d]*)$/);
  if (leadingMatch) {
    return Number(leadingMatch[1]) as VoteSlot;
  }

  return null;
}

export function tallyChatVotes(
  votesByChatter: Record<string, VoteSlot>,
): VoteTally {
  const counts: Record<VoteSlot, number> = { 1: 0, 2: 0, 3: 0 };

  for (const chatterKey of Object.keys(votesByChatter)) {
    const vote = votesByChatter[chatterKey];
    if (vote === 1 || vote === 2 || vote === 3) {
      counts[vote] += 1;
    }
  }

  const totalVotes = counts[1] + counts[2] + counts[3];
  const percentages: Record<VoteSlot, number> = {
    1: totalVotes > 0 ? Math.round((counts[1] / totalVotes) * 100) : 0,
    2: totalVotes > 0 ? Math.round((counts[2] / totalVotes) * 100) : 0,
    3: totalVotes > 0 ? Math.round((counts[3] / totalVotes) * 100) : 0,
  };

  if (totalVotes === 0) {
    return {
      counts,
      percentages,
      totalVotes: 0,
      leader: null,
      isTie: false,
      tiedSlots: [],
    };
  }

  const maxCount = Math.max(counts[1], counts[2], counts[3]);
  const tiedSlots: VoteSlot[] = ([1, 2, 3] as VoteSlot[]).filter(
    (slot) => counts[slot] === maxCount,
  );

  return {
    counts,
    percentages,
    totalVotes,
    leader: tiedSlots[0] ?? null,
    isTie: tiedSlots.length > 1,
    tiedSlots,
  };
}

export function selectMatchLocations(
  pool: GeoSeedLocation[],
  roundCount = 5,
  recentIds: string[] = [],
  rng: () => number = Math.random,
): GeoSeedLocation[] {
  const recentSet = new Set(recentIds);
  const fresh = pool.filter((loc) => !recentSet.has(loc.id));
  const candidates = fresh.length >= roundCount ? [...fresh] : [...pool];

  // Fisher-Yates shuffle
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  // Prefer country variety across rounds in a match
  const picked: GeoSeedLocation[] = [];
  const usedCountries = new Set<string>();

  for (const loc of candidates) {
    if (picked.length >= roundCount) break;
    if (!usedCountries.has(loc.countryEn)) {
      picked.push(loc);
      usedCountries.add(loc.countryEn);
    }
  }

  if (picked.length < roundCount) {
    for (const loc of candidates) {
      if (picked.length >= roundCount) break;
      if (!picked.some((p) => p.id === loc.id)) {
        picked.push(loc);
      }
    }
  }

  return picked;
}

export function sanitizeTwitchChannel(input: string): string {
  let cleaned = input.trim().toLowerCase();
  if (!cleaned) return '';

  cleaned = cleaned.replace(/^https?:\/\/(?:www\.|m\.)?twitch\.tv\//i, '');
  cleaned = cleaned.replace(/^@+/, '');
  cleaned = cleaned.split(/[/?#\s]/)[0] ?? '';
  return cleaned.replace(/[^a-z0-9_]/g, '').slice(0, 25);
}

export function parseYouTubeLiveInput(input: string): {
  videoId: string | null;
  searchQuery: string;
} {
  const trimmed = input.trim();
  if (!trimmed) return { videoId: null, searchQuery: '' };

  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return { videoId: trimmed, searchQuery: '' };
  }

  try {
    const normalized = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    const url = new URL(normalized);
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace(/^\/+/, '').split('/')[0];
      if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
        return { videoId: id, searchQuery: '' };
      }
    }
    if (url.hostname.includes('youtube.com')) {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam)) {
        return { videoId: vParam, searchQuery: '' };
      }
      const liveMatch = url.pathname.match(/\/(?:live|embed|shorts)\/([A-Za-z0-9_-]{11})/);
      if (liveMatch) {
        return { videoId: liveMatch[1], searchQuery: '' };
      }
    }
  } catch {
    // Plain text search query
  }

  return { videoId: null, searchQuery: trimmed };
}
