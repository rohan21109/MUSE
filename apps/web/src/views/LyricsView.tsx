import { audioEngine } from '@muse/audio';
import { formatArtistNames } from '@muse/core';
import {
  Button,
  EmptyState,
  Select,
  Stepper,
  Toggle,
  ViewShell,
} from '@muse/ui';
import { useQuery } from '@tanstack/react-query';
import { MicVocal, Music2 } from 'lucide-react';
import { useEffect, useRef, useState, type FC } from 'react';

import { museApi } from '../api/museApi';
import { useQueueStore } from '../stores/queueStore';
import { useSettingsStore } from '../stores/settingsStore';

export const LyricsView: FC = () => {
  const { items, currentItemId, positionSec } = useQueueStore();
  const {
    lyricsTextSize,
    lyricsAutoScroll,
    lyricsOffsetMs,
    setSetting,
  } = useSettingsStore();

  const currentTrack = items.find((i) => i.id === currentItemId)?.track;
  const [selectedDocIndex, setSelectedDocIndex] = useState(0);
  const activeLineRef = useRef<HTMLButtonElement>(null);

  const { data } = useQuery({
    queryKey: [
      'lyrics',
      currentTrack?.title,
      currentTrack ? formatArtistNames(currentTrack.artists) : '',
    ],
    queryFn: () =>
      museApi.getLyrics({
        title: currentTrack!.title,
        artist: formatArtistNames(currentTrack!.artists),
        album: currentTrack!.album?.title,
        durationSec: currentTrack!.durationMs
          ? currentTrack!.durationMs / 1000
          : undefined,
      }),
    enabled: Boolean(currentTrack),
  });

  const documents = data?.documents ?? [];
  const activeDoc = documents[selectedDocIndex] ?? documents[0];
  const currentTimeMs = positionSec * 1000 + lyricsOffsetMs;

  const activeLineIdx =
    activeDoc?.type === 'lineSynced' || activeDoc?.type === 'wordSynced'
      ? activeDoc.lines.findIndex(
          (line) =>
            line.startMs !== undefined &&
            line.endMs !== undefined &&
            currentTimeMs >= line.startMs &&
            currentTimeMs < line.endMs,
        )
      : -1;

  useEffect(() => {
    if (lyricsAutoScroll && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLineIdx, lyricsAutoScroll]);

  if (!currentTrack) {
    return (
      <ViewShell data-testid="lyrics-view">
        <EmptyState
          icon={<MicVocal className="size-8" />}
          title="Nothing is playing"
          description="Play a track to see its synced or plain lyrics here."
          className="flex-1"
        />
      </ViewShell>
    );
  }

  return (
    <ViewShell data-testid="lyrics-view" scrollClassName="gap-4">
      <div className="border-border surface-background sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b pb-3">
        <div className="w-48">
          <Select
            value={String(selectedDocIndex)}
            onValueChange={(v) => setSelectedDocIndex(Number(v))}
            options={
              documents.length > 0
                ? documents.map((doc, idx) => ({
                    value: String(idx),
                    label: doc.providerName,
                  }))
                : [{ value: '0', label: 'Searching...' }]
            }
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <Button
              size="xs"
              variant="secondary"
              onClick={() =>
                setSetting('lyricsTextSize', Math.max(16, lyricsTextSize - 2))
              }
            >
              A↓
            </Button>
            <Button
              size="xs"
              variant="secondary"
              onClick={() =>
                setSetting('lyricsTextSize', Math.min(40, lyricsTextSize + 2))
              }
            >
              A↑
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold">Auto-scroll</span>
            <Toggle
              checked={lyricsAutoScroll}
              onChange={(checked) => setSetting('lyricsAutoScroll', checked)}
            />
          </div>

          <Stepper
            valueLabel={`${(lyricsOffsetMs / 1000).toFixed(1)} s`}
            onDecrement={() => setSetting('lyricsOffsetMs', lyricsOffsetMs - 200)}
            onIncrement={() => setSetting('lyricsOffsetMs', lyricsOffsetMs + 200)}
          />
        </div>
      </div>

      {activeDoc?.type === 'instrumental' && (
        <EmptyState
          icon={<Music2 className="size-8" />}
          title="Instrumental"
          description="This track has no lyrics."
          className="flex-1"
        />
      )}

      {activeDoc && activeDoc.type !== 'instrumental' && (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 py-4">
          {activeDoc.lines.map((line, idx) => {
            const isCurrent = idx === activeLineIdx;
            const isPast = activeLineIdx >= 0 && idx < activeLineIdx;
            const lineText = line.segments.map((s) => s.text).join('');
            return (
              <button
                key={`${idx}-${lineText.slice(0, 12)}`}
                ref={isCurrent ? activeLineRef : undefined}
                type="button"
                onClick={() => {
                  if (line.startMs !== undefined) {
                    audioEngine.seekTo(line.startMs / 1000);
                  }
                }}
                style={{ fontSize: `${lyricsTextSize}px` }}
                className={`w-fit cursor-pointer rounded-sm px-1.5 py-0.5 text-left leading-snug font-extrabold transition-all ${
                  isCurrent
                    ? 'surface-primary text-foreground scale-[1.01]'
                    : isPast
                      ? 'opacity-45 hover:opacity-80'
                      : 'opacity-70 hover:opacity-100'
                }`}
              >
                {lineText}
              </button>
            );
          })}
        </div>
      )}
    </ViewShell>
  );
};
