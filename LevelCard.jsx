import { CheckCircle2, Lock, Play } from 'lucide-react';
import Button from './Button.jsx';
import GlassCard from './GlassCard.jsx';
import { formatTime } from '../hooks/useGameProgress.jsx';

export default function LevelCard({ level, art, theme, description, features, locked, record, difficultyBars }) {
  const isTwo = theme === 'two';
  return (
    <GlassCard as="article" className={`level-card level-card--${theme} ${locked ? 'is-locked' : ''}`} aria-labelledby={`level-${level.id}-title`}>
      <div className="level-card__art">
        {art}
        <span className="level-card__num" aria-hidden="true">
          {String(level.id).padStart(2, '0')}
        </span>
        {locked && (
          <div className="lock-veil">
            <span className="lock-veil__inner">
              <Lock size={16} aria-hidden="true" /> Finish Level 1 to unlock
            </span>
          </div>
        )}
      </div>
      <div className="level-card__body">
        <div className="level-card__meta">
          <span className={`badge ${isTwo ? 'badge--gold' : 'badge--cyan'}`}>
            {level.difficulty.toUpperCase()}
            <span className="difficulty" aria-label={`Difficulty ${difficultyBars} of 4`}>
              {[1, 2, 3, 4].map((i) => (
                <i key={i} className={i <= difficultyBars ? 'on' : ''} />
              ))}
            </span>
          </span>
          {record ? (
            <span className="badge badge--teal">
              <CheckCircle2 size={13} aria-hidden="true" /> COMPLETED
            </span>
          ) : (
            <span className="badge badge--muted">{locked ? 'LOCKED' : 'NOT COMPLETED'}</span>
          )}
        </div>
        <h2 id={`level-${level.id}-title`}>{level.name.toUpperCase()}</h2>
        <p className="level-card__desc">{description}</p>
        <ul className="level-card__features">
          {features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <div className="level-card__foot">
          <p className="level-card__best">
            {record ? (
              <>
                Best time <b>{formatTime(record.bestTime)}</b>, rating <b>{record.bestRating}</b>, tokens <b>{record.bestTokens}/{record.totalTokens}</b>
              </>
            ) : locked ? (
              'Complete The First Beacon to open the storm chamber.'
            ) : (
              'No completed runs yet.'
            )}
          </p>
          <Button variant={isTwo ? 'secondary' : 'primary'} icon={locked ? Lock : Play} to={`/play/${level.id}`} disabled={locked} label={`Play ${level.name}`}>
            {record ? 'PLAY AGAIN' : 'PLAY'}
          </Button>
        </div>
      </div>
    </GlassCard>
  );
}
