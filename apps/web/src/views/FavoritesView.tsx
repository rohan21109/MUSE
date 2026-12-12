import { pickArtwork } from '@muse/core';
import { Card, CardGrid, EmptyState, TrackTable, ViewShell } from '@muse/ui';
import { Disc, Music, User } from 'lucide-react';
import type { FC } from 'react';
import { toast } from 'sonner';

import { TrackMenuItems } from '../components/TrackMenuItems';
import { useFavorites } from '../hooks/useFavorites';
import { playbackService } from '../services/playbackService';
import { useQueueStore } from '../stores/queueStore';
import { useRouterStore } from '../stores/routerStore';

export const FavoriteAlbumsView: FC = () => {
  const navigate = useRouterStore((s) => s.navigate);
  const { favorites } = useFavorites();

  return (
    <ViewShell data-testid="favorite-albums-view" title="Favorite albums">
      {favorites.albums.length === 0 ? (
        <EmptyState
          icon={<Disc className="size-8" />}
          title="No favorite albums yet"
          description="Albums you mark as favorites will appear here."
          className="flex-1"
        />
      ) : (
        <CardGrid>
          {favorites.albums.map((album) => (
            <Card
              key={`${album.source.provider}-${album.source.id}`}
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
      )}
    </ViewShell>
  );
};

export const FavoriteTracksView: FC = () => {
  const { favorites, isTrackFavorite, toggleTrack } = useFavorites();

  return (
    <ViewShell data-testid="favorite-tracks-view" title="Favorite tracks">
      {favorites.tracks.length === 0 ? (
        <EmptyState
          icon={<Music className="size-8" />}
          title="No favorite tracks yet"
          description="Tracks you mark as favorites will appear here."
          className="flex-1"
        />
      ) : (
        <TrackTable
          tracks={favorites.tracks}
          showPlayAll
          showAddAllToQueue
          showAlbum
          isFavorite={isTrackFavorite}
          onToggleFavorite={toggleTrack}
          onPlayTrack={(_t, idx) =>
            void playbackService.playTrackList(favorites.tracks, idx)
          }
          onPlayAll={(tracks) => void playbackService.playTrackList(tracks, 0)}
          onAddAllToQueue={(tracks) => {
            useQueueStore.getState().addTracks(tracks);
            toast.success(`Added ${tracks.length} tracks to queue`);
          }}
          renderRowMenu={(track) => <TrackMenuItems track={track} />}
        />
      )}
    </ViewShell>
  );
};

export const FavoriteArtistsView: FC = () => {
  const navigate = useRouterStore((s) => s.navigate);
  const { favorites } = useFavorites();

  return (
    <ViewShell data-testid="favorite-artists-view" title="Favorite artists">
      {favorites.artists.length === 0 ? (
        <EmptyState
          icon={<User className="size-8" />}
          title="No favorite artists yet"
          description="Artists you mark as favorites will appear here."
          className="flex-1"
        />
      ) : (
        <CardGrid>
          {favorites.artists.map((artist) => (
            <Card
              key={`${artist.source.provider}-${artist.source.id}`}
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
      )}
    </ViewShell>
  );
};
