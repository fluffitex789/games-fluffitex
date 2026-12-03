// Client-side Blob URL cache so replaying a round's audio requires zero network round-trips

const blobUrlCache = new Map<string, string>();
const MAX_CLIENT_CACHED_ROUNDS = 24;

export async function fetchRoundAudioBlobUrl(audioUrl: string): Promise<string> {
  const existing = blobUrlCache.get(audioUrl);
  if (existing) {
    return existing;
  }

  const response = await fetch(audioUrl);
  if (!response.ok) {
    let errorCode = `HTTP_${response.status}`;
    try {
      const errJson = (await response.json()) as { error?: string };
      if (errJson.error) errorCode = errJson.error;
    } catch {
      // Non-JSON error body
    }
    throw new Error(errorCode);
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  if (blobUrlCache.size >= MAX_CLIENT_CACHED_ROUNDS) {
    const oldest = blobUrlCache.entries().next().value;
    if (oldest) {
      URL.revokeObjectURL(oldest[1]);
      blobUrlCache.delete(oldest[0]);
    }
  }

  blobUrlCache.set(audioUrl, objectUrl);
  return objectUrl;
}
