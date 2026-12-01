import { Link } from 'react-router-dom';

export function LogoMark({ className = 'logo__mark' }) {
  return (
    <svg className={className} viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="11" r="9" fill="#FFC66D" opacity="0.18" />
      <path d="M16 3 L21 8 H11 Z" fill="#FFC66D" />
      <rect x="12" y="8" width="8" height="5" rx="1.5" fill="#FFC66D" />
      <path d="M12.5 13 H19.5 L22 29 H10 Z" fill="#123B5D" stroke="#35E0F2" strokeWidth="1.3" />
      <path d="M11.6 19 H20.4 M11 24 H21" stroke="#35E0F2" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

export default function Logo() {
  return (
    <Link to="/" className="logo" aria-label="FRESNEL home">
      <LogoMark />
      <span className="logo__text">
        FRESNEL
        <small>BEACON SOLENOID</small>
      </span>
    </Link>
  );
}
