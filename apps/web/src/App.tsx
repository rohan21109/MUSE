/**
 * Muse — Personal Music Workstation
 * @author Rohan Prasad (rohan21109)
 */
import { applyThemeState, MARKETPLACE_THEMES } from '@muse/themes';
import {
  PlayerShell,
  PlayerWorkspace,
  SidebarNavigation,
  SidebarNavigationItem,
} from '@muse/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Cable,
  Disc,
  Gauge,
  History,
  ListMusic,
  MicVocal,
  Music,
  Settings,
  User,
} from 'lucide-react';
import { useEffect, type FC } from 'react';
import { Toaster } from 'sonner';

import { museApi } from './api/museApi';
import { ConnectedPlayerBar } from './components/ConnectedPlayerBar';
import {
  ConnectedQueuePanel,
  ConnectedStreamVerification,
  QueueHeaderActions,
} from './components/ConnectedQueuePanel';
import { ConnectedTopBar } from './components/ConnectedTopBar';
import { playbackService } from './services/playbackService';
import { useLayoutStore } from './stores/layoutStore';
import { useRouterStore } from './stores/routerStore';
import { useSettingsStore } from './stores/settingsStore';
import { AlbumView } from './views/AlbumView';
import { ArtistView } from './views/ArtistView';
import { DashboardView } from './views/DashboardView';
import {
  FavoriteAlbumsView,
  FavoriteArtistsView,
  FavoriteTracksView,
} from './views/FavoritesView';
import { HistoryView } from './views/HistoryView';
import { LyricsView } from './views/LyricsView';
import { PlaylistDetailView, PlaylistsView } from './views/PlaylistsView';
import { SearchView } from './views/SearchView';
import { SettingsModal } from './views/SettingsModal';
import { SourcesView } from './views/SourcesView';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: 1,
    },
  },
});

function formatEventCombo(event: KeyboardEvent): string {
  const parts: string[] = [];
  if (event.ctrlKey) parts.push('Ctrl');
  if (event.shiftKey) parts.push('Shift');
  if (event.altKey) parts.push('Alt');
  const key = event.key === ' ' ? 'Space' : event.key;
  parts.push(key.length === 1 ? key.toUpperCase() : key);
  return parts.join('+');
}

const WorkspaceContent: FC = () => {
  const current = useRouterStore((s) => s.current);

  switch (current.name) {
    case 'dashboard':
      return <DashboardView />;
    case 'search':
      return <SearchView query={current.query} />;
    case 'favorites-albums':
      return <FavoriteAlbumsView />;
    case 'favorites-tracks':
      return <FavoriteTracksView />;
    case 'favorites-artists':
      return <FavoriteArtistsView />;
    case 'playlists':
      return <PlaylistsView folderId={current.folderId} />;
    case 'playlist-detail':
      return <PlaylistDetailView playlistId={current.playlistId} />;
    case 'history':
      return <HistoryView />;
    case 'lyrics':
      return <LyricsView />;
    case 'sources':
      return <SourcesView />;
    case 'artist':
      return (
        <ArtistView provider={current.provider} artistId={current.artistId} />
      );
    case 'album':
      return <AlbumView provider={current.provider} albumId={current.albumId} />;
  }
};

export const AppShell: FC = () => {
  const { current, navigate } = useRouterStore();
  const {
    leftSidebar,
    rightSidebar,
    setLeftWidth,
    setRightWidth,
    toggleLeftSidebar,
    toggleRightSidebar,
    openSettings,
  } = useLayoutStore();
  const {
    themeId,
    themeMode,
    customThemes,
    shortcuts,
    skipSeconds,
    volume,
    jamEnabled,
  } = useSettingsStore();

  // Initialize Web Audio engine callbacks once
  useEffect(() => {
    playbackService.init();
  }, []);

  // Apply active theme & dark/light mode
  useEffect(() => {
    const customMatch =
      customThemes.find((t) => t.id === themeId)?.css ??
      MARKETPLACE_THEMES.find((t) => t.id === themeId)?.customCss;
    applyThemeState({
      themeId,
      mode: themeMode,
      customCss: customMatch,
    });
  }, [themeId, themeMode, customThemes]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;
      if (isInput) return;

      const combo = formatEventCombo(event);
      if (combo === shortcuts['playback.toggle']) {
        event.preventDefault();
        void playbackService.togglePlayPause();
      } else if (combo === shortcuts['playback.next']) {
        event.preventDefault();
        void playbackService.next();
      } else if (combo === shortcuts['playback.previous']) {
        event.preventDefault();
        void playbackService.previous();
      } else if (combo === shortcuts['playback.seekForward']) {
        event.preventDefault();
        playbackService.seekRelative(skipSeconds);
      } else if (combo === shortcuts['playback.seekBackward']) {
        event.preventDefault();
        playbackService.seekRelative(-skipSeconds);
      } else if (combo === shortcuts['playback.volumeUp']) {
        event.preventDefault();
        playbackService.setVolumePercent(Math.round(volume * 100) + 5);
      } else if (combo === shortcuts['playback.volumeDown']) {
        event.preventDefault();
        playbackService.setVolumePercent(Math.round(volume * 100) - 5);
      } else if (combo === shortcuts['playback.mute']) {
        event.preventDefault();
        playbackService.toggleMute();
      } else if (combo === shortcuts['general.toggleSettings']) {
        event.preventDefault();
        openSettings();
      } else if (combo === shortcuts['general.focusSearch']) {
        event.preventDefault();
        window.dispatchEvent(new CustomEvent('muse:focus-search'));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shortcuts, skipSeconds, volume, openSettings]);

  // Poll Muse Jam / MCP remote commands
  useEffect(() => {
    if (!jamEnabled) return;
    const timer = window.setInterval(async () => {
      const { commands } = await museApi.pollRemoteCommands();
      for (const cmd of commands) {
        if (cmd.action === 'toggle') void playbackService.togglePlayPause();
        else if (cmd.action === 'next') void playbackService.next();
        else if (cmd.action === 'previous') void playbackService.previous();
        else if (cmd.action === 'selectQueueItem' && typeof cmd.payload === 'string') {
          void playbackService.playQueueItem(cmd.payload);
        }
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [jamEnabled]);

  return (
    <PlayerShell onContextMenu={(e) => e.preventDefault()}>
      <ConnectedTopBar />

      <PlayerWorkspace>
        <PlayerWorkspace.LeftSidebar
          width={leftSidebar.width}
          isCollapsed={leftSidebar.isCollapsed}
          onWidthChange={setLeftWidth}
          onToggle={toggleLeftSidebar}
        >
          <SidebarNavigation isCompact={leftSidebar.isCollapsed}>
            <div className="flex flex-1 flex-col gap-1.5 overflow-y-auto">
              <SidebarNavigationItem
                icon={<Gauge />}
                label="Dashboard"
                isActive={current.name === 'dashboard'}
                onClick={() => navigate({ name: 'dashboard' })}
              />
              <SidebarNavigationItem
                icon={<Disc />}
                label="Favorite albums"
                isActive={current.name === 'favorites-albums'}
                onClick={() => navigate({ name: 'favorites-albums' })}
              />
              <SidebarNavigationItem
                icon={<Music />}
                label="Favorite tracks"
                isActive={current.name === 'favorites-tracks'}
                onClick={() => navigate({ name: 'favorites-tracks' })}
              />
              <SidebarNavigationItem
                icon={<User />}
                label="Favorite artists"
                isActive={current.name === 'favorites-artists'}
                onClick={() => navigate({ name: 'favorites-artists' })}
              />
              <SidebarNavigationItem
                icon={<ListMusic />}
                label="Playlists"
                isActive={
                  current.name === 'playlists' ||
                  current.name === 'playlist-detail'
                }
                onClick={() => navigate({ name: 'playlists' })}
              />
              <SidebarNavigationItem
                icon={<History />}
                label="History"
                isActive={current.name === 'history'}
                onClick={() => navigate({ name: 'history' })}
              />
              <SidebarNavigationItem
                icon={<MicVocal />}
                label="Lyrics"
                isActive={current.name === 'lyrics'}
                onClick={() => navigate({ name: 'lyrics' })}
              />
              <SidebarNavigationItem
                icon={<Cable />}
                label="Sources"
                isActive={current.name === 'sources'}
                onClick={() => navigate({ name: 'sources' })}
              />
            </div>

            <SidebarNavigationItem
              icon={<Settings />}
              label="Preferences"
              onClick={() => openSettings()}
              data-testid="open-preferences-button"
            />
            <div
              className="mt-1 truncate px-2 text-center font-mono text-[10px] font-bold tracking-wider uppercase opacity-55 select-none"
              title="Muse — Personal build by Rohan Prasad (rohan21109)"
              data-testid="author-signature"
            >
              {leftSidebar.isCollapsed ? 'R' : 'by Rohan'}
            </div>
          </SidebarNavigation>
        </PlayerWorkspace.LeftSidebar>

        <PlayerWorkspace.Main>
          <WorkspaceContent />
        </PlayerWorkspace.Main>

        <PlayerWorkspace.RightSidebar
          width={rightSidebar.width}
          isCollapsed={rightSidebar.isCollapsed}
          onWidthChange={setRightWidth}
          onToggle={toggleRightSidebar}
          headerActions={<QueueHeaderActions />}
          footer={<ConnectedStreamVerification />}
        >
          <ConnectedQueuePanel isCollapsed={rightSidebar.isCollapsed} />
        </PlayerWorkspace.RightSidebar>
      </PlayerWorkspace>

      <ConnectedPlayerBar />
      <SettingsModal />
      <Toaster position="bottom-right" richColors />
    </PlayerShell>
  );
};

export const App: FC = () => (
  <QueryClientProvider client={queryClient}>
    <AppShell />
  </QueryClientProvider>
);

export default App;
