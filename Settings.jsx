import { AudioVisualSettings, ControlsInfo, ResetProgress } from '../components/SettingsPanel.jsx';

export default function Settings() {
  return (
    <main className="page page-enter">
      <header className="page-header">
        <h1>Settings</h1>
        <p>Changes apply instantly and are saved on this device.</p>
      </header>
      <div className="settings-layout">
        <div>
          <AudioVisualSettings />
        </div>
        <div>
          <ControlsInfo />
          <div style={{ marginTop: 24 }}>
            <ResetProgress />
          </div>
        </div>
      </div>
    </main>
  );
}
