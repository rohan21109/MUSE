import type {
  QueueItem,
  StreamCandidate,
  StreamVerificationStatus,
  Track,
} from '@muse/core';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

type QueueStore = {
  items: QueueItem[];
  currentItemId: string | null;
  status: PlaybackStatus;
  positionSec: number;
  durationSec: number;
  verificationStatus: StreamVerificationStatus;
  activeCandidateId: string | null;

  getCurrentItem: () => QueueItem | undefined;
  addTracks: (tracks: Track[]) => QueueItem[];
  playNextTracks: (tracks: Track[]) => void;
  replaceAndPlay: (tracks: Track[], startIndex?: number) => QueueItem | undefined;
  selectItem: (itemId: string) => void;
  removeItem: (itemId: string) => void;
  moveItem: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
  updateItem: (itemId: string, patch: Partial<QueueItem>) => void;
  setCandidates: (itemId: string, candidates: StreamCandidate[], activeId: string | null) => void;
  setPlaybackState: (patch: {
    status?: PlaybackStatus;
    positionSec?: number;
    durationSec?: number;
    verificationStatus?: StreamVerificationStatus;
    activeCandidateId?: string | null;
  }) => void;
};

function makeQueueItem(track: Track): QueueItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    track,
    status: 'idle',
    addedAtIso: new Date().toISOString(),
  };
}

export const useQueueStore = create<QueueStore>()(
  persist(
    (set, get) => ({
      items: [],
      currentItemId: null,
      status: 'idle',
      positionSec: 0,
      durationSec: 0,
      verificationStatus: 'unverified',
      activeCandidateId: null,

      getCurrentItem: () => {
        const { items, currentItemId } = get();
        return items.find((item) => item.id === currentItemId);
      },

      addTracks: (tracks) => {
        const created = tracks.map(makeQueueItem);
        set((state) => ({
          items: [...state.items, ...created],
          currentItemId: state.currentItemId ?? created[0]?.id ?? null,
        }));
        return created;
      },

      playNextTracks: (tracks) => {
        const created = tracks.map(makeQueueItem);
        set((state) => {
          const idx = state.items.findIndex((i) => i.id === state.currentItemId);
          if (idx === -1) {
            return {
              items: [...created, ...state.items],
              currentItemId: state.currentItemId ?? created[0]?.id ?? null,
            };
          }
          const copy = [...state.items];
          copy.splice(idx + 1, 0, ...created);
          return { items: copy };
        });
      },

      replaceAndPlay: (tracks, startIndex = 0) => {
        const created = tracks.map(makeQueueItem);
        const target = created[startIndex] ?? created[0];
        set({
          items: created,
          currentItemId: target?.id ?? null,
          positionSec: 0,
          durationSec: (target?.track.durationMs ?? 0) / 1000,
        });
        return target;
      },

      selectItem: (itemId) =>
        set({
          currentItemId: itemId,
          positionSec: 0,
        }),

      removeItem: (itemId) =>
        set((state) => {
          const idx = state.items.findIndex((i) => i.id === itemId);
          const remaining = state.items.filter((i) => i.id !== itemId);
          let nextCurrent = state.currentItemId;
          if (state.currentItemId === itemId) {
            nextCurrent = remaining[idx]?.id ?? remaining[idx - 1]?.id ?? null;
          }
          return {
            items: remaining,
            currentItemId: nextCurrent,
            status: nextCurrent ? state.status : 'idle',
          };
        }),

      moveItem: (fromIndex, toIndex) =>
        set((state) => {
          if (
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= state.items.length ||
            toIndex >= state.items.length
          ) {
            return state;
          }
          const copy = [...state.items];
          const [moved] = copy.splice(fromIndex, 1);
          copy.splice(toIndex, 0, moved);
          return { items: copy };
        }),

      clearQueue: () =>
        set({
          items: [],
          currentItemId: null,
          status: 'idle',
          positionSec: 0,
          durationSec: 0,
          verificationStatus: 'unverified',
          activeCandidateId: null,
        }),

      updateItem: (itemId, patch) =>
        set((state) => ({
          items: state.items.map((item) =>
            item.id === itemId ? { ...item, ...patch } : item,
          ),
        })),

      setCandidates: (itemId, candidates, activeId) =>
        set((state) => ({
          activeCandidateId: activeId,
          items: state.items.map((item) =>
            item.id === itemId
              ? { ...item, track: { ...item.track, streamCandidates: candidates } }
              : item,
          ),
        })),

      setPlaybackState: (patch) => set((state) => ({ ...state, ...patch })),
    }),
    {
      name: 'muse-queue-v1',
      partialize: (state) => ({
        items: state.items.map((item) => ({ ...item, status: 'idle' as const })),
        currentItemId: state.currentItemId,
      }),
    },
  ),
);
