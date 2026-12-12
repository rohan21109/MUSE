import { pickArtwork } from '@muse/core';
import {
  Badge,
  Box,
  Card,
  CardGrid,
  FavoriteButton,
  Skeleton,
  TrackTable,
  ViewShell,
} from '@muse/ui';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Disc3 } from 'lucide-react';
import type { FC } from 'react';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';
import { TrackMenuItems } from '../components/TrackMenuItems';
import { useFavorites } from '../hooks/useFavorites';
import { playbackService } from '../services/playbackService';
import { useQueueStore } from '../stores/queueStore';
import { useRouterStore } from '../stores/routerStore';

export const ArtistView: FC<{ provider: string; artistId: string }> = ({
  provider,
  artistId,
}) => {
  const navigate = useRouterStore((s) => s.navigate);
  const { isArtistFavorite, toggleArtist, isTrackFavorite, toggleTrack } =
    useFavorites();

  const { data: artist, isLoading } = useQuery({
    queryKey: ['artist', provider, artistId],
    queryFn: () => museApi.getArtist(provider, artistId),
  });

  if (isLoading) {
    return (
      <ViewShell data-testid="artist-view">
        <Skeleton className="h-64 w-full" />
      </ViewShell>
    );
  }

  if (!artist) {
    return (
      <ViewShell data-testid="artist-view" title="Artist not found">
        <p className="opacity-70">Unable to load artist metadata.</p>
      </ViewShell>
    );
  }

  const heroArt = pickArtwork(artist.artwork, 'cover', 500)?.url;
  const fav = isArtistFavorite(provider, artistId);

  return (
    <ViewShell data-testid="artist-view" scrollClassName="gap-6">
      {/* Neo-brutalist Artist Hero Card */}
      <Box
        variant="primary"
        shadow="nav"
        className="relative flex flex-col justify-between gap-6 p-6 md:flex-row"
      >
        <div className="flex flex-1 flex-col gap-4">
          <div className="flex items-start gap-4">
            <div className="border-border surface-muted size-20 shrink-0 overflow-hidden rounded-full border-(length:--border-width)">
              {heroArt ? (
                <img
                  src={heroArt}
                  alt={artist.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Disc3 className="size-8 opacity-40" />
                </div>
              )}
            </div>
            <div>
              <h1 className="font-heading text-4xl font-extrabold leading-tight">
                {artist.name}
              </h1>
              {artist.tags && artist.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {artist.tags.map((tag) => (
                    <Badge key={tag} color="muted">
                      {tag}
                    </Badge>
                  ))}
                  {artist.location && <Badge color="yellow">{artist.location}</Badge>}
                  {artist.onTour && <Badge color="green">On Tour</Badge>}
                </div>
              )}
            </div>
          </div>
          {artist.bio && (
            <p className="max-w-2xl text-sm leading-relaxed opacity-90">
              {artist.bio}
            </p>
          )}
        </div>

        <div className="relative flex shrink-0 items-start gap-3">
          {heroArt && (
            <div className="border-border shadow-shadow size-48 overflow-hidden rounded-lg border-(length:--border-width) md:size-52">
              <img
                src={heroArt}
                alt={artist.name}
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <FavoriteButton
            variant="boxed"
            isFavorite={fav}
            onToggle={() =>
              toggleArtist({
                name: artist.name,
                artwork: artist.artwork,
                source: artist.source,
              })
            }
          />
        </div>
      </Box>

      {/* Popular Tracks & Similar Artists */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[2fr_1fr]">
        {artist.popularTracks && artist.popularTracks.length > 0 && (
          <div className="flex flex-col gap-3">
            <h2 className="font-heading text-xl font-extrabold">Popular tracks</h2>
            <TrackTable
              tracks={artist.popularTracks}
              showPlayAll
              showAddAllToQueue
              showFilter={false}
              isFavorite={isTrackFavorite}
              onToggleFavorite={toggleTrack}
              onPlayTrack={(_t, idx) =>
                void playbackService.playTrackList(artist.popularTracks!, idx)
              }
              onPlayAll={(tracks) =>
                void playbackService.playTrackList(tracks, 0)
              }
              onAddAllToQueue={(tracks) => {
                useQueueStore.getState().addTracks(tracks);
                toast.success(`Added ${tracks.length} tracks to queue`);
              }}
              renderRowMenu={(track) => <TrackMenuItems track={track} />}
            />
          </div>
        )}

        {artist.similarArtists && artist.similarArtists.length > 0 && (
          <div className="flex flex-col gap-3">
            <h2 className="font-heading text-xl font-extrabold">Similar artists</h2>
            <div className="border-border surface-muted overflow-hidden rounded-md border-(length:--border-width)">
              {artist.similarArtists.map((sim) => {
                const simArt = pickArtwork(sim.artwork, 'cover', 100)?.url;
                return (
                  <button
                    key={sim.source.id}
                    type="button"
                    onClick={() =>
                      navigate({
                        name: 'artist',
                        provider: sim.source.provider,
                        artistId: sim.source.id,
                      })
                    }
                    className="surface-primary border-border flex w-full cursor-pointer items-center gap-3 border-b-(length:--border-width) px-3 py-2 text-left transition-opacity last:border-b-0 hover:opacity-90"
                  >
                    <div className="border-border surface-muted size-10 shrink-0 overflow-hidden rounded-sm border">
                      {simArt && (
                        <img
                          src={simArt}
                          alt={sim.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <span className="flex-1 truncate text-sm font-bold">
                      {sim.name}
                    </span>
                    <ChevronRight className="size-4 opacity-70" />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Discography / Albums */}
      {artist.albums && artist.albums.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-heading text-xl font-extrabold">Discography</h2>
          <CardGrid>
            {artist.albums.map((album) => (
              <Card
                key={album.source.id}
                title={album.title}
                src={pickArtwork(album.artwork, 'cover', 300)?.url}
                onClick={() =>
                  navigate({
                    name: 'album',
                    provider: album.source.provider,
                    albumId: album.source.id,
                  })
                }
              />
            ))}
          </CardGrid>
        </section>
      )}
    </ViewShell>
  );
};
