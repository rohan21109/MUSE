export type ProviderKind =
  | 'metadata'
  | 'streaming'
  | 'lyrics'
  | 'dashboard'
  | 'playlists'
  | 'discovery';

export type ProviderRef = {
  provider: string;
  id: string;
  url?: string;
};

export type ArtworkPurpose = 'avatar' | 'cover' | 'background' | 'thumbnail';

export type Artwork = {
  url: string;
  width?: number;
  height?: number;
  purpose?: ArtworkPurpose;
};

export type ArtworkSet = {
  items: Artwork[];
};

export type ArtistCredit = {
  name: string;
  roles: string[];
  source?: ProviderRef;
};

export type ArtistRef = {
  name: string;
  disambiguation?: string;
  artwork?: ArtworkSet;
  source: ProviderRef;
};

export type AlbumRef = {
  title: string;
  artists?: ArtistRef[];
  artwork?: ArtworkSet;
  source: ProviderRef;
};

export type TrackRef = {
  title: string;
  artists: ArtistRef[];
  durationMs?: number;
  artwork?: ArtworkSet;
  source: ProviderRef;
};

export type PlaylistRef = {
  id: string;
  name: string;
  description?: string;
  trackCount?: number;
  artwork?: ArtworkSet;
  source: ProviderRef;
};

export type StreamProtocol = 'file' | 'http' | 'https' | 'hls' | 'synth';

export type Stream = {
  url: string;
  protocol: StreamProtocol;
  mimeType?: string;
  bitrateKbps?: number;
  codec?: string;
  container?: string;
  qualityLabel?: string;
  durationMs?: number;
};

export type StreamCandidate = {
  id: string;
  title: string;
  durationMs?: number;
  thumbnail?: string;
  stream?: Stream;
  lastResolvedAtIso?: string;
  failed: boolean;
  source: ProviderRef;
};

export type StreamVerificationStatus =
  | 'loading'
  | 'unverified'
  | 'weaklyVerified'
  | 'verified'
  | 'verifiedByUser';

export type LocalFileInfo = {
  filePath: string;
  fileSize?: number;
  format?: string;
  bitrateKbps?: number;
  sampleRateHz?: number;
  channels?: number;
};

export type Track = {
  title: string;
  artists: ArtistCredit[];
  album?: AlbumRef;
  durationMs?: number;
  trackNumber?: number;
  disc?: string;
  artwork?: ArtworkSet;
  tags?: string[];
  source: ProviderRef;
  localFile?: LocalFileInfo;
  streamCandidates?: StreamCandidate[];
};

export type Album = {
  title: string;
  artists: ArtistCredit[];
  tracks?: Track[];
  releaseDate?: {
    precision: 'year' | 'month' | 'day';
    dateIso: string;
  };
  genres?: string[];
  artwork?: ArtworkSet;
  source: ProviderRef;
};

export type ArtistProfile = {
  name: string;
  disambiguation?: string;
  bio?: string;
  location?: string;
  followersCount?: number;
  onTour?: boolean;
  artwork?: ArtworkSet;
  tags?: string[];
  popularTracks?: Track[];
  albums?: AlbumRef[];
  playlists?: PlaylistRef[];
  similarArtists?: ArtistRef[];
  source: ProviderRef;
};

export type SearchCategory = 'artists' | 'albums' | 'tracks' | 'playlists';

export type SearchResults = {
  artists: ArtistRef[];
  albums: AlbumRef[];
  tracks: Track[];
  playlists: PlaylistRef[];
};

export type QueueItemStatus = 'idle' | 'loading' | 'success' | 'error';

export type QueueItem = {
  id: string;
  track: Track;
  status: QueueItemStatus;
  error?: string;
  addedAtIso: string;
};

export type RepeatMode = 'off' | 'all' | 'one';

export type PlaylistItem = {
  id: string;
  track: Track;
  note?: string;
  addedAtIso: string;
};

export type Playlist = {
  id: string;
  name: string;
  description?: string;
  artwork?: ArtworkSet;
  tags?: string[];
  createdAtIso: string;
  lastModifiedIso: string;
  origin?: ProviderRef;
  isReadOnly: boolean;
  parentId?: string;
  items: PlaylistItem[];
};

export type PlaylistFolder = {
  id: string;
  name: string;
  createdAtIso: string;
};

export type LyricsType = 'plain' | 'lineSynced' | 'wordSynced' | 'instrumental';

export type LyricsSegment = {
  text: string;
  ruby?: string;
  startMs?: number;
  endMs?: number;
};

export type LyricsAnnotation = {
  type: 'translation' | 'romanization';
  language: string;
  text: string;
};

export type LyricsLine = {
  segments: LyricsSegment[];
  startMs?: number;
  endMs?: number;
  annotations?: LyricsAnnotation[];
};

export type LyricsDocument = {
  id: string;
  providerId: string;
  providerName: string;
  type: LyricsType;
  lines: LyricsLine[];
};

export type HistoryEntry = {
  id: string;
  track: Track;
  playedAtIso: string;
  durationPlayedMs: number;
};

export type HistoryRange = '7d' | '30d' | '90d' | '12m' | 'all';

export type HistoryStats = {
  totalListeningMs: number;
  playCount: number;
  busiestHour: number | null;
  byHour: number[];
  byWeekday: number[];
  calendarDays: Record<string, number>;
  topArtists: Array<{ name: string; count: number; durationMs: number; artworkUrl?: string }>;
  topAlbums: Array<{ title: string; artist: string; count: number; artworkUrl?: string }>;
  topTracks: Array<{ title: string; artist: string; count: number; artworkUrl?: string; track: Track }>;
};

export type DashboardData = {
  providerId: string;
  providerName: string;
  editorialPlaylists: PlaylistRef[];
  topArtists: ArtistRef[];
  topAlbums: AlbumRef[];
  newReleases: AlbumRef[];
  topTracks: Track[];
};

export type ProviderCapabilityInfo = {
  id: string;
  name: string;
  description: string;
  author: string;
  version: string;
  kinds: ProviderKind[];
  enabled: boolean;
  builtIn: boolean;
  pairedStreamingId?: string;
  status: 'ready' | 'degraded' | 'disabled';
};

export type EqualizerBand = {
  frequencyHz: number;
  label: string;
  gainDb: number;
};

export type ShortcutCommandId =
  | 'playback.toggle'
  | 'playback.next'
  | 'playback.previous'
  | 'playback.seekForward'
  | 'playback.seekBackward'
  | 'playback.volumeUp'
  | 'playback.volumeDown'
  | 'playback.mute'
  | 'general.toggleSettings'
  | 'general.focusSearch';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export type LogEntryRecord = {
  id: string;
  timestampIso: string;
  level: LogLevel;
  scope: string;
  message: string;
};
