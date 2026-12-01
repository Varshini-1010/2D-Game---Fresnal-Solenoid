import { Play } from 'lucide-react';
import GlassCard from '../components/GlassCard.jsx';
import Button from '../components/Button.jsx';
import { useGameProgress } from '../hooks/useGameProgress.jsx';

/* Tiny keeper figure reused in the diagrams. */
function Keeper({ x = 0, y = 0 }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cx="12" cy="-10" r="14" fill="#FFC66D" opacity="0.18" />
      <rect x="-7" y="-12" width="5" height="12" fill="#0B1D33" />
      <rect x="2" y="-12" width="5" height="12" fill="#0B1D33" />
      <rect x="-11" y="-30" width="22" height="20" rx="5" fill="#123B5D" />
      <circle cx="0" cy="-34" r="8" fill="#1a3350" />
      <rect x="1" y="-37" width="8" height="4" rx="2" fill="#35E0F2" />
      <rect x="10" y="-18" width="7" height="9" rx="2" fill="#FFC66D" />
    </g>
  );
}

const Floor = ({ y = 130, x1 = 20, x2 = 300 }) => (
  <g>
    <rect x={x1} y={y} width={x2 - x1} height="30" rx="4" fill="#10203a" />
    <rect x={x1} y={y} width={x2 - x1} height="2" fill="#35E0F2" opacity="0.4" />
  </g>
);

const DIAGRAMS = {
  move: (
    <svg viewBox="0 0 320 160" aria-hidden="true">
      <Floor />
      <g style={{ animation: 'walk-x 3s ease-in-out infinite' }}>
        <Keeper x={160} y={130} />
      </g>
      <path d="M80 70 l-14 10 l14 10" stroke="#35E0F2" strokeWidth="3" fill="none" />
      <path d="M240 70 l14 10 l-14 10" stroke="#35E0F2" strokeWidth="3" fill="none" />
    </svg>
  ),
  jump: (
    <svg viewBox="0 0 320 160" aria-hidden="true">
      <Floor x1={20} x2={130} />
      <Floor x1={190} x2={300} />
      <path d="M110 128 Q160 40 210 128" stroke="#FFC66D" strokeDasharray="4 6" fill="none" opacity="0.6" />
      <g style={{ animation: 'jump-arc 2.2s ease-in-out infinite' }}>
        <Keeper x={160} y={130} />
      </g>
    </svg>
  ),
  pulse: (
    <svg viewBox="0 0 320 160" aria-hidden="true">
      <Floor />
      <Keeper x={160} y={130} />
      {[0, 0.6, 1.2].map((d) => (
        <circle key={d} cx="160" cy="110" r="30" fill="none" stroke="#35E0F2" strokeWidth="2" style={{ animation: `magnet-ring 1.8s ${d}s ease-out infinite`, transformOrigin: '160px 110px' }} />
      ))}
    </svg>
  ),
  solenoid: (
    <svg viewBox="0 0 320 160" aria-hidden="true">
      <Floor x1={20} x2={140} />
      <Floor x1={240} x2={300} />
      <rect x="35" y="104" width="90" height="24" rx="4" fill="#0f2236" stroke="#35E0F2" strokeOpacity="0.4" />
      <rect x="52" y="66" width="56" height="22" rx="5" fill="#0B1D33" />
      {Array.from({ length: 10 }, (_, i) => (
        <rect key={i} x={55 + i * 5} y="68" width="3" height="18" fill={i % 2 ? '#b98a46' : '#FFC66D'} />
      ))}
      <g style={{ animation: 'plunger 3.6s ease-in-out infinite' }}>
        <rect x="66" y="73" width="28" height="8" rx="3" fill="#d7e3ee" />
      </g>
      <circle cx="42" cy="77" r="9" fill="#35E0F2" />
      <circle cx="118" cy="77" r="9" fill="#0B1D33" stroke="#42F5C5" strokeWidth="2" />
      <rect x="142" y="126" width="96" height="10" rx="3" fill="#35E0F2" style={{ animation: 'bridge 3.6s ease-in-out infinite' }} />
    </svg>
  ),
  lock: (
    <svg viewBox="0 0 320 160" aria-hidden="true">
      <circle cx="160" cy="76" r="48" fill="none" stroke="#91A8BE" strokeOpacity="0.3" strokeWidth="6" />
      <path d="M160 28 A48 48 0 0 1 199 48" stroke="#FFC66D" strokeWidth="9" fill="none" />
      <g style={{ animation: 'orbit 2.6s linear infinite', transformOrigin: '160px 76px' }}>
        <circle cx="160" cy="28" r="7" fill="#F4F8FC" stroke="#35E0F2" strokeWidth="2" />
      </g>
      <rect x="150" y="72" width="20" height="15" rx="3" fill="#FFC66D" />
      <path d="M153 72 a7 7 0 0 1 14 0" stroke="#FFC66D" strokeWidth="3" fill="none" />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={148 + i * 12} cy="142" r="4" fill={i === 0 ? '#42F5C5' : '#91A8BE'} opacity={i === 0 ? 1 : 0.35} />
      ))}
    </svg>
  ),
  tokens: (
    <svg viewBox="0 0 320 160" aria-hidden="true">
      <Floor />
      {[100, 160, 220].map((x, i) => (
        <g key={x} transform={`translate(${x} ${80 + (i % 2) * 14})`}>
          <circle r="18" fill="#42F5C5" opacity="0.15" />
          <path d="M0 -10 L8 0 L0 10 L-8 0 Z" fill="#42F5C5" stroke="#F4F8FC" style={{ animation: `token-spin 1.6s ${i * 0.3}s ease-in-out infinite` }} />
        </g>
      ))}
    </svg>
  ),
  wind: (
    <svg viewBox="0 0 320 160" aria-hidden="true">
      <Floor x1={90} x2={230} />
      <g stroke="#F4F8FC" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round">
        {[50, 80, 105].map((y, i) => (
          <line key={y} x1="20" y1={y} x2="90" y2={y} style={{ animation: `gust 1.6s ${i * 0.25}s linear infinite` }} />
        ))}
      </g>
      <g style={{ animation: 'pushed 3.2s ease-in-out infinite' }}>
        <Keeper x={160} y={130} />
      </g>
      <path d="M40 36 l10 8 l-10 8 M54 36 l10 8 l-10 8" stroke="#FFC66D" strokeWidth="3" fill="none" style={{ animation: 'blink 0.6s steps(2) infinite' }} />
    </svg>
  ),
  fog: (
    <svg viewBox="0 0 320 160" aria-hidden="true">
      <Floor />
      <Keeper x={70} y={130} />
      <g style={{ animation: 'fog-slide 4s ease-in-out infinite' }}>
        <rect x="170" y="30" width="56" height="100" fill="#F4F8FC" opacity="0.16" />
        <rect x="170" y="30" width="56" height="100" fill="none" stroke="#FF657A" strokeDasharray="8 5" strokeWidth="2" />
      </g>
    </svg>
  ),
};

const TOPICS = [
  { key: 'move', title: 'Movement', text: 'Walk and run through the lens chambers. Momentum carries a little, so ease into narrow ledges.', keys: ['A', 'D', '←', '→'], touch: 'Left and right pads' },
  { key: 'jump', title: 'Jumping', text: 'Tap for a short hop, hold for full height. You can still jump a moment after leaving an edge.', keys: ['Space', 'W', '↑'], touch: 'Jump button' },
  { key: 'pulse', title: 'Magnetic pulse', text: 'Fires the coil you stand beside. Away from a solenoid, a pulse draws nearby energy tokens to you.', keys: ['F'], touch: 'Pulse button' },
  { key: 'solenoid', title: 'Solenoid control', text: 'The first pulse drives the plunger to node 1 and raises its platforms. Pulse again to switch to node 2. The bar under the coil shows the charge left, and it flashes coral before the platforms vanish.', keys: ['F', 'E'], touch: 'Pulse or Interact' },
  { key: 'lock', title: 'Pin-lock timing', text: 'Engage a lock, then pulse as the white marker crosses the gold zone. Each hit sets a pin. In the storm, one miss drops every pin.', keys: ['E', 'F'], touch: 'Interact, then Pulse' },
  { key: 'tokens', title: 'Energy tokens', text: 'Prism shards scattered through each chamber. They raise your rating, and they are light enough for gusts to carry.', keys: [], touch: 'Walk through them' },
  { key: 'wind', title: 'Wind gusts', text: 'Gold chevrons and a warning flash a beat before each gust. Face into it and keep moving, or wait it out away from the edges.', keys: [], touch: 'Watch the top of the screen' },
  { key: 'fog', title: 'Sea-fog bands', text: 'Bands outlined in coral drift back and forth. A ring fills around you while you are inside. Step out before it closes.', keys: [], touch: 'Time your crossing' },
];

export default function HowToPlay() {
  const { summary } = useGameProgress();
  const target = summary.allDone ? 1 : summary.currentLevel;
  return (
    <main className="page page-enter">
      <header className="page-header">
        <h1>How to play</h1>
        <p>Everything the lighthouse keeper needs to know before stepping into the lens chambers.</p>
      </header>
      <div className="howto-grid">
        {TOPICS.map((t) => (
          <GlassCard as="article" key={t.key} className="howto-card">
            <div className="howto-card__diagram">{DIAGRAMS[t.key]}</div>
            <div className="howto-card__body">
              <h3>{t.title}</h3>
              <p>{t.text}</p>
              <div className="keys">
                {t.keys.map((k) => (
                  <kbd key={k}>{k}</kbd>
                ))}
                <span style={{ color: 'var(--muted)', fontSize: 'var(--fs-xs)', alignSelf: 'center', marginLeft: t.keys.length ? 6 : 0 }}>Touch: {t.touch}</span>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
      <GlassCard className="howto-cta">
        <div>
          <h2>Ready to light the beacon?</h2>
          <p>The First Beacon walks you through every mechanic on a single screen.</p>
        </div>
        <Button variant="primary" size="lg" icon={Play} to={`/play/${target}`}>
          PLAY LEVEL
        </Button>
      </GlassCard>
    </main>
  );
}
