import type { RepeatMode, ShortcutCommandId } from '@muse/core';
import { DEFAULT_THEME_ID, type ThemeMode } from '@muse/themes';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const DEFAULT_SHORTCUTS: Record<ShortcutCommandId, string> = {
  'playback.toggle': 'Space',
  'playback.next': 'Ctrl+ArrowRight',
  'playback.previous': 'Ctrl+ArrowLeft',
  'playback.seekForward': 'ArrowRight',
  'playback.seekBackward': 'ArrowLeft',
  'playback.volumeUp': 'ArrowUp',
  'playback.volumeDown': 'ArrowDown',
  'playback.mute': 'M',
  'general.toggleSettings': 'Ctrl+,',
  'general.focusSearch': 'Ctrl+K',
};

export type CustomThemeEntry = {
  id: string;
  name: string;
  description: string;
  author: string;
  css: string;
};

type SettingsStore = {
  themeId: string;
  themeMode: ThemeMode;
  customThemes: CustomThemeEntry[];
  language: string;
  recordHistory: boolean;
  skipSeconds: number;
  crossfadeMs: number;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  discoveryEnabled: boolean;
  volume: number;
  muted: boolean;
  eqBands: number[];
  eqPreset: string;
  lyricsTextSize: number;
  lyricsAutoScroll: boolean;
  lyricsOffsetMs: number;
  streamVerificationEnabled: boolean;
  jamEnabled: boolean;
  mcpEnabled: boolean;
  recentSearches: string[];
  activeProviders: {
    metadata: string;
    streaming: string;
    dashboard: string;
    discovery: string;
  };
  shortcuts: Record<ShortcutCommandId, string>;
  setThemeId: (id: string) => void;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;
  addCustomTheme: (theme: CustomThemeEntry) => void;
  removeCustomTheme: (id: string) => void;
  setSetting: <K extends keyof SettingsStore>(key: K, value: SettingsStore[K]) => void;
  setActiveProvider: (
    kind: 'metadata' | 'streaming' | 'dashboard' | 'discovery',
    providerId: string,
  ) => void;
  setEqBand: (index: number, gainDb: number) => void;
  setEqPreset: (name: string, gains: number[]) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  setShortcut: (cmd: ShortcutCommandId, combo: string) => void;
  resetShortcuts: () => void;
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      themeId: DEFAULT_THEME_ID,
      themeMode: 'light',
      customThemes: [],
      language: 'en_US',
      recordHistory: true,
      skipSeconds: 10,
      crossfadeMs: 0,
      shuffleEnabled: false,
      repeatMode: 'off',
      discoveryEnabled: false,
      volume: 0.85,
      muted: false,
      eqBands: Array.from({ length: 10 }, () => 0),
      eqPreset: 'Flat',
      lyricsTextSize: 24,
      lyricsAutoScroll: true,
      lyricsOffsetMs: 0,
      streamVerificationEnabled: true,
      jamEnabled: true,
      mcpEnabled: true,
      recentSearches: [],
      activeProviders: {
        metadata: 'itunes',
        streaming: 'audius',
        dashboard: 'audius',
        discovery: 'audius',
      },
      shortcuts: { ...DEFAULT_SHORTCUTS },

      setThemeId: (themeId) => set({ themeId }),
      setThemeMode: (themeMode) => set({ themeMode }),
      toggleThemeMode: () =>
        set((s) => ({ themeMode: s.themeMode === 'light' ? 'dark' : 'light' })),
      addCustomTheme: (theme) =>
        set((s) => ({
          customThemes: [
            ...s.customThemes.filter((item) => item.id !== theme.id),
            theme,
          ],
        })),
      removeCustomTheme: (id) =>
        set((s) => ({
          customThemes: s.customThemes.filter((item) => item.id !== id),
          themeId: s.themeId === id ? DEFAULT_THEME_ID : s.themeId,
        })),
      setSetting: (key, value) => set({ [key]: value } as Partial<SettingsStore>),
      setActiveProvider: (kind, providerId) =>
        set((s) => ({
          activeProviders: { ...s.activeProviders, [kind]: providerId },
        })),
      setEqBand: (index, gainDb) =>
        set((s) => {
          const next = [...s.eqBands];
          next[index] = gainDb;
          return { eqBands: next, eqPreset: 'Custom' };
        }),
      setEqPreset: (eqPreset, gains) => set({ eqPreset, eqBands: [...gains] }),
      addRecentSearch: (query) =>
        set((s) => {
          const trimmed = query.trim();
          if (!trimmed) return s;
          return {
            recentSearches: [
              trimmed,
              ...s.recentSearches.filter(
                (q) => q.toLowerCase() !== trimmed.toLowerCase(),
              ),
            ].slice(0, 8),
          };
        }),
      clearRecentSearches: () => set({ recentSearches: [] }),
      setShortcut: (cmd, combo) =>
        set((s) => ({ shortcuts: { ...s.shortcuts, [cmd]: combo } })),
      resetShortcuts: () => set({ shortcuts: { ...DEFAULT_SHORTCUTS } }),
    }),
    {
      name: 'muse-settings-v1',
    },
  ),
);
