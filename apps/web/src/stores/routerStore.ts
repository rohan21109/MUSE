import { create } from 'zustand';

export type MuseRoute =
  | { name: 'dashboard' }
  | { name: 'search'; query: string }
  | { name: 'favorites-albums' }
  | { name: 'favorites-tracks' }
  | { name: 'favorites-artists' }
  | { name: 'playlists'; folderId?: string }
  | { name: 'playlist-detail'; playlistId: string }
  | { name: 'history' }
  | { name: 'lyrics' }
  | { name: 'sources' }
  | { name: 'artist'; provider: string; artistId: string }
  | { name: 'album'; provider: string; albumId: string };

type RouterStore = {
  stack: MuseRoute[];
  index: number;
  current: MuseRoute;
  navigate: (route: MuseRoute) => void;
  back: () => void;
  forward: () => void;
  canGoBack: () => boolean;
  canGoForward: () => boolean;
};

export const useRouterStore = create<RouterStore>((set, get) => ({
  stack: [{ name: 'dashboard' }],
  index: 0,
  current: { name: 'dashboard' },
  navigate: (route) =>
    set((state) => {
      const nextStack = state.stack.slice(0, state.index + 1);
      nextStack.push(route);
      return {
        stack: nextStack,
        index: nextStack.length - 1,
        current: route,
      };
    }),
  back: () =>
    set((state) => {
      if (state.index <= 0) return state;
      const nextIndex = state.index - 1;
      return {
        index: nextIndex,
        current: state.stack[nextIndex],
      };
    }),
  forward: () =>
    set((state) => {
      if (state.index >= state.stack.length - 1) return state;
      const nextIndex = state.index + 1;
      return {
        index: nextIndex,
        current: state.stack[nextIndex],
      };
    }),
  canGoBack: () => get().index > 0,
  canGoForward: () => get().index < get().stack.length - 1,
}));
