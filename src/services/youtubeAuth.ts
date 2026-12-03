import { getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  parseChatVote,
  parseYouTubeLiveInput,
  type StreamChatMessage,
} from '../engine/geoStreamEngine.ts';

const YOUTUBE_READONLY_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.addScope(YOUTUBE_READONLY_SCOPE);
provider.setCustomParameters({ prompt: 'select_account' });

// Strict in-memory token cache (never stored in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export type YouTubeUserSummary = {
  uid: string;
  displayName: string;
  email: string | null;
  photoUrl: string | null;
};

export type YouTubeLiveStreamResult = {
  videoId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  liveChatId: string | null;
  isLive: boolean;
  concurrentViewers: number | null;
};

export function toYouTubeUserSummary(user: User): YouTubeUserSummary {
  return {
    uid: user.uid,
    displayName: user.displayName || user.email || 'YouTube Streamer',
    email: user.email,
    photoUrl: user.photoURL,
  };
}

export function initYouTubeAuth(
  onAuthenticated: (user: YouTubeUserSummary, token: string) => void,
  onSignedOut: () => void,
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (user && cachedAccessToken) {
      onAuthenticated(toYouTubeUserSummary(user), cachedAccessToken);
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      onSignedOut();
    }
  });
}

export async function signInWithYouTube(): Promise<{
  user: YouTubeUserSummary;
  accessToken: string;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('YOUTUBE_ACCESS_TOKEN_MISSING');
    }
    cachedAccessToken = credential.accessToken;
    return {
      user: toYouTubeUserSummary(result.user),
      accessToken: cachedAccessToken,
    };
  } finally {
    isSigningIn = false;
  }
}

export async function signOutYouTube(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}

export function getYouTubeAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearYouTubeAccessToken(): void {
  cachedAccessToken = null;
}

type YouTubeBroadcastApiItem = {
  id?: string;
  snippet?: {
    title?: string;
    channelId?: string;
    liveChatId?: string;
    thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
  };
  status?: {
    lifeCycleStatus?: string;
  };
};

type YouTubeVideoApiItem = {
  id?: string;
  snippet?: {
    title?: string;
    channelTitle?: string;
    liveBroadcastContent?: string;
    thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
  };
  liveStreamingDetails?: {
    activeLiveChatId?: string;
    concurrentViewers?: string;
  };
};

async function fetchYouTubeJson<T>(url: string, accessToken: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });

  if (res.status === 401) {
    clearYouTubeAccessToken();
    throw new Error('YOUTUBE_TOKEN_EXPIRED');
  }

  const raw = await res.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    throw new Error(`YOUTUBE_INVALID_RESPONSE_${res.status}`);
  }

  if (!res.ok) {
    const apiErr = (parsed.error as { message?: string; errors?: Array<{ reason?: string }> }) || {};
    const reason = apiErr.errors?.[0]?.reason;
    if (reason === 'liveChatDisabled') throw new Error('YOUTUBE_CHAT_DISABLED');
    if (reason === 'liveChatEnded') throw new Error('YOUTUBE_CHAT_ENDED');
    if (reason === 'quotaExceeded') throw new Error('YOUTUBE_QUOTA_EXCEEDED');
    if (reason === 'insufficientPermissions') throw new Error('YOUTUBE_INSUFFICIENT_SCOPE');
    throw new Error(apiErr.message || `YOUTUBE_HTTP_${res.status}`);
  }

  return parsed as T;
}

async function hydrateVideoItems(
  accessToken: string,
  videoIds: string[],
): Promise<YouTubeLiveStreamResult[]> {
  if (videoIds.length === 0) return [];
  const url = `https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails&id=${encodeURIComponent(
    videoIds.join(','),
  )}`;
  const data = await fetchYouTubeJson<{ items?: YouTubeVideoApiItem[] }>(url, accessToken);

  return (data.items ?? [])
    .filter((item): item is YouTubeVideoApiItem & { id: string } => Boolean(item.id))
    .map((item) => ({
      videoId: item.id,
      title: item.snippet?.title || 'YouTube Live Stream',
      channelTitle: item.snippet?.channelTitle || 'YouTube Creator',
      thumbnailUrl:
        item.snippet?.thumbnails?.medium?.url ||
        item.snippet?.thumbnails?.default?.url ||
        '',
      liveChatId: item.liveStreamingDetails?.activeLiveChatId ?? null,
      isLive:
        item.snippet?.liveBroadcastContent === 'live' ||
        Boolean(item.liveStreamingDetails?.activeLiveChatId),
      concurrentViewers: item.liveStreamingDetails?.concurrentViewers
        ? Number(item.liveStreamingDetails.concurrentViewers)
        : null,
    }));
}

export async function fetchMyYouTubeBroadcasts(
  accessToken: string,
): Promise<YouTubeLiveStreamResult[]> {
  // Check active broadcasts first
  const activeUrl =
    'https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status&broadcastStatus=active&mine=true';
  const activeData = await fetchYouTubeJson<{ items?: YouTubeBroadcastApiItem[] }>(
    activeUrl,
    accessToken,
  );
  const activeItems = activeData.items ?? [];

  if (activeItems.length > 0) {
    const ids = activeItems.map((b) => b.id).filter((id): id is string => Boolean(id));
    const hydrated = await hydrateVideoItems(accessToken, ids);
    if (hydrated.length > 0) return hydrated;

    return activeItems
      .filter((b): b is YouTubeBroadcastApiItem & { id: string } => Boolean(b.id))
      .map((b) => ({
        videoId: b.id,
        title: b.snippet?.title || 'Active Live Broadcast',
        channelTitle: 'My Channel',
        thumbnailUrl:
          b.snippet?.thumbnails?.medium?.url || b.snippet?.thumbnails?.default?.url || '',
        liveChatId: b.snippet?.liveChatId ?? null,
        isLive: true,
        concurrentViewers: null,
      }));
  }

  // Fallback to upcoming broadcasts so streamers preparing a stream can also see it
  const upcomingUrl =
    'https://www.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status&broadcastStatus=upcoming&mine=true';
  const upcomingData = await fetchYouTubeJson<{ items?: YouTubeBroadcastApiItem[] }>(
    upcomingUrl,
    accessToken,
  );
  return (upcomingData.items ?? [])
    .filter((b): b is YouTubeBroadcastApiItem & { id: string } => Boolean(b.id))
    .map((b) => ({
      videoId: b.id,
      title: b.snippet?.title || 'Upcoming Broadcast',
      channelTitle: 'My Channel',
      thumbnailUrl:
        b.snippet?.thumbnails?.medium?.url || b.snippet?.thumbnails?.default?.url || '',
      liveChatId: b.snippet?.liveChatId ?? null,
      isLive: b.status?.lifeCycleStatus === 'live',
      concurrentViewers: null,
    }));
}

export async function searchLiveYouTubeStreams(
  accessToken: string,
  rawInput: string,
): Promise<YouTubeLiveStreamResult[]> {
  const parsed = parseYouTubeLiveInput(rawInput);

  if (parsed.videoId) {
    return hydrateVideoItems(accessToken, [parsed.videoId]);
  }

  if (!parsed.searchQuery) {
    return fetchMyYouTubeBroadcasts(accessToken);
  }

  const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&eventType=live&maxResults=8&q=${encodeURIComponent(
    parsed.searchQuery,
  )}`;
  const searchData = await fetchYouTubeJson<{
    items?: Array<{ id?: { videoId?: string } }>;
  }>(searchUrl, accessToken);

  const ids = (searchData.items ?? [])
    .map((item) => item.id?.videoId)
    .filter((id): id is string => Boolean(id));

  return hydrateVideoItems(accessToken, ids);
}

type YouTubeChatMessageApiItem = {
  id?: string;
  snippet?: {
    displayMessage?: string;
    publishedAt?: string;
    type?: string;
  };
  authorDetails?: {
    channelId?: string;
    displayName?: string;
  };
};

export async function pollYouTubeLiveChat(
  accessToken: string,
  liveChatId: string,
  pageToken?: string | null,
): Promise<{
  messages: StreamChatMessage[];
  nextPageToken: string | null;
  pollingIntervalMillis: number;
}> {
  const params = new URLSearchParams({
    liveChatId,
    part: 'snippet,authorDetails',
    maxResults: '200',
  });
  if (pageToken) {
    params.set('pageToken', pageToken);
  }

  const url = `https://www.googleapis.com/youtube/v3/liveChat/messages?${params.toString()}`;
  const data = await fetchYouTubeJson<{
    items?: YouTubeChatMessageApiItem[];
    nextPageToken?: string;
    pollingIntervalMillis?: number;
  }>(url, accessToken);

  const messages: StreamChatMessage[] = [];
  for (const item of data.items ?? []) {
    const text = item.snippet?.displayMessage?.trim();
    if (!text) continue;
    const username = item.authorDetails?.channelId || item.authorDetails?.displayName || 'viewer';
    const displayName = item.authorDetails?.displayName || 'Viewer';
    messages.push({
      id: item.id || `yt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      platform: 'youtube',
      username,
      displayName,
      text,
      vote: parseChatVote(text),
      timestamp: item.snippet?.publishedAt ? Date.parse(item.snippet.publishedAt) : Date.now(),
    });
  }

  return {
    messages,
    nextPageToken: data.nextPageToken ?? null,
    pollingIntervalMillis: Math.max(2500, data.pollingIntervalMillis ?? 4000),
  };
}
