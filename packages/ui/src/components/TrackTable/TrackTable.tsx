import {
  formatArtistNames,
  formatDurationMs,
  pickArtwork,
  type Track,
} from '@muse/core';
import {
  ArrowDown,
  ArrowUp,
  Disc3,
  Heart,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type FC, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { Button } from '../Button/Button';
import { Input } from '../Input/Input';
import { Popover } from '../Popover/Popover';

export type TrackTableProps = {
  tracks: Track[];
  showCover?: boolean;
  showAlbum?: boolean;
  showDuration?: boolean;
  showPlayAll?: boolean;
  showAddAllToQueue?: boolean;
  showFilter?: boolean;
  showRemove?: boolean;
  isFavorite?: (track: Track) => boolean;
  onToggleFavorite?: (track: Track) => void;
  onPlayTrack?: (track: Track, index: number) => void;
  onPlayAll?: (tracks: Track[]) => void;
  onAddAllToQueue?: (tracks: Track[]) => void;
  onRemoveTrack?: (track: Track, index: number) => void;
  renderRowMenu?: (track: Track, index: number) => ReactNode;
  activeTrackKey?: string;
  getTrackKey?: (track: Track, index: number) => string;
  filterPlaceholder?: string;
};

type SortField = 'artist' | 'title' | 'album' | 'duration' | null;

export const TrackTable: FC<TrackTableProps> = ({
  tracks,
  showCover = true,
  showAlbum = false,
  showDuration = true,
  showPlayAll = false,
  showAddAllToQueue = false,
  showFilter = true,
  showRemove = false,
  isFavorite,
  onToggleFavorite,
  onPlayTrack,
  onPlayAll,
  onAddAllToQueue,
  onRemoveTrack,
  renderRowMenu,
  activeTrackKey,
  getTrackKey,
  filterPlaceholder = 'Filter tracks',
}) => {
  const [filter, setFilter] = useState('');
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const toggleSort = (field: Exclude<SortField, null>) => {
    if (sortField !== field) {
      setSortField(field);
      setSortDir('asc');
      return;
    }
    if (sortDir === 'asc') {
      setSortDir('desc');
      return;
    }
    setSortField(null);
  };

  const displayedTracks = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const filtered = q
      ? tracks.filter((track) => {
          const artist = formatArtistNames(track.artists).toLowerCase();
          const title = track.title.toLowerCase();
          const album = (track.album?.title ?? '').toLowerCase();
          return artist.includes(q) || title.includes(q) || album.includes(q);
        })
      : tracks;

    if (!sortField) {
      return filtered;
    }

    const dir = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortField === 'artist') {
        return formatArtistNames(a.artists).localeCompare(
          formatArtistNames(b.artists),
        ) * dir;
      }
      if (sortField === 'title') {
        return a.title.localeCompare(b.title) * dir;
      }
      if (sortField === 'album') {
        return (a.album?.title ?? '').localeCompare(b.album?.title ?? '') * dir;
      }
      return ((a.durationMs ?? 0) - (b.durationMs ?? 0)) * dir;
    });
  }, [tracks, filter, sortField, sortDir]);

  const SortArrow: FC<{ field: Exclude<SortField, null> }> = ({ field }) => {
    if (sortField !== field) {
      return null;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="inline size-3.5" />
    ) : (
      <ArrowDown className="inline size-3.5" />
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {(showPlayAll || showAddAllToQueue || showFilter) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {showPlayAll && (
              <Button
                size="icon"
                onClick={() => onPlayAll?.(displayedTracks)}
                disabled={displayedTracks.length === 0}
                title="Play all"
                data-testid="track-table-play-all"
              >
                <Play className="size-4" />
              </Button>
            )}
            {showAddAllToQueue && (
              <Button
                size="icon"
                variant="secondary"
                onClick={() => onAddAllToQueue?.(displayedTracks)}
                disabled={displayedTracks.length === 0}
                title="Add all to queue"
                data-testid="track-table-queue-all"
              >
                <Plus className="size-4" />
              </Button>
            )}
          </div>
          {showFilter && (
            <Input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder={filterPlaceholder}
              leftIcon={<Search className="size-3.5" />}
              wrapperClassName="w-60"
            />
          )}
        </div>
      )}

      <div className="border-border surface-muted overflow-hidden rounded-md border-(length:--border-width)">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="surface-primary border-border border-b-(length:--border-width)">
              <th className="w-10 px-2.5 py-2 text-center">
                <Heart className="mx-auto size-3.5" />
              </th>
              {showCover && <th className="w-12 px-2 py-2" />}
              <th
                className="cursor-pointer px-3 py-2 font-bold select-none"
                onClick={() => toggleSort('artist')}
              >
                <span className="inline-flex items-center gap-1">
                  Artist <SortArrow field="artist" />
                </span>
              </th>
              <th
                className="cursor-pointer px-3 py-2 font-bold select-none"
                onClick={() => toggleSort('title')}
              >
                <span className="inline-flex items-center gap-1">
                  Title <SortArrow field="title" />
                </span>
              </th>
              {showAlbum && (
                <th
                  className="cursor-pointer px-3 py-2 font-bold select-none"
                  onClick={() => toggleSort('album')}
                >
                  <span className="inline-flex items-center gap-1">
                    Album <SortArrow field="album" />
                  </span>
                </th>
              )}
              {showDuration && (
                <th
                  className="w-24 cursor-pointer px-3 py-2 text-right font-bold select-none"
                  onClick={() => toggleSort('duration')}
                >
                  <span className="inline-flex items-center justify-end gap-1">
                    Duration <SortArrow field="duration" />
                  </span>
                </th>
              )}
              {(showRemove || renderRowMenu) && <th className="w-16 px-2 py-2" />}
            </tr>
          </thead>
          <tbody>
            {displayedTracks.map((track, idx) => {
              const key = getTrackKey
                ? getTrackKey(track, idx)
                : `${track.source.provider}-${track.source.id}-${idx}`;
              const favorited = isFavorite?.(track) ?? false;
              const coverUrl = pickArtwork(track.artwork, 'cover', 100)?.url;
              const isActive = activeTrackKey !== undefined && activeTrackKey === key;

              return (
                <tr
                  key={key}
                  onDoubleClick={() => onPlayTrack?.(track, idx)}
                  onClick={() => onPlayTrack?.(track, idx)}
                  data-testid="track-table-row"
                  className={cn(
                    'border-border/35 cursor-pointer border-b transition-colors last:border-b-0 hover:bg-primary/25',
                    isActive && 'bg-primary/45 font-semibold',
                  )}
                >
                  <td
                    className="px-2.5 py-1.5 text-center"
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleFavorite?.(track);
                    }}
                  >
                    <button
                      type="button"
                      className="inline-flex cursor-pointer items-center justify-center p-1"
                      aria-label={favorited ? 'Unfavorite' : 'Favorite'}
                    >
                      <Heart
                        className={cn(
                          'size-4 transition-transform',
                          favorited && 'fill-accent-red text-accent-red',
                        )}
                      />
                    </button>
                  </td>
                  {showCover && (
                    <td className="px-2 py-1.5">
                      <div className="border-border surface-card size-9 overflow-hidden rounded-sm border">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={track.title}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Disc3 className="size-4 opacity-40" />
                          </div>
                        )}
                      </div>
                    </td>
                  )}
                  <td className="max-w-48 truncate px-3 py-1.5">
                    {formatArtistNames(track.artists)}
                  </td>
                  <td className="max-w-64 truncate px-3 py-1.5 font-medium">
                    {track.title}
                  </td>
                  {showAlbum && (
                    <td className="max-w-44 truncate px-3 py-1.5 opacity-80">
                      {track.album?.title ?? '—'}
                    </td>
                  )}
                  {showDuration && (
                    <td className="px-3 py-1.5 text-right font-mono text-xs tabular-nums opacity-85">
                      {formatDurationMs(track.durationMs)}
                    </td>
                  )}
                  {(showRemove || renderRowMenu) && (
                    <td
                      className="px-2 py-1.5 text-right"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-1">
                        {renderRowMenu && (
                          <Popover
                            anchor="bottom end"
                            trigger={
                              <Button
                                size="icon-sm"
                                variant="text"
                                aria-label="Track options"
                              >
                                <MoreHorizontal className="size-4" />
                              </Button>
                            }
                          >
                            <Popover.Menu>{renderRowMenu(track, idx)}</Popover.Menu>
                          </Popover>
                        )}
                        {showRemove && onRemoveTrack && (
                          <Button
                            size="icon-sm"
                            variant="text"
                            onClick={() => onRemoveTrack(track, idx)}
                            aria-label="Remove track"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
            {displayedTracks.length === 0 && (
              <tr>
                <td colSpan={7} className="py-8 text-center text-sm opacity-60">
                  No tracks to display
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
