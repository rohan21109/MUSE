import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import { Readable } from 'node:stream';
import { createTrackFingerprint, formatArtistNames, playlistExportSchema, } from '@muse/core';
import cors from 'cors';
import express from 'express';
import { audiusProvider } from './providers/audiusProvider';
import { itunesProvider } from './providers/itunesProvider';
import { localLibraryProvider } from './providers/localLibraryProvider';
import { lrclibProvider } from './providers/lrclibProvider';
import { studioCatalogProvider } from './providers/studioCatalogProvider';
import { REMOTE_CONTROL_HTML } from './remoteHtml';
import { fileStore } from './storage/fileStore';
const PORT = Number(process.env.MUSE_PORT ?? 4175);
let remoteState = {
    status: 'idle',
    positionSec: 0,
    durationSec: 0,
    queue: [],
};
const remoteClients = new Set();
const pendingRemoteCommands = [];
function broadcastRemoteState() {
    const payload = `data: ${JSON.stringify(remoteState)}\n\n`;
    for (const res of remoteClients) {
        res.write(payload);
    }
}
function getLanAddress() {
    const nets = os.networkInterfaces();
    for (const iface of Object.values(nets)) {
        for (const details of iface ?? []) {
            if (details.family === 'IPv4' && !details.internal) {
                return details.address;
            }
        }
    }
    return '127.0.0.1';
}
const BUILTIN_CAPABILITIES = [
    {
        id: 'audius',
        name: 'Audius',
        description: 'Decentralized open music catalog with trending charts, artist bios, and full-length MP3 streams.',
        author: 'Muse',
        version: '1.0.0',
        kinds: ['metadata', 'streaming', 'dashboard', 'discovery'],
        enabled: true,
        builtIn: true,
        status: 'ready',
    },
    {
        id: 'itunes',
        name: 'iTunes Catalog',
        description: 'High-resolution metadata search for artists, albums, tracklists, and 30-second AAC audio previews.',
        author: 'Muse',
        version: '1.0.0',
        kinds: ['metadata', 'streaming'],
        enabled: true,
        builtIn: true,
        status: 'ready',
    },
    {
        id: 'lrclib',
        name: 'LRCLIB',
        description: 'Community-curated time-synced LRC and plain lyrics lookup.',
        author: 'Muse',
        version: '1.0.0',
        kinds: ['lyrics'],
        enabled: true,
        builtIn: true,
        status: 'ready',
    },
    {
        id: 'local',
        name: 'Local Library',
        description: 'Scan local directories for MP3, FLAC, WAV, M4A, and OGG files.',
        author: 'Muse',
        version: '1.0.0',
        kinds: ['metadata', 'streaming'],
        enabled: true,
        builtIn: true,
        status: 'ready',
    },
    {
        id: 'muse-studio',
        name: 'Muse Studio',
        description: 'Built-in showcase catalog with editorial playlists, artist bios, synced lyrics, and offline WebAudio synth playback.',
        author: 'Muse',
        version: '1.0.0',
        kinds: ['metadata', 'streaming', 'dashboard', 'lyrics', 'discovery'],
        enabled: true,
        builtIn: true,
        status: 'ready',
    },
];
const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));
// Health & network info
app.get('/api/health', (_req, res) => {
    const lanIp = getLanAddress();
    res.json({
        ok: true,
        app: 'Muse',
        version: '1.0.0',
        port: PORT,
        lanUrl: `http://${lanIp}:${PORT}`,
        remoteUrl: `http://${lanIp}:${PORT}/remote`,
        mcpUrl: `http://127.0.0.1:${PORT}/mcp`,
    });
});
// Stream Proxy (Range + CORS support for external audio streams)
app.get('/api/stream/proxy', async (req, res) => {
    const targetUrl = typeof req.query.url === 'string' ? req.query.url : '';
    if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
        res.status(400).send('Invalid stream url');
        return;
    }
    try {
        const headers = {
            'User-Agent': 'MusePlayer/1.0',
        };
        if (req.headers.range) {
            headers['Range'] = req.headers.range;
        }
        const upstream = await fetch(targetUrl, {
            headers,
            redirect: 'follow',
            signal: AbortSignal.timeout(15000),
        });
        if (!upstream.ok && upstream.status !== 206) {
            res.status(upstream.status).send(`Upstream error: ${upstream.status}`);
            return;
        }
        res.status(upstream.status);
        for (const key of [
            'content-type',
            'content-length',
            'content-range',
            'accept-ranges',
        ]) {
            const val = upstream.headers.get(key);
            if (val) {
                res.setHeader(key, val);
            }
        }
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Expose-Headers', 'Content-Range, Content-Length, Accept-Ranges');
        if (!upstream.body) {
            res.end();
            return;
        }
        Readable.fromWeb(upstream.body).pipe(res);
    }
    catch (error) {
        res
            .status(502)
            .send(error instanceof Error ? error.message : 'Stream proxy failure');
    }
});
// Local audio file streaming with Range support
app.get('/api/local/stream/:id', (req, res) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const filePath = localLibraryProvider.getFilePath(id);
    if (!filePath || !fs.existsSync(filePath)) {
        res.status(404).send('Local file not found');
        return;
    }
    const stat = fs.statSync(filePath);
    const range = req.headers.range;
    if (range) {
        const [startStr, endStr] = range.replace(/bytes=/, '').split('-');
        const start = parseInt(startStr, 10);
        const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
        res.status(206).set({
            'Content-Range': `bytes ${start}-${end}/${stat.size}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': String(end - start + 1),
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
    }
    res.set({
        'Content-Length': String(stat.size),
        'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(filePath).pipe(res);
});
// Providers & Plugins
app.get('/api/providers', async (_req, res) => {
    const db = await fileStore.load();
    const disabled = new Set(db.disabledProviders);
    const providers = BUILTIN_CAPABILITIES.map((p) => ({
        ...p,
        enabled: !disabled.has(p.id),
        status: disabled.has(p.id) ? 'disabled' : p.status,
    }));
    res.json({ providers, localFolders: db.localFolders });
});
app.post('/api/providers/:id/toggle', async (req, res) => {
    const { id } = req.params;
    const enabled = Boolean(req.body?.enabled);
    const db = await fileStore.update((draft) => {
        const set = new Set(draft.disabledProviders);
        if (enabled)
            set.delete(id);
        else
            set.add(id);
        draft.disabledProviders = [...set];
    });
    res.json({ ok: true, disabledProviders: db.disabledProviders });
});
app.post('/api/local/folders', async (req, res) => {
    const folders = Array.isArray(req.body?.folders)
        ? req.body.folders.filter((f) => typeof f === 'string')
        : [];
    await fileStore.update((draft) => {
        draft.localFolders = folders;
    });
    const scanned = await localLibraryProvider.scanFolders(folders);
    res.json({ ok: true, trackCount: scanned.length, tracks: localLibraryProvider.getAllTracks() });
});
app.get('/api/local/tracks', async (_req, res) => {
    const db = await fileStore.load();
    if (db.localFolders.length > 0 && localLibraryProvider.getAllTracks().length === 0) {
        await localLibraryProvider.scanFolders(db.localFolders);
    }
    res.json({ tracks: localLibraryProvider.getAllTracks() });
});
// Dashboard
app.get('/api/dashboard', async (req, res) => {
    const providerId = typeof req.query.provider === 'string' ? req.query.provider : 'audius';
    if (providerId === 'muse-studio') {
        res.json(studioCatalogProvider.getDashboard());
        return;
    }
    try {
        const data = await audiusProvider.getDashboard();
        if (data.topTracks.length === 0) {
            res.json(studioCatalogProvider.getDashboard());
            return;
        }
        res.json(data);
    }
    catch {
        res.json(studioCatalogProvider.getDashboard());
    }
});
// Search
app.get('/api/search', async (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const provider = typeof req.query.provider === 'string' ? req.query.provider : 'itunes';
    if (!query) {
        res.json({ artists: [], albums: [], tracks: [], playlists: [] });
        return;
    }
    try {
        if (provider === 'audius') {
            res.json(await audiusProvider.search(query));
            return;
        }
        if (provider === 'local') {
            res.json(localLibraryProvider.search(query));
            return;
        }
        if (provider === 'muse-studio') {
            res.json(studioCatalogProvider.search(query));
            return;
        }
        // Default iTunes + merge local & studio matches
        const itunes = await itunesProvider.search(query);
        res.json(itunes);
    }
    catch {
        res.json(studioCatalogProvider.search(query));
    }
});
// Artist & Album detail
app.get('/api/artist/:provider/:id', async (req, res) => {
    const { provider, id } = req.params;
    try {
        if (provider === 'audius') {
            res.json(await audiusProvider.getArtist(id));
            return;
        }
        if (provider === 'itunes') {
            res.json(await itunesProvider.getArtist(id));
            return;
        }
        const studio = studioCatalogProvider.getArtist(id);
        if (!studio) {
            res.status(404).json({ error: 'Artist not found' });
            return;
        }
        res.json(studio);
    }
    catch (error) {
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Failed to load artist',
        });
    }
});
app.get('/api/album/:provider/:id', async (req, res) => {
    const { provider, id } = req.params;
    try {
        if (provider === 'audius') {
            res.json(await audiusProvider.getAlbum(id));
            return;
        }
        if (provider === 'itunes') {
            res.json(await itunesProvider.getAlbum(id));
            return;
        }
        const studio = studioCatalogProvider.getAlbum(id);
        if (studio) {
            res.json(studio);
            return;
        }
        // Also support opening studio playlists via album route
        const plTracks = studioCatalogProvider.getPlaylistTracks(id);
        res.json({
            title: 'Featured Collection',
            artists: [{ name: 'Muse Studio', roles: [] }],
            tracks: plTracks,
            source: { provider: 'muse-studio', id },
        });
    }
    catch (error) {
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Failed to load album',
        });
    }
});
// Stream resolution
app.post('/api/streams/resolve', async (req, res) => {
    const track = req.body?.track;
    const preferredProvider = typeof req.body?.streamingProvider === 'string'
        ? req.body.streamingProvider
        : 'audius';
    if (!track) {
        res.status(400).json({ error: 'Missing track payload' });
        return;
    }
    const artistName = formatArtistNames(track.artists);
    const query = `${artistName} ${track.title}`;
    const candidates = [];
    if (track.source.provider === 'local') {
        const localCandidate = localLibraryProvider.getStreamCandidate(track.source.id);
        if (localCandidate)
            candidates.push(localCandidate);
    }
    try {
        if (preferredProvider === 'audius' || track.source.provider === 'audius') {
            const audiusCands = await audiusProvider.findStreamCandidates(query, track.source.provider === 'audius' ? track.source.id : undefined);
            candidates.push(...audiusCands);
        }
    }
    catch {
        // fall through
    }
    try {
        const itunesCands = await itunesProvider.findPreviewCandidates(query);
        candidates.push(...itunesCands);
    }
    catch {
        // fall through
    }
    // Always include a reliable WebAudio synth fallback candidate at the end
    candidates.push(studioCatalogProvider.getSynthCandidate(track.title, track.durationMs));
    // Check if user verified a candidate for this track
    const db = await fileStore.load();
    const fp = createTrackFingerprint(track);
    const verified = db.verifications[fp];
    if (verified) {
        const idx = candidates.findIndex((c) => c.id === verified.candidateId);
        if (idx > 0) {
            const [match] = candidates.splice(idx, 1);
            candidates.unshift(match);
        }
    }
    res.json({
        candidates,
        verificationStatus: verified?.status ?? 'unverified',
        verifiedCandidateId: verified?.candidateId ?? null,
    });
});
// Discovery Radio
app.post('/api/discovery/recommend', async (req, res) => {
    const track = req.body?.track;
    const title = track?.title ?? '';
    const artist = track ? formatArtistNames(track.artists) : '';
    try {
        const recs = await audiusProvider.discoverSimilar(title, artist);
        if (recs.length > 0) {
            res.json({ tracks: recs });
            return;
        }
    }
    catch {
        // fallback
    }
    res.json({ tracks: studioCatalogProvider.getDashboard().topTracks });
});
// Lyrics
app.get('/api/lyrics', async (req, res) => {
    const title = typeof req.query.title === 'string' ? req.query.title : '';
    const artist = typeof req.query.artist === 'string' ? req.query.artist : '';
    const album = typeof req.query.album === 'string' ? req.query.album : undefined;
    const durationSec = req.query.durationSec ? Number(req.query.durationSec) : undefined;
    if (!title) {
        res.json({ documents: [] });
        return;
    }
    const documents = [];
    const lrclibDoc = await lrclibProvider.getLyrics({
        title,
        artist,
        album,
        durationSec,
    });
    if (lrclibDoc) {
        documents.push(lrclibDoc);
    }
    documents.push(studioCatalogProvider.getLyrics(title));
    res.json({ documents });
});
// Playlists & Folders CRUD
app.get('/api/playlists', async (_req, res) => {
    const db = await fileStore.load();
    res.json({ playlists: db.playlists, folders: db.folders });
});
app.post('/api/playlists', async (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    if (!name) {
        res.status(400).json({ error: 'Playlist name required' });
        return;
    }
    const now = new Date().toISOString();
    const playlist = {
        id: crypto.randomUUID(),
        name,
        description: req.body?.description ? String(req.body.description) : undefined,
        parentId: req.body?.parentId ? String(req.body.parentId) : undefined,
        createdAtIso: now,
        lastModifiedIso: now,
        isReadOnly: false,
        items: Array.isArray(req.body?.tracks)
            ? req.body.tracks.map((track) => ({
                id: crypto.randomUUID(),
                track,
                addedAtIso: now,
            }))
            : [],
    };
    await fileStore.update((draft) => {
        draft.playlists.unshift(playlist);
    });
    res.json({ playlist });
});
app.patch('/api/playlists/:id', async (req, res) => {
    const { id } = req.params;
    let updated;
    await fileStore.update((draft) => {
        const target = draft.playlists.find((p) => p.id === id);
        if (!target)
            return;
        if (typeof req.body?.name === 'string')
            target.name = req.body.name;
        if (typeof req.body?.description === 'string')
            target.description = req.body.description;
        if ('parentId' in (req.body ?? {}))
            target.parentId = req.body.parentId ?? undefined;
        if (Array.isArray(req.body?.items))
            target.items = req.body.items;
        target.lastModifiedIso = new Date().toISOString();
        updated = target;
    });
    if (!updated) {
        res.status(404).json({ error: 'Playlist not found' });
        return;
    }
    res.json({ playlist: updated });
});
app.post('/api/playlists/:id/tracks', async (req, res) => {
    const { id } = req.params;
    const tracks = (Array.isArray(req.body?.tracks) ? req.body.tracks : [req.body?.track]).filter(Boolean);
    const now = new Date().toISOString();
    let updated;
    await fileStore.update((draft) => {
        const target = draft.playlists.find((p) => p.id === id);
        if (!target)
            return;
        for (const track of tracks) {
            target.items.push({ id: crypto.randomUUID(), track, addedAtIso: now });
        }
        target.lastModifiedIso = now;
        updated = target;
    });
    if (!updated) {
        res.status(404).json({ error: 'Playlist not found' });
        return;
    }
    res.json({ playlist: updated });
});
app.delete('/api/playlists/:id', async (req, res) => {
    const { id } = req.params;
    await fileStore.update((draft) => {
        draft.playlists = draft.playlists.filter((p) => p.id !== id);
    });
    res.json({ ok: true });
});
app.post('/api/playlists/import', async (req, res) => {
    const parsed = playlistExportSchema.safeParse(req.body);
    const incoming = parsed.success
        ? parsed.data.playlists
        : Array.isArray(req.body?.playlists)
            ? req.body.playlists
            : req.body?.name
                ? [req.body]
                : [];
    if (incoming.length === 0) {
        res.status(400).json({ error: 'No valid playlists found' });
        return;
    }
    const now = new Date().toISOString();
    const created = incoming.map((p) => ({
        ...p,
        id: crypto.randomUUID(),
        createdAtIso: p.createdAtIso || now,
        lastModifiedIso: now,
        isReadOnly: false,
        items: (p.items ?? []).map((item) => ({
            ...item,
            id: item.id || crypto.randomUUID(),
            addedAtIso: item.addedAtIso || now,
        })),
    }));
    await fileStore.update((draft) => {
        draft.playlists.unshift(...created);
    });
    res.json({ imported: created });
});
app.post('/api/folders', async (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    if (!name) {
        res.status(400).json({ error: 'Folder name required' });
        return;
    }
    const folder = { id: crypto.randomUUID(), name, createdAtIso: new Date().toISOString() };
    await fileStore.update((draft) => {
        draft.folders.push(folder);
    });
    res.json({ folder });
});
app.delete('/api/folders/:id', async (req, res) => {
    const { id } = req.params;
    await fileStore.update((draft) => {
        draft.folders = draft.folders.filter((f) => f.id !== id);
        draft.playlists = draft.playlists.map((p) => p.parentId === id ? { ...p, parentId: undefined } : p);
    });
    res.json({ ok: true });
});
// Favorites
app.get('/api/favorites', async (_req, res) => {
    const db = await fileStore.load();
    res.json(db.favorites);
});
app.post('/api/favorites/tracks/toggle', async (req, res) => {
    const track = req.body?.track;
    if (!track) {
        res.status(400).json({ error: 'Missing track' });
        return;
    }
    const fp = createTrackFingerprint(track);
    const db = await fileStore.update((draft) => {
        const exists = draft.favorites.tracks.some((t) => createTrackFingerprint(t) === fp);
        if (exists) {
            draft.favorites.tracks = draft.favorites.tracks.filter((t) => createTrackFingerprint(t) !== fp);
        }
        else {
            draft.favorites.tracks.unshift(track);
        }
    });
    res.json(db.favorites);
});
app.post('/api/favorites/albums/toggle', async (req, res) => {
    const album = req.body?.album;
    if (!album?.source?.id) {
        res.status(400).json({ error: 'Missing album' });
        return;
    }
    const db = await fileStore.update((draft) => {
        const exists = draft.favorites.albums.some((a) => a.source.provider === album.source.provider && a.source.id === album.source.id);
        if (exists) {
            draft.favorites.albums = draft.favorites.albums.filter((a) => !(a.source.provider === album.source.provider && a.source.id === album.source.id));
        }
        else {
            draft.favorites.albums.unshift(album);
        }
    });
    res.json(db.favorites);
});
app.post('/api/favorites/artists/toggle', async (req, res) => {
    const artist = req.body?.artist;
    if (!artist?.source?.id) {
        res.status(400).json({ error: 'Missing artist' });
        return;
    }
    const db = await fileStore.update((draft) => {
        const exists = draft.favorites.artists.some((a) => a.source.provider === artist.source.provider && a.source.id === artist.source.id);
        if (exists) {
            draft.favorites.artists = draft.favorites.artists.filter((a) => !(a.source.provider === artist.source.provider && a.source.id === artist.source.id));
        }
        else {
            draft.favorites.artists.unshift(artist);
        }
    });
    res.json(db.favorites);
});
// History & Stats
app.get('/api/history', async (req, res) => {
    const page = Math.max(1, Number(req.query.page ?? 1));
    const pageSize = Math.min(100, Math.max(10, Number(req.query.pageSize ?? 30)));
    const db = await fileStore.load();
    const total = db.history.length;
    const start = (page - 1) * pageSize;
    res.json({
        entries: db.history.slice(start, start + pageSize),
        total,
        page,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
});
app.post('/api/history', async (req, res) => {
    const track = req.body?.track;
    if (!track) {
        res.status(400).json({ error: 'Missing track' });
        return;
    }
    const entry = {
        id: crypto.randomUUID(),
        track,
        playedAtIso: new Date().toISOString(),
        durationPlayedMs: Number(req.body?.durationPlayedMs ?? track.durationMs ?? 180_000),
    };
    await fileStore.update((draft) => {
        draft.history.unshift(entry);
        if (draft.history.length > 5000) {
            draft.history = draft.history.slice(0, 5000);
        }
    });
    res.json({ entry });
});
app.delete('/api/history', async (_req, res) => {
    await fileStore.update((draft) => {
        draft.history = [];
    });
    res.json({ ok: true });
});
app.get('/api/history/stats', async (req, res) => {
    const rangeParam = String(req.query.range ?? '30d');
    const range = rangeParam === '7d' ||
        rangeParam === '30d' ||
        rangeParam === '90d' ||
        rangeParam === '12m' ||
        rangeParam === 'all'
        ? rangeParam
        : '30d';
    const db = await fileStore.load();
    res.json(fileStore.computeHistoryStats(db.history, range));
});
// Stream Verification
app.post('/api/verifications', async (req, res) => {
    const track = req.body?.track;
    const candidateId = req.body?.candidateId;
    const action = req.body?.action;
    if (!track) {
        res.status(400).json({ error: 'Missing track' });
        return;
    }
    const fp = createTrackFingerprint(track);
    await fileStore.update((draft) => {
        if (action === 'unverify' || !candidateId) {
            delete draft.verifications[fp];
        }
        else {
            draft.verifications[fp] = {
                candidateId,
                status: 'verifiedByUser',
                updatedAtIso: new Date().toISOString(),
            };
        }
    });
    res.json({
        ok: true,
        status: action === 'unverify' ? 'unverified' : 'verifiedByUser',
    });
});
// Muse Jam Remote Control
app.get('/remote', (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(REMOTE_CONTROL_HTML);
});
app.get('/api/remote/state', (_req, res) => {
    res.json(remoteState);
});
app.post('/api/remote/state', (req, res) => {
    remoteState = { ...remoteState, ...(req.body ?? {}) };
    broadcastRemoteState();
    res.json({ ok: true });
});
app.get('/api/remote/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.write(`data: ${JSON.stringify(remoteState)}\n\n`);
    remoteClients.add(res);
    req.on('close', () => {
        remoteClients.delete(res);
    });
});
app.post('/api/remote/command', (req, res) => {
    const action = String(req.body?.action ?? '');
    if (!action) {
        res.status(400).json({ error: 'Action required' });
        return;
    }
    pendingRemoteCommands.push({ action, payload: req.body?.payload });
    res.json({ ok: true });
});
app.get('/api/remote/commands/poll', (_req, res) => {
    const drained = pendingRemoteCommands.splice(0, pendingRemoteCommands.length);
    res.json({ commands: drained });
});
// MCP HTTP JSON-RPC 2.0 endpoint
app.post('/mcp', async (req, res) => {
    const { id = null, method, params } = req.body ?? {};
    if (method === 'initialize') {
        res.json({
            jsonrpc: '2.0',
            id,
            result: {
                protocolVersion: '2024-11-05',
                capabilities: { tools: {} },
                serverInfo: { name: 'muse-player-mcp', version: '1.0.0' },
            },
        });
        return;
    }
    if (method === 'tools/list') {
        res.json({
            jsonrpc: '2.0',
            id,
            result: {
                tools: [
                    {
                        name: 'get_now_playing',
                        description: 'Get the currently playing track and queue in Muse',
                        inputSchema: { type: 'object', properties: {} },
                    },
                    {
                        name: 'playback_control',
                        description: 'Control playback: toggle, play, pause, next, previous',
                        inputSchema: {
                            type: 'object',
                            properties: {
                                action: { type: 'string', enum: ['toggle', 'play', 'pause', 'next', 'previous'] },
                            },
                            required: ['action'],
                        },
                    },
                    {
                        name: 'search_music',
                        description: 'Search tracks, albums, and artists in Muse',
                        inputSchema: {
                            type: 'object',
                            properties: { query: { type: 'string' } },
                            required: ['query'],
                        },
                    },
                    {
                        name: 'list_playlists',
                        description: 'List saved user playlists in Muse',
                        inputSchema: { type: 'object', properties: {} },
                    },
                ],
            },
        });
        return;
    }
    if (method === 'tools/call') {
        const toolName = params?.name;
        const args = params?.arguments ?? {};
        if (toolName === 'get_now_playing') {
            res.json({
                jsonrpc: '2.0',
                id,
                result: { content: [{ type: 'text', text: JSON.stringify(remoteState, null, 2) }] },
            });
            return;
        }
        if (toolName === 'playback_control') {
            pendingRemoteCommands.push({ action: String(args.action || 'toggle') });
            res.json({
                jsonrpc: '2.0',
                id,
                result: { content: [{ type: 'text', text: `Dispatched ${args.action}` }] },
            });
            return;
        }
        if (toolName === 'search_music') {
            const results = await itunesProvider.search(String(args.query ?? '')).catch(() => studioCatalogProvider.search(String(args.query ?? '')));
            res.json({
                jsonrpc: '2.0',
                id,
                result: { content: [{ type: 'text', text: JSON.stringify(results, null, 2) }] },
            });
            return;
        }
        if (toolName === 'list_playlists') {
            const db = await fileStore.load();
            res.json({
                jsonrpc: '2.0',
                id,
                result: { content: [{ type: 'text', text: JSON.stringify(db.playlists, null, 2) }] },
            });
            return;
        }
    }
    res.status(400).json({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Unsupported method: ${String(method)}` },
    });
});
app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Muse Server] Listening on http://127.0.0.1:${PORT}`);
});
