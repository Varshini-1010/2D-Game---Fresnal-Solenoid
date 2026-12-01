import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Menu, Settings as SettingsIcon, Volume2, VolumeX, X } from 'lucide-react';
import Logo from './Logo.jsx';
import Button from './Button.jsx';
import { useSettings } from '../hooks/useSettings.jsx';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/levels', label: 'Level Selection' },
  { to: '/how-to-play', label: 'How to Play' },
  { to: '/settings', label: 'Settings' },
];

export default function Navbar() {
  const { settings, toggleSound } = useSettings();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <header className="nav">
      <nav className="nav__inner" aria-label="Main">
        <Logo />
        <ul id="nav-links" className={`nav__links ${open ? 'open' : ''}`}>
          {LINKS.map((l) => (
            <li key={l.to}>
              <NavLink to={l.to} end={l.end} className="nav__link">
                {l.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="nav__actions">
          <Button
            variant="icon"
            className="pulse-on-hover"
            icon={settings.soundEnabled ? Volume2 : VolumeX}
            onClick={toggleSound}
            label={settings.soundEnabled ? 'Mute sound' : 'Turn sound on'}
            aria-pressed={settings.soundEnabled}
          />
          <Button variant="icon" className="spin-on-hover" icon={SettingsIcon} to="/settings" label="Settings" />
          <Button
            variant="icon"
            className="nav__menu-btn"
            icon={open ? X : Menu}
            onClick={() => setOpen((o) => !o)}
            label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="nav-links"
          />
        </div>
      </nav>
    </header>
  );
}
