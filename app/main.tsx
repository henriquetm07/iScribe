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
 * The status bar takes the colour of whatever is at the top of the screen — the recorder's Base Background, or the
 * Schedule's Elevated Background — in light and dark mode.
 *
 * Since iOS 26 a Home Screen app no longer draws under the status bar, and theme-color is ignored: iOS tints the bar
 * from the page background, or from a fixed-position element when one is shown — and it reads that colour when the
 * element appears, not when its colour later changes. So the colour sits on a thin fixed strip at the very top
 * (the same colour as the screen under it, so it can't be seen), and the strip is replaced by a new one whenever
 * the colour changes, which makes iOS read it again.
 */
let statusFrame = 0;
let statusColor = '';
function syncStatusBar() {
  cancelAnimationFrame(statusFrame);
  statusFrame = requestAnimationFrame(() => {
    const top = document.querySelector('.is-nimr__schedule') ?? document.querySelector('.is-nimr') ?? document.body;
    const color = getComputedStyle(top).backgroundColor;
    if (!color || color === 'rgba(0, 0, 0, 0)' || color === statusColor) return;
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
new MutationObserver(syncStatusBar).observe(document.getElementById('root')!, { childList: true, subtree: true });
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
