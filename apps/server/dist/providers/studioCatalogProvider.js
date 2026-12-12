import { parseLrcLyrics, } from '@muse/core';
const art = (seed, size = 400) => ({
    items: [
        {
            url: `https://picsum.photos/seed/${seed}/${size}/${size}`,
            width: size,
            height: size,
            purpose: 'cover',
        },
    ],
});
const ARTISTS = [
    {
        name: 'Neon Cascade',
        tags: ['synthwave', 'electronic', 'ambient'],
        bio: 'Neon Cascade blends analog arpeggiators with nocturnal cityscapes, crafting shimmering synth-driven instrumentals built for late-night focus.',
        location: 'Berlin, Germany',
        followersCount: 84200,
        artwork: art('neoncascade', 500),
        source: { provider: 'muse-studio', id: 'artist-neon-cascade' },
    },
    {
        name: 'Moth & Signal',
        tags: ['indie', 'dream-pop', 'nordic'],
        bio: 'Coastal duo Moth & Signal weave sparse guitar textures and tape-saturated drums into atmospheric, slow-burning songs.',
        location: 'Reykjavik, Iceland',
        followersCount: 61500,
        artwork: art('mothsignal', 500),
        source: { provider: 'muse-studio', id: 'artist-moth-signal' },
    },
    {
        name: 'Yuki Tanaka',
        tags: ['neo-classical', 'piano', 'minimal'],
        bio: 'Tokyo-based composer and pianist Yuki Tanaka writes intimate chamber vignettes rooted in acoustic resonance and gentle minimalism.',
        location: 'Tokyo, Japan',
        followersCount: 112400,
        artwork: art('yukitanaka', 500),
        source: { provider: 'muse-studio', id: 'artist-yuki-tanaka' },
    },
    {
        name: 'The Velvet Circuit',
        tags: ['post-punk', 'synth', 'manchester'],
        bio: 'The Velvet Circuit formed in Manchester in 2017 from the ashes of two failed shoegaze bands. Their synth-driven take on post-punk has earned them a loyal live following. "Circuit Breaker" captures the energy of their notoriously chaotic shows.',
        location: 'Manchester, UK',
        followersCount: 95100,
        onTour: true,
        artwork: art('velvetcircuit', 500),
        source: { provider: 'muse-studio', id: 'artist-velvet-circuit' },
    },
    {
        name: 'Idris Kane',
        tags: ['soul', 'lo-fi', 'folk'],
        bio: 'Idris Kane pairs warm acoustic guitar fingerpicking with analog tape hiss and late-night radio storytelling.',
        location: 'Toronto, Canada',
        followersCount: 73400,
        artwork: art('idriskane', 500),
        source: { provider: 'muse-studio', id: 'artist-idris-kane' },
    },
];
const ALBUMS = [
    {
        title: 'Circuit Breaker',
        artists: [{ name: 'The Velvet Circuit', roles: ['main'], source: ARTISTS[3].source }],
        releaseDate: { precision: 'year', dateIso: '2020-01-01' },
        genres: ['post-punk', 'synth-pop'],
        artwork: art('circuitbreaker', 500),
        source: { provider: 'muse-studio', id: 'album-circuit-breaker' },
        tracks: [
            {
                title: 'Voltage Drop',
                artists: [{ name: 'The Velvet Circuit', roles: ['main'], source: ARTISTS[3].source }],
                durationMs: 208_000,
                artwork: art('circuitbreaker', 300),
                source: { provider: 'muse-studio', id: 'track-voltage-drop' },
            },
            {
                title: 'Overload',
                artists: [{ name: 'The Velvet Circuit', roles: ['main'], source: ARTISTS[3].source }],
                durationMs: 186_000,
                artwork: art('circuitbreaker', 300),
                source: { provider: 'muse-studio', id: 'track-overload' },
            },
            {
                title: 'Dead Channel',
                artists: [{ name: 'The Velvet Circuit', roles: ['main'], source: ARTISTS[3].source }],
                durationMs: 243_000,
                artwork: art('circuitbreaker', 300),
                source: { provider: 'muse-studio', id: 'track-dead-channel' },
            },
            {
                title: 'Feedback Loop',
                artists: [{ name: 'The Velvet Circuit', roles: ['main'], source: ARTISTS[3].source }],
                durationMs: 197_000,
                artwork: art('circuitbreaker', 300),
                source: { provider: 'muse-studio', id: 'track-feedback-loop' },
            },
            {
                title: 'Neon Surgery',
                artists: [{ name: 'The Velvet Circuit', roles: ['main'], source: ARTISTS[3].source }],
                durationMs: 321_000,
                artwork: art('circuitbreaker', 300),
                source: { provider: 'muse-studio', id: 'track-neon-surgery' },
            },
            {
                title: 'Short Circuit',
                artists: [{ name: 'The Velvet Circuit', roles: ['main'], source: ARTISTS[3].source }],
                durationMs: 174_000,
                artwork: art('circuitbreaker', 300),
                source: { provider: 'muse-studio', id: 'track-short-circuit' },
            },
        ],
    },
    {
        title: 'Phosphor Horizon',
        artists: [{ name: 'Neon Cascade', roles: ['main'], source: ARTISTS[0].source }],
        releaseDate: { precision: 'year', dateIso: '2024-01-01' },
        genres: ['synthwave', 'ambient'],
        artwork: art('phosphor', 500),
        source: { provider: 'muse-studio', id: 'album-phosphor-horizon' },
        tracks: [
            {
                title: 'Phosphor Gate',
                artists: [{ name: 'Neon Cascade', roles: ['main'], source: ARTISTS[0].source }],
                durationMs: 247_000,
                artwork: art('phosphor', 300),
                source: { provider: 'muse-studio', id: 'track-phosphor-gate' },
            },
            {
                title: 'Dissolve the Grid',
                artists: [{ name: 'Neon Cascade', roles: ['main'], source: ARTISTS[0].source }],
                durationMs: 312_000,
                artwork: art('phosphor', 300),
                source: { provider: 'muse-studio', id: 'track-dissolve-grid' },
            },
        ],
    },
    {
        title: 'Midnight Frequencies',
        artists: [{ name: 'Idris Kane', roles: ['main'], source: ARTISTS[4].source }],
        releaseDate: { precision: 'year', dateIso: '2023-01-01' },
        genres: ['lo-fi', 'folk'],
        artwork: art('midnightfm', 500),
        source: { provider: 'muse-studio', id: 'album-midnight-fm' },
        tracks: [
            {
                title: 'Midnight FM',
                artists: [{ name: 'Idris Kane', roles: ['main'], source: ARTISTS[4].source }],
                durationMs: 295_000,
                artwork: art('midnightfm', 300),
                source: { provider: 'muse-studio', id: 'track-midnight-fm' },
            },
        ],
    },
];
const EXTRA_TRACKS = [
    {
        title: 'Wing Beat',
        artists: [{ name: 'Moth & Signal', roles: ['main'], source: ARTISTS[1].source }],
        durationMs: 198_000,
        artwork: art('wingbeat', 300),
        source: { provider: 'muse-studio', id: 'track-wing-beat' },
    },
    {
        title: 'Antenna',
        artists: [{ name: 'Moth & Signal', roles: ['main'], source: ARTISTS[1].source }],
        durationMs: 274_000,
        artwork: art('wingbeat', 300),
        source: { provider: 'muse-studio', id: 'track-antenna' },
    },
    {
        title: 'Paper Lanterns',
        artists: [{ name: 'Yuki Tanaka', roles: ['main'], source: ARTISTS[2].source }],
        durationMs: 223_000,
        artwork: art('paperlanterns', 300),
        source: { provider: 'muse-studio', id: 'track-paper-lanterns' },
    },
    {
        title: 'Kintsugi',
        artists: [{ name: 'Yuki Tanaka', roles: ['main'], source: ARTISTS[2].source }],
        durationMs: 341_000,
        artwork: art('paperlanterns', 300),
        source: { provider: 'muse-studio', id: 'track-kintsugi' },
    },
];
const ALL_TRACKS = [
    ...ALBUMS.flatMap((album) => (album.tracks ?? []).map((track) => ({
        ...track,
        album: {
            title: album.title,
            artwork: album.artwork,
            source: album.source,
        },
    }))),
    ...EXTRA_TRACKS,
];
const PLAYLISTS = [
    { id: 'pl-late-night', name: 'Late Night Coding', artwork: art('coffee', 400), source: { provider: 'muse-studio', id: 'pl-late-night' } },
    { id: 'pl-morning', name: 'Morning Commute', artwork: art('morning', 400), source: { provider: 'muse-studio', id: 'pl-morning' } },
    { id: 'pl-deep-focus', name: 'Deep Focus', artwork: art('deepfocus', 400), source: { provider: 'muse-studio', id: 'pl-deep-focus' } },
    { id: 'pl-weekend', name: 'Weekend Drift', artwork: art('weekend', 400), source: { provider: 'muse-studio', id: 'pl-weekend' } },
    { id: 'pl-golden', name: 'Golden Hour', artwork: art('goldenhour', 400), source: { provider: 'muse-studio', id: 'pl-golden' } },
];
const SAMPLE_SYNCED_LRC = `[00:04.00]And every one of them pretends you're near
[00:10.00]Midnight FM, keep talking to me
[00:16.00]Say the call letters slow
[00:22.00]Somewhere between the towers and the sea
[00:28.00]There's a signal only sleepless people know
[00:35.00]Midnight FM, don't fade out yet
[00:42.00]Stay on until the morning shows
[00:48.00]The taxi drivers keep you on the dash
[00:54.00]The night nurses hum you down the hall
[01:01.00]You dedicate a record to the rain
[01:08.00]You say good night to someone by their name`;
export const studioCatalogProvider = {
    id: 'muse-studio',
    name: 'Muse Studio',
    getDashboard() {
        return {
            providerId: 'muse-studio',
            providerName: 'Muse Studio',
            editorialPlaylists: PLAYLISTS,
            topArtists: ARTISTS.map((a) => ({
                name: a.name,
                artwork: a.artwork,
                source: a.source,
            })),
            topAlbums: ALBUMS.map((album) => ({
                title: album.title,
                artists: album.artists.map((a) => ({
                    name: a.name,
                    source: a.source ?? { provider: 'muse-studio', id: 'unknown' },
                })),
                artwork: album.artwork,
                source: album.source,
            })),
            newReleases: ALBUMS.slice()
                .reverse()
                .map((album) => ({
                title: album.title,
                artists: album.artists.map((a) => ({
                    name: a.name,
                    source: a.source ?? { provider: 'muse-studio', id: 'unknown' },
                })),
                artwork: album.artwork,
                source: album.source,
            })),
            topTracks: ALL_TRACKS,
        };
    },
    search(query) {
        const q = query.trim().toLowerCase();
        return {
            tracks: ALL_TRACKS.filter((t) => t.title.toLowerCase().includes(q) ||
                t.artists.some((a) => a.name.toLowerCase().includes(q))),
            artists: ARTISTS.filter((a) => a.name.toLowerCase().includes(q) ||
                (a.tags?.some((tag) => tag.toLowerCase().includes(q)) ?? false)).map((a) => ({
                name: a.name,
                artwork: a.artwork,
                source: a.source,
            })),
            albums: ALBUMS.filter((al) => al.title.toLowerCase().includes(q)).map((al) => ({
                title: al.title,
                artwork: al.artwork,
                source: al.source,
            })),
            playlists: PLAYLISTS.filter((p) => p.name.toLowerCase().includes(q)),
        };
    },
    getArtist(artistId) {
        const found = ARTISTS.find((a) => a.source.id === artistId);
        if (!found)
            return null;
        const popularTracks = ALL_TRACKS.filter((t) => t.artists.some((a) => a.name === found.name));
        const albums = ALBUMS.filter((al) => al.artists.some((a) => a.name === found.name)).map((al) => ({
            title: al.title,
            artwork: al.artwork,
            source: al.source,
        }));
        const similarArtists = ARTISTS.filter((a) => a.source.id !== artistId)
            .slice(0, 3)
            .map((a) => ({ name: a.name, artwork: a.artwork, source: a.source }));
        return {
            ...found,
            popularTracks: popularTracks.length > 0 ? popularTracks : ALL_TRACKS.slice(0, 5),
            albums,
            playlists: PLAYLISTS.slice(0, 2),
            similarArtists,
        };
    },
    getAlbum(albumId) {
        return ALBUMS.find((al) => al.source.id === albumId) ?? null;
    },
    getPlaylistTracks(playlistId) {
        if (playlistId === 'pl-late-night')
            return ALL_TRACKS.slice(0, 6);
        if (playlistId === 'pl-deep-focus')
            return ALL_TRACKS.slice(2, 8);
        return ALL_TRACKS;
    },
    getLyrics(title) {
        return parseLrcLyrics(SAMPLE_SYNCED_LRC.replace(/Midnight FM/g, title), {
            id: `studio-${title}`,
            providerId: 'muse-studio',
            providerName: 'Stanza',
        });
    },
    getSynthCandidate(title, durationMs = 240_000) {
        return {
            id: `synth-${title.toLowerCase().replace(/\s+/g, '-')}`,
            title: `${title} (Muse Synth Fallback)`,
            durationMs,
            stream: {
                url: `synth://ambient/${encodeURIComponent(title)}`,
                protocol: 'synth',
                qualityLabel: 'WebAudio Synth Pad',
            },
            failed: false,
            source: { provider: 'muse-studio', id: 'synth' },
        };
    },
};
