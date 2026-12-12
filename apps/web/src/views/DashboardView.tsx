import { pickArtwork } from '@muse/core';
import {
  Badge,
  Card,
  CardsRow,
  EmptyState,
  Popover,
  Skeleton,
  TrackTable,
  ViewShell,
} from '@muse/ui';
import { useQuery } from '@tanstack/react-query';
import { Disc3 } from 'lucide-react';
import type { FC } from 'react';

import { museApi } from '../api/museApi';
import { TrackMenuItems } from '../components/TrackMenuItems';
import { useFavorites } from '../hooks/useFavorites';
import { playbackService } from '../services/playbackService';
import { useQueueStore } from '../stores/queueStore';
import { useRouterStore } from '../stores/routerStore';
import { useSettingsStore } from '../stores/settingsStore';

export const DashboardView: FC = () => {
  const navigate = useRouterStore((s) => s.navigate);
  const dashboardProvider = useSettingsStore(
    (s) => s.activeProviders.dashboard,
  );
  const currentItem = useQueueStore((s) =>
    s.items.find((i) => i.id === s.currentItemId),
  );
  const { isTrackFavorite, toggleTrack } = useFavorites();

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', dashboardProvider],
    queryFn: () => museApi.getDashboard(dashboardProvider),
  });

  return (
    <ViewShell data-testid="dashboard-view" title="Dashboard">
      {isLoading && (
        <div className="space-y-6">
          <div className="flex gap-4">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Card.Skeleton key={idx} />
            ))}
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {!isLoading && !data && (
        <EmptyState
          icon={<Disc3 className="size-8" />}
          title="Welcome to Muse"
          description="Choose a dashboard source or search for any artist, album, or song to start listening."
        />
      )}

      {data && (
        <>
          {data.editorialPlaylists.length > 0 && (
            <CardsRow
              title="Top Playlists"
              providerName={data.providerName}
              items={data.editorialPlaylists}
              filterPlaceholder="Filter playlists..."
              getFilterText={(item) => item.name}
              renderCard={(playlist) => (
                <Card
                  key={playlist.id}
                  title={playlist.name}
                  src={pickArtwork(playlist.artwork, 'cover', 300)?.url}
                  onClick={() =>
                    navigate({
                      name: 'album',
                      provider: playlist.source.provider,
                      albumId: playlist.source.id,
                    })
                  }
                  onPlay={() =>
                    void museApi
                      .getAlbum(playlist.source.provider, playlist.source.id)
                      .then((album) => {
                        if (album.tracks?.length) {
                          void playbackService.playTrackList(album.tracks);
                        }
                      })
                  }
                />
              )}
            />
          )}

          {data.topArtists.length > 0 && (
            <CardsRow
              title="Top Artists"
              providerName={data.providerName}
              items={data.topArtists}
              filterPlaceholder="Filter artists..."
              getFilterText={(item) => item.name}
              renderCard={(artist) => (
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
              )}
            />
          )}

          {data.topAlbums.length > 0 && (
            <CardsRow
              title="Top Albums"
              providerName={data.providerName}
              items={data.topAlbums}
              filterPlaceholder="Filter albums..."
              getFilterText={(item) => item.title}
              renderCard={(album) => (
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
                  onPlay={() =>
                    void museApi
                      .getAlbum(album.source.provider, album.source.id)
                      .then((full) => {
                        if (full.tracks?.length) {
                          void playbackService.playTrackList(full.tracks);
                        }
                      })
                  }
                />
              )}
            />
          )}

          {data.newReleases.length > 0 && (
            <CardsRow
              title="New Releases"
              providerName={data.providerName}
              items={data.newReleases}
              filterPlaceholder="Filter releases..."
              getFilterText={(item) => item.title}
              renderCard={(album) => (
                <Card
                  key={`rel-${album.source.id}`}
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
              )}
            />
          )}

          {data.topTracks.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="font-heading text-xl font-extrabold">Top Tracks</h2>
                <Badge color="purple">{data.providerName}</Badge>
              </div>
              <TrackTable
                tracks={data.topTracks}
                showPlayAll
                showAddAllToQueue
                isFavorite={isTrackFavorite}
                onToggleFavorite={toggleTrack}
                activeTrackKey={currentItem?.track.source.id}
                getTrackKey={(t) => t.source.id}
                onPlayTrack={(_track, idx) =>
                  void playbackService.playTrackList(data.topTracks, idx)
                }
                onPlayAll={(tracks) => void playbackService.playTrackList(tracks, 0)}
                onAddAllToQueue={(tracks) => {
                  useQueueStore.getState().addTracks(tracks);
                }}
                renderRowMenu={(track) => (
                  <Popover.Menu>
                    <TrackMenuItems track={track} />
                  </Popover.Menu>
                )}
              />
            </section>
          )}
        </>
      )}
    </ViewShell>
  );
};
