/** Slowly rotating magnetic ring drawn behind menus. */
export default function EnergyRing({ color = '#35E0F2' }) {
  return (
    <div className="energy-ring" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <circle cx="100" cy="100" r="92" fill="none" stroke={color} strokeOpacity="0.25" strokeWidth="0.6" strokeDasharray="2 6" />
        <circle cx="100" cy="100" r="78" fill="none" stroke={color} strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="40 14 4 14" />
        <circle cx="100" cy="100" r="64" fill="none" stroke="#FFC66D" strokeOpacity="0.3" strokeWidth="0.8" strokeDasharray="1 3" />
        <circle cx="100" cy="8" r="2.2" fill={color} />
        <circle cx="178" cy="100" r="1.6" fill="#FFC66D" />
      </svg>
    </div>
  );
}
