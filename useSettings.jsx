import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { readJSON, writeJSON } from './storage.js';
import { audio } from '../game/AudioManager.js';

const KEY = 'fresnel.settings.v1';
export const DEFAULT_SETTINGS = {
  soundEnabled: true,
  masterVolume: 0.8,
  sfxVolume: 0.8,
  musicVolume: 0.5,
  graphics: 'high',
  screenShake: true,
  particles: true,
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => readJSON(KEY, DEFAULT_SETTINGS));

  useEffect(() => {
    writeJSON(KEY, settings);
    audio.apply(settings);
  }, [settings]);

  const updateSettings = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), []);
  const toggleSound = useCallback(() => setSettings((s) => ({ ...s, soundEnabled: !s.soundEnabled })), []);
  const resetSettings = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const value = useMemo(() => ({ settings, updateSettings, toggleSound, resetSettings }), [settings, updateSettings, toggleSound, resetSettings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
