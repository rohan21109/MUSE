import type { LogEntryRecord, LogLevel } from '@muse/core';
import { create } from 'zustand';

type LogStore = {
  entries: LogEntryRecord[];
  add: (level: LogLevel, scope: string, message: string) => void;
  clear: () => void;
};

export const useLogStore = create<LogStore>((set) => ({
  entries: [
    {
      id: 'boot-1',
      timestampIso: new Date().toISOString(),
      level: 'info',
      scope: 'core',
      message: 'Muse audio workstation initialized',
    },
  ],
  add: (level, scope, message) =>
    set((state) => ({
      entries: [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestampIso: new Date().toISOString(),
          level,
          scope,
          message,
        },
        ...state.entries,
      ].slice(0, 500),
    })),
  clear: () => set({ entries: [] }),
}));
