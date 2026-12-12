import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTrackFingerprint, formatArtistNames, pickArtwork, } from '@muse/core';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DEFAULT_DATA = {
    playlists: [],
    folders: [],
    favorites: {
        tracks: [],
        albums: [],
        artists: [],
    },
    history: [],
    verifications: {},
    localFolders: [],
    disabledProviders: [],
    installedExtensions: ['audius', 'itunes', 'lrclib', 'local', 'muse-studio'],
};
const DB_PATH = path.join(DATA_DIR, 'muse-db.json');
class FileStore {
    cache = null;
    writeChain = Promise.resolve();
    async load() {
        if (this.cache) {
            return this.cache;
        }
        await fs.mkdir(DATA_DIR, { recursive: true });
        try {
            const raw = await fs.readFile(DB_PATH, 'utf8');
            const parsed = JSON.parse(raw);
            this.cache = {
                ...DEFAULT_DATA,
                ...parsed,
                favorites: {
                    ...DEFAULT_DATA.favorites,
                    ...(parsed.favorites ?? {}),
                },
            };
        }
        catch {
            this.cache = structuredClone(DEFAULT_DATA);
            await this.persist();
        }
        return this.cache;
    }
    async update(mutator) {
        const data = await this.load();
        mutator(data);
        await this.persist();
        return data;
    }
    async persist() {
        const snapshot = JSON.stringify(this.cache, null, 2);
        this.writeChain = this.writeChain.then(async () => {
            await fs.mkdir(DATA_DIR, { recursive: true });
            await fs.writeFile(DB_PATH, snapshot, 'utf8');
        });
        await this.writeChain;
    }
    computeHistoryStats(entries, range) {
        const now = Date.now();
        const rangeCutoffMs = {
            '7d': now - 7 * 86_400_000,
            '30d': now - 30 * 86_400_000,
            '90d': now - 90 * 86_400_000,
            '12m': now - 365 * 86_400_000,
            all: 0,
        };
        const cutoff = rangeCutoffMs[range];
        const filtered = entries.filter((entry) => new Date(entry.playedAtIso).getTime() >= cutoff);
        const byHour = Array.from({ length: 24 }, () => 0);
        const byWeekday = Array.from({ length: 7 }, () => 0);
        const calendarDays = {};
        const artistMap = new Map();
        const albumMap = new Map();
        const trackMap = new Map();
        let totalListeningMs = 0;
        for (const entry of filtered) {
            const date = new Date(entry.playedAtIso);
            const playedMs = entry.durationPlayedMs || entry.track.durationMs || 180_000;
            totalListeningMs += playedMs;
            byHour[date.getHours()] += 1;
            byWeekday[(date.getDay() + 6) % 7] += 1;
            const dayKey = date.toISOString().slice(0, 10);
            calendarDays[dayKey] = (calendarDays[dayKey] ?? 0) + 1;
            const artistName = formatArtistNames(entry.track.artists);
            const artworkUrl = pickArtwork(entry.track.artwork, 'cover', 150)?.url;
            const prevArtist = artistMap.get(artistName);
            artistMap.set(artistName, {
                name: artistName,
                count: (prevArtist?.count ?? 0) + 1,
                durationMs: (prevArtist?.durationMs ?? 0) + playedMs,
                artworkUrl: prevArtist?.artworkUrl ?? artworkUrl,
            });
            if (entry.track.album?.title) {
                const albumKey = `${entry.track.album.title}::${artistName}`;
                const prevAlbum = albumMap.get(albumKey);
                albumMap.set(albumKey, {
                    title: entry.track.album.title,
                    artist: artistName,
                    count: (prevAlbum?.count ?? 0) + 1,
                    artworkUrl: prevAlbum?.artworkUrl ??
                        pickArtwork(entry.track.album.artwork, 'cover', 150)?.url ??
                        artworkUrl,
                });
            }
            const fp = createTrackFingerprint(entry.track);
            const prevTrack = trackMap.get(fp);
            trackMap.set(fp, {
                title: entry.track.title,
                artist: artistName,
                count: (prevTrack?.count ?? 0) + 1,
                artworkUrl: prevTrack?.artworkUrl ?? artworkUrl,
                track: entry.track,
            });
        }
        let busiestHour = null;
        let maxHourCount = 0;
        byHour.forEach((count, hour) => {
            if (count > maxHourCount) {
                maxHourCount = count;
                busiestHour = hour;
            }
        });
        return {
            totalListeningMs,
            playCount: filtered.length,
            busiestHour,
            byHour,
            byWeekday,
            calendarDays,
            topArtists: [...artistMap.values()].sort((a, b) => b.count - a.count).slice(0, 10),
            topAlbums: [...albumMap.values()].sort((a, b) => b.count - a.count).slice(0, 10),
            topTracks: [...trackMap.values()].sort((a, b) => b.count - a.count).slice(0, 10),
        };
    }
}
export const fileStore = new FileStore();
