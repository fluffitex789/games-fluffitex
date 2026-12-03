import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Radio, RotateCcw, Search, Unplug } from 'lucide-react';
import {
  KitButton,
  KitCard,
  KitInput,
  KitSegmentedGroup,
} from './ui-kit/AdaptiveUI.tsx';
import {
  type ChatPlatform,
  type StreamChatMessage,
  tallyChatVotes,
  type VoteSlot,
  type VoteTally,
  sanitizeTwitchChannel,
} from '../engine/geoStreamEngine.ts';
import type { TranslationCopy } from '../i18n/translations.ts';
import {
  fetchMyYouTubeBroadcasts,
  getYouTubeAccessToken,
  initYouTubeAuth,
  pollYouTubeLiveChat,
  searchLiveYouTubeStreams,
  signInWithYouTube,
  signOutYouTube,
  type YouTubeLiveStreamResult,
  type YouTubeUserSummary,
} from '../services/youtubeAuth.ts';
import { PIN_SLOT_COLORS } from './WorldPinMap.tsx';

type TwitchChannelResult = {
  id: string;
  login: string;
  displayName: string;
  avatarUrl: string;
  isLive: boolean;
  streamTitle: string | null;
  gameName: string | null;
  viewersCount: number | null;
};

type ConnectedStream =
  | { platform: 'twitch'; label: string; channelLogin: string }
  | { platform: 'youtube'; label: string; videoId: string; liveChatId: string };

type StreamChatPanelProps = {
  copy: TranslationCopy;
  roundKey: string;
  isRoundLocked: boolean;
  onTallyChange: (tally: VoteTally) => void;
};

export function StreamChatPanel({
  copy,
  roundKey,
  isRoundLocked,
  onTallyChange,
}: StreamChatPanelProps) {
  const [platform, setPlatform] = useState<ChatPlatform>('twitch');

  // Twitch state (no login)
  const [twitchQuery, setTwitchQuery] = useState('');
  const [twitchResults, setTwitchResults] = useState<TwitchChannelResult[]>([]);
  const [twitchSearching, setTwitchSearching] = useState(false);
  const [twitchError, setTwitchError] = useState<string | null>(null);

  // YouTube OAuth state
  const [ytUser, setYtUser] = useState<YouTubeUserSummary | null>(null);
  const [ytToken, setYtToken] = useState<string | null>(() => getYouTubeAccessToken());
  const [ytSigningIn, setYtSigningIn] = useState(false);
  const [ytQuery, setYtQuery] = useState('');
  const [ytResults, setYtResults] = useState<YouTubeLiveStreamResult[]>([]);
  const [ytLoading, setYtLoading] = useState(false);
  const [ytError, setYtError] = useState<string | null>(null);

  // Active live chat connection & votes
  const [connectedStream, setConnectedStream] = useState<ConnectedStream | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [votingOpen, setVotingOpen] = useState(true);
  const [messages, setMessages] = useState<StreamChatMessage[]>([]);
  const [votesByChatter, setVotesByChatter] = useState<Record<string, VoteSlot>>({});

  const votingOpenRef = useRef(votingOpen);
  votingOpenRef.current = votingOpen;
  const isRoundLockedRef = useRef(isRoundLocked);
  isRoundLockedRef.current = isRoundLocked;

  const tally = useMemo(() => tallyChatVotes(votesByChatter), [votesByChatter]);

  useEffect(() => {
    onTallyChange(tally);
  }, [tally, onTallyChange]);

  // Reset votes automatically when advancing to a new round while keeping the stream connected
  useEffect(() => {
    setVotesByChatter({});
    setVotingOpen(true);
  }, [roundKey]);

  // Initialize Firebase YouTube Auth listener (strict in-memory access token)
  useEffect(() => {
    return initYouTubeAuth(
      (user, token) => {
        setYtUser(user);
        setYtToken(token);
      },
      () => {
        setYtUser(null);
        setYtToken(null);
      },
    );
  }, []);

  const ingestChatMessages = useCallback((incoming: StreamChatMessage[]) => {
    if (incoming.length === 0) return;

    setMessages((prev) => {
      const seen = new Set(prev.map((m) => m.id));
      const fresh = incoming.filter((m) => !seen.has(m.id));
      if (fresh.length === 0) return prev;
      return [...fresh.reverse(), ...prev].slice(0, 60);
    });

    if (votingOpenRef.current && !isRoundLockedRef.current) {
      setVotesByChatter((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const msg of incoming) {
          if (msg.vote && next[msg.username] !== msg.vote) {
            next[msg.username] = msg.vote;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
  }, []);

  // Load initial top live Twitch channels so the streamer can search or pick one immediately
  const runTwitchSearch = useCallback(async (queryText: string) => {
    setTwitchSearching(true);
    setTwitchError(null);
    try {
      const res = await fetch(
        `/api/streams/twitch/search?q=${encodeURIComponent(queryText.trim())}`,
      );
      const data = (await res.json()) as {
        channels?: TwitchChannelResult[];
        error?: string;
      };
      if (!res.ok) {
        setTwitchError(data.error || 'Search failed');
        setTwitchResults([]);
      } else {
        setTwitchResults(data.channels ?? []);
      }
    } catch {
      setTwitchError('Network error while searching Twitch');
      setTwitchResults([]);
    } finally {
      setTwitchSearching(false);
    }
  }, []);

  useEffect(() => {
    if (platform === 'twitch' && twitchResults.length === 0 && !twitchQuery.trim()) {
      void runTwitchSearch('');
    }
  }, [platform, twitchResults.length, twitchQuery, runTwitchSearch]);

  // Twitch SSE subscription
  useEffect(() => {
    if (!connectedStream || connectedStream.platform !== 'twitch') return;

    setConnectionStatus('connecting');
    setConnectionError(null);

    const es = new EventSource(
      `/api/streams/twitch/chat?channel=${encodeURIComponent(connectedStream.channelLogin)}`,
    );

    es.addEventListener('status', (ev) => {
      try {
        const parsed = JSON.parse(ev.data) as { state?: string; message?: string };
        if (parsed.state === 'connected') {
          setConnectionStatus('connected');
          setConnectionError(null);
        } else if (parsed.state === 'error') {
          setConnectionStatus('error');
          setConnectionError(parsed.message || 'Chat connection error');
        }
      } catch {
        // Ignore malformed status event
      }
    });

    es.addEventListener('chat', (ev) => {
      try {
        const msg = JSON.parse(ev.data) as StreamChatMessage;
        ingestChatMessages([msg]);
      } catch {
        // Ignore malformed chat payload
      }
    });

    es.onerror = () => {
      setConnectionStatus('error');
    };

    return () => {
      es.close();
    };
  }, [connectedStream, ingestChatMessages]);

  // YouTube Live Chat polling loop
  useEffect(() => {
    if (!connectedStream || connectedStream.platform !== 'youtube' || !ytToken) return;

    let cancelled = false;
    let timerId: number | null = null;
    let pageToken: string | null = null;

    setConnectionStatus('connecting');
    setConnectionError(null);

    const pollOnce = async () => {
      if (cancelled) return;
      try {
        const res = await pollYouTubeLiveChat(ytToken, connectedStream.liveChatId, pageToken);
        if (cancelled) return;
        setConnectionStatus('connected');
        setConnectionError(null);
        pageToken = res.nextPageToken;
        if (res.messages.length > 0) {
          ingestChatMessages(res.messages);
        }
        timerId = window.setTimeout(pollOnce, res.pollingIntervalMillis);
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'YouTube chat error';
        setConnectionStatus('error');
        setConnectionError(msg);
        if (msg === 'YOUTUBE_TOKEN_EXPIRED') {
          setYtToken(null);
          setYtUser(null);
          setConnectedStream(null);
        }
      }
    };

    void pollOnce();

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [connectedStream, ytToken, ingestChatMessages]);

  const handleYouTubeSignIn = async () => {
    setYtSigningIn(true);
    setYtError(null);
    try {
      const { user, accessToken } = await signInWithYouTube();
      setYtUser(user);
      setYtToken(accessToken);
      setYtLoading(true);
      const mine = await fetchMyYouTubeBroadcasts(accessToken);
      setYtResults(mine);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign in failed';
      setYtError(msg);
    } finally {
      setYtSigningIn(false);
      setYtLoading(false);
    }
  };

  const handleYouTubeSignOut = async () => {
    if (connectedStream?.platform === 'youtube') {
      setConnectedStream(null);
      setConnectionStatus('idle');
    }
    await signOutYouTube();
    setYtUser(null);
    setYtToken(null);
    setYtResults([]);
  };

  const handleYouTubeSearch = async () => {
    if (!ytToken) return;
    setYtLoading(true);
    setYtError(null);
    try {
      const found = await searchLiveYouTubeStreams(ytToken, ytQuery);
      setYtResults(found);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Search failed';
      setYtError(msg);
      if (msg === 'YOUTUBE_TOKEN_EXPIRED') {
        setYtToken(null);
        setYtUser(null);
      }
    } finally {
      setYtLoading(false);
    }
  };

  const handleConnectTwitch = (login: string, displayLabel?: string) => {
    const clean = sanitizeTwitchChannel(login);
    if (!clean) return;
    setMessages([]);
    setVotesByChatter({});
    setConnectedStream({
      platform: 'twitch',
      label: displayLabel || clean,
      channelLogin: clean,
    });
  };

  const handleConnectYouTube = (stream: YouTubeLiveStreamResult) => {
    if (!stream.liveChatId) return;
    setMessages([]);
    setVotesByChatter({});
    setConnectedStream({
      platform: 'youtube',
      label: stream.channelTitle || stream.title,
      videoId: stream.videoId,
      liveChatId: stream.liveChatId,
    });
  };

  const handleDisconnect = () => {
    setConnectedStream(null);
    setConnectionStatus('idle');
    setConnectionError(null);
  };

  const directTwitchLogin = sanitizeTwitchChannel(twitchQuery);

  return (
    <KitCard
      as="section"
      aria-label={copy.worldPin.chatHubTitle}
      className="flex flex-col p-4"
    >
      {/* Header & Platform Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-[var(--accent)]" />
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            {copy.worldPin.chatHubTitle}
          </h3>
        </div>

        <div className="w-full sm:w-auto sm:min-w-[230px]">
          <KitSegmentedGroup<ChatPlatform>
            value={platform}
            onValueChange={(val) => setPlatform(val)}
            options={[
              { value: 'twitch', label: copy.worldPin.twitchTab },
              { value: 'youtube', label: copy.worldPin.youtubeTab },
            ]}
          />
        </div>
      </div>

      {/* Connected Stream Banner + Live 1/2/3 Vote Tally */}
      {connectedStream ? (
        <div className="mt-3 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2">
            <div className="flex min-w-0 items-center gap-2 text-xs">
              <span
                aria-hidden="true"
                className={`h-2 w-2 shrink-0 rounded-full ${
                  connectionStatus === 'connected'
                    ? 'bg-emerald-500 animate-pulse'
                    : connectionStatus === 'error'
                      ? 'bg-red-500'
                      : 'bg-amber-500'
                }`}
              />
              <span className="truncate font-semibold text-[var(--text-primary)]">
                {copy.worldPin.connectedTo} {connectedStream.label}
              </span>
            </div>

            <KitButton
              variant="outline"
              size="sm"
              onClick={handleDisconnect}
              className="px-2.5 py-1 text-xs"
            >
              <Unplug className="h-3 w-3" />
              <span>{copy.worldPin.disconnectChat}</span>
            </KitButton>
          </div>

          {connectionError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">
              {connectionError}
            </p>
          )}

          {/* Live 1 / 2 / 3 Vote Tally Bars */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>{copy.worldPin.chatListeningHint}</span>
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {tally.totalVotes} {copy.worldPin.totalVotesLabel}
              </span>
            </div>

            {([1, 2, 3] as VoteSlot[]).map((slot) => {
              const count = tally.counts[slot];
              const pct = tally.percentages[slot];
              const isLeader = tally.leader === slot && tally.totalVotes > 0;
              const barColor = PIN_SLOT_COLORS[slot].bg;

              return (
                <div key={slot} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono-tabular inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold text-white"
                        style={{ backgroundColor: barColor }}
                      >
                        {slot}
                      </span>
                      <span className="font-semibold text-[var(--text-primary)]">
                        {copy.worldPin.pinLabel} {slot}
                      </span>
                      {isLeader && (
                        <span className="font-mono-tabular text-[11px] font-semibold text-[var(--accent)]">
                          · {tally.isTie ? copy.worldPin.tieLabel : copy.worldPin.leadingLabel}
                        </span>
                      )}
                    </div>
                    <span className="font-mono-tabular text-[var(--text-secondary)]">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <KitButton
                variant="outline"
                size="sm"
                onClick={() => setVotingOpen((v) => !v)}
                className="px-2.5 py-1 text-xs"
              >
                {votingOpen ? copy.worldPin.votesOpen : copy.worldPin.votesPaused}
              </KitButton>
              <KitButton
                variant="ghost"
                size="sm"
                onClick={() => setVotesByChatter({})}
                className="px-2.5 py-1 text-xs"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{copy.worldPin.resetVotes}</span>
              </KitButton>
            </div>
          </div>

          {/* Live Analyzed Chat Feed */}
          <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5">
            {messages.length === 0 ? (
              <p className="text-xs text-[var(--text-secondary)]">
                {connectionStatus === 'connecting'
                  ? copy.worldPin.connectingChat
                  : copy.worldPin.noMessagesYet}
              </p>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className="flex items-baseline gap-2 text-xs leading-snug"
                >
                  {msg.vote && (
                    <span
                      className="font-mono-tabular inline-flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-bold text-white"
                      style={{ backgroundColor: PIN_SLOT_COLORS[msg.vote].bg }}
                    >
                      {msg.vote}
                    </span>
                  )}
                  <span
                    className="shrink-0 font-semibold"
                    style={{ color: msg.color || 'var(--text-primary)' }}
                  >
                    {msg.displayName}:
                  </span>
                  <span className="min-w-0 break-words text-[var(--text-secondary)]">
                    {msg.text}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      ) : platform === 'twitch' ? (
        /* Twitch Search & Anonymous Connect (NO LOGIN) */
        <div className="mt-3 space-y-3">
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            {copy.worldPin.twitchNoLoginHint}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runTwitchSearch(twitchQuery);
            }}
            className="flex gap-2"
          >
            <KitInput
              type="text"
              value={twitchQuery}
              onChange={(e) => setTwitchQuery(e.target.value)}
              placeholder={copy.worldPin.searchTwitchPlaceholder}
              aria-label={copy.worldPin.searchTwitchPlaceholder}
              className="min-w-0 flex-1 text-xs"
            />
            <KitButton
              variant="primary"
              size="sm"
              type="submit"
              disabled={twitchSearching}
              className="shrink-0 px-3 py-2 text-xs"
            >
              {twitchSearching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              <span>{copy.worldPin.searchButton}</span>
            </KitButton>
          </form>

          {directTwitchLogin.length >= 2 && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2">
              <span className="truncate text-xs text-[var(--text-secondary)]">
                {copy.worldPin.directConnectLabel}{' '}
                <strong className="text-[var(--text-primary)]">#{directTwitchLogin}</strong>
              </span>
              <KitButton
                variant="accent"
                size="sm"
                onClick={() => handleConnectTwitch(directTwitchLogin)}
                className="shrink-0 px-2.5 py-1 text-xs"
              >
                {copy.worldPin.connectChannelButton}
              </KitButton>
            </div>
          )}

          {twitchError && (
            <p className="text-xs text-red-600 dark:text-red-400">{twitchError}</p>
          )}

          <div className="max-h-48 space-y-1.5 overflow-y-auto">
            {twitchResults.length === 0 && !twitchSearching ? (
              <p className="py-2 text-xs text-[var(--text-secondary)]">
                {copy.worldPin.noStreamsFound}
              </p>
            ) : (
              twitchResults.map((ch) => (
                <div
                  key={ch.login}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {ch.avatarUrl ? (
                      <img
                        src={ch.avatarUrl}
                        alt=""
                        className="h-8 w-8 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div className="h-8 w-8 shrink-0 rounded-full bg-[var(--bg-subtle)]" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="truncate font-semibold text-[var(--text-primary)]">
                          {ch.displayName}
                        </span>
                        <span className="text-[var(--text-secondary)]">·</span>
                        <span
                          className={`font-mono-tabular text-[11px] font-semibold ${
                            ch.isLive ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {ch.isLive ? copy.worldPin.liveLabel : copy.worldPin.offlineLabel}
                        </span>
                        {ch.isLive && ch.viewersCount !== null && (
                          <span className="font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                            · {ch.viewersCount.toLocaleString()}
                          </span>
                        )}
                      </div>
                      {(ch.streamTitle || ch.gameName) && (
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {ch.gameName ? `${ch.gameName} — ` : ''}
                          {ch.streamTitle || ''}
                        </p>
                      )}
                    </div>
                  </div>
                  <KitButton
                    variant="outline"
                    size="sm"
                    onClick={() => handleConnectTwitch(ch.login, ch.displayName)}
                    className="shrink-0 px-2.5 py-1.5 text-xs"
                  >
                    {copy.worldPin.connectChannelButton}
                  </KitButton>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        /* YouTube OAuth Sign-In + Stream Search + Live Chat */
        <div className="mt-3 space-y-3">
          {!ytUser || !ytToken ? (
            <div className="space-y-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {copy.worldPin.youtubeSignInHint}
              </p>

              <button
                type="button"
                onClick={handleYouTubeSignIn}
                disabled={ytSigningIn}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {copy.worldPin.signInWithGoogle}
                  </span>
                </div>
              </button>

              {ytError && (
                <p className="text-xs text-red-600 dark:text-red-400">{ytError}</p>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate text-[var(--text-secondary)]">
                  {copy.worldPin.signedInAs}{' '}
                  <strong className="text-[var(--text-primary)]">{ytUser.displayName}</strong>
                </span>
                <KitButton
                  variant="raw"
                  onClick={handleYouTubeSignOut}
                  className="cursor-pointer shrink-0 px-0 text-xs font-medium text-[var(--text-secondary)] underline underline-offset-4 hover:text-[var(--text-primary)]"
                >
                  {copy.worldPin.signOut}
                </KitButton>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleYouTubeSearch();
                }}
                className="flex gap-2"
              >
                <KitInput
                  type="text"
                  value={ytQuery}
                  onChange={(e) => setYtQuery(e.target.value)}
                  placeholder={copy.worldPin.searchYouTubePlaceholder}
                  aria-label={copy.worldPin.searchYouTubePlaceholder}
                  className="min-w-0 flex-1 text-xs"
                />
                <KitButton
                  variant="primary"
                  size="sm"
                  type="submit"
                  disabled={ytLoading}
                  className="shrink-0 px-3 py-2 text-xs"
                >
                  {ytLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Search className="h-3.5 w-3.5" />
                  )}
                  <span>{copy.worldPin.searchButton}</span>
                </KitButton>
              </form>

              {ytError && (
                <p className="text-xs text-red-600 dark:text-red-400">{ytError}</p>
              )}

              <div className="max-h-48 space-y-1.5 overflow-y-auto">
                {ytResults.length === 0 && !ytLoading ? (
                  <p className="py-2 text-xs text-[var(--text-secondary)]">
                    {copy.worldPin.noStreamsFound}
                  </p>
                ) : (
                  ytResults.map((stream) => (
                    <div
                      key={stream.videoId}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {stream.thumbnailUrl ? (
                          <img
                            src={stream.thumbnailUrl}
                            alt=""
                            className="h-9 w-14 shrink-0 rounded object-cover"
                          />
                        ) : (
                          <div className="h-9 w-14 shrink-0 rounded bg-[var(--bg-subtle)]" />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="truncate font-semibold text-[var(--text-primary)]">
                              {stream.channelTitle}
                            </span>
                            {stream.isLive && (
                              <span className="font-mono-tabular text-[11px] font-semibold text-[var(--accent)]">
                                · {copy.worldPin.liveLabel}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[11px] text-[var(--text-secondary)]">
                            {stream.title}
                          </p>
                        </div>
                      </div>
                      <KitButton
                        variant="outline"
                        size="sm"
                        disabled={!stream.liveChatId}
                        onClick={() => handleConnectYouTube(stream)}
                        className="shrink-0 px-2.5 py-1.5 text-xs"
                      >
                        {stream.liveChatId
                          ? copy.worldPin.connectChannelButton
                          : copy.worldPin.noLiveChatIdHint}
                      </KitButton>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      )}
    </KitCard>
  );
}
