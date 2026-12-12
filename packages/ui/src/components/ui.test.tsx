import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button/Button';
import { PlayerBarSeekBar } from './PlayerBar/PlayerBar';
import { QueuePanel } from './QueuePanel/QueuePanel';
import { TrackTable } from './TrackTable/TrackTable';

describe('@muse/ui components', () => {
  it('renders Button and fires clicks', () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Play</Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Play' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders PlayerBarSeekBar with formatted times', () => {
    render(
      <PlayerBarSeekBar
        progress={50}
        elapsedSeconds={90}
        remainingSeconds={90}
      />,
    );
    expect(screen.getByText('1:30')).toBeInTheDocument();
    expect(screen.getByText('-1:30')).toBeInTheDocument();
  });

  it('filters and plays tracks in TrackTable', () => {
    const onPlayTrack = vi.fn();
    render(
      <TrackTable
        showPlayAll
        tracks={[
          {
            title: 'Phosphor Gate',
            artists: [{ name: 'Neon Cascade', roles: [] }],
            durationMs: 247_000,
            source: { provider: 'demo', id: '1' },
          },
          {
            title: 'Paper Lanterns',
            artists: [{ name: 'Yuki Tanaka', roles: [] }],
            durationMs: 223_000,
            source: { provider: 'demo', id: '2' },
          },
        ]}
        onPlayTrack={onPlayTrack}
      />,
    );

    const filterInput = screen.getByPlaceholderText('Filter tracks');
    fireEvent.change(filterInput, { target: { value: 'Yuki' } });
    expect(screen.queryByText('Phosphor Gate')).not.toBeInTheDocument();
    expect(screen.getByText('Paper Lanterns')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Paper Lanterns'));
    expect(onPlayTrack).toHaveBeenCalledTimes(1);
  });

  it('shows empty state and queue items in QueuePanel', () => {
    const { rerender } = render(
      <QueuePanel
        items={[]}
        onSelectItem={() => undefined}
        onRemoveItem={() => undefined}
      />,
    );
    expect(screen.getByTestId('queue-empty')).toBeInTheDocument();

    rerender(
      <QueuePanel
        items={[
          {
            id: 'q1',
            status: 'success',
            addedAtIso: new Date().toISOString(),
            track: {
              title: 'Wing Beat',
              artists: [{ name: 'Moth & Signal', roles: [] }],
              durationMs: 198_000,
              source: { provider: 'demo', id: '3' },
            },
          },
        ]}
        currentItemId="q1"
        onSelectItem={() => undefined}
        onRemoveItem={() => undefined}
      />,
    );
    expect(screen.getByText('Wing Beat')).toBeInTheDocument();
  });
});
