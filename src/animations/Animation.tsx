import { useEffect, useMemo, useRef, useState } from 'react';
import { animations, type AnimationData, type AnimationName } from './animations';
import './Animation.css';

export type AnimationTheme = 'auto' | 'light' | 'dark';

export interface AnimationProps {
  /** Which animation. See Foundations / Animations. */
  name: AnimationName;
  /** Which version: auto follows the page's light / dark mode (default); light or dark forces one */
  theme?: AnimationTheme;
  /** Width and height in px (or any CSS length). Default: the size it was drawn at. */
  width?: number | string;
  height?: number | string;
  /** contain shows all of it (default); cover fills the box and crops the rest, for backgrounds; fill stretches it to the box (e.g. a rim around a card) */
  fit?: 'contain' | 'cover' | 'fill';
  /** Repeat forever (default true) */
  loop?: boolean;
  /** Reshape the animation to the box it plays in (given its size in px), e.g. to keep a rim's corners round at any width */
  adapt?: (data: object, box: { width: number; height: number }) => object;
  /** Accessible name. Leave empty for decorative animations. */
  title?: string;
  className?: string;
}

/** One Lottie player. The player is loaded on first use only. With reduced motion it shows a still frame. */
const Player = ({
  data: source,
  loop,
  fit,
  adapt,
  className,
}: {
  data: object;
  loop: boolean;
  fit: 'contain' | 'cover' | 'fill';
  adapt?: AnimationProps['adapt'];
  className: string;
}) => {
  const box = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  // With adapt, wait for the box's size, then play the animation reshaped to it
  useEffect(() => {
    if (!adapt || !box.current) return;
    const el = box.current;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width && r.height) setSize((s) => (s && s.width === Math.round(r.width) && s.height === Math.round(r.height) ? s : { width: Math.round(r.width), height: Math.round(r.height) }));
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [adapt]);
  const data = useMemo(() => (adapt ? (size ? adapt(source, size) : null) : source), [adapt, source, size]);
  useEffect(() => {
    if (!data) return;
    let cancelled = false;
    let destroy = () => {};
    import('lottie-web')
      .then(({ default: lottie }) => {
        if (cancelled || !box.current) return;
        const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const anim = lottie.loadAnimation({
          container: box.current,
          renderer: 'svg',
          loop,
          autoplay: !still,
          animationData: data,
          rendererSettings: { preserveAspectRatio: fit === 'fill' ? 'none' : fit === 'cover' ? 'xMidYMid slice' : 'xMidYMid meet' },
        });
        if (still) anim.goToAndStop(Math.round(anim.totalFrames / 4), true);
        destroy = () => anim.destroy();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      destroy();
    };
  }, [data, loop, fit]);
  return <span ref={box} className={`is-animation__player ${className}`} />;
};

/**
 * Plays an iScribe animation (Lottie JSON) in its own colours. With theme="auto" it shows the light version, or
 * the dark one when the page (or a block around it) is in dark mode.
 */
export const Animation = ({ name, theme = 'auto', width, height, fit = 'contain', loop = true, adapt, title, className = '' }: AnimationProps) => {
  const animation: AnimationData = animations[name];
  const dark = animation.dark;
  const showLight = theme !== 'dark' || !dark;
  const showDark = !!dark && theme !== 'light';
  return (
    <span
      className={`is-animation${dark && theme === 'auto' ? ' is-animation--auto' : ''} ${className}`}
      style={{ width: width ?? animation.width, height: height ?? animation.height }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {showLight && <Player data={animation.light} loop={loop} fit={fit} adapt={adapt} className="is-animation__light" />}
      {showDark && dark && <Player data={dark} loop={loop} fit={fit} adapt={adapt} className="is-animation__dark" />}
    </span>
  );
};
