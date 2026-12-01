import { Diamond, Heart, Pause, Timer, Volume2, VolumeX, Wind } from 'lucide-react';
import Button from './Button.jsx';
import { formatTime } from '../hooks/useGameProgress.jsx';

/** In-game overlay. Everything except the buttons ignores pointer input. */
export default function GameHUD({ hud, onPause, soundEnabled, onToggleSound, isTouch, hintOutside }) {
  if (!hud) return null;
  const energyPct = Math.round(hud.energy);
  const chips = (
    <div className={`hud__panel hud__chips ${isTouch ? 'hud__chips--top' : ''}`}>
          <span className="hud__chip hud__chip--tokens" aria-label={`${hud.tokens} of ${hud.totalTokens} energy tokens`}>
            <Diamond aria-hidden="true" /> {hud.tokens}/{hud.totalTokens}
          </span>
          <span className="hud__chip hud__chip--lives" aria-label={`${hud.lives} lives left`}>
            <Heart aria-hidden="true" /> {hud.lives}
          </span>
          <span className="hud__chip hud__chip--time">
            <Timer aria-hidden="true" /> {formatTime(hud.time)}
          </span>
          <span className="hud__pulse" aria-label={hud.pulseReady ? 'Solenoid pulse ready' : 'Solenoid pulse charging'}>
            <span className={`hud__pulse-dot ${hud.pulseReady ? 'ready' : ''}`} />
            {hud.solenoid ? `Node ${hud.solenoid.node + 1}: ${Math.ceil(hud.solenoid.remaining * 100)}%` : hud.pulseReady ? 'Pulse ready' : 'Charging'}
          </span>
        </div>
  );
  return (
    <div className="hud">
      <div className="hud__row">
        <div className="hud__left">
        <div className="hud__panel hud__level">
          <span className="hud__level-num">{String(hud.levelNumber).padStart(2, '0')}</span>
          <span className="hud__level-name">
            {hud.levelName}
            <small>Level {hud.levelNumber} of 2</small>
          </span>
        </div>
        {isTouch && chips}
        </div>

        <div className="hud__panel hud__center" aria-label="Level progress">
          <div className="hud__meter">
            <span>Progress</span>
            <span className="hud__track">
              <i style={{ width: `${hud.progress * 100}%` }} />
            </span>
            <b>{hud.beaconOnline ? 'Beacon lit' : `${hud.locksSolved}/${hud.locksTotal} locks`}</b>
          </div>
          <div className="hud__meter">
            <span>Beacon energy</span>
            <span className="hud__track hud__track--gold">
              <i style={{ width: `${energyPct}%` }} />
            </span>
            <b>{energyPct}%</b>
          </div>
        </div>

        <div className="hud__actions">
          <Button variant="icon" icon={soundEnabled ? Volume2 : VolumeX} onClick={onToggleSound} label={soundEnabled ? 'Mute sound' : 'Turn sound on'} iconSize={16} />
          <Button variant="icon" icon={Pause} onClick={onPause} label="Pause game" iconSize={16} />
        </div>
      </div>

      {hud.lock && (
        <div className="hud__lock" aria-label={`Pin-lock ${hud.lock.progress} of ${hud.lock.steps}`}>
          {Array.from({ length: hud.lock.steps }, (_, i) => (
            <i key={i} className={i < hud.lock.progress ? 'on' : ''} />
          ))}
        </div>
      )}
      {hud.wind?.state === 'warning' && (
        <div className="hud__alert hud__alert--wind" role="status">
          <Wind size={14} aria-hidden="true" /> GUST INCOMING {hud.wind.dir > 0 ? '→' : '←'}
        </div>
      )}
      {hud.wind?.state === 'gust' && (
        <div className="hud__alert hud__alert--gust" role="status">
          <Wind size={14} aria-hidden="true" /> BRACE
        </div>
      )}
      {hud.hint && hud.state === 'playing' && !hintOutside && (
        <div className={`hud__hint ${isTouch ? 'hud__hint--top' : ''}`} key={hud.hint} role="status">
          {hud.hint}
        </div>
      )}

      <div className="hud__bottom">
        {!isTouch && chips}
        {!isTouch && (
          <div className="hud__panel hud__keys" aria-hidden="true">
            <span><kbd>A</kbd><kbd>D</kbd>Move</span>
            <span><kbd>Space</kbd>Jump</span>
            <span><kbd>E</kbd>Interact</span>
            <span><kbd>F</kbd>Pulse</span>
            <span><kbd>Esc</kbd>Pause</span>
          </div>
        )}
      </div>
    </div>
  );
}
