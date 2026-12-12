import {
  formatArtistNames,
  formatDurationMs,
  pickArtwork,
  type HistoryEntry,
  type HistoryRange,
} from '@muse/core';
import {
  Box,
  Button,
  EmptyState,
  FavoriteButton,
  Pagination,
  Popover,
  Select,
  Tabs,
  ViewShell,
} from '@muse/ui';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Clock, Disc3, MoreHorizontal } from 'lucide-react';
import { useState, type FC } from 'react';

import { museApi } from '../api/museApi';
import { TrackMenuItems } from '../components/TrackMenuItems';
import { useFavorites } from '../hooks/useFavorites';
import { playbackService } from '../services/playbackService';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function groupByDay(entries: HistoryEntry[]) {
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86_400_000).toDateString();
  const groups = new Map<string, HistoryEntry[]>();

  for (const entry of entries) {
    const d = new Date(entry.playedAtIso);
    const label =
      d.toDateString() === today
        ? 'Today'
        : d.toDateString() === yesterday
          ? 'Yesterday'
          : d.toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            });
    const list = groups.get(label) ?? [];
    list.push(entry);
    groups.set(label, list);
  }
  return [...groups.entries()];
}

const HistoryStatsPanel: FC = () => {
  const [range, setRange] = useState<HistoryRange>('30d');
  const { data: stats } = useQuery({
    queryKey: ['history-stats', range],
    queryFn: () => museApi.getHistoryStats(range),
  });

  if (!stats || stats.playCount === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="size-8" />}
        title="No listening data yet"
        description="Tracks you listen to will show up in your listening stats."
        className="flex-1"
      />
    );
  }

  const maxHour = Math.max(1, ...stats.byHour);
  const maxWeekday = Math.max(1, ...stats.byWeekday);
  const totalMinutes = Math.round(stats.totalListeningMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;

  // Build 14-week calendar grid
  const calendarCells: Array<{ date: string; count: number }> = [];
  for (let offset = 97; offset >= 0; offset--) {
    const dateStr = new Date(Date.now() - offset * 86_400_000)
      .toISOString()
      .slice(0, 10);
    calendarCells.push({
      date: dateStr,
      count: stats.calendarDays[dateStr] ?? 0,
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <Box variant="primary" className="px-4 py-2.5">
            <div className="text-xs font-bold uppercase opacity-70">
              Listening time
            </div>
            <div className="font-heading text-2xl font-extrabold">
              {hours > 0 ? `${hours}h ${mins}m` : `${mins}m`} ({stats.playCount}{' '}
              plays)
            </div>
          </Box>
          <Box variant="accentPurple" className="px-4 py-2.5">
            <div className="text-xs font-bold uppercase opacity-70">
              Busiest hour
            </div>
            <div className="font-heading text-2xl font-extrabold">
              {stats.busiestHour !== null
                ? `${String(stats.busiestHour).padStart(2, '0')}:00`
                : '—'}
            </div>
          </Box>
        </div>

        <div className="w-44">
          <Select
            value={range}
            onValueChange={(v) => setRange(v as HistoryRange)}
            options={[
              { value: '7d', label: 'Last 7 days' },
              { value: '30d', label: 'Last 30 days' },
              { value: '90d', label: 'Last 90 days' },
              { value: '12m', label: 'Last 12 months' },
              { value: 'all', label: 'All time' },
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Box className="p-4">
          <h3 className="mb-3 text-sm font-extrabold">Time of day</h3>
          <div className="flex h-28 items-end gap-1">
            {stats.byHour.map((count, hour) => (
              <div
                key={hour}
                title={`${hour}:00 — ${count} plays`}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <div
                  className="surface-primary border-border w-full rounded-t-xs border"
                  style={{
                    height: `${Math.max(4, Math.round((count / maxHour) * 88))}px`,
                  }}
                />
                {hour % 6 === 0 && (
                  <span className="font-mono text-[10px] opacity-65">{hour}</span>
                )}
              </div>
            ))}
          </div>
        </Box>

        <Box className="p-4">
          <h3 className="mb-3 text-sm font-extrabold">Day of week</h3>
          <div className="flex h-28 items-end gap-2">
            {stats.byWeekday.map((count, idx) => (
              <div
                key={WEEKDAYS[idx]}
                className="flex flex-1 flex-col items-center gap-1"
              >
                <div
                  className="surface-accent-cyan border-border w-full rounded-t-sm border"
                  style={{
                    height: `${Math.max(6, Math.round((count / maxWeekday) * 88))}px`,
                  }}
                />
                <span className="font-mono text-[10px] font-bold">
                  {WEEKDAYS[idx]}
                </span>
              </div>
            ))}
          </div>
        </Box>
      </div>

      <Box className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-extrabold">Listening calendar (last 14 weeks)</h3>
          <div className="flex items-center gap-1 text-[11px] opacity-70">
            <span>Less</span>
            <span className="border-border size-3 rounded-xs border bg-foreground/10" />
            <span className="border-border bg-primary/50 size-3 rounded-xs border" />
            <span className="border-border surface-primary size-3 rounded-xs border" />
            <span>More</span>
          </div>
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto">
          {calendarCells.map((cell) => (
            <div
              key={cell.date}
              title={`${cell.date}: ${cell.count} play(s)`}
              className={`border-border/40 size-3.5 rounded-xs border ${
                cell.count === 0
                  ? 'bg-foreground/10'
                  : cell.count < 3
                    ? 'bg-primary/55'
                    : 'surface-primary'
              }`}
            />
          ))}
        </div>
      </Box>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Box className="p-4">
          <h3 className="mb-3 text-sm font-extrabold">Top artists</h3>
          <div className="space-y-2">
            {stats.topArtists.slice(0, 5).map((item, idx) => (
              <div key={item.name} className="flex items-center gap-2 text-sm">
                <span className="w-4 font-mono text-xs opacity-60">{idx + 1}</span>
                <span className="flex-1 truncate font-medium">{item.name}</span>
                <span className="font-mono text-xs opacity-75">{item.count}</span>
              </div>
            ))}
          </div>
        </Box>
        <Box className="p-4">
          <h3 className="mb-3 text-sm font-extrabold">Top albums</h3>
          <div className="space-y-2">
            {stats.topAlbums.slice(0, 5).map((item, idx) => (
              <div key={item.title} className="flex items-center gap-2 text-sm">
                <span className="w-4 font-mono text-xs opacity-60">{idx + 1}</span>
                <span className="flex-1 truncate font-medium">{item.title}</span>
                <span className="font-mono text-xs opacity-75">{item.count}</span>
              </div>
            ))}
          </div>
        </Box>
        <Box className="p-4">
          <h3 className="mb-3 text-sm font-extrabold">Top tracks</h3>
          <div className="space-y-2">
            {stats.topTracks.slice(0, 5).map((item, idx) => (
              <div
                key={`${item.artist}-${item.title}`}
                onClick={() => void playbackService.playSingleTrack(item.track)}
                className="flex cursor-pointer items-center gap-2 text-sm hover:underline"
              >
                <span className="w-4 font-mono text-xs opacity-60">{idx + 1}</span>
                <span className="flex-1 truncate font-medium">{item.title}</span>
                <span className="font-mono text-xs opacity-75">{item.count}</span>
              </div>
            ))}
          </div>
        </Box>
      </div>
    </div>
  );
};

const HistoryListPanel: FC = () => {
  const [page, setPage] = useState(1);
  const { isTrackFavorite, toggleTrack } = useFavorites();

  const { data } = useQuery({
    queryKey: ['history', page],
    queryFn: () => museApi.getHistory(page, 30),
  });

  const entries = data?.entries ?? [];
  if (entries.length === 0) {
    return (
      <EmptyState
        icon={<Clock className="size-8" />}
        title="Nothing played yet"
        description="Tracks you play will appear here."
        className="flex-1"
      />
    );
  }

  const groups = groupByDay(entries);

  return (
    <div className="flex flex-col gap-5">
      {groups.map(([dayLabel, dayEntries]) => (
        <section key={dayLabel} className="flex flex-col gap-2">
          <h2 className="font-heading text-xl font-extrabold">{dayLabel}</h2>
          <div className="border-border surface-muted overflow-hidden rounded-md border-(length:--border-width)">
            {dayEntries.map((entry) => {
              const cover = pickArtwork(entry.track.artwork, 'cover', 100)?.url;
              const time = new Date(entry.playedAtIso).toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              });
              return (
                <div
                  key={entry.id}
                  onClick={() =>
                    void playbackService.playSingleTrack(entry.track)
                  }
                  className="border-border/35 flex cursor-pointer items-center gap-3 border-b px-3 py-2 last:border-b-0 hover:bg-primary/25"
                >
                  <div onClick={(e) => e.stopPropagation()}>
                    <FavoriteButton
                      size="sm"
                      isFavorite={isTrackFavorite(entry.track)}
                      onToggle={() => toggleTrack(entry.track)}
                    />
                  </div>
                  <div className="border-border surface-card size-9 shrink-0 overflow-hidden rounded-sm border">
                    {cover ? (
                      <img
                        src={cover}
                        alt={entry.track.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Disc3 className="size-4 opacity-40" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1 font-medium">
                    {formatArtistNames(entry.track.artists)}
                  </div>
                  <div className="min-w-0 flex-1 font-bold">
                    {entry.track.title}
                  </div>
                  <div className="font-mono text-xs opacity-70">
                    {formatDurationMs(entry.track.durationMs)}
                  </div>
                  <div className="w-20 text-right font-mono text-xs opacity-75">
                    {time}
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Popover
                      anchor="bottom end"
                      trigger={
                        <Button size="icon-sm" variant="text">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      }
                    >
                      <Popover.Menu>
                        <TrackMenuItems track={entry.track} />
                      </Popover.Menu>
                    </Popover>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
      <Pagination
        page={page}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
      />
    </div>
  );
};

export const HistoryView: FC = () => {
  const [tab, setTab] = useState(1);

  return (
    <ViewShell data-testid="history-view" title="History">
      <Tabs
        selectedIndex={tab}
        onChange={setTab}
        items={[
          {
            id: 'stats',
            label: 'Stats',
            content: <HistoryStatsPanel />,
          },
          {
            id: 'list',
            label: 'Listening history',
            content: <HistoryListPanel />,
          },
        ]}
      />
    </ViewShell>
  );
};
