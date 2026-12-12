import type { RepeatMode } from '@muse/core';
import {
  BoomBox,
  Disc3,
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useRef, type FC, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { formatTimeSeconds } from '@muse/core';
import { Button } from '../Button/Button';
import { Slider } from '../Slider/Slider';
import { Tooltip } from '../Tooltip/Tooltip';

export type PlayerBarSeekBarProps = {
  progress: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  isLoading?: boolean;
  onSeek?: (percent: number) => void;
};

export const PlayerBarSeekBar: FC<PlayerBarSeekBarProps> = ({
  progress,
  elapsedSeconds,
  remainingSeconds,
  isLoading = false,
  onSeek,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const clamped = Math.min(100, Math.max(0, Number.isFinite(progress) ? progress : 0));

  const seekFromClientX = (clientX: number) => {
    if (isLoading || !onSeek || !containerRef.current) {
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width <= 0) {
      return;
    }
    const pct = ((clientX - rect.left) / rect.width) * 100;
    onSeek(Math.min(100, Math.max(0, pct)));
  };

  return (
    <div
      ref={containerRef}
      data-testid="player-seek-bar"
      onPointerDown={(event) => {
        if (isLoading) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        seekFromClientX(event.clientX);
      }}
      onPointerMove={(event) => {
        if (!isLoading && event.buttons === 1) {
          seekFromClientX(event.clientX);
        }
      }}
      className={cn(
        'border-border surface-seekbar-track relative h-4 w-full border-t-(length:--border-width) select-none overflow-hidden',
        isLoading ? 'cursor-not-allowed' : 'cursor-pointer',
      )}
    >
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-between px-2.5 text-[11px] font-bold leading-none tabular-nums">
        <span>{formatTimeSeconds(elapsedSeconds)}</span>
        <span>{formatTimeSeconds(-Math.abs(remainingSeconds))}</span>
      </div>
      {isLoading ? (
        <div className="bg-stripes-diagonal absolute inset-0 opacity-85" />
      ) : (
        <div
          className="surface-seekbar h-full transition-none"
          style={{ width: `${clamped}%` }}
        />
      )}
    </div>
  );
};

export const PlayerBarNowPlaying: FC<{
  title?: string;
  artist?: string;
  artworkUrl?: string;
  onTrackClick?: () => void;
  onArtistClick?: () => void;
  emptyLabel?: string;
}> = ({
  title,
  artist,
  artworkUrl,
  onTrackClick,
  onArtistClick,
  emptyLabel = 'No track playing',
}) => {
  if (!title) {
    return (
      <div className="flex items-center gap-3 opacity-60">
        <div className="border-border surface-muted flex size-11 items-center justify-center rounded-md border-(length:--border-width)">
          <Disc3 className="size-5 opacity-60" />
        </div>
        <span className="text-sm font-medium">{emptyLabel}</span>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="border-border surface-card size-11 shrink-0 overflow-hidden rounded-md border-(length:--border-width)">
        {artworkUrl ? (
          <img
            src={artworkUrl}
            alt={title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Disc3 className="size-5 opacity-50" />
          </div>
        )}
      </div>
      <div className="min-w-0">
        <button
          type="button"
          onClick={onTrackClick}
          className={cn(
            'block max-w-full truncate text-left text-sm font-bold',
            onTrackClick && 'cursor-pointer hover:underline',
          )}
        >
          {title}
        </button>
        {artist && (
          <button
            type="button"
            onClick={onArtistClick}
            className={cn(
              'block max-w-full truncate text-left text-xs opacity-75',
              onArtistClick && 'cursor-pointer hover:underline',
            )}
          >
            {artist}
          </button>
        )}
      </div>
    </div>
  );
};

export const PlayerBarControls: FC<{
  isPlaying: boolean;
  isShuffleActive: boolean;
  repeatMode: RepeatMode;
  isDiscoveryActive: boolean;
  isFavorite?: boolean;
  canFavorite?: boolean;
  onFavoriteToggle?: () => void;
  onPlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onShuffleToggle: () => void;
  onRepeatToggle: () => void;
  onDiscoveryToggle?: () => void;
}> = ({
  isPlaying,
  isShuffleActive,
  repeatMode,
  isDiscoveryActive,
  isFavorite = false,
  canFavorite = false,
  onFavoriteToggle,
  onPlayPause,
  onNext,
  onPrevious,
  onShuffleToggle,
  onRepeatToggle,
  onDiscoveryToggle,
}) => (
  <div className="flex items-center justify-center gap-1.5">
    {canFavorite && (
      <Tooltip content={isFavorite ? 'Remove from favorites' : 'Add to favorites'} side="top">
        <Button
          size="icon"
          variant="text"
          onClick={onFavoriteToggle}
          data-testid="player-favorite-button"
        >
          <Heart
            className={cn(
              'size-4',
              isFavorite && 'fill-accent-red text-accent-red',
            )}
          />
        </Button>
      </Tooltip>
    )}
    <Tooltip content={isShuffleActive ? 'Shuffle: on' : 'Shuffle: off'} side="top">
      <Button
        size="icon"
        variant={isShuffleActive ? 'default' : 'text'}
        onClick={onShuffleToggle}
        data-testid="player-shuffle-button"
      >
        <Shuffle className="size-4" />
      </Button>
    </Tooltip>
    <Button
      size="icon"
      variant="text"
      onClick={onPrevious}
      data-testid="player-previous-button"
    >
      <SkipBack className="size-4" />
    </Button>
    <Button
      size="icon"
      onClick={onPlayPause}
      data-testid={isPlaying ? 'player-pause-button' : 'player-play-button'}
    >
      {isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
    </Button>
    <Button
      size="icon"
      variant="text"
      onClick={onNext}
      data-testid="player-next-button"
    >
      <SkipForward className="size-4" />
    </Button>
    <Tooltip
      content={
        repeatMode === 'one'
          ? 'Repeat: one'
          : repeatMode === 'all'
            ? 'Repeat: all'
            : 'Repeat: off'
      }
      side="top"
    >
      <Button
        size="icon"
        variant={repeatMode !== 'off' ? 'default' : 'text'}
        onClick={onRepeatToggle}
        data-testid="player-repeat-button"
      >
        {repeatMode === 'one' ? (
          <Repeat1 className="size-4" />
        ) : (
          <Repeat className="size-4" />
        )}
      </Button>
    </Tooltip>
    {onDiscoveryToggle && (
      <Tooltip
        content={isDiscoveryActive ? 'Discovery radio: on' : 'Discovery radio: off'}
        side="top"
      >
        <Button
          size="icon"
          variant={isDiscoveryActive ? 'default' : 'text'}
          onClick={onDiscoveryToggle}
          data-testid="player-discovery-button"
        >
          <BoomBox className="size-4" />
        </Button>
      </Tooltip>
    )}
  </div>
);

export const PlayerBarVolume: FC<{
  volumePercent: number;
  isMuted: boolean;
  onVolumeChange: (percent: number) => void;
  onToggleMute: () => void;
  onOpenEqualizer?: () => void;
  eqActive?: boolean;
}> = ({
  volumePercent,
  isMuted,
  onVolumeChange,
  onToggleMute,
  onOpenEqualizer,
  eqActive = false,
}) => {
  const effectiveVolume = isMuted ? 0 : volumePercent;
  const VolumeIcon =
    effectiveVolume === 0 ? VolumeX : effectiveVolume < 50 ? Volume1 : Volume2;

  return (
    <div className="flex items-center justify-end gap-2">
      {onOpenEqualizer && (
        <Tooltip content="Equalizer" side="top">
          <Button
            size="icon-sm"
            variant={eqActive ? 'default' : 'text'}
            onClick={onOpenEqualizer}
            data-testid="player-eq-button"
          >
            <SlidersHorizontal className="size-4" />
          </Button>
        </Tooltip>
      )}
      <Button
        size="icon-sm"
        variant="text"
        onClick={onToggleMute}
        data-testid="player-mute-button"
      >
        <VolumeIcon className="size-4" />
      </Button>
      <div className="w-28">
        <Slider
          value={effectiveVolume}
          min={0}
          max={100}
          step={1}
          aria-label="Volume"
          data-testid="player-volume-slider"
          onChange={onVolumeChange}
        />
      </div>
    </div>
  );
};

export const PlayerBar: FC<{
  left: ReactNode;
  center: ReactNode;
  right: ReactNode;
}> = ({ left, center, right }) => (
  <footer className="surface-bottombar border-border grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 border-t-(length:--border-width) px-4 select-none">
    <div className="min-w-0">{left}</div>
    <div>{center}</div>
    <div className="min-w-0">{right}</div>
  </footer>
);
