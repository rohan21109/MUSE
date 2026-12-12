import type {
  Album,
  AlbumRef,
  ArtistProfile,
  ArtistRef,
  DashboardData,
  HistoryEntry,
  HistoryRange,
  HistoryStats,
  LyricsDocument,
  Playlist,
  PlaylistFolder,
  ProviderCapabilityInfo,
  SearchResults,
  StreamCandidate,
  StreamVerificationStatus,
  Track,
} from '@muse/core';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(text || `HTTP ${response.status}`);
  }
  return (await response.json()) as T;
}

export const museApi = {
  getHealth: () =>
    requestJson<{
      ok: boolean;
      version: string;
      lanUrl: string;
      remoteUrl: string;
      mcpUrl: string;
    }>('/api/health'),

  getProviders: () =>
    requestJson<{ providers: ProviderCapabilityInfo[]; localFolders: string[] }>(
      '/api/providers',
    ),

  toggleProvider: (id: string, enabled: boolean) =>
    requestJson<{ ok: boolean }>(`/api/providers/${encodeURIComponent(id)}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),

  setLocalFolders: (folders: string[]) =>
    requestJson<{ ok: boolean; trackCount: number; tracks: Track[] }>(
      '/api/local/folders',
      {
        method: 'POST',
        body: JSON.stringify({ folders }),
      },
    ),

  getDashboard: (providerId: string) =>
    requestJson<DashboardData>(
      `/api/dashboard?provider=${encodeURIComponent(providerId)}`,
    ),

  search: (query: string, providerId: string) =>
    requestJson<SearchResults>(
      `/api/search?q=${encodeURIComponent(query)}&provider=${encodeURIComponent(providerId)}`,
    ),

  getArtist: (provider: string, id: string) =>
    requestJson<ArtistProfile>(
      `/api/artist/${encodeURIComponent(provider)}/${encodeURIComponent(id)}`,
    ),

  getAlbum: (provider: string, id: string) =>
    requestJson<Album>(
      `/api/album/${encodeURIComponent(provider)}/${encodeURIComponent(id)}`,
    ),

  resolveStreams: (track: Track, streamingProvider: string) =>
    requestJson<{
      candidates: StreamCandidate[];
      verificationStatus: StreamVerificationStatus;
      verifiedCandidateId: string | null;
    }>('/api/streams/resolve', {
      method: 'POST',
      body: JSON.stringify({ track, streamingProvider }),
    }),

  verifyStream: (
    track: Track,
    candidateId: string | undefined,
    action: 'verify' | 'unverify',
  ) =>
    requestJson<{ ok: boolean; status: StreamVerificationStatus }>(
      '/api/verifications',
      {
        method: 'POST',
        body: JSON.stringify({ track, candidateId, action }),
      },
    ),

  recommendDiscovery: (track?: Track) =>
    requestJson<{ tracks: Track[] }>('/api/discovery/recommend', {
      method: 'POST',
      body: JSON.stringify({ track }),
    }),

  getLyrics: (params: {
    title: string;
    artist: string;
    album?: string;
    durationSec?: number;
  }) => {
    const q = new URLSearchParams({
      title: params.title,
      artist: params.artist,
    });
    if (params.album) q.set('album', params.album);
    if (params.durationSec) q.set('durationSec', String(params.durationSec));
    return requestJson<{ documents: LyricsDocument[] }>(
      `/api/lyrics?${q.toString()}`,
    );
  },

  getPlaylists: () =>
    requestJson<{ playlists: Playlist[]; folders: PlaylistFolder[] }>(
      '/api/playlists',
    ),

  createPlaylist: (payload: {
    name: string;
    description?: string;
    parentId?: string;
    tracks?: Track[];
  }) =>
    requestJson<{ playlist: Playlist }>('/api/playlists', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePlaylist: (id: string, payload: Partial<Playlist>) =>
    requestJson<{ playlist: Playlist }>(
      `/api/playlists/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
    ),

  addTracksToPlaylist: (id: string, tracks: Track[]) =>
    requestJson<{ playlist: Playlist }>(
      `/api/playlists/${encodeURIComponent(id)}/tracks`,
      {
        method: 'POST',
        body: JSON.stringify({ tracks }),
      },
    ),

  deletePlaylist: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/playlists/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  importPlaylists: (payload: unknown) =>
    requestJson<{ imported: Playlist[] }>('/api/playlists/import', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createFolder: (name: string) =>
    requestJson<{ folder: PlaylistFolder }>('/api/folders', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  deleteFolder: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/folders/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getFavorites: () =>
    requestJson<{
      tracks: Track[];
      albums: AlbumRef[];
      artists: ArtistRef[];
    }>('/api/favorites'),

  toggleFavoriteTrack: (track: Track) =>
    requestJson<{ tracks: Track[]; albums: AlbumRef[]; artists: ArtistRef[] }>(
      '/api/favorites/tracks/toggle',
      { method: 'POST', body: JSON.stringify({ track }) },
    ),

  toggleFavoriteAlbum: (album: AlbumRef) =>
    requestJson<{ tracks: Track[]; albums: AlbumRef[]; artists: ArtistRef[] }>(
      '/api/favorites/albums/toggle',
      { method: 'POST', body: JSON.stringify({ album }) },
    ),

  toggleFavoriteArtist: (artist: ArtistRef) =>
    requestJson<{ tracks: Track[]; albums: AlbumRef[]; artists: ArtistRef[] }>(
      '/api/favorites/artists/toggle',
      { method: 'POST', body: JSON.stringify({ artist }) },
    ),

  getHistory: (page = 1, pageSize = 30) =>
    requestJson<{
      entries: HistoryEntry[];
      total: number;
      page: number;
      totalPages: number;
    }>(`/api/history?page=${page}&pageSize=${pageSize}`),

  recordHistory: (track: Track, durationPlayedMs?: number) =>
    requestJson<{ entry: HistoryEntry }>('/api/history', {
      method: 'POST',
      body: JSON.stringify({ track, durationPlayedMs }),
    }),

  clearHistory: () =>
    requestJson<{ ok: boolean }>('/api/history', { method: 'DELETE' }),

  getHistoryStats: (range: HistoryRange) =>
    requestJson<HistoryStats>(`/api/history/stats?range=${range}`),

  syncRemoteState: (state: unknown) =>
    requestJson<{ ok: boolean }>('/api/remote/state', {
      method: 'POST',
      body: JSON.stringify(state),
    }).catch(() => ({ ok: false })),

  pollRemoteCommands: () =>
    requestJson<{ commands: Array<{ action: string; payload?: unknown }> }>(
      '/api/remote/commands/poll',
    ).catch(() => ({ commands: [] })),
};
