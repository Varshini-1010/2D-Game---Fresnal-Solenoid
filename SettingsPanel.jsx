import { useId, useState } from 'react';
import { Gamepad2, Keyboard, MonitorSmartphone, Sparkles, Trash2, Volume2 } from 'lucide-react';
import GlassCard from './GlassCard.jsx';
import Button from './Button.jsx';
import { useSettings } from '../hooks/useSettings.jsx';
import { useGameProgress } from '../hooks/useGameProgress.jsx';
import { audio } from '../game/AudioManager.js';

function Slider({ label, hint, value, onChange, disabled }) {
  const id = useId();
  const pct = Math.round(value * 100);
  return (
    <div className="setting-row setting-row--slider">
      <label htmlFor={id}>
        {label}
        {hint && <small>{hint}</small>}
      </label>
      <span className="setting-value">{pct}%</span>
      <input
        id={id}
        className="range"
        type="range"
        min="0"
        max="100"
        step="1"
        value={pct}
        disabled={disabled}
        style={{ '--fill': `${pct}%` }}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
      />
    </div>
  );
}

function Toggle({ label, hint, checked, onChange }) {
  const id = useId();
  return (
    <div className="setting-row">
      <span className="setting-label" id={id}>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        className="switch"
        onClick={() => {
          audio.play('click');
          onChange(!checked);
        }}
      />
    </div>
  );
}

function Segmented({ label, hint, value, options, onChange }) {
  const id = useId();
  return (
    <div className="setting-row">
      <span className="setting-label" id={id}>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <div className="segmented" role="radiogroup" aria-labelledby={id}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => {
              audio.play('click');
              onChange(o.value);
            }}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AudioVisualSettings() {
  const { settings, updateSettings } = useSettings();
  return (
    <>
      <GlassCard as="section" className="settings-section" aria-labelledby="audio-h">
        <h2 id="audio-h">
          <Volume2 size={20} aria-hidden="true" /> Audio
        </h2>
        <Toggle label="Sound" hint="Mutes every sound at once." checked={settings.soundEnabled} onChange={(v) => updateSettings({ soundEnabled: v })} />
        <Slider label="Master volume" value={settings.masterVolume} disabled={!settings.soundEnabled} onChange={(v) => updateSettings({ masterVolume: v })} />
        <Slider label="Sound effects" hint="Jumps, pulses, locks and tokens." value={settings.sfxVolume} disabled={!settings.soundEnabled} onChange={(v) => updateSettings({ sfxVolume: v })} />
        <Slider label="Music and ocean" hint="Ambient pads and surf." value={settings.musicVolume} disabled={!settings.soundEnabled} onChange={(v) => updateSettings({ musicVolume: v })} />
      </GlassCard>
      <GlassCard as="section" className="settings-section" aria-labelledby="gfx-h">
        <h2 id="gfx-h">
          <Sparkles size={20} aria-hidden="true" /> Graphics
        </h2>
        <Segmented
          label="Quality"
          hint="Lower it if the game stutters."
          value={settings.graphics}
          onChange={(v) => updateSettings({ graphics: v })}
          options={[
            { value: 'low', label: 'LOW' },
            { value: 'medium', label: 'MEDIUM' },
            { value: 'high', label: 'HIGH' },
          ]}
        />
        <Toggle label="Screen shake" hint="Camera shake on pulses and impacts." checked={settings.screenShake} onChange={(v) => updateSettings({ screenShake: v })} />
        <Toggle label="Particle effects" hint="Sparks, mist and energy trails." checked={settings.particles} onChange={(v) => updateSettings({ particles: v })} />
      </GlassCard>
    </>
  );
}

export function ControlsInfo() {
  const rows = [
    ['Move', ['A', 'D'], ['←', '→']],
    ['Jump', ['Space'], ['W', '↑']],
    ['Interact with mechanisms', ['E']],
    ['Magnetic pulse', ['F']],
    ['Pause', ['Esc']],
  ];
  return (
    <>
      <GlassCard as="section" className="settings-section" aria-labelledby="keys-h">
        <h2 id="keys-h">
          <Keyboard size={20} aria-hidden="true" /> Keyboard
        </h2>
        <table className="controls-table">
          <tbody>
            {rows.map(([action, a, b]) => (
              <tr key={action}>
                <td>{action}</td>
                <td>
                  {a.map((k) => <kbd key={k}>{k}</kbd>)}
                  {b && <span style={{ color: 'var(--muted)', margin: '0 6px' }}>or</span>}
                  {b?.map((k) => <kbd key={k}>{k}</kbd>)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassCard>
      <GlassCard as="section" className="settings-section" aria-labelledby="touch-h">
        <h2 id="touch-h">
          <MonitorSmartphone size={20} aria-hidden="true" /> Touch
        </h2>
        <table className="controls-table">
          <tbody>
            <tr><td>Move</td><td>Left and right pads, bottom left</td></tr>
            <tr><td>Jump</td><td>Large button, bottom right</td></tr>
            <tr><td>Pulse</td><td>Cyan bolt button</td></tr>
            <tr><td>Interact</td><td>Gold hand button</td></tr>
            <tr><td>Pause</td><td>Pause icon, top right</td></tr>
          </tbody>
        </table>
        <p style={{ color: 'var(--muted)', fontSize: 'var(--fs-sm)', marginTop: 14 }}>Landscape orientation gives the largest view on phones.</p>
      </GlassCard>
    </>
  );
}

export function ResetProgress() {
  const { resetProgress, summary } = useGameProgress();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <GlassCard as="section" className="settings-section danger-zone" aria-labelledby="reset-h">
      <h2 id="reset-h">
        <Gamepad2 size={20} aria-hidden="true" /> Progress
      </h2>
      <p>
        {summary.levelsCompleted} of {summary.totalLevels} levels completed. Resetting relocks The Storm Lens and clears best times. Settings are kept.
      </p>
      {confirming ? (
        <div className="confirm-row">
          <Button
            variant="danger"
            icon={Trash2}
            onClick={() => {
              resetProgress();
              setConfirming(false);
              setDone(true);
            }}
          >
            YES, RESET PROGRESS
          </Button>
          <Button variant="ghost" onClick={() => setConfirming(false)}>
            KEEP PROGRESS
          </Button>
        </div>
      ) : (
        <Button
          variant="danger"
          icon={Trash2}
          onClick={() => {
            setDone(false);
            setConfirming(true);
          }}
        >
          RESET PROGRESS
        </Button>
      )}
      {done && <p className="saved-note" role="status">Progress reset. Level 1 is ready.</p>}
    </GlassCard>
  );
}
