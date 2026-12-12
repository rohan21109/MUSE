import { formatArtistNames, pickArtwork } from '@muse/core';
import {
  Box,
  Button,
  FavoriteButton,
  Skeleton,
  TrackTable,
  ViewShell,
} from '@muse/ui';
import { useQuery } from '@tanstack/react-query';
import { Disc3, Play, Plus } from 'lucide-react';
import type { FC } from 'react';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';
import { TrackMenuItems } from '../components/TrackMenuItems';
import { useFavorites } from '../hooks/useFavorites';
import { playbackService } from '../services/playbackService';
import { useQueueStore } from '../stores/queueStore';
import { useRouterStore } from '../stores/routerStore';

export const AlbumView: FC<{ provider: string; albumId: string }> = ({
  provider,
  albumId,
}) => {
  const navigate = useRouterStore((s) => s.navigate);
  const { isAlbumFavorite, toggleAlbum, isTrackFavorite, toggleTrack } =
    useFavorites();

  const { data: album, isLoading } = useQuery({
    queryKey: ['album', provider, albumId],
    queryFn: () => museApi.getAlbum(provider, albumId),
  });

  if (isLoading) {
    return (
      <ViewShell data-testid="album-view">
        <Skeleton className="h-56 w-full" />
      </ViewShell>
    );
  }

  if (!album) {
    return (
      <ViewShell data-testid="album-view" title="Album not found">
        <p className="opacity-70">Unable to load album details.</p>
      </ViewShell>
    );
  }

  const coverUrl = pickArtwork(album.artwork, 'cover', 500)?.url;
  const tracks = album.tracks ?? [];
  const year = album.releaseDate?.dateIso.slice(0, 4);
  const fav = isAlbumFavorite(provider, albumId);
  const primaryArtist = album.artists[0];

  return (
    <ViewShell data-testid="album-view" scrollClassName="gap-5">
      <Box
        variant="primary"
        shadow="nav"
        className="flex flex-col justify-between gap-6 p-6 sm:flex-row"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="border-border shadow-shadow surface-muted size-44 shrink-0 overflow-hidden rounded-lg border-(length:--border-width)">
            {coverUrl ? (
              <img
                src={coverUrl}
                alt={album.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Disc3 className="size-12 opacity-40" />
              </div>
            )}
          </div>
          <div className="flex flex-col gap-3">
            <h1 className="font-heading text-4xl font-extrabold">{album.title}</h1>
            <button
              type="button"
              onClick={() => {
                if (primaryArtist?.source) {
                  navigate({
                    name: 'artist',
                    provider: primaryArtist.source.provider,
                    artistId: primaryArtist.source.id,
                  });
                }
              }}
              className="w-fit cursor-pointer text-left text-base font-medium opacity-90 hover:underline"
            >
              by {formatArtistNames(album.artists)}
            </button>

            <div className="mt-1 flex flex-wrap gap-2">
              {album.genres && album.genres.length > 0 && (
                <div className="border-border surface-muted shadow-shadow inline-flex items-center gap-2 rounded-full border-(length:--border-width) px-3.5 py-1 text-xs">
                  <span className="font-bold">{album.genres.join(', ')}</span>
                  <span className="font-mono text-[10px] uppercase opacity-65">
                    GENRE
                  </span>
                </div>
              )}
              {year && (
                <div className="border-border surface-muted shadow-shadow inline-flex items-center gap-2 rounded-full border-(length:--border-width) px-3.5 py-1 text-xs">
                  <span className="font-bold">{year}</span>
                  <span className="font-mono text-[10px] uppercase opacity-65">
                    YEAR
                  </span>
                </div>
              )}
              <div className="border-border surface-muted shadow-shadow inline-flex items-center gap-2 rounded-full border-(length:--border-width) px-3.5 py-1 text-xs">
                <span className="font-bold">{tracks.length}</span>
                <span className="font-mono text-[10px] uppercase opacity-65">
                  TRACKS
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="self-start">
          <FavoriteButton
            variant="boxed"
            isFavorite={fav}
            onToggle={() =>
              toggleAlbum({
                title: album.title,
                artists: album.artists.map((a) => ({
                  name: a.name,
                  source: a.source ?? { provider, id: a.name },
                })),
                artwork: album.artwork,
                source: album.source,
              })
            }
          />
        </div>
      </Box>

      <div className="flex items-center gap-2">
        <Button
          size="icon"
          disabled={tracks.length === 0}
          onClick={() => void playbackService.playTrackList(tracks, 0)}
          title="Play album"
        >
          <Play className="size-4" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          disabled={tracks.length === 0}
          onClick={() => {
            useQueueStore.getState().addTracks(tracks);
            toast.success(`Added ${tracks.length} tracks to queue`);
          }}
          title="Add album to queue"
        >
          <Plus className="size-4" />
        </Button>
      </div>

      <TrackTable
        tracks={tracks}
        showCover={false}
        showFilter={false}
        isFavorite={isTrackFavorite}
        onToggleFavorite={toggleTrack}
        onPlayTrack={(_t, idx) => void playbackService.playTrackList(tracks, idx)}
        renderRowMenu={(track) => <TrackMenuItems track={track} />}
      />
    </ViewShell>
  );
};
