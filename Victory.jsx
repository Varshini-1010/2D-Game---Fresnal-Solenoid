import { useEffect, useRef } from 'react';
import { ArrowRight, Home, Layers, RotateCcw, Play } from 'lucide-react';
import HeroLighthouse from '../components/HeroLighthouse.jsx';
import GlassCard from '../components/GlassCard.jsx';
import Button from '../components/Button.jsx';
import EnergyRing from '../components/EnergyRing.jsx';
import { formatTime, useGameProgress } from '../hooks/useGameProgress.jsx';
import { levels } from '../game/levels.js';

const RATING_TEXT = { S: 'Flawless keeper', A: 'Steady hand', B: 'Light restored', C: 'The beacon holds' };

/** "BEACON RESTORED" overlay shown after a level that isn't the last. */
export function LevelComplete({ stats, onNext, onReplay, onMainMenu, hasNext }) {
  const first = useRef(null);
  useEffect(() => {
    first.current?.focus();
  }, []);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="complete-title">
      <GlassCard className="overlay__panel overlay__panel--wide">
        <EnergyRing color="#FFC66D" />
        <h2 id="complete-title" style={{ color: '#fff1d6', textShadow: '0 0 30px rgba(255,198,109,.5)' }}>
          BEACON RESTORED
        </h2>
        <p>Level {stats.levelId} completed: {stats.levelName}</p>
        <div className="rating" aria-label={`Performance rating ${stats.rating}`}>{stats.rating}</div>
        <span className="rating-label">{RATING_TEXT[stats.rating]}</span>
        <div className="results">
          <div><small>Completion time</small><b>{formatTime(stats.time)}</b></div>
          <div><small>Tokens collected</small><b>{stats.tokens}/{stats.totalTokens}</b></div>
          <div><small>Puzzle accuracy</small><b>{Math.round(stats.accuracy * 100)}%</b></div>
          <div><small>Lights lost</small><b>{stats.deaths}</b></div>
        </div>
        <div className="overlay__buttons">
          {hasNext && (
            <Button ref={first} variant="primary" size="lg" iconRight={ArrowRight} onClick={onNext} block>
              NEXT LEVEL
            </Button>
          )}
          <div className="overlay__buttons overlay__buttons--row" style={{ marginTop: 0 }}>
            <Button ref={hasNext ? undefined : first} variant="secondary" icon={RotateCcw} onClick={onReplay}>
              REPLAY LEVEL
            </Button>
            <Button variant="ghost" icon={Home} onClick={onMainMenu}>
              MAIN MENU
            </Button>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

/** Failure screen. Retry always restarts the level from the beginning. */
export function GameOver({ reason, onRetry, onMainMenu }) {
  const first = useRef(null);
  useEffect(() => {
    first.current?.focus();
  }, []);
  return (
    <div className="overlay overlay--gameover" role="dialog" aria-modal="true" aria-labelledby="gameover-title">
      <GlassCard className="overlay__panel">
        <EnergyRing color="#FF657A" />
        <h2 id="gameover-title">THE LIGHT FADES</h2>
        <p>{reason === 'fog' ? 'The sea fog scattered your last light.' : 'The sea took your last light.'} The chamber resets when you try again.</p>
        <div className="overlay__buttons">
          <Button ref={first} variant="primary" size="lg" icon={RotateCcw} onClick={onRetry} block>
            RETRY
          </Button>
          <Button variant="ghost" icon={Home} onClick={onMainMenu} block>
            MAIN MENU
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}

/** Final cinematic: "THE LIGHT RETURNS". Reads totals from saved progress. */
export default function Victory() {
  const { progress, summary } = useGameProgress();
  const records = levels.map((l) => progress.completed[l.id]);
  const allDone = records.every(Boolean);

  if (!allDone) {
    return (
      <main className="victory">
        <HeroLighthouse className="victory__canvas" />
        <GlassCard className="victory__panel">
          <h1 style={{ fontSize: 'clamp(1.8rem,5vw,2.6rem)' }}>The light is still out there</h1>
          <p>Restore both beacons to see the lighthouse return to full power.</p>
          <div className="overlay__buttons overlay__buttons--row">
            <Button variant="primary" icon={Play} to={`/play/${summary.currentLevel}`}>PLAY</Button>
            <Button variant="secondary" icon={Layers} to="/levels">LEVEL SELECT</Button>
          </div>
        </GlassCard>
      </main>
    );
  }

  // Use the latest run of each level for this summary.
  const lastRuns = records.map((r) => r.last);
  const totalTime = lastRuns.reduce((s, r) => s + r.time, 0);
  const totalTokens = lastRuns.reduce((s, r) => s + r.tokens, 0);
  const maxTokens = lastRuns.reduce((s, r) => s + r.totalTokens, 0);
  const avgScore = lastRuns.reduce((s, r) => s + r.score, 0) / lastRuns.length;
  const rating = avgScore >= 88 ? 'S' : avgScore >= 72 ? 'A' : avgScore >= 55 ? 'B' : 'C';

  return (
    <main className="victory">
      <HeroLighthouse mode="victory" className="victory__canvas" />
      <GlassCard className="victory__panel">
        <h1>THE LIGHT RETURNS</h1>
        <p>Both beacons burn again. Ships off the coast can find their way home tonight.</p>
        <div className="rating" aria-label={`Final rating ${rating}`}>{rating}</div>
        <span className="rating-label">{RATING_TEXT[rating]}</span>
        <div className="results results--three">
          <div><small>Total time</small><b>{formatTime(totalTime)}</b></div>
          <div><small>Total tokens</small><b>{totalTokens}/{maxTokens}</b></div>
          <div><small>Levels completed</small><b>2/2</b></div>
        </div>
        <div className="overlay__buttons overlay__buttons--row">
          <Button variant="primary" icon={RotateCcw} to="/play/1">PLAY AGAIN</Button>
          <Button variant="secondary" icon={Layers} to="/levels">LEVEL SELECT</Button>
          <Button variant="ghost" icon={Home} to="/">MAIN MENU</Button>
        </div>
      </GlassCard>
    </main>
  );
}
