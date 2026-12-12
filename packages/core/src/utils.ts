import type {
  ArtistCredit,
  Artwork,
  ArtworkPurpose,
  ArtworkSet,
  LyricsDocument,
  LyricsLine,
  Track,
} from './types';

export function formatArtistNames(artists: ArtistCredit[]): string {
  if (!artists || artists.length === 0) {
    return 'Unknown Artist';
  }
  return artists.map((artist) => artist.name).join(', ');
}

export function pickArtwork(
  artworkSet: ArtworkSet | undefined,
  preferredPurpose: ArtworkPurpose = 'cover',
  targetSize = 300,
): Artwork | undefined {
  const items = artworkSet?.items;
  if (!items || items.length === 0) {
    return undefined;
  }

  const purposeMatches = items.filter(
    (item) => item.purpose === preferredPurpose,
  );
  const candidates = purposeMatches.length > 0 ? purposeMatches : items;

  return [...candidates].sort((left, right) => {
    const leftDelta = Math.abs((left.width ?? targetSize) - targetSize);
    const rightDelta = Math.abs((right.width ?? targetSize) - targetSize);
    return leftDelta - rightDelta;
  })[0];
}

export function formatDurationMs(durationMs?: number): string {
  if (durationMs === undefined || !Number.isFinite(durationMs) || durationMs < 0) {
    return '0:00';
  }
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function formatTimeSeconds(secondsInput: number): string {
  if (!Number.isFinite(secondsInput)) {
    return '0:00';
  }
  const isNegative = secondsInput < 0;
  const absolute = Math.floor(Math.abs(secondsInput));
  const hours = Math.floor(absolute / 3600);
  const minutes = Math.floor((absolute % 3600) / 60);
  const seconds = absolute % 60;

  const formatted =
    hours > 0
      ? `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
      : `${minutes}:${String(seconds).padStart(2, '0')}`;

  return isNegative && absolute > 0 ? `-${formatted}` : formatted;
}

export function createTrackFingerprint(track: Pick<Track, 'title' | 'artists'>): string {
  const artist = formatArtistNames(track.artists).trim().toLowerCase();
  const title = track.title.trim().toLowerCase();
  return `${artist}::${title}`;
}

export function stripResolutionState(track: Track): Track {
  const copy = { ...track };
  delete copy.streamCandidates;
  return copy;
}

const LRC_TIMESTAMP_REGEX = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

export function parseLrcLyrics(
  rawLrc: string,
  meta: { id: string; providerId: string; providerName: string },
): LyricsDocument {
  const rawLines = rawLrc.split(/\r?\n/);
  const timedLines: Array<{ startMs: number; text: string }> = [];

  for (const line of rawLines) {
    const timestamps: number[] = [];
    let match: RegExpExecArray | null;
    LRC_TIMESTAMP_REGEX.lastIndex = 0;
    while ((match = LRC_TIMESTAMP_REGEX.exec(line)) !== null) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fracRaw = match[3] ?? '0';
      const millis =
        fracRaw.length === 1
          ? Number(fracRaw) * 100
          : fracRaw.length === 2
            ? Number(fracRaw) * 10
            : Number(fracRaw.slice(0, 3));
      timestamps.push(minutes * 60_000 + seconds * 1000 + millis);
    }

    const strippedText = line.replace(LRC_TIMESTAMP_REGEX, '').trim();
    if (timestamps.length > 0 && strippedText.length > 0) {
      for (const startMs of timestamps) {
        timedLines.push({ startMs, text: strippedText });
      }
    }
  }

  timedLines.sort((left, right) => left.startMs - right.startMs);

  const lines: LyricsLine[] = timedLines.map((entry, index) => {
    const nextEntry = timedLines[index + 1];
    return {
      segments: [{ text: entry.text }],
      startMs: entry.startMs,
      endMs: nextEntry ? nextEntry.startMs : entry.startMs + 5000,
    };
  });

  return {
    id: meta.id,
    providerId: meta.providerId,
    providerName: meta.providerName,
    type: lines.length > 0 ? 'lineSynced' : 'plain',
    lines:
      lines.length > 0
        ? lines
        : rawLines
            .map((line) => line.trim())
            .filter(Boolean)
            .map((text) => ({ segments: [{ text }] })),
  };
}

export function getPlaylistThumbnails(items: Array<{ track: Track }>, limit = 4): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of items) {
    const artwork = pickArtwork(item.track.artwork, 'cover', 300)?.url;
    if (artwork && !seen.has(artwork)) {
      seen.add(artwork);
      result.push(artwork);
      if (result.length >= limit) {
        break;
      }
    }
  }
  return result;
}
