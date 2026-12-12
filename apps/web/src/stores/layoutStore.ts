import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type SettingsSectionId =
  | 'appearance'
  | 'general'
  | 'history'
  | 'integrations'
  | 'playback'
  | 'plugins'
  | 'updates'
  | 'shortcuts'
  | 'themes'
  | 'logs'
  | 'whats-new';

type LayoutStore = {
  leftSidebar: { width: number; isCollapsed: boolean };
  rightSidebar: { width: number; isCollapsed: boolean };
  settingsOpen: boolean;
  settingsSection: SettingsSectionId;
  eqOpen: boolean;
  jamDialogOpen: boolean;
  setLeftWidth: (width: number) => void;
  setRightWidth: (width: number) => void;
  toggleLeftSidebar: () => void;
  toggleRightSidebar: () => void;
  openSettings: (section?: SettingsSectionId) => void;
  closeSettings: () => void;
  setSettingsSection: (section: SettingsSectionId) => void;
  setEqOpen: (open: boolean) => void;
  setJamDialogOpen: (open: boolean) => void;
};

export const useLayoutStore = create<LayoutStore>()(
  persist(
    (set) => ({
      leftSidebar: { width: 224, isCollapsed: false },
      rightSidebar: { width: 300, isCollapsed: false },
      settingsOpen: false,
      settingsSection: 'appearance',
      eqOpen: false,
      jamDialogOpen: false,
      setLeftWidth: (width) =>
        set((s) => ({ leftSidebar: { ...s.leftSidebar, width } })),
      setRightWidth: (width) =>
        set((s) => ({ rightSidebar: { ...s.rightSidebar, width } })),
      toggleLeftSidebar: () =>
        set((s) => ({
          leftSidebar: {
            ...s.leftSidebar,
            isCollapsed: !s.leftSidebar.isCollapsed,
          },
        })),
      toggleRightSidebar: () =>
        set((s) => ({
          rightSidebar: {
            ...s.rightSidebar,
            isCollapsed: !s.rightSidebar.isCollapsed,
          },
        })),
      openSettings: (section) =>
        set((s) => ({
          settingsOpen: true,
          settingsSection: section ?? s.settingsSection,
        })),
      closeSettings: () => set({ settingsOpen: false }),
      setSettingsSection: (settingsSection) => set({ settingsSection }),
      setEqOpen: (eqOpen) => set({ eqOpen }),
      setJamDialogOpen: (jamDialogOpen) => set({ jamDialogOpen }),
    }),
    {
      name: 'muse-layout-v1',
      partialize: (state) => ({
        leftSidebar: state.leftSidebar,
        rightSidebar: state.rightSidebar,
      }),
    },
  ),
);
