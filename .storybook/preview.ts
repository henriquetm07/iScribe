import { createElement, useEffect, useState, type ComponentProps } from 'react';
import type { Preview } from '@storybook/react-vite';
import { DocsContainer } from '@storybook/addon-docs/blocks';
import { DocsPage } from './docsPage';
import { addons } from 'storybook/preview-api';
import { create } from 'storybook/theming';
import { hideDeviceControl, withDeviceSelector } from './deviceSelector';
import { asCursor, CURSOR_EVENT, CURSOR_STORAGE_KEY, installCursor, readSavedCursor } from './cursors';
import '../src/styles/colors.css';
import '../src/styles/variables.css';
import '../src/styles/tokens.css';
import '../src/styles/typography.css';

/*
 * Light / Dark mode for the whole board, not only the components.
 * The toggle in the top bar (manager.ts) saves the mode in the browser and tells this page; we set
 * data-theme on the page, which flips every --is- variable, and re-theme the docs. Nothing is reloaded or
 * re-rendered from scratch, and colors fade smoothly (preview-head.html, .is-mode-switching).
 */
type Mode = 'light' | 'dark';
const font = "'Figtree', system-ui, -apple-system, 'Segoe UI', sans-serif";
const docsThemes = {
  light: create({ base: 'light', fontBase: font }),
  // Dark docs: iScribe dark surfaces (Elevated Background #17191C) with light text
  dark: create({
    base: 'dark',
    fontBase: font,
    colorPrimary: '#3966ff',
    colorSecondary: '#3966ff',
    appBg: '#17191c',
    appContentBg: '#17191c',
    appPreviewBg: '#17191c',
    appBorderColor: 'rgba(255, 255, 255, 0.08)',
    textColor: '#ffffff',
    textMutedColor: '#9ba3ac',
    barBg: '#1d1f23',
    barTextColor: '#9ba3ac',
    barSelectedColor: '#ffffff',
    inputBg: '#0a0c0f',
    inputBorder: 'rgba(255, 255, 255, 0.12)',
    inputTextColor: '#ffffff',
  }),
};

/** Shared with manager.ts: where the mode is saved, and the message the toggle sends */
const STORAGE_KEY = 'iscribe-mode';
const MODE_EVENT = 'iscribe/mode';
const asMode = (value: unknown): Mode => (value === 'dark' ? 'dark' : 'light');
const readSavedMode = (): Mode => {
  try {
    return asMode(localStorage.getItem(STORAGE_KEY));
  } catch {
    return 'light';
  }
};
const applyMode = (mode: Mode) => {
  if (typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', mode);
};

// Start in the saved mode before anything renders, so there is no flash of the other mode
let currentMode: Mode = readSavedMode();
applyMode(currentMode);

const listeners = new Set<(mode: Mode) => void>();
let fadeTimer: ReturnType<typeof setTimeout> | undefined;
const switchMode = (next: Mode) => {
  if (next === currentMode) return;
  currentMode = next;
  // Fade colors for a moment while switching (see preview-head.html)
  const root = document.documentElement;
  root.classList.add('is-mode-switching');
  clearTimeout(fadeTimer);
  fadeTimer = setTimeout(() => root.classList.remove('is-mode-switching'), 400);
  applyMode(next);
  listeners.forEach((listener) => listener(next));
};

// Follow the toggle on every page, including docs pages that have no stories (Introduction, Foundations)
addons.getChannel().on(MODE_EVENT, (mode: unknown) => switchMode(asMode(mode)));
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) switchMode(asMode(e.newValue));
  });
}

// Cursor picked in the top bar (manager.ts); cursors.ts draws it on this page too
if (typeof window !== 'undefined') {
  const pageCursor = installCursor(window);
  pageCursor.set(readSavedCursor());
  addons.getChannel().on(CURSOR_EVENT, (value: unknown) => pageCursor.set(asCursor(value)));
  window.addEventListener('storage', (e) => {
    if (e.key === CURSOR_STORAGE_KEY) pageCursor.set(asCursor(e.newValue));
  });
}

/** Docs pages: re-themed in place when the mode changes (no reload) */
const ThemedDocsContainer = (props: ComponentProps<typeof DocsContainer>) => {
  const [mode, setMode] = useState<Mode>(currentMode);
  useEffect(() => {
    listeners.add(setMode);
    setMode(currentMode);
    return () => {
      listeners.delete(setMode);
    };
  }, []);
  return createElement(DocsContainer, { ...props, theme: docsThemes[mode] });
};

const preview: Preview = {
  parameters: {
    layout: 'centered',
    // Docs pages (headings, text, tables) in Figtree, light or dark with the toggle
    docs: {
      container: ThemedDocsContainer,
      // Storybook's page plus "Project in Figma" under the text
      page: DocsPage,
      // "Show code" shows the story itself, without the canvas wrappers (e.g. the device selector)
      source: { excludeDecorators: true },
    },
    options: {
      // Components stay in alphabetical order: add each new component in its place in the list below
      storySort: { order: [
        'Introduction', 'Foundations', ['Colors', 'Typography', 'Variables', 'Icons', 'Animated Icons', 'Animations'],
        'Components', ['Alert Banner', 'Appointment Status', 'Bottom Tab', ['Bottom Tab', 'Alert', 'Send Slider'], 'Button', 'Calendar', ['Calendar', 'Date Range', 'Legacy Calendar'], 'Check Box and Radio Button', ['Check Box', 'Radio Button'], 'Connectivity Dialog', 'Drawer', ['Drawer', 'Drawer Header', 'Patient Info'], 'Dropdown', 'EHR Icon', 'Icon Button', 'Mic Settings', 'Modal BG', 'Navigation Bar', 'Notification', 'Popup Message', 'Record', ['Record Widget', 'Mini Record Widget iPhone', 'Mini Record Widget Web', 'Focus Mode', 'Parts'], 'RTN Header (Web)', 'RTN Notes', ['RTN Item (Today)', 'RTN Item (Generated Note)', 'RTN Main Frame (Today)', 'RTN Main Frame (Previous Note)', 'RTN Main Frame (Generated Note)'], 'Schedule List', ['Schedule List', 'Schedule List Item'], 'Schedule Side Bar', ['Schedule Side Bar', 'Panels'], 'Selection List', ['Selection List', 'Selection List Item'], 'Success Screen', 'Tabs', ['Tabs', 'Tab Item'], 'Toast', 'Toggle', 'Tooltip', 'Web Nav Bar', 'Web Note Bottom Bar'],
        'Pages', ['Mobile Test', 'Non-integrated Mobile Recording', 'Web App'],
      ] },
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  decorators: [
    // iPhone · iPad · Web selector (Tabs) on the canvas of every story with a device arg
    withDeviceSelector,
    // Every story renders in the current mode
    (Story) => {
      applyMode(currentMode);
      return Story();
    },
  ],
  // ...and no device radio in Controls for those stories
  argTypesEnhancers: [hideDeviceControl],
  tags: ['autodocs'],
};

export default preview;
