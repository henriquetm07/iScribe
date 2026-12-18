import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NonIntegratedMobileRecording } from '../src/pages/NonIntegratedMobileRecording/NonIntegratedMobileRecording';
import type { MobileDevice } from '../src/pages/NonIntegratedMobileRecording/NonIntegratedMobileRecording';
import '../src/styles/colors.css';
import '../src/styles/variables.css';
import '../src/styles/tokens.css';
import '../src/styles/typography.css';
import './app.css';

/*
 * iScribe web app — Pages / Non-integrated Mobile Recording, full screen, for "Add to Home Screen" on an iPhone or
 * iPad. iPhone or iPad layout comes from the screen (an iPad's short side is 744px or more); ?device=iphone|ipad forces one.
 * Light / Dark follows the system.
 */

const pickDevice = (): MobileDevice => {
  const forced = new URLSearchParams(location.search).get('device');
  if (forced === 'iphone' || forced === 'ipad') return forced;
  return Math.min(screen.width, screen.height) >= 744 ? 'ipad' : 'iphone';
};

const dark = window.matchMedia('(prefers-color-scheme: dark)');
const applyTheme = () => document.documentElement.setAttribute('data-theme', dark.matches ? 'dark' : 'light');
applyTheme();
dark.addEventListener('change', applyTheme);

// Pinch zoom stays off even where iOS ignores user-scalable=no (double-tap zoom is off via touch-action in app.css)
document.addEventListener('gesturestart', (e) => e.preventDefault());

const App = () => {
  const [device, setDevice] = useState(pickDevice);
  useEffect(() => {
    const onResize = () => setDevice(pickDevice());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return <NonIntegratedMobileRecording key={device} device={device} fullscreen />;
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
