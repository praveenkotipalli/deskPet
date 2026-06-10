import { create } from 'zustand';
import { DeskPetSettings, DEFAULT_SETTINGS } from '../../../utils/types';

interface SettingsStore {
  settings: DeskPetSettings;
  loaded: boolean;
  load: () => Promise<void>;
  update: (partial: Partial<DeskPetSettings>) => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loaded: false,

  load: async () => {
    if (window.deskpet) {
      const settings = await window.deskpet.getSettings();
      set({ settings, loaded: true });
      window.deskpet.onSettingsChange((s) => set({ settings: s }));
    } else {
      set({ loaded: true });
    }
  },

  update: async (partial) => {
    if (window.deskpet) {
      const updated = await window.deskpet.updateSettings(partial);
      set({ settings: updated });
    } else {
      const merged = { ...get().settings, ...partial };
      set({ settings: merged as DeskPetSettings });
    }
  },
}));
