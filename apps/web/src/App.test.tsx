import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { App } from './App';

describe('Muse App integration', () => {
  it('renders shell, navigates across sidebar views, and opens Preferences modal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          providerId: 'muse-studio',
          providerName: 'Muse Studio',
          editorialPlaylists: [],
          topArtists: [],
          topAlbums: [],
          newReleases: [],
          topTracks: [],
          playlists: [],
          folders: [],
          tracks: [],
          albums: [],
          artists: [],
          providers: [],
          localFolders: [],
          commands: [],
        }),
      }),
    );

    render(<App />);

    expect(screen.getByTestId('dashboard-view')).toBeInTheDocument();
    expect(screen.getByTestId('global-search-input')).toBeInTheDocument();
    expect(screen.getByTestId('player-seek-bar')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Playlists'));
    expect(await screen.findByTestId('playlists-view')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Sources'));
    expect(await screen.findByTestId('sources-view')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('open-preferences-button'));
    expect(await screen.findByTestId('settings-modal')).toBeInTheDocument();
  });
});
