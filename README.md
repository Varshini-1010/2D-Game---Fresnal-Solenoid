# FRESNEL: Beacon Solenoid

A 2D magnetic puzzle-platformer set inside coastal lighthouse lens chambers. Built with React, Vite and HTML5 Canvas.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

Requires Node.js 18 or newer.

## Deploying to Vercel

**Option A — dashboard**
1. Push this folder to a GitHub, GitLab or Bitbucket repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Vercel detects Vite automatically. Confirm: Framework **Vite**, Build command `npm run build`, Output directory `dist`.
4. Click **Deploy**. No environment variables are needed.

**Option B — CLI**
```bash
npm i -g vercel
vercel          # preview deployment
vercel --prod   # production deployment
```

`vercel.json` rewrites every path to `index.html`, so refreshing `/levels`, `/play/2` or any other route works. Static assets are served before the rewrite applies.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | A / D or ← / → | Left and right pads |
| Jump (hold for height) | Space, W or ↑ | Jump |
| Interact (engage a pin-lock) | E | Interact |
| Magnetic pulse | F | Pulse |
| Pause | Esc | Pause icon |

## Project structure

```
src/
  components/   UI pieces: Navbar, Button, GlassCard, GameHUD, MobileControls, PauseMenu,
                LevelCard, LevelArt, HeroLighthouse, SettingsPanel, EnergyRing, Logo, Footer
  pages/        Home, LevelSelect, GamePage, Settings, HowToPlay, Victory (+ overlays), NotFound
  game/         Framework-free engine
    GameEngine.js     fixed-timestep loop (120 Hz), input, interactions, hazards, scoring
    Renderer.js       all procedural Canvas drawing
    Player.js         movement, coyote time, jump buffering, wind push, platform riding
    Physics.js        constants and helpers
    Collision.js      AABB resolution
    Solenoid.js       two-node coil, plunger, discharge timer
    PinLock.js        rhythm timing ring
    WindSystem.js     calm → warning → gust cycle
    FogSystem.js      moving refraction bands
    ParticleSystem.js particles and feedback rings
    LevelManager.js   runtime level state
    levels.js         level data
    AudioManager.js   Web Audio synthesis (sound effects, ambience, music)
  hooks/        useSettings, useGameProgress (React context + LocalStorage), useMedia
  styles/       theme.css, global.css, animations.css
```

Game logic never imports React. React talks to the engine through `start`, `destroy`, `restart`, `setPaused`, `setSettings`, `resize` and `setVirtualInput`, and receives `onHud`, `onPauseToggle`, `onComplete` and `onGameOver` callbacks.

## Saved data

LocalStorage keys: `fresnel.progress.v1` (unlocks, best times, ratings) and `fresnel.settings.v1`. Reset progress from the Settings page.

## Notes

- All graphics are drawn procedurally and all sound is synthesised at runtime, so there are no third-party assets to license.
- Audio starts only after the first click, tap or key press.
- Fonts (Space Grotesk, Inter) load from Google Fonts, with system fallbacks.
- In development builds the engine is exposed as `window.__fresnel` for debugging. It is stripped from production builds.
