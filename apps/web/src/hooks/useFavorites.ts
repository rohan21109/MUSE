import { createTrackFingerprint, type AlbumRef, type ArtistRef, type Track } from '@muse/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';

export function useFavorites() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['favorites'],
    queryFn: museApi.getFavorites,
  });

  const toggleTrackMutation = useMutation({
    mutationFn: (track: Track) => museApi.toggleFavoriteTrack(track),
    onSuccess: (data) => {
      queryClient.setQueryData(['favorites'], data);
    },
    onError: () => toast.error('Failed to update favorite track'),
  });

  const toggleAlbumMutation = useMutation({
    mutationFn: (album: AlbumRef) => museApi.toggleFavoriteAlbum(album),
    onSuccess: (data) => {
      queryClient.setQueryData(['favorites'], data);
    },
  });

  const toggleArtistMutation = useMutation({
    mutationFn: (artist: ArtistRef) => museApi.toggleFavoriteArtist(artist),
    onSuccess: (data) => {
      queryClient.setQueryData(['favorites'], data);
    },
  });

  const isTrackFavorite = (track: Track): boolean => {
    const fp = createTrackFingerprint(track);
    return (query.data?.tracks ?? []).some(
      (item) => createTrackFingerprint(item) === fp,
    );
  };

  const isAlbumFavorite = (provider: string, id: string): boolean =>
    (query.data?.albums ?? []).some(
      (a) => a.source.provider === provider && a.source.id === id,
    );

  const isArtistFavorite = (provider: string, id: string): boolean =>
    (query.data?.artists ?? []).some(
      (a) => a.source.provider === provider && a.source.id === id,
    );

  return {
    favorites: query.data ?? { tracks: [], albums: [], artists: [] },
    isLoading: query.isLoading,
    isTrackFavorite,
    isAlbumFavorite,
    isArtistFavorite,
    toggleTrack: (track: Track) => toggleTrackMutation.mutate(track),
    toggleAlbum: (album: AlbumRef) => toggleAlbumMutation.mutate(album),
    toggleArtist: (artist: ArtistRef) => toggleArtistMutation.mutate(artist),
  };
}
