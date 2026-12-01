import { useSyncExternalStore } from 'react';
import { createStore } from '../lib/store.js';
import { LEVEL_COUNT } from '../game/LevelManager.js';

const DEFAULT_PROGRESS = { unlocked: 1, levels: {}, lastRun: {}, runs: 0 };
const RANK = { C: 0, B: 1, A: 2, S: 3 };

export const progressStore = createStore('progress', DEFAULT_PROGRESS);

export function recordCompletion(levelId, stats) {
  progressStore.set((p) => {
    const prev = p.levels[levelId];
    const best = {
      completed: true,
      bestTime: prev?.bestTime ? Math.min(prev.bestTime, stats.time) : stats.time,
      bestTokens: Math.max(prev?.bestTokens ?? 0, stats.tokens),
      totalTokens: stats.totalTokens,
      bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, stats.accuracy),
      bestRating: !prev?.bestRating || RANK[stats.rating] > RANK[prev.bestRating] ? stats.rating : prev.bestRating,
    };
    return {
      ...p,
      unlocked: Math.max(p.unlocked, Math.min(LEVEL_COUNT, levelId + 1)),
      levels: { ...p.levels, [levelId]: best },
      lastRun: { ...p.lastRun, [levelId]: stats },
      runs: p.runs + 1,
    };
  });
}

export const resetProgress = () => progressStore.reset();

export function formatTime(seconds) {
  if (seconds == null || !Number.isFinite(seconds)) return '--:--';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function useGameProgress() {
  const progress = useSyncExternalStore(progressStore.subscribe, progressStore.get);
  const completedIds = Object.keys(progress.levels).filter((k) => progress.levels[k]?.completed).map(Number);
  const completedCount = completedIds.length;
  const isUnlocked = (id) => id <= progress.unlocked;
  let nextLevel = 1;
  for (let i = 1; i <= progress.unlocked; i++) {
    if (!progress.levels[i]?.completed) { nextLevel = i; break; }
    nextLevel = i;
  }
  if (completedCount === LEVEL_COUNT) nextLevel = 1;
  const bestTotal = completedCount === LEVEL_COUNT
    ? Object.values(progress.levels).reduce((a, l) => a + (l.bestTime || 0), 0)
    : null;
  return { progress, completedCount, isUnlocked, nextLevel, bestTotal, levelCount: LEVEL_COUNT };
}
