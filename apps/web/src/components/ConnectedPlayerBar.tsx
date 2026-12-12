import {
  audioEngine,
  EQ_FREQUENCIES,
  EQ_PRESETS,
} from '@muse/audio';
import {
  formatArtistNames,
  pickArtwork,
  type RepeatMode,
} from '@muse/core';
import {
  Button,
  Dialog,
  PlayerBar,
  PlayerBarControls,
  PlayerBarNowPlaying,
  PlayerBarSeekBar,
  PlayerBarVolume,
  Select,
  Slider,
} from '@muse/ui';
import { useQuery } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import type { FC } from 'react';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';
import { useFavorites } from '../hooks/useFavorites';
import { playbackService } from '../services/playbackService';
import { useLayoutStore } from '../stores/layoutStore';
import { useQueueStore } from '../stores/queueStore';
import { useRouterStore } from '../stores/routerStore';
import { useSettingsStore } from '../stores/settingsStore';

export const ConnectedPlayerBar: FC = () => {
  const navigate = useRouterStore((s) => s.navigate);
  const { items, currentItemId, status, positionSec, durationSec } =
    useQueueStore();
  const {
    shuffleEnabled,
    repeatMode,
    discoveryEnabled,
    volume,
    muted,
    eqBands,
    eqPreset,
    setSetting,
    setEqBand,
    setEqPreset,
  } = useSettingsStore();
  const { eqOpen, setEqOpen, jamDialogOpen, setJamDialogOpen } = useLayoutStore();
  const { isTrackFavorite, toggleTrack } = useFavorites();

  const { data: health } = useQuery({
    queryKey: ['health'],
    queryFn: museApi.getHealth,
    enabled: jamDialogOpen,
  });

  const currentItem = items.find((i) => i.id === currentItemId);
  const currentTrack = currentItem?.track;
  const isLoading = status === 'loading' || currentItem?.status === 'loading';
  const progress =
    durationSec > 0 ? Math.min(100, (positionSec / durationSec) * 100) : 0;
  const remaining = Math.max(0, durationSec - positionSec);

  const cycleRepeat = () => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    const next = order[(order.indexOf(repeatMode) + 1) % order.length];
    setSetting('repeatMode', next);
  };

  const eqActive = eqBands.some((gain) => gain !== 0);

  return (
    <>
      <div>
        <PlayerBarSeekBar
          progress={progress}
          elapsedSeconds={positionSec}
          remainingSeconds={remaining}
          isLoading={isLoading}
          onSeek={(pct) => playbackService.seekPercent(pct)}
        />
        <PlayerBar
          left={
            <PlayerBarNowPlaying
              title={currentTrack?.title}
              artist={
                currentTrack ? formatArtistNames(currentTrack.artists) : undefined
              }
              artworkUrl={
                currentTrack
                  ? pickArtwork(currentTrack.artwork, 'cover', 150)?.url
                  : undefined
              }
              onTrackClick={
                currentTrack?.album?.source
                  ? () =>
                      navigate({
                        name: 'album',
                        provider: currentTrack.album!.source.provider,
                        albumId: currentTrack.album!.source.id,
                      })
                  : undefined
              }
              onArtistClick={
                currentTrack?.artists[0]?.source
                  ? () =>
                      navigate({
                        name: 'artist',
                        provider: currentTrack.artists[0].source!.provider,
                        artistId: currentTrack.artists[0].source!.id,
                      })
                  : undefined
              }
            />
          }
          center={
            <PlayerBarControls
              isPlaying={status === 'playing'}
              isShuffleActive={shuffleEnabled}
              repeatMode={repeatMode}
              isDiscoveryActive={discoveryEnabled}
              canFavorite={Boolean(currentTrack)}
              isFavorite={currentTrack ? isTrackFavorite(currentTrack) : false}
              onFavoriteToggle={
                currentTrack ? () => toggleTrack(currentTrack) : undefined
              }
              onPlayPause={() => void playbackService.togglePlayPause()}
              onNext={() => void playbackService.next()}
              onPrevious={() => void playbackService.previous()}
              onShuffleToggle={() => setSetting('shuffleEnabled', !shuffleEnabled)}
              onRepeatToggle={cycleRepeat}
              onDiscoveryToggle={() =>
                setSetting('discoveryEnabled', !discoveryEnabled)
              }
            />
          }
          right={
            <PlayerBarVolume
              volumePercent={Math.round(volume * 100)}
              isMuted={muted}
              onVolumeChange={(pct) => playbackService.setVolumePercent(pct)}
              onToggleMute={() => playbackService.toggleMute()}
              onOpenEqualizer={() => setEqOpen(true)}
              eqActive={eqActive}
            />
          }
        />
      </div>

      {/* Equalizer Dialog */}
      <Dialog.Root
        isOpen={eqOpen}
        onClose={() => setEqOpen(false)}
        className="max-w-2xl"
      >
        <div className="flex items-center justify-between gap-4">
          <Dialog.Title>10-Band Audio Equalizer</Dialog.Title>
          <div className="w-44">
            <Select
              value={eqPreset}
              options={[
                ...Object.keys(EQ_PRESETS).map((name) => ({
                  value: name,
                  label: name,
                })),
                ...(eqPreset === 'Custom'
                  ? [{ value: 'Custom', label: 'Custom' }]
                  : []),
              ]}
              onValueChange={(preset) => {
                const gains = EQ_PRESETS[preset];
                if (gains) {
                  setEqPreset(preset, gains);
                  audioEngine.setAllEqBands(gains);
                }
              }}
            />
          </div>
        </div>
        <div className="mt-6 grid grid-cols-10 gap-2">
          {EQ_FREQUENCIES.map((band, idx) => {
            const gain = eqBands[idx] ?? 0;
            return (
              <div key={band.label} className="flex flex-col items-center gap-2">
                <span className="font-mono text-[11px] font-bold">
                  {gain > 0 ? `+${gain}` : gain}dB
                </span>
                <div className="w-full px-1">
                  <Slider
                    min={-12}
                    max={12}
                    step={1}
                    value={gain}
                    onChange={(val) => {
                      setEqBand(idx, val);
                      audioEngine.setEqBand(idx, val);
                    }}
                  />
                </div>
                <span className="font-mono text-[11px] opacity-75">
                  {band.label}
                </span>
              </div>
            );
          })}
        </div>
        <Dialog.Actions>
          <Button
            variant="secondary"
            onClick={() => {
              setEqPreset('Flat', EQ_PRESETS.Flat);
              audioEngine.setAllEqBands(EQ_PRESETS.Flat);
            }}
          >
            Reset Flat
          </Button>
          <Dialog.Close onClose={() => setEqOpen(false)}>Done</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Root>

      {/* Muse Jam Remote QR Dialog */}
      <Dialog.Root
        isOpen={jamDialogOpen}
        onClose={() => setJamDialogOpen(false)}
      >
        <Dialog.Title>Muse Jam Remote Control</Dialog.Title>
        <Dialog.Description>
          Scan the QR code or open the remote URL on your phone on the same Wi-Fi
          to control playback and view the queue.
        </Dialog.Description>
        <div className="mt-5 flex flex-col items-center gap-3">
          <div className="border-border shadow-shadow rounded-lg border-(length:--border-width) bg-white p-3">
            <QRCodeSVG
              value={health?.remoteUrl ?? `${window.location.origin}/remote`}
              size={172}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const url = health?.remoteUrl ?? `${window.location.origin}/remote`;
              void navigator.clipboard.writeText(url);
              toast.success('Copied Muse Jam URL');
            }}
            className="border-border surface-muted cursor-pointer rounded-md border-(length:--border-width) px-3 py-1.5 font-mono text-xs font-bold hover:underline"
          >
            {health?.remoteUrl ?? `${window.location.origin}/remote`}
          </button>
        </div>
        <Dialog.Actions>
          <Dialog.Close onClose={() => setJamDialogOpen(false)}>Close</Dialog.Close>
        </Dialog.Actions>
      </Dialog.Root>
    </>
  );
};
