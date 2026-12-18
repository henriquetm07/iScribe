/**
 * Human-readable reference for the Record Feature, shown in the Storybook "Show code" panel. Mirrors Record.css.
 */
import { asComment } from '../Button/Button.docs';
import type { MiniRecordWidgetProps } from './MiniRecordWidget';
import type { RecordFocusModeProps } from './RecordFocusMode';
import type { RecordDevice, RecordState } from './RecordParts';
import type { RecordWidgetProps } from './RecordWidget';

const deviceName: Record<RecordDevice, string> = { iphone: 'iPhone', ipad: 'iPad' };
const stateName: Record<RecordState, string> = {
  idle: 'Default',
  recording: 'Recording',
  paused: 'Playback / Paused',
  playing: 'Playback / Playing',
};

const sharedLines = [
  'SHARED PARTS',
  '  Waves       3px red bars (var(--is-labels-alert)), 3px apart, round caps, full colour; while recording they',
  '              move like a voice-memo recorder: each bar glides on its own (eased, ~0.3–0.5s) to a new random',
  '              height; up to 39px across the middle, falling off quickly to 2px dots towards the ends',
  '              on the first Start, every bar begins as a dot and grows out from the centre',
  '  Time        Mono/Default (iPad Mono/Large); red (var(--is-status-foreground-alert)) while recording',
  '  Playback    track var(--is-surface-soft-contrast-background), radius 10px;',
  '              progress var(--is-status-foreground-positive-pw);',
  '              knob var(--is-foreground-high-contrast-secondary-foreground-2) (white) + 0 0 10px Shadow Glow',
  '  Buttons     primary   var(--is-button-primary-default-bg), light icon/text',
  '              secondary var(--is-background-elevated-background) + 1px var(--is-button-secondarystroke)',
  '              stop / delete var(--is-button-destructive), white icon/text',
  '              hover uses the same Active colors as the Button',
  '  Play/Pause  the "play-pause" animated icon: triangle ↔ bars morph (Foundations / Animated Icons)',
];

const flowLines = [
  'FLOW',
  '  Start Recording → Recording (waves + time + Stop)',
  '  Stop → Playback: play / pause, drag the bar (or ← →) to seek',
  '  Resume → records more on top of the same take · Delete → back to Default',
  '  The clock is simulated in the docs; in the app, connect useRecorder to the real recorder',
];

export const recordWidgetSpecLines = (p: Partial<RecordWidgetProps>) => {
  const d = p.device ?? 'iphone';
  const ipad = d === 'ipad';
  return [
    `Record Widget · ${deviceName[d]} · ${stateName[p.state ?? 'idle']}${p.showDelete ? ' · with Delete' : ''}`,
    '',
    'LAYOUT',
    `  Width       ${p.width ?? 396}px, one row, 10px gaps`,
    ipad
      ? '  Default     Start Recording: 220 × 80px, radius 24px, Figtree SemiBold 18px, 28px mic, centred'
      : '  Default     Start Recording: full width × 70px, radius 20px, Figtree SemiBold 15px, 22px mic',
    `  Recording   waves (up to ${ipad ? 100 : 300}px) · time ${ipad ? 15 : 12}px · Stop ${ipad ? 60 : 40}px circle`,
    `  Playback    play/pause ${ipad ? 60 : 40}px circle · bar ${ipad ? '8px track, 22px knob, 15px times' : '6px track, 14px knob, 13px times'}`,
    `              Resume pill ${ipad ? '60px, 15px text' : '40px, 13px text'}` +
      ` · Delete ${ipad ? '60px, radius 20px' : '40px, radius 12px'}`,
    '',
    ...sharedLines,
    '',
    ...flowLines,
  ];
};

export const miniRecordSpecLines = (p: Partial<MiniRecordWidgetProps>) => {
  const d = p.device ?? 'iphone';
  const ipad = d === 'ipad';
  const web = d === 'web';
  return [
    `Mini Record Widget · ${web ? 'Web' : deviceName[d]} · ${{ idle: 'Default', recording: 'Recording', stopped: 'Playback' }[p.state ?? 'idle']}`,
    '',
    'LAYOUT',
    '  Right-aligned row, 10px gaps: [mini waves] time button',
    `  Time        ${ipad ? 'Relative Mono 18px (no style in Figma)' : 'Mono/Large'}`,
    `  Button      ${ipad ? '80px circle, 28px icon' : '40px circle, 16px icon'}`,
    '  Default     dark mic (primary) — starts recording',
    `  Recording   red time + ${web ? 'web mini waves: 15 bars 3px wide, 3px apart, 87 × 40px' : ipad ? '5 bars 3px wide, 3px apart, up to 35px, outer bars 4px' : '5 bars 3px wide, 3px apart, up to 16px, outer bars 3px'} + red Stop`,
    '  Playback    white mic (secondary) — records more',
    '',
    ...sharedLines,
  ];
};

export const focusModeSpecLines = (p: Partial<RecordFocusModeProps>) => {
  const d = p.device ?? 'iphone';
  const ipad = d === 'ipad';
  return [
    `Record Feature (Focus Mode) · ${deviceName[d]} · ${stateName[p.state ?? 'idle']}`,
    '',
    'LAYOUT',
    `  375 × 405px column, centred, ${ipad ? '30px gaps, 40px' : '20px gaps, 20px'} side padding`,
    `  Clock       ${ipad ? 'Focus Mode/Clock/iPad' : 'Focus Mode/Clock/Default'} (red while recording)`,
    `  Hint        ${ipad ? 'Focus Mode/Hint/iPad' : 'Focus Mode/Hint/Default'} (upper case), medium contrast`,
    '              Ready to Record · Tap to Stop · Tap to Resume',
    `  Button      ${ipad ? 100 : 80}px circle: dark mic → red stop → white mic`,
    `  Bottom      waves while recording${ipad ? ' (513px wide)' : ''}; ${ipad ? '60px play/pause + 320px playback bar (400px, centred)' : '50px play/pause + playback bar'} after`,
    '',
    ...sharedLines,
    '',
    ...flowLines,
  ];
};

export const recordWidgetSpecComment = (p: Partial<RecordWidgetProps>) => asComment(recordWidgetSpecLines(p));
export const miniRecordSpecComment = (p: Partial<MiniRecordWidgetProps>) => asComment(miniRecordSpecLines(p));
export const focusModeSpecComment = (p: Partial<RecordFocusModeProps>) => asComment(focusModeSpecLines(p));
