import type { Track } from '@muse/core';
import { Popover } from '@muse/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, ListPlus, Play, SkipForward } from 'lucide-react';
import type { FC } from 'react';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';
import { useFavorites } from '../hooks/useFavorites';
import { playbackService } from '../services/playbackService';
import { useQueueStore } from '../stores/queueStore';

export const TrackMenuItems: FC<{ track: Track }> = ({ track }) => {
  const queryClient = useQueryClient();
  const { isTrackFavorite, toggleTrack } = useFavorites();
  const { data: playlistData } = useQuery({
    queryKey: ['playlists'],
    queryFn: museApi.getPlaylists,
  });

  const addToPlaylist = useMutation({
    mutationFn: ({ id }: { id: string }) =>
      museApi.addTracksToPlaylist(id, [track]),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['playlists'] });
      const target = playlistData?.playlists.find((p) => p.id === vars.id);
      toast.success(`Added to ${target?.name ?? 'playlist'}`);
    },
  });

  const favorited = isTrackFavorite(track);

  return (
    <>
      <Popover.Item onClick={() => void playbackService.playSingleTrack(track)}>
        <Play className="size-3.5" /> Play now
      </Popover.Item>
      <Popover.Item
        onClick={() => {
          useQueueStore.getState().playNextTracks([track]);
          toast.success(`Queued next: ${track.title}`);
        }}
      >
        <SkipForward className="size-3.5" /> Play next
      </Popover.Item>
      <Popover.Item
        onClick={() => {
          useQueueStore.getState().addTracks([track]);
          toast.success(`Added to queue: ${track.title}`);
        }}
      >
        <ListPlus className="size-3.5" /> Add to queue
      </Popover.Item>
      <Popover.Item onClick={() => toggleTrack(track)}>
        <Heart className="size-3.5" />
        {favorited ? 'Remove from favorites' : 'Add to favorites'}
      </Popover.Item>
      {(playlistData?.playlists.length ?? 0) > 0 && (
        <>
          <div className="border-border/30 my-1 border-t" />
          <div className="px-2 py-0.5 text-[11px] font-bold opacity-60">
            Add to playlist
          </div>
          {playlistData?.playlists.slice(0, 6).map((playlist) => (
            <Popover.Item
              key={playlist.id}
              onClick={() => addToPlaylist.mutate({ id: playlist.id })}
            >
              <span className="truncate">{playlist.name}</span>
            </Popover.Item>
          ))}
        </>
      )}
    </>
  );
};
