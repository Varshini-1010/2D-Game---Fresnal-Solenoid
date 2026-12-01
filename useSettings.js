import { useCallback, useSyncExternalStore } from 'react';
import { createStore } from '../lib/store.js';

export const DEFAULT_SETTINGS = {
  sound: true,
  master: 0.8,
  sfx: 0.85,
  music: 0.55,
  quality: 'high',
  screenShake: true,
  particles: true,
};

export const settingsStore = createStore('settings', DEFAULT_SETTINGS);

export function useSettings() {
  const settings = useSyncExternalStore(settingsStore.subscribe, settingsStore.get);
  const update = useCallback((patch) => settingsStore.set((s) => ({ ...s, ...patch })), []);
  const toggleSound = useCallback(() => settingsStore.set((s) => ({ ...s, sound: !s.sound })), []);
  return { settings, update, toggleSound };
}
