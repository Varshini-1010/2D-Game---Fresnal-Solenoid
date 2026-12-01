import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { GameEngine } from '../game/GameEngine.js';
import { getLevelDef, levels } from '../game/levels.js';
import GameHUD from '../components/GameHUD.jsx';
import MobileControls from '../components/MobileControls.jsx';
import PauseMenu from '../components/PauseMenu.jsx';
import GlassCard from '../components/GlassCard.jsx';
import Button from '../components/Button.jsx';
import { AudioVisualSettings } from '../components/SettingsPanel.jsx';
import { GameOver, LevelComplete } from './Victory.jsx';
import { useSettings } from '../hooks/useSettings.jsx';
import { useGameProgress } from '../hooks/useGameProgress.jsx';
import { useIsTouch } from '../hooks/useMedia.js';
import { VIEW_HEIGHT, VIEW_WIDTH } from '../game/Physics.js';
import NotFound from './NotFound.jsx';

const ASPECT = VIEW_WIDTH / VIEW_HEIGHT;

export default function GamePage() {
  const { levelId } = useParams();
  const def = getLevelDef(levelId);
  const { isUnlocked } = useGameProgress();
  if (!def) return <NotFound />;
  if (!isUnlocked(def.id)) return <Navigate to="/levels" replace state={{ locked: true }} />;
  // key forces a fresh engine when switching levels
  return <GameSession key={def.id} def={def} />;
}

function GameSession({ def }) {
  const navigate = useNavigate();
  const { settings, updateSettings, toggleSound } = useSettings();
  const { completeLevel } = useGameProgress();
  const isTouch = useIsTouch();

  const stageRef = useRef(null);
  const frameRef = useRef(null);
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const [frameSize, setFrameSize] = useState({ w: 0, h: 0 });
  const [hud, setHud] = useState(null);
  const [paused, setPaused] = useState(false);
  const [overlay, setOverlay] = useState(null); // { type: 'complete' | 'gameover', ... }
  const [showSettings, setShowSettings] = useState(false);
  const [runId, setRunId] = useState(0);

  // Callbacks are read through a ref so the engine never holds stale closures.
  const handlers = useRef({});
  handlers.current = {
    onHud: (data) => setHud(data),
    onPauseToggle: () => {
      if (overlay) return;
      if (showSettings) {
        setShowSettings(false);
        return;
      }
      setPaused((p) => !p);
    },
    onComplete: (stats) => {
      completeLevel(def.id, stats);
      const isLast = def.id === levels[levels.length - 1].id;
      if (isLast) navigate('/victory', { state: { stats } });
      else setOverlay({ type: 'complete', stats });
    },
    onGameOver: ({ reason }) => setOverlay({ type: 'gameover', reason }),
  };

  // Create the engine once per session.
  useEffect(() => {
    const engine = new GameEngine(canvasRef.current, {
      levelId: def.id,
      settings,
      isTouch,
      callbacks: {
        onHud: (d) => handlers.current.onHud(d),
        onPauseToggle: () => handlers.current.onPauseToggle(),
        onComplete: (s) => handlers.current.onComplete(s),
        onGameOver: (g) => handlers.current.onGameOver(g),
      },
    });
    engineRef.current = engine;
    if (import.meta.env.DEV) window.__fresnel = engine;
    engine.start();
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def.id]);

  useEffect(() => {
    engineRef.current?.setSettings(settings);
    if (frameSize.w) engineRef.current?.resize(frameSize.w, frameSize.h);
  }, [settings, frameSize]);

  useEffect(() => {
    if (engineRef.current) engineRef.current.isTouch = isTouch;
  }, [isTouch]);

  useEffect(() => {
    engineRef.current?.setPaused(paused || !!overlay || showSettings);
  }, [paused, overlay, showSettings]);

  // Fit a 16:9 frame inside the stage, leaving room for touch controls in portrait.
  useEffect(() => {
    const stage = stageRef.current;
    const fit = () => {
      const r = stage.getBoundingClientRect();
      const portrait = r.height > r.width;
      const reserve = isTouch && portrait ? 230 : 0;
      const pad = r.width < 700 ? 0 : 24;
      const maxW = r.width - pad * 2;
      const maxH = r.height - pad * 2 - reserve;
      let w = maxW;
      let h = w / ASPECT;
      if (h > maxH) {
        h = Math.max(120, maxH);
        w = h * ASPECT;
      }
      setFrameSize({ w: Math.floor(w), h: Math.floor(h) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stage);
    window.addEventListener('orientationchange', fit);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', fit);
    };
  }, [isTouch]);

  // Lock page scrolling while playing; pause when the tab is hidden.
  useEffect(() => {
    document.body.classList.add('game-active');
    const onVis = () => {
      if (document.hidden) setPaused(true);
    };
    document.addEventListener('visibilitychange', onVis);
    const block = (e) => e.preventDefault();
    const stage = stageRef.current;
    stage.addEventListener('touchmove', block, { passive: false });
    return () => {
      document.body.classList.remove('game-active');
      document.removeEventListener('visibilitychange', onVis);
      stage.removeEventListener('touchmove', block);
    };
  }, []);

  const restart = useCallback(() => {
    engineRef.current?.restart();
    setOverlay(null);
    setPaused(false);
    setShowSettings(false);
    setRunId((n) => n + 1);
  }, []);

  const onInput = useCallback((action, down) => engineRef.current?.setVirtualInput(action, down), []);
  const nextLevel = levels.find((l) => l.id === def.id + 1);
  // Portrait phones: the 16:9 frame is short, so the hint moves below it.
  const portraitTouch = isTouch && typeof window !== 'undefined' && window.innerHeight > window.innerWidth;

  return (
    <div className="game-root">
      <div ref={stageRef} className={`game-stage ${isTouch ? 'has-touch' : ''}`}>
        <div ref={frameRef} className="game-frame" style={{ width: frameSize.w, height: frameSize.h }}>
          <canvas ref={canvasRef} aria-label={`${def.name} game view`} role="img" />
          <GameHUD hud={hud} isTouch={isTouch} hintOutside={portraitTouch} onPause={() => setPaused(true)} soundEnabled={settings.soundEnabled} onToggleSound={toggleSound} />
          <div className="title-card" key={runId} aria-hidden="true">
            <div>
              <small>LEVEL {def.id}</small>
              <h2>{def.name.toUpperCase()}</h2>
            </div>
          </div>
        </div>
        {portraitTouch && (
          <div className="hud-below" style={{ top: frameSize.h + 20 }}>
            {hud?.hint && hud.state === 'playing' && (
              <p className="hud-below__hint" key={hud.hint} role="status">
                {hud.hint}
              </p>
            )}
            <p className="hud-below__tip">Turn your phone sideways for a larger view.</p>
          </div>
        )}
        {isTouch && !paused && !overlay && <MobileControls onInput={onInput} />}

        {paused && !overlay && !showSettings && (
          <PauseMenu
            levelName={`Level ${def.id}: ${def.name}`}
            onResume={() => setPaused(false)}
            onRestart={restart}
            onSettings={() => setShowSettings(true)}
            onMainMenu={() => navigate('/')}
          />
        )}

        {showSettings && (
          <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="ingame-settings">
            <GlassCard className="settings-modal">
              <div className="settings-modal__head">
                <h2 id="ingame-settings">Settings</h2>
                <Button variant="icon" icon={X} onClick={() => setShowSettings(false)} label="Close settings" />
              </div>
              <AudioVisualSettings />
              <div style={{ marginTop: 20 }}>
                <Button variant="primary" block onClick={() => setShowSettings(false)}>
                  BACK TO PAUSE MENU
                </Button>
              </div>
            </GlassCard>
          </div>
        )}

        {overlay?.type === 'complete' && (
          <LevelComplete
            stats={overlay.stats}
            hasNext={!!nextLevel}
            onNext={() => navigate(`/play/${nextLevel.id}`)}
            onReplay={restart}
            onMainMenu={() => navigate('/')}
          />
        )}
        {overlay?.type === 'gameover' && <GameOver reason={overlay.reason} onRetry={restart} onMainMenu={() => navigate('/')} />}
      </div>
    </div>
  );
}
