const ITUNES_BASE = 'https://itunes.apple.com';
function upscaleArt(url, size = 600) {
    if (!url)
        return undefined;
    return url.replace(/\d+x\d+bb/, `${size}x${size}bb`);
}
function makeArtwork(url) {
    if (!url)
        return undefined;
    return {
        items: [
            { url, width: 100, height: 100, purpose: 'thumbnail' },
            { url: upscaleArt(url, 400), width: 400, height: 400, purpose: 'cover' },
            { url: upscaleArt(url, 800), width: 800, height: 800, purpose: 'background' },
        ],
    };
}
function mapTrack(item) {
    return {
        title: item.trackName || 'Untitled',
        artists: [
            {
                name: item.artistName || 'Unknown Artist',
                roles: ['main'],
                source: item.artistId
                    ? { provider: 'itunes', id: String(item.artistId) }
                    : undefined,
            },
        ],
        album: item.collectionId
            ? {
                title: item.collectionName || 'Unknown Album',
                artwork: makeArtwork(item.artworkUrl100),
                source: { provider: 'itunes', id: String(item.collectionId) },
            }
            : undefined,
        durationMs: item.trackTimeMillis,
        trackNumber: item.trackNumber,
        artwork: makeArtwork(item.artworkUrl100),
        tags: item.primaryGenreName ? [item.primaryGenreName] : undefined,
        source: { provider: 'itunes', id: String(item.trackId ?? item.collectionId ?? Math.random()) },
    };
}
async function fetchItunes(pathAndQuery) {
    const response = await fetch(`${ITUNES_BASE}${pathAndQuery}`, {
        signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) {
        throw new Error(`iTunes HTTP ${response.status}`);
    }
    const data = (await response.json());
    return data.results ?? [];
}
export const itunesProvider = {
    id: 'itunes',
    name: 'iTunes Catalog',
    async search(query) {
        const encoded = encodeURIComponent(query);
        const [tracksRaw, albumsRaw, artistsRaw] = await Promise.all([
            fetchItunes(`/search?term=${encoded}&media=music&entity=song&limit=25`).catch(() => []),
            fetchItunes(`/search?term=${encoded}&media=music&entity=album&limit=20`).catch(() => []),
            fetchItunes(`/search?term=${encoded}&media=music&entity=musicArtist&limit=15`).catch(() => []),
        ]);
        const tracks = tracksRaw.filter((i) => i.trackName).map(mapTrack);
        const albums = albumsRaw
            .filter((i) => i.collectionId && i.collectionName)
            .map((i) => ({
            title: i.collectionName,
            artists: i.artistName
                ? [
                    {
                        name: i.artistName,
                        source: { provider: 'itunes', id: String(i.artistId ?? 0) },
                    },
                ]
                : undefined,
            artwork: makeArtwork(i.artworkUrl100),
            source: { provider: 'itunes', id: String(i.collectionId) },
        }));
        // Derive artist artwork from matching albums/tracks if artist result lacks image
        const artByArtist = new Map();
        for (const item of [...albumsRaw, ...tracksRaw]) {
            if (item.artistName && item.artworkUrl100 && !artByArtist.has(item.artistName)) {
                artByArtist.set(item.artistName, item.artworkUrl100);
            }
        }
        const artists = artistsRaw
            .filter((i) => i.artistId && i.artistName)
            .map((i) => ({
            name: i.artistName,
            disambiguation: i.primaryGenreName,
            artwork: makeArtwork(artByArtist.get(i.artistName)),
            source: { provider: 'itunes', id: String(i.artistId) },
        }));
        return {
            tracks,
            albums,
            artists,
            playlists: [],
        };
    },
    async getAlbum(albumId) {
        const items = await fetchItunes(`/lookup?id=${encodeURIComponent(albumId)}&entity=song`);
        const collection = items.find((i) => i.wrapperType === 'collection');
        const tracks = items.filter((i) => i.wrapperType === 'track').map(mapTrack);
        if (!collection) {
            throw new Error('Album not found');
        }
        return {
            title: collection.collectionName || 'Unknown Album',
            artists: [
                {
                    name: collection.artistName || 'Unknown Artist',
                    roles: ['main'],
                    source: collection.artistId
                        ? { provider: 'itunes', id: String(collection.artistId) }
                        : undefined,
                },
            ],
            tracks,
            releaseDate: collection.releaseDate
                ? { precision: 'day', dateIso: collection.releaseDate }
                : undefined,
            genres: collection.primaryGenreName ? [collection.primaryGenreName] : undefined,
            artwork: makeArtwork(collection.artworkUrl100),
            source: { provider: 'itunes', id: albumId },
        };
    },
    async getArtist(artistId) {
        const [albumsRes, songsRes] = await Promise.all([
            fetchItunes(`/lookup?id=${encodeURIComponent(artistId)}&entity=album&limit=15`),
            fetchItunes(`/lookup?id=${encodeURIComponent(artistId)}&entity=song&limit=15`),
        ]);
        const artistRecord = albumsRes.find((i) => i.wrapperType === 'artist') ??
            songsRes.find((i) => i.wrapperType === 'artist');
        const albumsRaw = albumsRes.filter((i) => i.wrapperType === 'collection');
        const songsRaw = songsRes.filter((i) => i.wrapperType === 'track');
        const name = artistRecord?.artistName || albumsRaw[0]?.artistName || 'Artist';
        const genre = artistRecord?.primaryGenreName || albumsRaw[0]?.primaryGenreName;
        const heroArt = albumsRaw[0]?.artworkUrl100 ?? songsRaw[0]?.artworkUrl100;
        return {
            name,
            bio: genre
                ? `${name} is a ${genre} artist cataloged via iTunes metadata. Explore popular tracks and discography below.`
                : `${name} discography and popular tracks.`,
            tags: genre ? [genre] : [],
            artwork: makeArtwork(heroArt),
            popularTracks: songsRaw.map(mapTrack),
            albums: albumsRaw.map((a) => ({
                title: a.collectionName || 'Untitled',
                artists: [{ name, source: { provider: 'itunes', id: artistId } }],
                artwork: makeArtwork(a.artworkUrl100),
                source: { provider: 'itunes', id: String(a.collectionId) },
            })),
            playlists: [],
            similarArtists: [],
            source: { provider: 'itunes', id: artistId },
        };
    },
    async findPreviewCandidates(query) {
        const items = await fetchItunes(`/search?term=${encodeURIComponent(query)}&media=music&entity=song&limit=4`).catch(() => []);
        return items
            .filter((item) => item.previewUrl)
            .map((item) => ({
            id: `itunes-preview-${item.trackId}`,
            title: `${item.artistName} - ${item.trackName} (30s Preview)`,
            durationMs: 30_000,
            thumbnail: item.artworkUrl100,
            stream: {
                url: `/api/stream/proxy?url=${encodeURIComponent(item.previewUrl)}`,
                protocol: 'https',
                mimeType: 'audio/mp4',
                codec: 'aac',
                qualityLabel: '256 kbps AAC Preview (iTunes)',
            },
            failed: false,
            source: { provider: 'itunes', id: String(item.trackId) },
        }));
    },
};
