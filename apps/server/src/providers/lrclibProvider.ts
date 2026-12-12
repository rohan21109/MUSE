import { parseLrcLyrics, type LyricsDocument } from '@muse/core';

type LrclibRecord = {
  id: number;
  trackName: string;
  artistName: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
};

export const lrclibProvider = {
  id: 'lrclib',
  name: 'LRCLIB',

  async getLyrics(params: {
    title: string;
    artist: string;
    album?: string;
    durationSec?: number;
  }): Promise<LyricsDocument | null> {
    const query = new URLSearchParams({
      track_name: params.title,
      artist_name: params.artist,
    });
    if (params.album) query.set('album_name', params.album);
    if (params.durationSec) query.set('duration', String(Math.round(params.durationSec)));

    try {
      const exactRes = await fetch(`https://lrclib.net/api/get?${query.toString()}`, {
        headers: { 'User-Agent': 'MusePlayer/1.0' },
        signal: AbortSignal.timeout(7000),
      });

      let record: LrclibRecord | null = null;
      if (exactRes.ok) {
        record = (await exactRes.json()) as LrclibRecord;
      } else {
        const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(`${params.artist} ${params.title}`)}`;
        const searchRes = await fetch(searchUrl, {
          headers: { 'User-Agent': 'MusePlayer/1.0' },
          signal: AbortSignal.timeout(7000),
        });
        if (searchRes.ok) {
          const list = (await searchRes.json()) as LrclibRecord[];
          record = list[0] ?? null;
        }
      }

      if (!record) {
        return null;
      }

      if (record.instrumental) {
        return {
          id: `lrclib-${record.id}`,
          providerId: 'lrclib',
          providerName: 'LRCLIB',
          type: 'instrumental',
          lines: [],
        };
      }

      if (record.syncedLyrics) {
        return parseLrcLyrics(record.syncedLyrics, {
          id: `lrclib-${record.id}`,
          providerId: 'lrclib',
          providerName: 'LRCLIB',
        });
      }

      if (record.plainLyrics) {
        return {
          id: `lrclib-${record.id}`,
          providerId: 'lrclib',
          providerName: 'LRCLIB',
          type: 'plain',
          lines: record.plainLyrics
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean)
            .map((text) => ({ segments: [{ text }] })),
        };
      }

      return null;
    } catch {
      return null;
    }
  },
};
