import {
  formatArtistNames,
  formatDurationMs,
  pickArtwork,
  type QueueItem,
} from '@muse/core';
import {
  AlertCircle,
  Check,
  Disc3,
  ListMusic,
  Loader2,
  Radio,
  Trash2,
} from 'lucide-react';
import { useState, type FC } from 'react';

import { cn } from '../../utils/cn';
import { Button } from '../Button/Button';
import { Popover } from '../Popover/Popover';

export type QueuePanelProps = {
  items: QueueItem[];
  currentItemId?: string;
  isCollapsed?: boolean;
  onSelectItem: (itemId: string) => void;
  onRemoveItem: (itemId: string) => void;
  onMoveItem?: (fromIndex: number, toIndex: number) => void;
  onSelectCandidate?: (itemId: string, candidateId: string) => void;
};

export const QueuePanel: FC<QueuePanelProps> = ({
  items,
  currentItemId,
  isCollapsed = false,
  onSelectItem,
  onRemoveItem,
  onMoveItem,
  onSelectCandidate,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [openCandidatesId, setOpenCandidatesId] = useState<string | null>(null);

  if (items.length === 0) {
    if (isCollapsed) {
      return (
        <div className="flex flex-1 items-center justify-center opacity-40">
          <ListMusic className="size-5" />
        </div>
      );
    }
    return (
      <div
        data-testid="queue-empty"
        className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center opacity-70"
      >
        <ListMusic className="size-8 opacity-40" />
        <p className="text-sm font-bold">Queue is empty</p>
        <p className="text-xs opacity-75">Add tracks to start playing</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
      {items.map((item, idx) => {
        const isCurrent = item.id === currentItemId;
        const artworkUrl = pickArtwork(item.track.artwork, 'cover', 100)?.url;
        const candidates = item.track.streamCandidates ?? [];

        if (isCollapsed) {
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem(item.id)}
              title={`${item.track.title} — ${formatArtistNames(item.track.artists)}`}
              className={cn(
                'border-border relative mx-auto size-9 shrink-0 cursor-pointer overflow-hidden rounded-md border-(length:--border-width)',
                isCurrent && 'ring-2 ring-ring',
              )}
            >
              {artworkUrl ? (
                <img
                  src={artworkUrl}
                  alt={item.track.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="surface-card flex h-full w-full items-center justify-center">
                  <Disc3 className="size-4 opacity-50" />
                </div>
              )}
            </button>
          );
        }

        return (
          <div
            key={item.id}
            draggable={Boolean(onMoveItem)}
            onDragStart={() => setDragIndex(idx)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (dragIndex !== null && dragIndex !== idx) {
                onMoveItem?.(dragIndex, idx);
              }
              setDragIndex(null);
            }}
            onContextMenu={(event) => {
              event.preventDefault();
              setOpenCandidatesId(
                openCandidatesId === item.id ? null : item.id,
              );
            }}
            className="group relative"
          >
            <div
              onClick={() => onSelectItem(item.id)}
              data-testid="queue-item"
              className={cn(
                'border-border flex cursor-pointer items-center gap-2.5 rounded-md border-(length:--border-width) px-2 py-1.5 transition-colors',
                isCurrent
                  ? 'surface-primary shadow-shadow'
                  : 'surface-muted hover:bg-primary/30',
              )}
            >
              <div className="border-border surface-card relative size-10 shrink-0 overflow-hidden rounded-sm border">
                {artworkUrl ? (
                  <img
                    src={artworkUrl}
                    alt={item.track.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Disc3 className="size-4 opacity-40" />
                  </div>
                )}
                {item.status === 'loading' && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                    <Loader2 className="size-4 animate-spin" />
                  </div>
                )}
                {item.status === 'error' && (
                  <div
                    className="absolute inset-0 flex items-center justify-center bg-red-600/75 text-white"
                    title={item.error ?? 'Playback error'}
                  >
                    <AlertCircle className="size-4" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-bold">
                  {item.track.title}
                </div>
                <div className="truncate text-[11px] opacity-75">
                  {formatArtistNames(item.track.artists)}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <span className="font-mono text-[11px] tabular-nums opacity-75 group-hover:hidden">
                  {formatDurationMs(item.track.durationMs)}
                </span>
                <div className="hidden items-center gap-0.5 group-hover:flex">
                  {candidates.length > 0 && onSelectCandidate && (
                    <Popover
                      open={openCandidatesId === item.id}
                      onOpenChange={(open) =>
                        setOpenCandidatesId(open ? item.id : null)
                      }
                      anchor="bottom end"
                      panelClassName="w-64"
                      trigger={
                        <Button
                          size="icon-sm"
                          variant="text"
                          onClick={(event) => event.stopPropagation()}
                          title="Stream sources"
                        >
                          <Radio className="size-3.5" />
                        </Button>
                      }
                    >
                      <div className="px-2 py-1 text-xs font-extrabold opacity-70">
                        Stream candidates ({candidates.length})
                      </div>
                      <Popover.Menu>
                        {candidates.map((candidate) => (
                          <Popover.Item
                            key={candidate.id}
                            disabled={candidate.failed}
                            onClick={() =>
                              onSelectCandidate(item.id, candidate.id)
                            }
                          >
                            <span className="flex-1 truncate text-xs">
                              {candidate.title} ({candidate.source.provider})
                            </span>
                            {candidate.stream && !candidate.failed && (
                              <Check className="size-3.5 shrink-0" />
                            )}
                          </Popover.Item>
                        ))}
                      </Popover.Menu>
                    </Popover>
                  )}
                  <Button
                    size="icon-sm"
                    variant="text"
                    onClick={(event) => {
                      event.stopPropagation();
                      onRemoveItem(item.id);
                    }}
                    title="Remove from queue"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
