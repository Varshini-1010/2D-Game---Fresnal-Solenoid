import { useEffect, useRef } from 'react';
import { Home, Play, RotateCcw, Settings } from 'lucide-react';
import Button from './Button.jsx';
import GlassCard from './GlassCard.jsx';
import EnergyRing from './EnergyRing.jsx';

export default function PauseMenu({ levelName, onResume, onRestart, onSettings, onMainMenu }) {
  const first = useRef(null);
  useEffect(() => {
    first.current?.focus();
  }, []);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title">
      <GlassCard className="overlay__panel">
        <EnergyRing />
        <h2 id="pause-title">PAUSED</h2>
        <p>{levelName}</p>
        <div className="overlay__buttons">
          <Button ref={first} variant="primary" size="lg" icon={Play} onClick={onResume} block>
            RESUME
          </Button>
          <Button variant="secondary" icon={RotateCcw} onClick={onRestart} block>
            RESTART LEVEL
          </Button>
          <Button variant="ghost" icon={Settings} onClick={onSettings} block>
            SETTINGS
          </Button>
          <Button variant="danger" icon={Home} onClick={onMainMenu} block>
            MAIN MENU
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}
