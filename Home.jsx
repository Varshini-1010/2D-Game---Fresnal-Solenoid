import { BookOpen, Layers, Magnet, Play, Settings as SettingsIcon, Timer, Waves, Wind } from 'lucide-react';
import HeroLighthouse from '../components/HeroLighthouse.jsx';
import Button from '../components/Button.jsx';
import GlassCard from '../components/GlassCard.jsx';
import { formatTime, useGameProgress } from '../hooks/useGameProgress.jsx';
import { getLevelDef } from '../game/levels.js';

export default function Home() {
  const { summary } = useGameProgress();
  const current = getLevelDef(summary.allDone ? 1 : summary.currentLevel);
  const best = summary.allDone ? summary.totalBest : summary.bestSingle;

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <HeroLighthouse />
        <div className="hero__content">
          <div className="hero__copy">
            <span className="beacon-status" role="status">
              <i aria-hidden="true" /> BEACON ONLINE
            </span>
            <h1 className="hero__title" id="hero-title">
              <span>FRESNEL</span>
              <span className="hero__title-sub">BEACON SOLENOID</span>
            </h1>
            <p className="hero__tagline">Master the magnetic pulse. Restore the light.</p>
            <div className="hero__actions">
              <Button variant="primary" size="lg" icon={Play} to={`/play/${current.id}`}>
                PLAY GAME
              </Button>
              <Button variant="secondary" icon={Layers} to="/levels">
                SELECT LEVEL
              </Button>
              <Button variant="ghost" icon={BookOpen} to="/how-to-play">
                HOW TO PLAY
              </Button>
              <Button variant="icon" size="lg" className="spin-on-hover" icon={SettingsIcon} iconSize={22} to="/settings" label="Settings" />
            </div>
          </div>
        </div>
      </section>

      <section className="stats-strip" aria-label="Your progress">
        <GlassCard className="stats-strip__inner">
          <div className="stat">
            <span className="stat__label">{summary.allDone ? 'Best full run' : 'Best completion time'}</span>
            <span className="stat__value">
              <Timer size={18} aria-hidden="true" style={{ color: 'var(--gold)', marginRight: 8, verticalAlign: '-2px' }} />
              {best == null ? '--:--' : formatTime(best)}
            </span>
          </div>
          <div className="stat">
            <span className="stat__label">Current level</span>
            <span className="stat__value">
              {String(current.id).padStart(2, '0')} <small>{current.name}</small>
            </span>
          </div>
          <div className="stat">
            <span className="stat__label">Levels completed</span>
            <span className="stat__value">
              {summary.levelsCompleted}
              <small> / {summary.totalLevels}</small>
            </span>
            <span className="stat__bar" aria-hidden="true">
              <i style={{ width: `${(summary.levelsCompleted / summary.totalLevels) * 100}%` }} />
            </span>
          </div>
        </GlassCard>
      </section>

      <section className="home-intro" aria-labelledby="intro-title">
        <div>
          <h2 id="intro-title">The lighthouse has gone dark.</h2>
          <p>
            Deep inside the lens chambers, the beacon-prism solenoids have lost their rhythm. Each coil drives a magnetic plunger between two nodes, and each node raises a different set of platforms out of thin air.
          </p>
          <p>Pulse the coils, cross before they discharge, and set every pin of the locks in time. When the last lock opens, the great Fresnel lens can turn again.</p>
        </div>
        <ul className="feature-list">
          <li>
            <span className="fi"><Magnet size={20} aria-hidden="true" /></span>
            <span><strong>Two-node solenoids</strong><span>One pulse raises a bridge. A second pulse switches the coil to its other node.</span></span>
          </li>
          <li>
            <span className="fi"><Timer size={20} aria-hidden="true" /></span>
            <span><strong>Rhythm pin-locks</strong><span>Pulse when the orbiting marker crosses the gold zone. Miss, and pins fall back out.</span></span>
          </li>
          <li>
            <span className="fi"><Wind size={20} aria-hidden="true" /></span>
            <span><strong>Coastal gusts</strong><span>Warned a beat ahead, strong enough to sweep you off a bare ledge.</span></span>
          </li>
          <li>
            <span className="fi"><Waves size={20} aria-hidden="true" /></span>
            <span><strong>Sea-fog refraction</strong><span>Drifting bands that scatter your light if you linger inside.</span></span>
          </li>
        </ul>
      </section>
    </>
  );
}
