import { describe, expect, it } from 'vitest';

import {
  createTrackFingerprint,
  formatArtistNames,
  formatDurationMs,
  formatTimeSeconds,
  getPlaylistThumbnails,
  parseLrcLyrics,
  pickArtwork,
} from './utils';

describe('core utilities', () => {
  it('formats artist names cleanly', () => {
    expect(formatArtistNames([])).toBe('Unknown Artist');
    expect(
      formatArtistNames([
        { name: 'Neon Cascade', roles: [] },
        { name: 'Idris Kane', roles: [] },
      ]),
    ).toBe('Neon Cascade, Idris Kane');
  });

  it('picks artwork closest to target size matching preferred purpose', () => {
    const selected = pickArtwork(
      {
        items: [
          { url: 'https://example.com/thumb.jpg', width: 100, purpose: 'thumbnail' },
          { url: 'https://example.com/cover-small.jpg', width: 150, purpose: 'cover' },
          { url: 'https://example.com/cover-large.jpg', width: 320, purpose: 'cover' },
        ],
      },
      'cover',
      300,
    );
    expect(selected?.url).toBe('https://example.com/cover-large.jpg');
  });

  it('formats durations and signed seconds', () => {
    expect(formatDurationMs(247_000)).toBe('4:07');
    expect(formatDurationMs(3_665_000)).toBe('1:01:05');
    expect(formatTimeSeconds(-95)).toBe('-1:35');
    expect(formatTimeSeconds(0)).toBe('0:00');
  });

  it('parses LRC timestamps into line-synced lyrics', () => {
    const doc = parseLrcLyrics(
      '[00:12.50]First line\n[00:18.00]Second line',
      { id: '1', providerId: 'lrclib', providerName: 'LRCLIB' },
    );
    expect(doc.type).toBe('lineSynced');
    expect(doc.lines).toHaveLength(2);
    expect(doc.lines[0].startMs).toBe(12_500);
    expect(doc.lines[0].endMs).toBe(18_000);
    expect(doc.lines[0].segments[0].text).toBe('First line');
  });

  it('builds consistent track fingerprints and unique playlist thumbnails', () => {
    const fp1 = createTrackFingerprint({
      title: ' Phosphor Gate ',
      artists: [{ name: 'Neon Cascade', roles: [] }],
    });
    const fp2 = createTrackFingerprint({
      title: 'phosphor gate',
      artists: [{ name: 'neon cascade', roles: [] }],
    });
    expect(fp1).toBe(fp2);

    const thumbs = getPlaylistThumbnails([
      {
        track: {
          title: 'A',
          artists: [{ name: 'X', roles: [] }],
          source: { provider: 'p', id: '1' },
          artwork: { items: [{ url: 'https://a/1.jpg', purpose: 'cover' }] },
        },
      },
      {
        track: {
          title: 'B',
          artists: [{ name: 'X', roles: [] }],
          source: { provider: 'p', id: '2' },
          artwork: { items: [{ url: 'https://a/1.jpg', purpose: 'cover' }] },
        },
      },
      {
        track: {
          title: 'C',
          artists: [{ name: 'X', roles: [] }],
          source: { provider: 'p', id: '3' },
          artwork: { items: [{ url: 'https://a/2.jpg', purpose: 'cover' }] },
        },
      },
    ]);
    expect(thumbs).toEqual(['https://a/1.jpg', 'https://a/2.jpg']);
  });
});
