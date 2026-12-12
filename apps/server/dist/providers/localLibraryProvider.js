import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseFile } from 'music-metadata';
const AUDIO_EXTENSIONS = new Set([
    '.mp3',
    '.flac',
    '.wav',
    '.ogg',
    '.m4a',
    '.opus',
    '.aac',
]);
class LocalLibraryProvider {
    id = 'local';
    name = 'Local Library';
    index = new Map();
    async scanFolders(folders) {
        this.index.clear();
        const results = [];
        for (const folder of folders) {
            await this.walkFolder(folder, results);
        }
        return results;
    }
    async walkFolder(dir, results) {
        let entries;
        try {
            entries = await fs.readdir(dir, { withFileTypes: true });
        }
        catch {
            return;
        }
        for (const entry of entries) {
            const fullPath = path.join(dir, entry.name);
            if (entry.isDirectory()) {
                await this.walkFolder(fullPath, results);
                continue;
            }
            const ext = path.extname(entry.name).toLowerCase();
            if (!AUDIO_EXTENSIONS.has(ext)) {
                continue;
            }
            const id = crypto.createHash('sha1').update(fullPath).digest('hex').slice(0, 16);
            let title = path.basename(entry.name, ext);
            let artistName = 'Local Artist';
            let albumTitle;
            let durationMs;
            let bitrateKbps;
            try {
                const meta = await parseFile(fullPath, { duration: true });
                if (meta.common.title)
                    title = meta.common.title;
                if (meta.common.artist)
                    artistName = meta.common.artist;
                if (meta.common.album)
                    albumTitle = meta.common.album;
                if (meta.format.duration)
                    durationMs = Math.round(meta.format.duration * 1000);
                if (meta.format.bitrate)
                    bitrateKbps = Math.round(meta.format.bitrate / 1000);
            }
            catch {
                // fallback to filename
                const dashSplit = title.split(' - ');
                if (dashSplit.length >= 2) {
                    artistName = dashSplit[0].trim();
                    title = dashSplit.slice(1).join(' - ').trim();
                }
            }
            const track = {
                title,
                artists: [{ name: artistName, roles: ['main'] }],
                album: albumTitle
                    ? {
                        title: albumTitle,
                        source: { provider: 'local', id: `album-${albumTitle}` },
                    }
                    : undefined,
                durationMs,
                source: { provider: 'local', id },
                localFile: {
                    filePath: fullPath,
                    format: ext.slice(1),
                    bitrateKbps,
                },
            };
            const item = { id, filePath: fullPath, track };
            this.index.set(id, item);
            results.push(item);
        }
    }
    getAllTracks() {
        return [...this.index.values()].map((item) => item.track);
    }
    getFilePath(id) {
        return this.index.get(id)?.filePath;
    }
    search(query) {
        const q = query.trim().toLowerCase();
        const tracks = this.getAllTracks().filter((track) => track.title.toLowerCase().includes(q) ||
            track.artists.some((a) => a.name.toLowerCase().includes(q)) ||
            (track.album?.title.toLowerCase().includes(q) ?? false));
        return {
            tracks,
            artists: [],
            albums: [],
            playlists: [],
        };
    }
    getStreamCandidate(id) {
        const entry = this.index.get(id);
        if (!entry) {
            return null;
        }
        return {
            id: `local-${id}`,
            title: `${entry.track.title} (Local file)`,
            durationMs: entry.track.durationMs,
            stream: {
                url: `/api/local/stream/${encodeURIComponent(id)}`,
                protocol: 'file',
                qualityLabel: entry.track.localFile?.format?.toUpperCase() ?? 'LOCAL',
            },
            failed: false,
            source: { provider: 'local', id },
        };
    }
}
export const localLibraryProvider = new LocalLibraryProvider();
