import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Home from './pages/Home.jsx';
import LevelSelect from './pages/LevelSelect.jsx';
import GamePage from './pages/GamePage.jsx';
import Settings from './pages/Settings.jsx';
import HowToPlay from './pages/HowToPlay.jsx';
import Victory from './pages/Victory.jsx';
import NotFound from './pages/NotFound.jsx';
import { audio } from './game/AudioManager.js';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  const inGame = pathname.startsWith('/play/');

  // Audio starts only after the first real user gesture.
  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  if (inGame) {
    return (
      <Routes>
        <Route path="/play/:levelId" element={<GamePage />} />
      </Routes>
    );
  }

  return (
    <div className="app-shell">
      <ScrollToTop />
      <a href="#main" className="sr-only">Skip to content</a>
      <Navbar />
      <div id="main" style={{ display: 'contents' }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/levels" element={<LevelSelect />} />
          <Route path="/how-to-play" element={<HowToPlay />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/victory" element={<Victory />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <Footer />
    </div>
  );
}
