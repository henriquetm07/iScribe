/**
 * Font styles imported from the SuperConscious Figma file (local text styles), with the Font variables they use.
 * Each style is one CSS custom property in typography.css: `font: var(--is-text-…)`.
 */
export type FontFamilyKey = 'sans' | 'display' | 'mono';

export interface TextStyle {
  /** Figma style name, e.g. "Body/Default" */
  name: string;
  /** CSS custom property holding the whole font, e.g. --is-text-body-default */
  cssVar: string;
  family: FontFamilyKey;
  size: number;
  weight: 400 | 500 | 600;
  lineHeight: number;
  /** Letter spacing as CSS (Figma % → em), when not 0 */
  letterSpacing?: string;
  /** Figma text case Upper */
  textTransform?: 'uppercase';
  description: string;
}

export const fontFamilies: Record<FontFamilyKey, { figma: string; name: string; cssVar: string }> = {
  sans: { figma: 'Family/Sans', name: 'Figtree', cssVar: '--is-font-family-sans' },
  display: { figma: 'Family/Display', name: 'Season Mix', cssVar: '--is-font-family-display' },
  mono: { figma: 'Family/Mono', name: 'Relative Mono Pro 10 Pitch', cssVar: '--is-font-family-mono' },
};

const s = (
  name: string,
  family: FontFamilyKey,
  size: number,
  weight: 400 | 500 | 600,
  lineHeight: number,
  description: string,
  letterSpacing?: string,
  textTransform?: 'uppercase',
): TextStyle => ({
  name,
  cssVar: `--is-text-${name.toLowerCase().replace(/[/\s]+/g, '-')}`,
  family,
  size,
  weight,
  lineHeight,
  description,
  ...(letterSpacing ? { letterSpacing } : {}),
  ...(textTransform ? { textTransform } : {}),
});

/** In the order of the Figma style list, grouped */
export const textStyles: TextStyle[] = [
  s('Display/XL', 'display', 40, 400, 48, 'Full-screen messages (iPad)'),
  s('Display/Large', 'display', 30, 400, 36, 'Full-screen messages'),
  s('Display/Medium', 'display', 24, 400, 30, 'Large titles (iPad)'),
  s('Display/Small', 'display', 20, 400, 24, 'Large titles'),
  s('Title/iPad', 'sans', 17, 600, 22, 'Section and popup titles (iPad)'),
  s('Title/Default', 'sans', 15, 600, 20, 'Section and popup titles (iPhone and web)'),
  s('List Item/iPad', 'sans', 17, 500, 22, 'List items and item headers (iPad)'),
  s('List Item/Default', 'sans', 15, 500, 20, 'List items and item headers (iPhone and web)'),
  s('Body/iPad', 'sans', 17, 400, 22, 'Body text (iPad)'),
  s('Body/Default', 'sans', 15, 400, 20, 'Body text (iPhone and web)'),
  s('Label/iPad/SemiBold', 'sans', 15, 600, 20, 'Emphasised controls and labels (iPad)'),
  s('Label/iPad/Medium', 'sans', 15, 500, 20, 'Controls, labels and secondary text (iPad)'),
  s('Label/Default/SemiBold', 'sans', 13, 600, 18, 'Emphasised controls and labels (iPhone and web)'),
  s('Label/Default/Medium', 'sans', 13, 500, 18, 'Controls, labels and secondary text (iPhone and web)'),
  s('Label/Default/Regular', 'sans', 13, 400, 18, 'Secondary text and metadata (iPhone and web)'),
  s('Caption/SemiBold', 'sans', 12, 600, 16, 'Small tabs and compact names'),
  s('Caption/Medium', 'sans', 12, 500, 16, 'Emphasised captions and status'),
  s('Caption/Regular', 'sans', 12, 400, 16, 'Captions, status and metadata'),
  s('Mono/Timer Large', 'mono', 60, 400, 72, 'Recording timer (iPad)', '-0.01em'),
  s('Mono/Timer', 'mono', 30, 400, 36, 'Recording timer', '-0.01em'),
  s('Mono/Large', 'mono', 15, 400, 20, 'Times, counts and codes (iPad)'),
  s('Mono/Default', 'mono', 13, 400, 18, 'Times, counts and codes'),
  s('Mono/Small', 'mono', 10, 400, 14, 'Small counts and times'),
  s('Focus Mode/Clock/iPad', 'mono', 80, 400, 96, 'Focus mode recording clock (iPad)', '-0.01em'),
  s('Focus Mode/Clock/Default', 'mono', 50, 400, 60, 'Focus mode recording clock (iPhone)', '-0.01em'),
  s('Focus Mode/Hint/iPad', 'sans', 17, 500, 22, 'Focus mode hint (iPad)', '0.75px', 'uppercase'),
  s('Focus Mode/Hint/Default', 'sans', 15, 500, 20, 'Focus mode hint (iPhone)', '0.75px', 'uppercase'),
];
