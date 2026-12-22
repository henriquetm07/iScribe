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
 * It opens on the Schedule (New Note goes to the recorder), always in light mode; the Schedule's side menu switches Light / Dark (the page sets data-theme).
 */

const pickDevice = (): MobileDevice => {
  const forced = new URLSearchParams(location.search).get('device');
  if (forced === 'iphone' || forced === 'ipad') return forced;
  return Math.min(screen.width, screen.height) >= 744 ? 'ipad' : 'iphone';
};


/*
 * The status bar matches the Schedule (its Elevated Background: white, or dark in dark mode) on every screen.
 *
 * Since iOS 26 a Home Screen app no longer draws under the status bar and theme-color is ignored: iOS tints the bar
 * from the page background (set in app.css and index.html before anything loads), or from a fixed-position element
 * when one appears — and it doesn't reliably follow later colour changes. So the colour stays the Schedule's: the
 * screen the app opens on. A thin fixed strip at the very top carries it too, and is replaced when Light / Dark
 * switches, which gives iOS a fresh element to read.
 */
let statusFrame = 0;
let statusColor = '';
function syncStatusBar() {
  cancelAnimationFrame(statusFrame);
  statusFrame = requestAnimationFrame(() => {
    const color = getComputedStyle(document.documentElement).getPropertyValue('--is-background-elevated-background').trim();
    if (!color || color === statusColor) return;
    statusColor = color;
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;
    document.querySelector('.app-status-tint')?.remove();
    const tint = document.createElement('div');
    tint.className = 'app-status-tint';
    tint.style.backgroundColor = color;
    document.body.appendChild(tint);
  });
}
document.documentElement.setAttribute('data-theme', 'light');
syncStatusBar();
new MutationObserver(syncStatusBar).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

// Pinch zoom stays off even where iOS ignores user-scalable=no (double-tap zoom is off via touch-action in app.css)
document.addEventListener('gesturestart', (e) => e.preventDefault());

const App = () => {
  const [device, setDevice] = useState(pickDevice);
  useEffect(() => {
    const onResize = () => setDevice(pickDevice());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return <NonIntegratedMobileRecording key={device} device={device} fullscreen initialScreen="schedule" />;
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
