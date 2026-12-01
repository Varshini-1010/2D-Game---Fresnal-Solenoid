import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { readJSON, writeJSON } from './storage.js';
import { levels } from '../game/levels.js';

const KEY = 'fresnel.progress.v1';
const RATING_ORDER = ['C', 'B', 'A', 'S'];
const EMPTY = { unlocked: [1], completed: {} };

const ProgressContext = createContext(null);

export function ProgressProvider({ children }) {
  const [progress, setProgress] = useState(() => readJSON(KEY, EMPTY));

  useEffect(() => {
    writeJSON(KEY, progress);
  }, [progress]);

  /** Records a finished run and unlocks the next level. */
  const completeLevel = useCallback((levelId, stats) => {
    setProgress((p) => {
      const prev = p.completed[levelId];
      const best = {
        bestTime: prev ? Math.min(prev.bestTime, stats.time) : stats.time,
        bestTokens: prev ? Math.max(prev.bestTokens, stats.tokens) : stats.tokens,
        totalTokens: stats.totalTokens,
        bestRating: prev && RATING_ORDER.indexOf(prev.bestRating) > RATING_ORDER.indexOf(stats.rating) ? prev.bestRating : stats.rating,
        bestAccuracy: prev ? Math.max(prev.bestAccuracy, stats.accuracy) : stats.accuracy,
        last: stats,
        completions: (prev?.completions ?? 0) + 1,
      };
      const next = levelId + 1;
      const unlocked = new Set(p.unlocked);
      if (levels.some((l) => l.id === next)) unlocked.add(next);
      return { ...p, completed: { ...p.completed, [levelId]: best }, unlocked: [...unlocked].sort() };
    });
  }, []);

  const resetProgress = useCallback(() => setProgress(EMPTY), []);
  const isUnlocked = useCallback((id) => progress.unlocked.includes(Number(id)), [progress]);
  const isCompleted = useCallback((id) => !!progress.completed[id], [progress]);

  const summary = useMemo(() => {
    const done = levels.filter((l) => progress.completed[l.id]);
    const allDone = done.length === levels.length;
    const totalBest = allDone ? done.reduce((sum, l) => sum + progress.completed[l.id].bestTime, 0) : null;
    const bestSingle = done.length ? Math.min(...done.map((l) => progress.completed[l.id].bestTime)) : null;
    const currentLevel = Math.max(...progress.unlocked);
    const tokens = done.reduce((sum, l) => sum + progress.completed[l.id].bestTokens, 0);
    return { levelsCompleted: done.length, totalLevels: levels.length, allDone, totalBest, bestSingle, currentLevel, tokens };
  }, [progress]);

  const value = useMemo(
    () => ({ progress, completeLevel, resetProgress, isUnlocked, isCompleted, summary }),
    [progress, completeLevel, resetProgress, isUnlocked, isCompleted, summary],
  );
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useGameProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useGameProgress must be used inside ProgressProvider');
  return ctx;
}

export function formatTime(seconds) {
  if (seconds == null || !isFinite(seconds)) return '--:--';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds % 1) * 100);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
