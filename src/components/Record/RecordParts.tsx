import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { AnimatedIcon } from '../../icons/AnimatedIcon';
import { Icon } from '../../icons/Icon';
import type { IconName } from '../../icons/icons';
import './Record.css';

/*
 * Building blocks of the Record Feature (Figma "--Record Feature", 706:6705): waves, time, playback bar,
 * round buttons and the recorder state shared by the Record Widget, Mini Record Widget and Focus Mode.
 */

export type RecordDevice = 'iphone' | 'ipad';
/** idle = Figma Default · recording = Recording · paused = Playback / Paused · playing = Playback / Playing */
export type RecordState = 'idle' | 'recording' | 'paused' | 'playing';

/** 0:30 → "00:30" (minutes:seconds, rounded down) */
export const formatTime = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/* ---------- Recorder state ---------- */

export interface RecorderOptions {
  /** State to start in */
  initialState?: RecordState;
  /** Length of the recording so far, in seconds */
  initialDuration?: number;
  /** Playback position, in seconds */
  initialPosition?: number;
  /** Called whenever the state changes */
  onStateChange?: (state: RecordState) => void;
}

/**
 * The recorder flow from Figma: Start → Recording → Stop → Playback (play / pause / seek) → Resume adds to
 * the recording, Delete clears it. The clock is simulated here; in the app, connect it to the real recorder.
 */
export const useRecorder = ({ initialState = 'idle', initialDuration = 0, initialPosition = 0, onStateChange }: RecorderOptions = {}) => {
  const [state, setState] = useState<RecordState>(initialState);
  const [duration, setDuration] = useState(initialState === 'idle' ? 0 : initialDuration);
  const [position, setPosition] = useState(Math.min(initialPosition, initialDuration));
  const notify = useRef(onStateChange);
  notify.current = onStateChange;

  const go = useCallback((next: RecordState) => {
    setState(next);
    notify.current?.(next);
  }, []);

  // One clock, updated every animation frame so the playback bar glides instead of stepping:
  // recording grows the duration, playing moves the position
  const durationRef = useRef(duration);
  durationRef.current = duration;
  useEffect(() => {
    if (state !== 'recording' && state !== 'playing') return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const step = Math.max(0, (now - last) / 1000);
      last = now;
      if (state === 'recording') setDuration((d) => d + step);
      else setPosition((p) => Math.min(durationRef.current, p + step));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state]);

  // Playback stops at the end
  useEffect(() => {
    if (state === 'playing' && duration > 0 && position >= duration) go('paused');
  }, [state, position, duration, go]);

  return {
    state,
    duration,
    position,
    start: () => {
      setDuration(0);
      setPosition(0);
      go('recording');
    },
    stop: () => {
      setPosition(0);
      go('paused');
    },
    resume: () => go('recording'),
    play: () => {
      if (position >= duration) setPosition(0);
      go('playing');
    },
    pause: () => go('paused'),
    seek: (s: number) => setPosition(Math.max(0, Math.min(duration, s))),
    discard: () => {
      setDuration(0);
      setPosition(0);
      go('idle');
    },
  };
};

/* ---------- Round button ---------- */

export type RecordButtonVariant = 'primary' | 'secondary' | 'destructive';

export interface RecordRoundButtonProps {
  icon: IconName;
  /** What it does, read by screen readers and shown on hover */
  label: string;
  variant?: RecordButtonVariant;
  /** Circle size in px (40, 50, 60, 80 or 100 in Figma) */
  size: number;
  /** Icon size in px (16, 18, 22 or 28 in Figma) */
  iconSize: number;
  /** Color of the icon when it differs from the variant (Figma Delete uses the Alert red) */
  iconColor?: string;
  /** Draw something else in place of the static icon (e.g. an animated icon) */
  iconNode?: ReactNode;
  onClick?: () => void;
  className?: string;
}

/** Round icon button used for record, stop, play, pause and delete */
export const RecordRoundButton = ({ icon, label, variant = 'secondary', size, iconSize, iconColor, iconNode, onClick, className = '' }: RecordRoundButtonProps) => (
  <button
    type="button"
    className={`is-rec-btn is-rec-btn--${variant} is-rec-btn--round ${className}`}
    style={{ width: size, height: size, color: iconColor }}
    aria-label={label}
    title={label}
    onClick={onClick}
  >
    {iconNode ?? <Icon name={icon} size={iconSize} />}
  </button>
);

export interface RecordTextButtonProps {
  children: ReactNode;
  icon?: IconName;
  variant?: RecordButtonVariant;
  /** Height in px; the corners follow the radius below */
  height: number;
  fontSize: number;
  iconSize?: number;
  /** Corner radius in px (1000 = pill) */
  radius: number;
  paddingX: number;
  gap: number;
  /** Fill the available width */
  block?: boolean;
  minWidth?: number;
  /** Blocked: greyed out (Button's disabled colours), can't be pressed */
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
}

/** Text button (Start Recording, Resume, Delete) */
export const RecordTextButton = ({ children, icon, variant = 'secondary', height, fontSize, iconSize, radius, paddingX, gap, block, minWidth, disabled, onClick, className = '' }: RecordTextButtonProps) => (
  <button
    type="button"
    className={`is-rec-btn is-rec-btn--${variant}${block ? ' is-rec-btn--block' : ''} ${className}`}
    style={{ height, fontSize, borderRadius: radius, padding: `0 ${paddingX}px`, gap, minWidth }}
    disabled={disabled}
    onClick={onClick}
  >
    {icon && <Icon name={icon} size={iconSize ?? fontSize + 7} />}
    <span>{children}</span>
  </button>
);

/* ---------- Play / Pause ---------- */

export interface PlayPauseButtonProps {
  playing: boolean;
  /** Circle size in px */
  size: number;
  /** Icon size in px */
  iconSize: number;
  onClick?: () => void;
  className?: string;
}

/**
 * Play / pause button. Its icon is the "play-pause" animated icon (Foundations / Animated Icons):
 * the triangle morphs into pause bars when playback starts and back when it pauses.
 */
export const PlayPauseButton = ({ playing, size, iconSize, onClick, className }: PlayPauseButtonProps) => (
  <RecordRoundButton
    icon={playing ? 'pause-flat' : 'play-flat'}
    label={playing ? 'Pause' : 'Play'}
    size={size}
    iconSize={iconSize}
    onClick={onClick}
    className={className}
    iconNode={
      <AnimatedIcon
        name="play-pause"
        state={playing ? 'pause' : 'play'}
        size={iconSize}
        fallback={<Icon name={playing ? 'pause-flat' : 'play-flat'} size={iconSize} />}
      />
    }
  />
);

/* ---------- Waves ---------- */


export interface WavesProps {
  /** Default = the long waveform; mini = the five-bar icon used in the Mini Record Widget */
  size?: 'default' | 'mini';
  device?: RecordDevice;
  /** Number of bars (default size). Leave out to fill the width. */
  bars?: number;
  /** Bars move while recording */
  live?: boolean;
  /** Start as dots and grow into the waveform (used when recording starts) */
  intro?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Recording waveform (Figma "Waves"): 2px red bars, 3px apart */
export const Waves = ({ size = 'default', device = 'iphone', bars, live = true, intro = false, className = '', style }: WavesProps) => {
  if (size === 'mini') {
    // The outer bars are nearly dots (one bar-width tall); the inner three carry the wave
    const heights = device === 'ipad' ? [4, 28, 17, 35, 4] : [3, 13, 8, 16, 3];
    const dot = device === 'ipad' ? 3 : 2;
    return (
      <span
        className={`is-rec-waves is-rec-waves--mini is-rec-waves--${device}${live ? ' is-rec-waves--live' : ''}${intro ? ' is-rec-waves--intro' : ''} ${className}`}
        style={style}
        aria-hidden="true">
        {heights.map((h, i) => {
          const centre = 1 - Math.abs(i - 2) / 2;
          const speed = MINI_SPEED;
          const growAt = (1 - centre) * INTRO_SPREAD;
          return (
            <i
              key={i}
              style={
                {
                  '--h': `${h}px`,
                  '--lo': `${Math.max(dot, Math.round(h * 0.45))}px`,
                  '--dur': `${speed}s`,
                  '--delay': intro ? `${(growAt + speed).toFixed(2)}s` : `${-i * 0.11}s`,
                  '--in-delay': `${growAt.toFixed(2)}s`,
                  '--in-dur': `${speed}s`,
                } as CSSProperties
              }
            />
          );
        })}
      </span>
    );
  }
  return <WaveBars bars={bars} live={live} intro={intro} className={className} style={style} />;
};

/** Bar pitch: 2px bar + 3px gap */
const PITCH = 5;

/**
 * The long waveform, driven like live microphone input from a normal conversation: words come in bursts of
 * syllables at changing loudness, with short gaps between words and longer pauses between sentences, where the bars
 * drop to dots. Louder bars sit in the middle and get shorter towards both ends; every bar keeps full colour.
 */
/** Tallest bar (px) and the dot it drops to */
const WAVE_MAX = 39;
const WAVE_MIN = 2;
/** Mini waves' intro: the centre bars start growing first; bars towards the ends up to this much later (s) */
const INTRO_SPREAD = 0.2;
/** Loop length of the five-bar mini waves (s) */
const MINI_SPEED = 0.7;

/** A made-up voice: loudness over time (0–1), with syllables, words and pauses, never repeating */
const makeVoice = () => {
  let t = 0;
  // The current stretch: talking (a run of syllables) or a pause
  let talking = false;
  let until = 0.2;
  let syllableStart = 0;
  let syllableLength = 0.2;
  let syllablePeak = 0.8;
  let wordLoudness = 0.8;
  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  const nextSyllable = () => {
    syllableStart = t;
    syllableLength = rand(0.12, 0.28);
    syllablePeak = wordLoudness * rand(0.7, 1);
  };
  return (dt: number) => {
    t += dt;
    if (t >= until) {
      talking = !talking;
      if (talking) {
        // A few words: 0.6–2.8s; sometimes a louder, emphatic stretch
        until = t + rand(0.6, 2.8);
        wordLoudness = rand(0.7, 1);
        nextSyllable();
      } else {
        // A breath between words, or a longer pause between sentences
        until = t + (Math.random() < 0.65 ? rand(0.12, 0.35) : rand(0.5, 1.2));
      }
    }
    if (!talking) return 0.03;
    if (t - syllableStart >= syllableLength) {
      // Now and then a tiny gap inside the stretch, between words
      if (Math.random() < 0.18) syllableStart = t + rand(0.05, 0.12);
      else nextSyllable();
    }
    const p = (t - syllableStart) / syllableLength;
    if (p < 0) return 0.06;
    // Each syllable swells and falls away
    return syllablePeak * Math.sin(Math.PI * Math.min(p, 1)) ** 0.7;
  };
};

const WaveBars = ({ bars, live, intro, className, style }: { bars?: number; live: boolean; intro: boolean; className: string; style?: CSSProperties }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState(bars ?? 60);
  // Measure before the first paint, so the bars are laid out once on the final count
  useLayoutEffect(() => {
    if (bars !== undefined || !ref.current) return;
    const el = ref.current;
    const measure = () => setFit(Math.max(5, Math.floor((el.clientWidth + 3) / PITCH)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [bars]);
  const count = bars ?? fit;

  // How tall each bar can get: highest in the middle, lower towards the ends (but never faded)
  const reach = (i: number) => {
    const t = count > 1 ? i / (count - 1) : 0.5;
    return 0.18 + 0.82 * Math.exp(-(((t - 0.5) / 0.3) ** 2));
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const els = Array.from(el.children) as HTMLElement[];
    const heights = els.map(() => WAVE_MIN);
    // Each bar's own share of the sound, re-drawn every so often so neighbours never move as one
    const share = els.map(() => Math.random());
    const shareTarget = els.map(() => Math.random());
    const paint = () => els.forEach((b, i) => (b.style.height = `${heights[i].toFixed(1)}px`));
    const still = !live || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) {
      // Not recording (or reduced motion): one frozen moment of speech
      els.forEach((_, i) => (heights[i] = Math.max(WAVE_MIN, WAVE_MAX * reach(i) * (0.35 + 0.65 * share[i]))));
      paint();
      return;
    }
    const voice = makeVoice();
    let last = performance.now();
    let sinceShuffle = 0;
    let frame = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const loud = voice(dt);
      sinceShuffle += dt;
      if (sinceShuffle > 0.09) {
        sinceShuffle = 0;
        shareTarget.forEach((_, i) => (shareTarget[i] = Math.random()));
      }
      els.forEach((_, i) => {
        share[i] += (shareTarget[i] - share[i]) * 0.25;
        const target = Math.max(WAVE_MIN, WAVE_MAX * Math.min(1, loud * 1.2) * reach(i) * (0.5 + 0.5 * share[i]));
        // Quick to rise, a little slower to fall, like a level meter
        heights[i] += (target - heights[i]) * (target > heights[i] ? 0.45 : 0.18);
      });
      paint();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restarts when the bars or the state change
  }, [count, live]);

  return (
    <span
      ref={ref}
      className={`is-rec-waves is-rec-waves--long${live ? ' is-rec-waves--live' : ''}${intro ? ' is-rec-waves--intro' : ''} ${className}`}
      style={style}
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ height: WAVE_MIN }} />
      ))}
    </span>
  );
};

/* ---------- Time ---------- */

export type RecordTimeSize = 'small' | 'medium' | 'large' | 'focus';

const timeFont: Record<RecordDevice, Record<RecordTimeSize, number>> = {
  iphone: { small: 12, medium: 13, large: 15, focus: 50 },
  ipad: { small: 15, medium: 15, large: 18, focus: 80 },
};

export interface RecordTimeProps {
  seconds: number;
  device?: RecordDevice;
  /** small = next to the waves · medium = playback labels · large = mini widget · focus = Focus Mode clock */
  size?: RecordTimeSize;
  /** Red while recording (Status / Alert) */
  recording?: boolean;
  tone?: 'high' | 'medium' | 'low';
  style?: CSSProperties;
}

/** Time readout (Figma "Time progression"), in the Relative Mono 10 Pitch font */
export const RecordTime = ({ seconds, device = 'iphone', size = 'small', recording = false, tone = 'high', style }: RecordTimeProps) => (
  <span
    className={`is-rec-time is-rec-time--${tone}${recording ? ' is-rec-time--recording' : ''}${size === 'focus' ? ' is-rec-time--focus' : ''}`}
    style={{ fontSize: timeFont[device][size], ...style }}
  >
    {formatTime(seconds)}
  </span>
);

/* ---------- Playback ---------- */

export interface PlaybackProps {
  position: number;
  duration: number;
  device?: RecordDevice;
  onSeek?: (seconds: number) => void;
  /** Width of the bar; it fills the space when left out */
  width?: number;
}

/** Playback bar (Figma "Playback"): track, blue progress, white knob, and the times below. Drag or use the arrow keys to seek. */
export const Playback = ({ position, duration, device = 'iphone', onSeek, width }: PlaybackProps) => {
  const track = useRef<HTMLDivElement>(null);
  const share = duration > 0 ? Math.min(1, position / duration) : 0;
  const seekTo = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r || !onSeek) return;
    onSeek(Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * duration);
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    seekTo(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) seekTo(e.clientX);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!onSeek) return;
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (step) {
      e.preventDefault();
      onSeek(position + step);
    } else if (e.key === 'Home') onSeek(0);
    else if (e.key === 'End') onSeek(duration);
  };
  return (
    <div className={`is-rec-playback is-rec-playback--${device}`} style={{ width }}>
      <div
        ref={track}
        className="is-rec-playback__track"
        role="slider"
        tabIndex={0}
        aria-label="Playback position"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(position)}
        aria-valuetext={`${formatTime(position)} of ${formatTime(duration)}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onKeyDown={onKeyDown}
        style={{ '--is-rec-share': share } as CSSProperties}
      >
        <span className="is-rec-playback__bar">
          <span className="is-rec-playback__fill" />
        </span>
        <span className="is-rec-playback__knob" />
      </div>
      <div className="is-rec-playback__times">
        <RecordTime seconds={position} device={device} size="medium" tone={position > 0 ? 'medium' : 'low'} />
        <RecordTime seconds={duration} device={device} size="medium" tone="low" />
      </div>
    </div>
  );
};
