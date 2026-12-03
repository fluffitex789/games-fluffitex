import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { LANGUAGE_BY_CODE, LANGUAGE_POOL } from './src/data/languages.ts';
import { SENTENCE_POOL } from './src/data/sentences.ts';
import {
  buildAnswerChoices,
  selectRoundPrompt,
} from './src/engine/languageGuessEngine.ts';
import {
  getElevenLabsCapabilities,
  synthesizeSentenceAudio,
} from './src/server/elevenlabs.ts';
import {
  searchTwitchChannels,
  streamTwitchChatSse,
} from './src/server/streamChat.ts';

const PORT = Number(process.env.PORT || 3000);
const ROUND_TOKEN_TTL_MS = 30 * 60 * 1000;
const TOKEN_SECRET =
  process.env.ROUND_TOKEN_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

type RoundTokenPayload = {
  sentenceId: string;
  languageCode: string;
  exp: number;
};

function signRoundToken(payload: RoundTokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyRoundToken(token: string): RoundTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8'),
    ) as RoundTokenPayload;
    if (
      typeof parsed.sentenceId !== 'string' ||
      typeof parsed.languageCode !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Returns verified ElevenLabs model capabilities and playable language count
  app.get('/api/language-guess/capabilities', async (_req, res) => {
    const caps = await getElevenLabsCapabilities();
    res.json({
      configured: caps.configured,
      keyValid: caps.keyValid,
      verificationMode: caps.verificationMode,
      errorMessage: caps.errorMessage ?? null,
      errorDetail: caps.errorDetail ?? null,
      totalPoolCount: LANGUAGE_POOL.length,
      playableLanguages: caps.playableLanguages.map((l) => ({
        code: l.code,
        nameEn: l.nameEn,
        nameDe: l.nameDe,
        nativeName: l.nativeName,
      })),
      supportedModels: Object.keys(caps.supportedLanguageIdsByModel),
    });
  });

  // Starts a new round without revealing the target language to the browser
  app.post('/api/language-guess/round', async (req, res) => {
    const caps = await getElevenLabsCapabilities();

    if (!caps.configured) {
      res.status(503).json({
        error: 'ELEVENLABS_API_KEY_MISSING',
        message: 'Server environment variable ELEVENLABS_API_KEY is not configured.',
      });
      return;
    }

    if (!caps.keyValid || caps.playableLanguages.length < 4) {
      res.status(503).json({
        error: caps.errorMessage || 'ELEVENLABS_UNAVAILABLE',
        message:
          caps.errorDetail ||
          'Unable to verify playable languages with ElevenLabs. Check your ELEVENLABS_API_KEY and model access.',
      });
      return;
    }

    const body = (req.body ?? {}) as {
      recentSentenceIds?: unknown;
      recentLanguageCodes?: unknown;
      optionCount?: unknown;
    };

    const recentSentenceIds = Array.isArray(body.recentSentenceIds)
      ? body.recentSentenceIds.filter((x): x is string => typeof x === 'string').slice(-40)
      : [];
    const recentLanguageCodes = Array.isArray(body.recentLanguageCodes)
      ? body.recentLanguageCodes.filter((x): x is string => typeof x === 'string').slice(-10)
      : [];
    const optionCount =
      body.optionCount === 8 ? 8 : 4;

    const { language, sentence } = selectRoundPrompt(
      caps.playableLanguages,
      recentSentenceIds,
      recentLanguageCodes,
    );

    const options = buildAnswerChoices(
      language,
      caps.playableLanguages,
      Math.min(optionCount, caps.playableLanguages.length),
    );

    const roundToken = signRoundToken({
      sentenceId: sentence.id,
      languageCode: language.code,
      exp: Date.now() + ROUND_TOKEN_TTL_MS,
    });

    res.json({
      roundToken,
      audioUrl: `/api/language-guess/tts?token=${encodeURIComponent(roundToken)}`,
      options,
      playableLanguageCount: caps.playableLanguages.length,
    });
  });

  // Streams cached or freshly synthesized MP3 audio for an opaque round token
  app.get('/api/language-guess/tts', async (req, res) => {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const verified = verifyRoundToken(token);
    if (!verified) {
      res.status(400).json({ error: 'INVALID_OR_EXPIRED_ROUND_TOKEN' });
      return;
    }

    try {
      const { audio, cacheHit } = await synthesizeSentenceAudio(verified.sentenceId);
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', String(audio.length));
      res.setHeader('Cache-Control', 'private, max-age=1800');
      res.setHeader('X-Audio-Cache', cacheHit ? 'HIT' : 'MISS');
      res.send(audio);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'TTS_ERROR';
      const status = message === 'ELEVENLABS_API_KEY_MISSING' ? 503 : 502;
      res.status(status).json({ error: message });
    }
  });

  // Evaluates player guess and reveals full sentence, translation, flag, and fact
  app.post('/api/language-guess/answer', (req, res) => {
    const body = (req.body ?? {}) as {
      roundToken?: unknown;
      selectedCode?: unknown;
    };

    if (typeof body.roundToken !== 'string' || typeof body.selectedCode !== 'string') {
      res.status(400).json({ error: 'INVALID_REQUEST' });
      return;
    }

    const verified = verifyRoundToken(body.roundToken);
    if (!verified) {
      res.status(400).json({ error: 'INVALID_OR_EXPIRED_ROUND_TOKEN' });
      return;
    }

    const language = LANGUAGE_BY_CODE.get(verified.languageCode);
    const sentence = SENTENCE_POOL.find((s) => s.id === verified.sentenceId);

    if (!language || !sentence) {
      res.status(404).json({ error: 'ROUND_DATA_NOT_FOUND' });
      return;
    }

    const isCorrect = body.selectedCode === verified.languageCode;

    res.json({
      isCorrect,
      correctCode: language.code,
      correctLanguage: {
        code: language.code,
        nameEn: language.nameEn,
        nameDe: language.nameDe,
        nativeName: language.nativeName,
        flag: language.flag,
        factEn: language.factEn,
        factDe: language.factDe,
      },
      sentence: {
        id: sentence.id,
        topic: sentence.topic,
        text: sentence.text,
        translationDe: sentence.translationDe,
        translationEn: sentence.translationEn,
      },
    });
  });

  // Twitch stream search (no login required)
  app.get('/api/streams/twitch/search', async (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    try {
      const channels = await searchTwitchChannels(query);
      res.json({ channels });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'TWITCH_SEARCH_FAILED';
      res.status(502).json({ error: message, channels: [] });
    }
  });

  // Twitch read-only live chat analyzer via anonymous IRC -> SSE (no login required)
  app.get('/api/streams/twitch/chat', (req, res) => {
    streamTwitchChatSse(req, res);
  });

  // Never fall through /api/* requests to HTML SPA fallback
  app.all('/api/{*splat}', (_req, res) => {
    res.status(404).json({ error: 'API_ROUTE_NOT_FOUND' });
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd =
    (process.env.NODE_ENV === 'production' || process.env.npm_lifecycle_event === 'start') &&
    fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FLUFFITEX GAMES server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
