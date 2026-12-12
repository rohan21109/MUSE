import type {
  Album,
  ArtistProfile,
  ArtistRef,
  DashboardData,
  PlaylistRef,
  SearchResults,
  StreamCandidate,
  Track,
} from '@muse/core';

const AUDIUS_BASE = 'https://api.audius.co/v1';
const APP_NAME = 'MusePlayer';

type AudiusArtwork = {
  '150x150'?: string;
  '480x480'?: string;
  '1000x1000'?: string;
};

type AudiusUser = {
  id: string;
  name: string;
  handle: string;
  bio?: string;
  location?: string;
  follower_count?: number;
  profile_picture?: AudiusArtwork;
};

type AudiusTrack = {
  id: string;
  title: string;
  duration?: number;
  genre?: string;
  mood?: string;
  artwork?: AudiusArtwork;
  user: AudiusUser;
};

type AudiusPlaylist = {
  id: string;
  playlist_name: string;
  description?: string;
  is_album?: boolean;
  artwork?: AudiusArtwork;
  user: AudiusUser;
  tracks?: AudiusTrack[];
  total_play_count?: number;
};

function toArtworkSet(art?: AudiusArtwork) {
  if (!art) return undefined;
  const items = [];
  if (art['150x150']) {
    items.push({ url: art['150x150'], width: 150, height: 150, purpose: 'thumbnail' as const });
  }
  if (art['480x480']) {
    items.push({ url: art['480x480'], width: 480, height: 480, purpose: 'cover' as const });
  }
  if (art['1000x1000']) {
    items.push({ url: art['1000x1000'], width: 1000, height: 1000, purpose: 'background' as const });
  }
  return items.length > 0 ? { items } : undefined;
}

function mapTrack(raw: AudiusTrack): Track {
  return {
    title: raw.title,
    artists: [
      {
        name: raw.user?.name || 'Unknown Artist',
        roles: ['main'],
        source: raw.user?.id
          ? { provider: 'audius', id: raw.user.id }
          : undefined,
      },
    ],
    durationMs: raw.duration ? raw.duration * 1000 : undefined,
    artwork: toArtworkSet(raw.artwork),
    tags: raw.genre ? [raw.genre] : undefined,
    source: { provider: 'audius', id: raw.id },
  };
}

function mapArtist(raw: AudiusUser): ArtistRef {
  return {
    name: raw.name,
    disambiguation: raw.handle ? `@${raw.handle}` : undefined,
    artwork: toArtworkSet(raw.profile_picture),
    source: { provider: 'audius', id: raw.id },
  };
}

async function fetchJson<T>(endpoint: string): Promise<T> {
  const separator = endpoint.includes('?') ? '&' : '?';
  const url = `${AUDIUS_BASE}${endpoint}${separator}app_name=${APP_NAME}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(9000),
  });
  if (!response.ok) {
    throw new Error(`Audius HTTP ${response.status}`);
  }
  const body = (await response.json()) as { data: T };
  return body.data;
}

export const audiusProvider = {
  id: 'audius',
  name: 'Audius',

  async getDashboard(): Promise<DashboardData> {
    const [trendingTracks, trendingPlaylists] = await Promise.all([
      fetchJson<AudiusTrack[]>('/tracks/trending?limit=15'),
      fetchJson<AudiusPlaylist[]>('/playlists/trending?limit=12'),
    ]);

    const seenArtists = new Map<string, ArtistRef>();
    for (const track of trendingTracks) {
      if (track.user?.id && !seenArtists.has(track.user.id)) {
        seenArtists.set(track.user.id, mapArtist(track.user));
      }
    }

    const editorialPlaylists: PlaylistRef[] = trendingPlaylists
      .filter((item) => !item.is_album)
      .map((pl) => ({
        id: pl.id,
        name: pl.playlist_name,
        description: pl.description,
        artwork: toArtworkSet(pl.artwork),
        source: { provider: 'audius', id: pl.id },
      }));

    const topAlbums = trendingPlaylists
      .filter((item) => item.is_album || item.tracks?.length)
      .slice(0, 12)
      .map((pl) => ({
        title: pl.playlist_name,
        artists: pl.user ? [mapArtist(pl.user)] : undefined,
        artwork: toArtworkSet(pl.artwork),
        source: { provider: 'audius', id: pl.id },
      }));

    return {
      providerId: 'audius',
      providerName: 'Audius',
      editorialPlaylists,
      topArtists: [...seenArtists.values()].slice(0, 12),
      topAlbums,
      newReleases: topAlbums.slice().reverse(),
      topTracks: trendingTracks.map(mapTrack),
    };
  },

  async search(query: string): Promise<SearchResults> {
    const encoded = encodeURIComponent(query);
    const [tracks, users, playlists] = await Promise.all([
      fetchJson<AudiusTrack[]>(`/tracks/search?query=${encoded}&limit=25`).catch(() => []),
      fetchJson<AudiusUser[]>(`/users/search?query=${encoded}&limit=15`).catch(() => []),
      fetchJson<AudiusPlaylist[]>(`/playlists/search?query=${encoded}&limit=15`).catch(() => []),
    ]);

    return {
      tracks: tracks.map(mapTrack),
      artists: users.map(mapArtist),
      albums: playlists
        .filter((p) => p.is_album)
        .map((p) => ({
          title: p.playlist_name,
          artists: p.user ? [mapArtist(p.user)] : undefined,
          artwork: toArtworkSet(p.artwork),
          source: { provider: 'audius', id: p.id },
        })),
      playlists: playlists
        .filter((p) => !p.is_album)
        .map((p) => ({
          id: p.id,
          name: p.playlist_name,
          description: p.description,
          artwork: toArtworkSet(p.artwork),
          source: { provider: 'audius', id: p.id },
        })),
    };
  },

  async getArtist(artistId: string): Promise<ArtistProfile> {
    const [user, tracks, playlists] = await Promise.all([
      fetchJson<AudiusUser>(`/users/${encodeURIComponent(artistId)}`),
      fetchJson<AudiusTrack[]>(`/users/${encodeURIComponent(artistId)}/tracks?limit=20`).catch(() => []),
      fetchJson<AudiusPlaylist[]>(`/users/${encodeURIComponent(artistId)}/playlists?limit=15`).catch(() => []),
    ]);

    return {
      name: user.name,
      disambiguation: user.handle ? `@${user.handle}` : undefined,
      bio: user.bio,
      location: user.location,
      followersCount: user.follower_count,
      artwork: toArtworkSet(user.profile_picture),
      popularTracks: tracks.map(mapTrack),
      albums: playlists
        .filter((p) => p.is_album)
        .map((p) => ({
          title: p.playlist_name,
          artists: [mapArtist(user)],
          artwork: toArtworkSet(p.artwork),
          source: { provider: 'audius', id: p.id },
        })),
      playlists: playlists
        .filter((p) => !p.is_album)
        .map((p) => ({
          id: p.id,
          name: p.playlist_name,
          artwork: toArtworkSet(p.artwork),
          source: { provider: 'audius', id: p.id },
        })),
      similarArtists: [],
      source: { provider: 'audius', id: user.id },
    };
  },

  async getAlbum(playlistId: string): Promise<Album> {
    const raw = await fetchJson<AudiusPlaylist[]>(
      `/playlists/${encodeURIComponent(playlistId)}`,
    );
    const playlist = Array.isArray(raw) ? raw[0] : (raw as unknown as AudiusPlaylist);
    if (!playlist) {
      throw new Error('Playlist/Album not found on Audius');
    }

    return {
      title: playlist.playlist_name,
      artists: playlist.user
        ? [{ name: playlist.user.name, roles: ['main'], source: { provider: 'audius', id: playlist.user.id } }]
        : [{ name: 'Various Artists', roles: [] }],
      artwork: toArtworkSet(playlist.artwork),
      tracks: (playlist.tracks ?? []).map(mapTrack),
      source: { provider: 'audius', id: playlist.id },
    };
  },

  async findStreamCandidates(query: string, directTrackId?: string): Promise<StreamCandidate[]> {
    const candidates: StreamCandidate[] = [];

    if (directTrackId) {
      const streamTarget = `${AUDIUS_BASE}/tracks/${encodeURIComponent(directTrackId)}/stream?app_name=${APP_NAME}`;
      candidates.push({
        id: `audius-${directTrackId}`,
        title: query,
        stream: {
          url: `/api/stream/proxy?url=${encodeURIComponent(streamTarget)}`,
          protocol: 'https',
          mimeType: 'audio/mpeg',
          codec: 'mp3',
          qualityLabel: '320 kbps MP3 (Audius)',
        },
        failed: false,
        source: { provider: 'audius', id: directTrackId },
      });
    }

    try {
      const matches = await fetchJson<AudiusTrack[]>(
        `/tracks/search?query=${encodeURIComponent(query)}&limit=5`,
      );
      for (const match of matches) {
        if (match.id === directTrackId) continue;
        const streamTarget = `${AUDIUS_BASE}/tracks/${encodeURIComponent(match.id)}/stream?app_name=${APP_NAME}`;
        candidates.push({
          id: `audius-${match.id}`,
          title: `${match.user?.name ?? 'Artist'} - ${match.title}`,
          durationMs: match.duration ? match.duration * 1000 : undefined,
          thumbnail: match.artwork?.['150x150'],
          stream: {
            url: `/api/stream/proxy?url=${encodeURIComponent(streamTarget)}`,
            protocol: 'https',
            mimeType: 'audio/mpeg',
            codec: 'mp3',
            qualityLabel: 'Audius Full Stream',
          },
          failed: false,
          source: { provider: 'audius', id: match.id },
        });
      }
    } catch {
      // ignore search failure if direct id worked
    }

    return candidates;
  },

  async discoverSimilar(trackTitle: string, artistName: string): Promise<Track[]> {
    const tracks = await fetchJson<AudiusTrack[]>(
      `/tracks/search?query=${encodeURIComponent(`${artistName} ${trackTitle}`)}&limit=10`,
    ).catch(() => []);
    if (tracks.length > 0) {
      return tracks.map(mapTrack);
    }
    const trending = await fetchJson<AudiusTrack[]>('/tracks/trending?limit=10').catch(() => []);
    return trending.map(mapTrack);
  },
};
