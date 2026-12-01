/** Small animated SVG illustrations for the level cards. */
export function FirstBeaconArt() {
  return (
    <svg viewBox="0 0 640 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="fb-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#07111F" />
          <stop offset="0.75" stopColor="#123B5D" />
          <stop offset="1" stopColor="#0B1D33" />
        </linearGradient>
        <radialGradient id="fb-lamp">
          <stop offset="0" stopColor="#FFE2AE" />
          <stop offset="0.35" stopColor="#FFC66D" stopOpacity="0.5" />
          <stop offset="1" stopColor="#FFC66D" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fb-beam" x1="0" x2="1">
          <stop offset="0" stopColor="#FFC66D" stopOpacity="0.45" />
          <stop offset="1" stopColor="#FFC66D" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="640" height="340" fill="url(#fb-sky)" />
      {[[60, 40], [140, 90], [230, 30], [520, 60], [580, 110], [330, 70], [420, 24]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="1.4" fill="#F4F8FC" opacity="0.6" />
      ))}
      <g className="art-beam" style={{ '--ox': '420px', '--oy': '118px' }}>
        <path d="M420 118 L760 70 L760 160 Z" fill="url(#fb-beam)" />
        <path d="M420 118 L80 70 L80 160 Z" fill="url(#fb-beam)" opacity="0.6" />
      </g>
      <path d="M0 250 Q160 238 320 250 T640 246 V340 H0 Z" fill="#0B1D33" />
      <path className="art-wave" d="M-60 268 Q100 258 260 268 T580 266 T900 268" stroke="#35E0F2" strokeOpacity="0.25" fill="none" />
      <path d="M330 340 L360 236 Q420 222 480 236 L520 340 Z" fill="#06101c" />
      <path d="M402 236 L410 128 H430 L438 236 Z" fill="#123B5D" stroke="#35E0F2" strokeOpacity="0.5" />
      <rect x="404" y="190" width="32" height="3" fill="#FFC66D" opacity="0.6" />
      <circle className="art-glow" cx="420" cy="118" r="44" fill="url(#fb-lamp)" />
      <rect x="410" y="108" width="20" height="18" rx="3" fill="#FFD9A0" />
      <path d="M406 108 L420 94 L434 108 Z" fill="#0B1D33" />
      <rect x="40" y="200" width="150" height="16" rx="4" fill="#35E0F2" opacity="0.35" />
      <rect x="40" y="200" width="150" height="16" rx="4" fill="none" stroke="#35E0F2" strokeDasharray="6 5" />
    </svg>
  );
}

export function StormLensArt() {
  return (
    <svg viewBox="0 0 640 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="sl-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#040a14" />
          <stop offset="0.8" stopColor="#0B1D33" />
          <stop offset="1" stopColor="#07111F" />
        </linearGradient>
        <radialGradient id="sl-core">
          <stop offset="0" stopColor="#FFC66D" stopOpacity="0.8" />
          <stop offset="1" stopColor="#FFC66D" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="340" fill="url(#sl-sky)" />
      <g opacity="0.7">
        {[40, 62, 84, 106, 128, 150].map((r, i) => (
          <circle key={r} cx="470" cy="130" r={r} fill="none" stroke={i % 3 === 0 ? '#FFC66D' : '#35E0F2'} strokeOpacity={0.18 + (i % 2) * 0.12} strokeWidth={i % 3 === 0 ? 2.5 : 1.2} />
        ))}
      </g>
      <circle className="art-glow" cx="470" cy="130" r="60" fill="url(#sl-core)" />
      <ellipse cx="160" cy="60" rx="180" ry="40" fill="#123B5D" opacity="0.4" />
      <ellipse cx="420" cy="34" rx="200" ry="34" fill="#123B5D" opacity="0.3" />
      <g className="art-wind" stroke="#F4F8FC" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round">
        <line x1="40" y1="120" x2="240" y2="120" />
        <line x1="90" y1="160" x2="330" y2="160" style={{ animationDelay: '-0.5s' }} />
        <line x1="20" y1="200" x2="200" y2="200" style={{ animationDelay: '-0.9s' }} />
      </g>
      <g stroke="#91A8BE" strokeOpacity="0.35" strokeWidth="1">
        {Array.from({ length: 22 }, (_, i) => (
          <line key={i} x1={i * 31 + 10} y1={(i * 53) % 220} x2={i * 31} y2={((i * 53) % 220) + 16} />
        ))}
      </g>
      <rect className="art-wave" x="250" y="150" width="56" height="140" fill="#F4F8FC" opacity="0.14" stroke="#FF657A" strokeOpacity="0.7" strokeDasharray="8 5" />
      <path d="M0 262 Q80 246 160 262 T320 258 T480 264 T640 256 V340 H0 Z" fill="#0B1D33" />
      <path className="art-wave" d="M-40 276 Q60 262 160 276 T360 272 T560 278 T760 272" stroke="#35E0F2" strokeOpacity="0.3" fill="none" />
      <rect x="70" y="230" width="60" height="10" rx="2" fill="#1b2e45" stroke="#35E0F2" strokeOpacity="0.4" />
      <rect x="170" y="208" width="60" height="10" rx="2" fill="#1b2e45" stroke="#35E0F2" strokeOpacity="0.4" />
      <rect x="360" y="214" width="80" height="10" rx="2" fill="#FFC66D" opacity="0.6" />
    </svg>
  );
}
