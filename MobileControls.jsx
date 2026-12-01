import { useRef, useState } from 'react';
import { ArrowBigUp, ChevronLeft, ChevronRight, Hand, Zap } from 'lucide-react';

/**
 * Large on-screen controls. Each button captures its pointer so a held
 * press survives small finger movements; release and cancel both stop it.
 */
function ControlButton({ action, label, icon: Icon, onInput, className = '', iconSize = 26 }) {
  const [active, setActive] = useState(false);
  const pointers = useRef(new Set());

  const press = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointers.current.add(e.pointerId);
    if (!active) {
      setActive(true);
      onInput(action, true);
    }
  };
  const release = (e) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0 && active) {
      setActive(false);
      onInput(action, false);
    }
  };

  return (
    <button
      type="button"
      className={`btn btn--control ${className} ${active ? 'is-active' : ''}`}
      aria-label={label}
      onPointerDown={press}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Icon size={iconSize} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export default function MobileControls({ onInput }) {
  return (
    <div className="touch-controls">
      <div className="touch-controls__group">
        <ControlButton action="left" label="Left" icon={ChevronLeft} onInput={onInput} iconSize={34} />
        <ControlButton action="right" label="Right" icon={ChevronRight} onInput={onInput} iconSize={34} />
      </div>
      <div className="touch-controls__group touch-controls__group--actions">
        <ControlButton action="interact" label="Interact" icon={Hand} onInput={onInput} className="control--gold" iconSize={22} />
        <ControlButton action="jump" label="Jump" icon={ArrowBigUp} onInput={onInput} className="control--jump" iconSize={34} />
        <ControlButton action="pulse" label="Pulse" icon={Zap} onInput={onInput} iconSize={24} />
      </div>
    </div>
  );
}
