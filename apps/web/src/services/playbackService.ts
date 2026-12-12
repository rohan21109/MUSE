import { audioEngine } from '@muse/audio';
import { formatArtistNames, pickArtwork, type QueueItem, type Track } from '@muse/core';
import { toast } from 'sonner';

import { museApi } from '../api/museApi';
import { useLogStore } from '../stores/logStore';
import { useQueueStore } from '../stores/queueStore';
import { useSettingsStore } from '../stores/settingsStore';

class PlaybackService {
  private initialized = false;
  private resolveGeneration = 0;

  init(): void {
    if (this.initialized) return;
    this.initialized = true;

    const settings = useSettingsStore.getState();
    audioEngine.setVolume(settings.volume);
    audioEngine.setMuted(settings.muted);
    audioEngine.setAllEqBands(settings.eqBands);

    audioEngine.setCallbacks({
      onStatusChange: (status) => {
        useQueueStore.getState().setPlaybackState({ status });
        this.syncRemote();
      },
      onTimeUpdate: (positionSec, durationSec) => {
        useQueueStore.getState().setPlaybackState({
          positionSec,
          durationSec:
            durationSec > 0
              ? durationSec
              : (useQueueStore.getState().getCurrentItem()?.track.durationMs ?? 0) /
                1000,
        });
      },
      onEnded: () => {
        void this.handleTrackEnded();
      },
      onError: (message) => {
        const current = useQueueStore.getState().getCurrentItem();
        useLogStore.getState().add('error', 'playback', message);
        if (current) {
          useQueueStore.getState().updateItem(current.id, {
            status: 'error',
            error: message,
          });
          void this.tryNextCandidateOrAdvance(current.id);
        }
      },
    });
  }

  private async tryNextCandidateOrAdvance(itemId: string): Promise<void> {
    const item = useQueueStore.getState().items.find((i) => i.id === itemId);
    const activeId = useQueueStore.getState().activeCandidateId;
    const candidates = item?.track.streamCandidates ?? [];
    const failedIdx = candidates.findIndex((c) => c.id === activeId);
    if (failedIdx >= 0 && candidates[failedIdx + 1]) {
      const nextCand = candidates[failedIdx + 1];
      if (nextCand.stream?.url) {
        useLogStore
          .getState()
          .add('info', 'stream', `Falling back to candidate: ${nextCand.title}`);
        useQueueStore.getState().setPlaybackState({ activeCandidateId: nextCand.id });
        await audioEngine.loadAndPlay(
          nextCand.stream.url,
          (nextCand.durationMs ?? item?.track.durationMs ?? 240_000) / 1000,
          true,
        );
        return;
      }
    }
    toast.error('Stream failed; advancing to next track');
    await this.next();
  }

  async playTrackList(tracks: Track[], startIndex = 0): Promise<void> {
    if (tracks.length === 0) return;
    const item = useQueueStore.getState().replaceAndPlay(tracks, startIndex);
    if (item) {
      await this.resolveAndPlayItem(item, true);
    }
  }

  async playSingleTrack(track: Track): Promise<void> {
    await this.playTrackList([track], 0);
  }

  async playQueueItem(itemId: string): Promise<void> {
    useQueueStore.getState().selectItem(itemId);
    const item = useQueueStore.getState().items.find((i) => i.id === itemId);
    if (item) {
      await this.resolveAndPlayItem(item, true);
    }
  }

  async selectCandidate(itemId: string, candidateId: string): Promise<void> {
    const item = useQueueStore.getState().items.find((i) => i.id === itemId);
    const cand = item?.track.streamCandidates?.find((c) => c.id === candidateId);
    if (!item || !cand?.stream?.url) return;

    useQueueStore.getState().selectItem(itemId);
    useQueueStore.getState().setPlaybackState({ activeCandidateId: cand.id });
    useQueueStore.getState().updateItem(itemId, { status: 'loading', error: undefined });
    await audioEngine.loadAndPlay(
      cand.stream.url,
      (cand.durationMs ?? item.track.durationMs ?? 240_000) / 1000,
      true,
    );
    useQueueStore.getState().updateItem(itemId, { status: 'success' });
  }

  async resolveAndPlayItem(item: QueueItem, autoPlay = true): Promise<void> {
    const generation = ++this.resolveGeneration;
    const { updateItem, setCandidates, setPlaybackState } = useQueueStore.getState();
    const streamingProvider = useSettingsStore.getState().activeProviders.streaming;

    updateItem(item.id, { status: 'loading', error: undefined });
    setPlaybackState({ status: 'loading', positionSec: 0 });
    useLogStore
      .getState()
      .add(
        'info',
        'stream',
        `Resolving stream for "${item.track.title}" by ${formatArtistNames(item.track.artists)}`,
      );

    try {
      const resolved = await museApi.resolveStreams(item.track, streamingProvider);
      if (generation !== this.resolveGeneration) return;

      const firstValid = resolved.candidates.find((c) => !c.failed && c.stream?.url);
      setCandidates(item.id, resolved.candidates, firstValid?.id ?? null);
      setPlaybackState({
        verificationStatus: useSettingsStore.getState().streamVerificationEnabled
          ? resolved.verificationStatus
          : 'unverified',
      });

      if (!firstValid?.stream?.url) {
        updateItem(item.id, { status: 'error', error: 'No stream available' });
        setPlaybackState({ status: 'error' });
        return;
      }

      await audioEngine.loadAndPlay(
        firstValid.stream.url,
        (firstValid.durationMs ?? item.track.durationMs ?? 240_000) / 1000,
        autoPlay,
      );
      if (generation !== this.resolveGeneration) return;

      updateItem(item.id, { status: 'success', error: undefined });
      if (autoPlay && useSettingsStore.getState().recordHistory) {
        void museApi.recordHistory(item.track, item.track.durationMs);
      }
      this.syncRemote();
    } catch (error) {
      if (generation !== this.resolveGeneration) return;
      const msg = error instanceof Error ? error.message : 'Stream resolution failed';
      useLogStore.getState().add('error', 'stream', msg);
      updateItem(item.id, { status: 'error', error: msg });
      setPlaybackState({ status: 'error' });
    }
  }

  async togglePlayPause(): Promise<void> {
    const { status, getCurrentItem, items } = useQueueStore.getState();
    if (status === 'playing') {
      audioEngine.pause();
      return;
    }
    if (status === 'paused') {
      await audioEngine.play();
      return;
    }
    const target = getCurrentItem() ?? items[0];
    if (target) {
      await this.playQueueItem(target.id);
    }
  }

  async next(): Promise<void> {
    const { items, currentItemId } = useQueueStore.getState();
    const { shuffleEnabled, repeatMode, discoveryEnabled } = useSettingsStore.getState();
    if (items.length === 0) return;

    const currentIdx = items.findIndex((i) => i.id === currentItemId);
    let nextItem: QueueItem | undefined;

    if (shuffleEnabled && items.length > 1) {
      const pool = items.filter((i) => i.id !== currentItemId);
      nextItem = pool[Math.floor(Math.random() * pool.length)];
    } else if (currentIdx >= 0 && currentIdx < items.length - 1) {
      nextItem = items[currentIdx + 1];
    } else if (repeatMode === 'all') {
      nextItem = items[0];
    } else if (discoveryEnabled) {
      const seedTrack = items[currentIdx]?.track;
      const { tracks } = await museApi.recommendDiscovery(seedTrack).catch(() => ({
        tracks: [] as Track[],
      }));
      const fresh = tracks.find(
        (t) => !items.some((q) => q.track.title === t.title),
      );
      if (fresh) {
        const [added] = useQueueStore.getState().addTracks([fresh]);
        nextItem = added;
        toast.info(`Discovery queued: ${fresh.title}`);
      }
    }

    if (nextItem) {
      await this.playQueueItem(nextItem.id);
    } else {
      audioEngine.stop();
    }
  }

  async previous(): Promise<void> {
    const { items, currentItemId, positionSec } = useQueueStore.getState();
    if (positionSec > 3) {
      audioEngine.seekTo(0);
      return;
    }
    const currentIdx = items.findIndex((i) => i.id === currentItemId);
    if (currentIdx > 0) {
      await this.playQueueItem(items[currentIdx - 1].id);
    } else if (items.length > 0) {
      audioEngine.seekTo(0);
    }
  }

  private async handleTrackEnded(): Promise<void> {
    const { repeatMode } = useSettingsStore.getState();
    if (repeatMode === 'one') {
      audioEngine.seekTo(0);
      await audioEngine.play();
      return;
    }
    await this.next();
  }

  seekPercent(percent: number): void {
    const { durationSec } = useQueueStore.getState();
    if (durationSec > 0) {
      audioEngine.seekTo((percent / 100) * durationSec);
    }
  }

  seekRelative(deltaSeconds: number): void {
    const { positionSec, durationSec } = useQueueStore.getState();
    if (durationSec > 0) {
      audioEngine.seekTo(Math.max(0, Math.min(durationSec, positionSec + deltaSeconds)));
    }
  }

  setVolumePercent(percent: number): void {
    const vol = Math.max(0, Math.min(1, percent / 100));
    useSettingsStore.getState().setSetting('volume', vol);
    if (vol > 0 && useSettingsStore.getState().muted) {
      useSettingsStore.getState().setSetting('muted', false);
      audioEngine.setMuted(false);
    }
    audioEngine.setVolume(vol);
  }

  toggleMute(): void {
    const nextMuted = !useSettingsStore.getState().muted;
    useSettingsStore.getState().setSetting('muted', nextMuted);
    audioEngine.setMuted(nextMuted);
  }

  clearQueue(): void {
    audioEngine.stop();
    useQueueStore.getState().clearQueue();
    this.syncRemote();
  }

  syncRemote(): void {
    if (!useSettingsStore.getState().jamEnabled) return;
    const state = useQueueStore.getState();
    const current = state.getCurrentItem();
    void museApi.syncRemoteState({
      status: state.status,
      trackTitle: current?.track.title,
      trackArtist: current ? formatArtistNames(current.track.artists) : undefined,
      artworkUrl: current ? pickArtwork(current.track.artwork, 'cover', 300)?.url : undefined,
      positionSec: state.positionSec,
      durationSec: state.durationSec,
      queue: state.items.slice(0, 20).map((item) => ({
        id: item.id,
        title: item.track.title,
        artist: formatArtistNames(item.track.artists),
        isCurrent: item.id === state.currentItemId,
      })),
    });
  }
}

export const playbackService = new PlaybackService();
