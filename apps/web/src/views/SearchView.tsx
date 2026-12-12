import { pickArtwork } from '@muse/core';
import {
  Button,
  Card,
  CardGrid,
  EmptyState,
  Tabs,
  TrackTable,
  ViewShell,
} from '@muse/ui';
import { useQuery } from '@tanstack/react-query';
import { SearchX } from 'lucide-react';
import type { FC } from 'react';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';
import { TrackMenuItems } from '../components/TrackMenuItems';
import { useFavorites } from '../hooks/useFavorites';
import { playbackService } from '../services/playbackService';
import { useQueueStore } from '../stores/queueStore';
import { useRouterStore } from '../stores/routerStore';
import { useSettingsStore } from '../stores/settingsStore';

export const SearchView: FC<{ query: string }> = ({ query }) => {
  const navigate = useRouterStore((s) => s.navigate);
  const metadataProvider = useSettingsStore((s) => s.activeProviders.metadata);
  const { isTrackFavorite, toggleTrack } = useFavorites();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['search', metadataProvider, query],
    queryFn: () => museApi.search(query, metadataProvider),
    enabled: Boolean(query.trim()),
  });

  return (
    <ViewShell
      data-testid="search-view"
      title="Search"
      subtitle={`Query: "${query}"`}
    >
      {isLoading && (
        <CardGrid>
          {Array.from({ length: 8 }).map((_, idx) => (
            <Card.Skeleton key={idx} />
          ))}
        </CardGrid>
      )}

      {isError && (
        <div className="space-y-3">
          <div className="text-accent-red font-bold">Failed to load results.</div>
          <Button onClick={() => void refetch()}>Retry</Button>
        </div>
      )}

      {!isLoading && !isError && data && (
        <>
          {data.albums.length === 0 &&
          data.artists.length === 0 &&
          data.tracks.length === 0 &&
          data.playlists.length === 0 ? (
            <EmptyState
              icon={<SearchX className="size-8" />}
              title="No results found"
              description={`Nothing matched "${query}" on ${metadataProvider}.`}
            />
          ) : (
            <Tabs
              items={[
                ...(data.albums.length > 0
                  ? [
                      {
                        id: 'albums',
                        label: `Albums (${data.albums.length})`,
                        content: (
                          <CardGrid>
                            {data.albums.map((album) => (
                              <Card
                                key={album.source.id}
                                title={album.title}
                                subtitle={album.artists?.[0]?.name}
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
                        ),
                      },
                    ]
                  : []),
                ...(data.artists.length > 0
                  ? [
                      {
                        id: 'artists',
                        label: `Artists (${data.artists.length})`,
                        content: (
                          <CardGrid>
                            {data.artists.map((artist) => (
                              <Card
                                key={artist.source.id}
                                title={artist.name}
                                subtitle={artist.disambiguation}
                                src={pickArtwork(artist.artwork, 'cover', 300)?.url}
                                onClick={() =>
                                  navigate({
                                    name: 'artist',
                                    provider: artist.source.provider,
                                    artistId: artist.source.id,
                                  })
                                }
                              />
                            ))}
                          </CardGrid>
                        ),
                      },
                    ]
                  : []),
                ...(data.tracks.length > 0
                  ? [
                      {
                        id: 'tracks',
                        label: `Tracks (${data.tracks.length})`,
                        content: (
                          <TrackTable
                            tracks={data.tracks}
                            showPlayAll
                            showAddAllToQueue
                            isFavorite={isTrackFavorite}
                            onToggleFavorite={toggleTrack}
                            onPlayTrack={(_t, idx) =>
                              void playbackService.playTrackList(data.tracks, idx)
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
                        ),
                      },
                    ]
                  : []),
                ...(data.playlists.length > 0
                  ? [
                      {
                        id: 'playlists',
                        label: `Playlists (${data.playlists.length})`,
                        content: (
                          <CardGrid>
                            {data.playlists.map((pl) => (
                              <Card
                                key={pl.id}
                                title={pl.name}
                                src={pickArtwork(pl.artwork, 'cover', 300)?.url}
                                onClick={() =>
                                  navigate({
                                    name: 'album',
                                    provider: pl.source.provider,
                                    albumId: pl.source.id,
                                  })
                                }
                              />
                            ))}
                          </CardGrid>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          )}
        </>
      )}
    </ViewShell>
  );
};
