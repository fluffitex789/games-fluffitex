import type { Request, Response } from 'express';
import {
  parseChatVote,
  sanitizeTwitchChannel,
  type StreamChatMessage,
} from '../engine/geoStreamEngine.ts';

const TWITCH_GQL_ENDPOINT = 'https://gql.twitch.tv/gql';
const TWITCH_PUBLIC_CLIENT_ID = 'kimne78kx3ncx6brgo4mv6wki5h1ko';
const TWITCH_IRC_WS_URL = 'wss://irc-ws.chat.twitch.tv:443';

export type TwitchSearchChannel = {
  id: string;
  login: string;
  displayName: string;
  avatarUrl: string;
  isLive: boolean;
  streamTitle: string | null;
  gameName: string | null;
  viewersCount: number | null;
};

type GqlStreamNode = {
  id?: string;
  title?: string;
  viewersCount?: number;
  game?: { name?: string } | null;
  broadcaster?: {
    id?: string;
    login?: string;
    displayName?: string;
    profileImageURL?: string;
  } | null;
};

type GqlUserNode = {
  id?: string;
  login?: string;
  displayName?: string;
  profileImageURL?: string;
  stream?: {
    id?: string;
    title?: string;
    viewersCount?: number;
    game?: { name?: string } | null;
  } | null;
};

function mapUserNode(node: GqlUserNode | null | undefined): TwitchSearchChannel | null {
  if (!node?.login || !node?.displayName) return null;
  return {
    id: node.id || node.login,
    login: node.login,
    displayName: node.displayName,
    avatarUrl: node.profileImageURL || '',
    isLive: Boolean(node.stream?.id),
    streamTitle: node.stream?.title ?? null,
    gameName: node.stream?.game?.name ?? null,
    viewersCount:
      typeof node.stream?.viewersCount === 'number' ? node.stream.viewersCount : null,
  };
}

export async function searchTwitchChannels(rawQuery: string): Promise<TwitchSearchChannel[]> {
  const trimmed = rawQuery.trim();
  const loginCandidate = sanitizeTwitchChannel(trimmed);

  // When query is empty, show top currently live Twitch streams so streamers/testers can pick one quickly
  if (!trimmed) {
    const query = `
      query TopLiveStreams {
        streams(first: 8) {
          edges {
            node {
              id
              title
              viewersCount
              game { name }
              broadcaster {
                id
                login
                displayName
                profileImageURL(width: 70)
              }
            }
          }
        }
      }
    `;
    const res = await fetch(TWITCH_GQL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Client-ID': TWITCH_PUBLIC_CLIENT_ID,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) {
      throw new Error(`TWITCH_SEARCH_HTTP_${res.status}`);
    }

    const payload = (await res.json()) as {
      data?: { streams?: { edges?: Array<{ node?: GqlStreamNode }> } };
    };
    const edges = payload.data?.streams?.edges ?? [];
    const results: TwitchSearchChannel[] = [];
    for (const edge of edges) {
      const b = edge.node?.broadcaster;
      if (!b?.login || !b?.displayName) continue;
      results.push({
        id: b.id || b.login,
        login: b.login,
        displayName: b.displayName,
        avatarUrl: b.profileImageURL || '',
        isLive: true,
        streamTitle: edge.node?.title ?? null,
        gameName: edge.node?.game?.name ?? null,
        viewersCount:
          typeof edge.node?.viewersCount === 'number' ? edge.node.viewersCount : null,
      });
    }
    return results;
  }

  // Parameterized GraphQL search (exact login lookup + userQuery search)
  const query = `
    query SearchTwitchStreams($userQuery: String!, $login: String!, $hasLogin: Boolean!) {
      exactUser: user(login: $login) @include(if: $hasLogin) {
        id
        login
        displayName
        profileImageURL(width: 70)
        stream {
          id
          title
          viewersCount
          game { name }
        }
      }
      searchUsers(userQuery: $userQuery, first: 8) {
        edges {
          node {
            id
            login
            displayName
            profileImageURL(width: 70)
            stream {
              id
              title
              viewersCount
              game { name }
            }
          }
        }
      }
    }
  `;

  const res = await fetch(TWITCH_GQL_ENDPOINT, {
    method: 'POST',
    headers: {
      'Client-ID': TWITCH_PUBLIC_CLIENT_ID,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query,
      variables: {
        userQuery: trimmed.slice(0, 80),
        login: loginCandidate || '_',
        hasLogin: loginCandidate.length >= 2,
      },
    }),
    signal: AbortSignal.timeout(7000),
  });

  if (!res.ok) {
    throw new Error(`TWITCH_SEARCH_HTTP_${res.status}`);
  }

  const payload = (await res.json()) as {
    data?: {
      exactUser?: GqlUserNode | null;
      searchUsers?: { edges?: Array<{ node?: GqlUserNode }> };
    };
  };

  const seenLogins = new Set<string>();
  const collected: TwitchSearchChannel[] = [];

  const exact = mapUserNode(payload.data?.exactUser);
  if (exact) {
    seenLogins.add(exact.login.toLowerCase());
    collected.push(exact);
  }

  for (const edge of payload.data?.searchUsers?.edges ?? []) {
    const mapped = mapUserNode(edge.node);
    if (mapped && !seenLogins.has(mapped.login.toLowerCase())) {
      seenLogins.add(mapped.login.toLowerCase());
      collected.push(mapped);
    }
  }

  // Sort live channels first while keeping exact match prioritized
  return collected.sort((a, b) => {
    if (a.login.toLowerCase() === loginCandidate && b.login.toLowerCase() !== loginCandidate) {
      return -1;
    }
    if (b.login.toLowerCase() === loginCandidate && a.login.toLowerCase() !== loginCandidate) {
      return 1;
    }
    if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
    return (b.viewersCount ?? 0) - (a.viewersCount ?? 0);
  });
}

function decodeIrcTagValue(raw: string): string {
  return raw
    .replace(/\\s/g, ' ')
    .replace(/\\:/g, ';')
    .replace(/\\r/g, '')
    .replace(/\\n/g, ' ')
    .replace(/\\\\/g, '\\');
}

function parseTwitchPrivmsgLine(rawLine: string, channel: string): StreamChatMessage | null {
  let cursor = rawLine.trim();
  if (!cursor) return null;

  const tags: Record<string, string> = {};
  if (cursor.startsWith('@')) {
    const spaceIdx = cursor.indexOf(' ');
    if (spaceIdx === -1) return null;
    const rawTags = cursor.slice(1, spaceIdx).split(';');
    for (const pair of rawTags) {
      const eq = pair.indexOf('=');
      if (eq !== -1) {
        tags[pair.slice(0, eq)] = decodeIrcTagValue(pair.slice(eq + 1));
      }
    }
    cursor = cursor.slice(spaceIdx + 1);
  }

  // Example: :username!username@username.tmi.twitch.tv PRIVMSG #channel :hello world
  const privmsgMatch = cursor.match(/^:([^!\s]+)![^\s]+\s+PRIVMSG\s+#[^\s]+\s+:([\s\S]*)$/);
  if (!privmsgMatch) return null;

  const username = privmsgMatch[1].toLowerCase();
  const text = privmsgMatch[2].trim();
  if (!text) return null;

  const displayName = tags['display-name']?.trim() || username;
  const color = tags['color'] && /^#[0-9a-fA-F]{6}$/.test(tags['color']) ? tags['color'] : undefined;
  const id =
    tags['id']?.trim() ||
    `${channel}-${username}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    platform: 'twitch',
    username,
    displayName,
    color,
    text,
    vote: parseChatVote(text),
    timestamp: Date.now(),
  };
}

export function streamTwitchChatSse(req: Request, res: Response): void {
  const rawChannel = typeof req.query.channel === 'string' ? req.query.channel : '';
  const channel = sanitizeTwitchChannel(rawChannel);

  if (!channel || !/^[a-z0-9_]{1,25}$/.test(channel)) {
    res.status(400).json({ error: 'INVALID_TWITCH_CHANNEL' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sendEvent = (event: string, data: unknown) => {
    if (res.writableEnded) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  sendEvent('status', { state: 'connecting', channel });

  const anonSuffix = Math.floor(10000 + Math.random() * 89999);
  const ws = new WebSocket(TWITCH_IRC_WS_URL);
  let closed = false;

  const keepAliveTimer = setInterval(() => {
    sendEvent('ping', { ts: Date.now() });
    if (ws.readyState === WebSocket.OPEN) {
      ws.send('PING :fluffitex');
    }
  }, 20_000);

  const cleanup = () => {
    if (closed) return;
    closed = true;
    clearInterval(keepAliveTimer);
    try {
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    } catch {
      // Ignore close error
    }
    if (!res.writableEnded) {
      res.end();
    }
  };

  ws.addEventListener('open', () => {
    ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
    ws.send('PASS SCHMOOPIIE');
    ws.send(`NICK justinfan${anonSuffix}`);
    ws.send(`JOIN #${channel}`);
  });

  ws.addEventListener('message', (event) => {
    const raw = String(event.data);
    const lines = raw.split(/\r?\n/);
    for (const line of lines) {
      if (!line) continue;
      if (line.startsWith('PING')) {
        const suffix = line.slice(4).trim() || ':tmi.twitch.tv';
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(`PONG ${suffix}`);
        }
        continue;
      }
      if (line.includes(` JOIN #${channel}`)) {
        sendEvent('status', { state: 'connected', channel });
        continue;
      }
      const chatMsg = parseTwitchPrivmsgLine(line, channel);
      if (chatMsg) {
        sendEvent('chat', chatMsg);
      }
    }
  });

  ws.addEventListener('error', () => {
    sendEvent('status', {
      state: 'error',
      channel,
      message: 'TWITCH_IRC_CONNECTION_ERROR',
    });
    cleanup();
  });

  ws.addEventListener('close', () => {
    if (!closed) {
      sendEvent('status', { state: 'closed', channel });
      cleanup();
    }
  });

  req.on('close', cleanup);
  res.on('close', cleanup);
}
