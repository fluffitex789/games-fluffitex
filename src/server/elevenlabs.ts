import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  LANGUAGE_BY_CODE,
  type ElevenLabsModelId,
  type LanguageEntry,
} from '../data/languages.ts';
import { SENTENCE_POOL, type SentenceEntry } from '../data/sentences.ts';
import {
  filterPlayableLanguages,
  resolveModelForLanguage,
} from '../engine/languageGuessEngine.ts';

const ELEVENLABS_BASE_URL = 'https://api.elevenlabs.io/v1';
const CAPABILITY_TTL_MS = 15 * 60 * 1000;
const MAX_MEMORY_CACHE_ENTRIES = 150;
const DISK_CACHE_DIR = path.resolve(process.cwd(), '.cache', 'tts');

// Official documented eleven_multilingual_v2 language IDs used only when a valid scoped API key
// lacks `models_read` permission (401/403 missing_permissions on /v1/models).
const DOCUMENTED_V2_LANGUAGE_IDS = [
  'en', 'ja', 'zh', 'de', 'hi', 'fr', 'ko', 'pt', 'it', 'es',
  'id', 'nl', 'tr', 'fil', 'pl', 'sv', 'bg', 'ro', 'ar', 'cs',
  'el', 'fi', 'hr', 'ms', 'sk', 'da', 'ta', 'uk', 'ru',
];

type ElevenLabsModelResponse = {
  model_id: string;
  can_do_text_to_speech?: boolean;
  languages?: Array<{ language_id: string; name: string }>;
};

type ElevenLabsVoicesResponse = {
  voices?: Array<{
    voice_id: string;
    name: string;
    category?: string;
    labels?: Record<string, string>;
  }>;
};

export type CapabilitiesSnapshot = {
  configured: boolean;
  keyValid: boolean;
  verificationMode: 'live_models' | 'scoped_tts_fallback' | 'unverified';
  errorMessage?: string;
  errorDetail?: string;
  supportedLanguageIdsByModel: Partial<Record<ElevenLabsModelId, string[]>>;
  playableLanguages: LanguageEntry[];
  voiceIds: string[];
  checkedAt: number;
};

const PREFERRED_VOICE_IDS = [
  'JBFqnCBsd6RMkjVDRZzb', // George
  'Xb7hH8MSUJpSbSDYk0k2', // Alice
  'XrExE9yKIg1WjnnlVkGX', // Matilda
  'EXAVITQu4vr4xnSDxMaL', // Sarah
  'TX3LPaxmHKxFdv7VOQHJ', // Liam
  '6WwXjDDEMyNmFG95zycZ', // Eldrin (Infinity)
  'BFd5oBc2DDna33pSi4Gf', // Alicia (Infinity)
  'QtY3JBOUKEB5xzrRfOKc', // Maisie (Infinity)
  'ktkP7Nsj67dw2zcplQYt', // Lawrence (Infinity)
];

let cachedCapabilities: CapabilitiesSnapshot | null = null;
const memoryAudioCache = new Map<string, Buffer>();
const inFlightSynthesis = new Map<string, Promise<Buffer>>();

export function getApiKey(): string | null {
  const raw = process.env.ELEVENLABS_API_KEY?.trim();
  if (!raw) return null;
  const unquoted = raw.replace(/^["']|["']$/g, '').trim();
  if (!unquoted || unquoted === 'MY_ELEVENLABS_API_KEY') return null;
  return unquoted;
}

export function invalidateCapabilitiesCache(): void {
  cachedCapabilities = null;
}

function parseElevenLabsErrorDetail(bodyText: string): { status?: string; message?: string } {
  try {
    const parsed = JSON.parse(bodyText) as {
      detail?: { status?: string; message?: string } | string;
    };
    if (typeof parsed.detail === 'string') {
      return { message: parsed.detail };
    }
    if (parsed.detail && typeof parsed.detail === 'object') {
      return {
        status: parsed.detail.status,
        message: parsed.detail.message,
      };
    }
  } catch {
    // Not JSON
  }
  return { message: bodyText.slice(0, 160) };
}

export async function getElevenLabsCapabilities(
  forceRefresh = false,
): Promise<CapabilitiesSnapshot> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      configured: false,
      keyValid: false,
      verificationMode: 'unverified',
      errorMessage: 'ELEVENLABS_API_KEY_MISSING',
      supportedLanguageIdsByModel: {},
      playableLanguages: [],
      voiceIds: [],
      checkedAt: Date.now(),
    };
  }

  if (
    !forceRefresh &&
    cachedCapabilities &&
    cachedCapabilities.configured &&
    Date.now() - cachedCapabilities.checkedAt < CAPABILITY_TTL_MS
  ) {
    return cachedCapabilities;
  }

  try {
    const [modelsRes, voicesRes] = await Promise.all([
      fetch(`${ELEVENLABS_BASE_URL}/models`, {
        headers: { 'xi-api-key': apiKey },
      }),
      fetch(`${ELEVENLABS_BASE_URL}/voices`, {
        headers: { 'xi-api-key': apiKey },
      }),
    ]);

    if (!modelsRes.ok) {
      const rawDetail = await modelsRes.text().catch(() => '');
      const parsedDetail = parseElevenLabsErrorDetail(rawDetail);
      const isMissingPermissions =
        parsedDetail.status === 'missing_permissions' ||
        (parsedDetail.message?.toLowerCase().includes('permission') ?? false);

      // If the user configured a scoped ElevenLabs key that lacks `models_read` permission,
      // allow TTS with the documented eleven_multilingual_v2 subset instead of blocking.
      if ((modelsRes.status === 401 || modelsRes.status === 403) && isMissingPermissions) {
        const fallbackSupport: Partial<Record<ElevenLabsModelId, string[]>> = {
          eleven_multilingual_v2: DOCUMENTED_V2_LANGUAGE_IDS,
        };
        const snapshot: CapabilitiesSnapshot = {
          configured: true,
          keyValid: true,
          verificationMode: 'scoped_tts_fallback',
          supportedLanguageIdsByModel: fallbackSupport,
          playableLanguages: filterPlayableLanguages(fallbackSupport),
          voiceIds: [PREFERRED_VOICE_IDS[0], PREFERRED_VOICE_IDS[1], PREFERRED_VOICE_IDS[2]],
          checkedAt: Date.now(),
        };
        cachedCapabilities = snapshot;
        return snapshot;
      }

      return {
        configured: true,
        keyValid: false,
        verificationMode: 'unverified',
        errorMessage:
          modelsRes.status === 401
            ? 'ELEVENLABS_API_KEY_INVALID'
            : `ElevenLabs models error (${modelsRes.status})`,
        errorDetail: parsedDetail.message || parsedDetail.status,
        supportedLanguageIdsByModel: {},
        playableLanguages: [],
        voiceIds: [],
        checkedAt: Date.now(),
      };
    }

    const modelsData = (await modelsRes.json()) as ElevenLabsModelResponse[];
    const supportedLanguageIdsByModel: Partial<Record<ElevenLabsModelId, string[]>> = {};

    for (const model of modelsData) {
      if (
        (model.model_id === 'eleven_multilingual_v2' || model.model_id === 'eleven_v3') &&
        model.can_do_text_to_speech !== false &&
        Array.isArray(model.languages)
      ) {
        supportedLanguageIdsByModel[model.model_id] = model.languages.map((l) =>
          l.language_id.toLowerCase(),
        );
      }
    }

    let voiceIds: string[] = [];
    if (voicesRes.ok) {
      const voicesData = (await voicesRes.json()) as ElevenLabsVoicesResponse;
      const accountVoiceIds = (voicesData.voices ?? []).map((v) => v.voice_id).filter(Boolean);
      const accountSet = new Set(accountVoiceIds);
      const preferredAvailable = PREFERRED_VOICE_IDS.filter((id) => accountSet.has(id));
      voiceIds =
        preferredAvailable.length > 0
          ? preferredAvailable
          : accountVoiceIds.slice(0, 8);
    }

    if (voiceIds.length === 0) {
      voiceIds = [PREFERRED_VOICE_IDS[0]];
    }

    const playableLanguages = filterPlayableLanguages(supportedLanguageIdsByModel);

    const snapshot: CapabilitiesSnapshot = {
      configured: true,
      keyValid: true,
      verificationMode: 'live_models',
      supportedLanguageIdsByModel,
      playableLanguages,
      voiceIds,
      checkedAt: Date.now(),
    };

    cachedCapabilities = snapshot;
    return snapshot;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to reach ElevenLabs API';
    return {
      configured: true,
      keyValid: false,
      verificationMode: 'unverified',
      errorMessage: message,
      supportedLanguageIdsByModel: {},
      playableLanguages: [],
      voiceIds: [],
      checkedAt: Date.now(),
    };
  }
}

function selectVoiceForSentence(sentenceId: string, voiceIds: readonly string[]): string {
  if (voiceIds.length === 0) return PREFERRED_VOICE_IDS[0];
  let hash = 0;
  for (let i = 0; i < sentenceId.length; i += 1) {
    hash = (hash * 31 + sentenceId.charCodeAt(i)) >>> 0;
  }
  return voiceIds[hash % voiceIds.length];
}

function buildCacheKey(
  modelId: ElevenLabsModelId,
  voiceId: string,
  languageId: string,
  text: string,
): string {
  return crypto
    .createHash('sha256')
    .update(`${modelId}:${voiceId}:${languageId}:${text}`)
    .digest('hex');
}

function getSafeDiskPath(cacheKey: string): string {
  if (!/^[a-f0-9]{64}$/.test(cacheKey)) {
    throw new Error('Invalid cache key');
  }
  const resolved = path.resolve(DISK_CACHE_DIR, `${cacheKey}.mp3`);
  if (!resolved.startsWith(DISK_CACHE_DIR + path.sep)) {
    throw new Error('Path traversal rejected');
  }
  return resolved;
}

function setMemoryCache(key: string, buffer: Buffer): void {
  if (memoryAudioCache.has(key)) {
    memoryAudioCache.delete(key);
  } else if (memoryAudioCache.size >= MAX_MEMORY_CACHE_ENTRIES) {
    const oldestKey = memoryAudioCache.keys().next().value;
    if (oldestKey) {
      memoryAudioCache.delete(oldestKey);
    }
  }
  memoryAudioCache.set(key, buffer);
}

export async function synthesizeSentenceAudio(sentenceId: string): Promise<{
  audio: Buffer;
  cacheHit: boolean;
}> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('ELEVENLABS_API_KEY_MISSING');
  }

  const sentence: SentenceEntry | undefined = SENTENCE_POOL.find((s) => s.id === sentenceId);
  if (!sentence) {
    throw new Error('SENTENCE_NOT_FOUND');
  }

  const language = LANGUAGE_BY_CODE.get(sentence.languageCode);
  if (!language) {
    throw new Error('LANGUAGE_NOT_FOUND');
  }

  const capabilities = await getElevenLabsCapabilities();
  if (!capabilities.keyValid) {
    throw new Error(capabilities.errorMessage || 'ELEVENLABS_UNAVAILABLE');
  }

  const modelId = resolveModelForLanguage(language, capabilities.supportedLanguageIdsByModel);
  if (!modelId) {
    throw new Error(`LANGUAGE_NOT_SUPPORTED_BY_ACTIVE_MODELS:${language.code}`);
  }

  const voiceId = selectVoiceForSentence(sentence.id, capabilities.voiceIds);
  const cacheKey = buildCacheKey(modelId, voiceId, language.elevenLabsLanguageId, sentence.text);

  // 1. Check in-memory LRU cache
  const memHit = memoryAudioCache.get(cacheKey);
  if (memHit) {
    setMemoryCache(cacheKey, memHit);
    return { audio: memHit, cacheHit: true };
  }

  // 2. Check disk cache
  const diskPath = getSafeDiskPath(cacheKey);
  try {
    const diskBytes = await fs.readFile(diskPath);
    if (diskBytes.length > 0) {
      setMemoryCache(cacheKey, diskBytes);
      return { audio: diskBytes, cacheHit: true };
    }
  } catch {
    // Disk cache miss; proceed to ElevenLabs API
  }

  // 3. Deduplicate concurrent requests for the same sentence
  const existingPromise = inFlightSynthesis.get(cacheKey);
  if (existingPromise) {
    const audio = await existingPromise;
    return { audio, cacheHit: true };
  }

  const fetchPromise = (async () => {
    const payload: Record<string, unknown> = {
      text: sentence.text,
      model_id: modelId,
      voice_settings: {
        stability: 0.52,
        similarity_boost: 0.75,
      },
    };

    if (language.elevenLabsLanguageId.length === 2) {
      payload.language_code = language.elevenLabsLanguageId;
    }

    const response = await fetch(
      `${ELEVENLABS_BASE_URL}/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'audio/mpeg',
        },
        body: JSON.stringify(payload),
      },
    );

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      const parsed = parseElevenLabsErrorDetail(errBody);
      throw new Error(
        `ELEVENLABS_TTS_FAILED (${response.status}): ${parsed.message || errBody.slice(0, 160)}`,
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);
    if (audioBuffer.length === 0) {
      throw new Error('ELEVENLABS_EMPTY_AUDIO');
    }

    setMemoryCache(cacheKey, audioBuffer);
    try {
      await fs.mkdir(DISK_CACHE_DIR, { recursive: true });
      await fs.writeFile(diskPath, audioBuffer);
    } catch {
      // Non-fatal if disk cache write fails
    }

    return audioBuffer;
  })();

  inFlightSynthesis.set(cacheKey, fetchPromise);
  try {
    const audio = await fetchPromise;
    return { audio, cacheHit: false };
  } finally {
    inFlightSynthesis.delete(cacheKey);
  }
}
