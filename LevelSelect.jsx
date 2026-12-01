import { useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import LevelCard from '../components/LevelCard.jsx';
import { FirstBeaconArt, StormLensArt } from '../components/LevelArt.jsx';
import { useGameProgress } from '../hooks/useGameProgress.jsx';
import { levels } from '../game/levels.js';

const CONTENT = {
  1: {
    theme: 'one',
    art: <FirstBeaconArt />,
    bars: 1,
    description: 'Discover the magnetic pulse. Learn to control the solenoid and activate the first lighthouse pin-lock.',
    features: ['Single-screen introductory layout', 'Two-node solenoid', 'Basic magnetic plunger control', 'Rhythmic pin-lock sequence', 'No active sea-fog bands', 'Safe environment for learning'],
  },
  2: {
    theme: 'two',
    art: <StormLensArt />,
    bars: 4,
    description: 'Enter the storm chamber. Control magnetic energy while moving fog bands and powerful coastal winds threaten your journey.',
    features: ['High-pressure final level', 'Moving sea-fog refraction bands', 'Wind gusts that push light tokens', 'Unprotected ledges', 'Harder pin-lock sequences', 'Solenoids plus environmental hazards'],
  },
};

export default function LevelSelect() {
  const { isUnlocked, progress } = useGameProgress();
  const location = useLocation();
  return (
    <main className="page page-enter">
      <header className="page-header">
        <h1>Choose a chamber</h1>
        <p>Two lens rooms, two very different nights. The storm chamber opens once the first beacon is lit.</p>
      </header>
      {location.state?.locked && (
        <div className="notice" role="alert">
          <Lock size={18} aria-hidden="true" /> The Storm Lens is still locked. Restore the first beacon to open it.
        </div>
      )}
      <div className="levels-grid">
        {levels.map((level) => {
          const c = CONTENT[level.id];
          return (
            <LevelCard
              key={level.id}
              level={level}
              art={c.art}
              theme={c.theme}
              description={c.description}
              features={c.features}
              difficultyBars={c.bars}
              locked={!isUnlocked(level.id)}
              record={progress.completed[level.id]}
            />
          );
        })}
      </div>
    </main>
  );
}
