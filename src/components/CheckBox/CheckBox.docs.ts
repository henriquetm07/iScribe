/**
 * Human-readable reference for Check Box and Radio Button, shown in the Storybook "Show code" panel. Mirrors CheckBox.css.
 */
import { asComment } from '../Button/Button.docs';
import type { CheckColor, CheckSize } from './CheckBox';

const px = (s: CheckSize | undefined) => (s === 'big' ? 30 : 20);

const colorName = (c: CheckColor | undefined) => (c === 'periwinkle' ? 'Periwinkle' : c === 'light-green' ? 'Light Green' : 'Green');
const selVar = (c: CheckColor | undefined) =>
  c === 'periwinkle'
    ? 'var(--is-checkbox-and-radio-selected-background-pw) (Periwinkle Main LM / DM)'
    : c === 'light-green'
      ? 'var(--is-checkbox-and-radio-selected-background-lg) (Light Green LM / DM)'
      : 'var(--is-checkbox-and-radio-selected-background) (Green DM)';
const darkVar = 'var(--is-checkbox-and-radio-selected-foreground-lg) (Grey 4 / Black 1)';

export const checkBoxSpecComment = (p: { size?: CheckSize; color?: CheckColor; checked?: boolean; defaultChecked?: boolean; disabled?: boolean }) => {
  const n = px(p.size);
  const on = !!(p.checked ?? p.defaultChecked);
  return asComment([
    `Check Box · ${p.size === 'big' ? 'Big' : 'Small'} · ${colorName(p.color)} · ${on ? 'Selected' : 'Default'}${p.disabled ? ' · Disabled' : ''}`,
    '',
    `SIZE       ${n} × ${n}px, ${p.size === 'big' ? 'var(--is-round-s) 8px' : 'var(--is-round-xs) 4px'} corners, 14px icon centred`,
    '',
    'DEFAULT    var(--is-button-secondary-default-bg), "add" icon in var(--is-foreground-high-contrast-primary-foreground)',
    'HOVER      var(--is-button-outline-active-bg), 1px var(--is-foreground-low-contrast-primary-foreground) (pointer only)',
    'ACTIVE     var(--is-button-secondary-default-bg), 1px var(--is-button-accent) (press / keyboard focus)',
    'DISABLED   var(--is-surface-medium-contrast-background), 1px and icon var(--is-foreground-low-contrast-primary-foreground)',
    `SELECTED   ${selVar(p.color)}, ${p.color === 'light-green' ? `"check" icon in ${darkVar}` : 'white "check" icon'}, no stroke`,
    '',
    'BEHAVIOUR  tap, Space or Enter flips it and calls onChange(checked); role="checkbox"',
  ]);
};

export const radioSpecComment = (p: { size?: CheckSize; color?: CheckColor; checked?: boolean; defaultChecked?: boolean; disabled?: boolean }) => {
  const n = px(p.size);
  const on = !!(p.checked ?? p.defaultChecked);
  return asComment([
    `Radio Button · ${p.size === 'big' ? 'Big' : 'Small'} · ${colorName(p.color)} · ${on ? 'Selected' : 'Default'}${p.disabled ? ' · Disabled' : ''}`,
    '',
    `SIZE       ${n} × ${n}px circle, 1px var(--is-foreground-low-contrast-primary-foreground) stroke`,
    '',
    'DEFAULT    var(--is-surface-super-soft-contrast-background)',
    'HOVER      var(--is-button-secondarystroke-2) (pointer only)',
    'ACTIVE     var(--is-button-secondary-default-bg), stroke var(--is-button-accent) (press / keyboard focus)',
    'DISABLED   var(--is-surface-high-contrast-background)',
    `SELECTED   no fill, ${p.size === 'big' ? 20 : 12}px dot centred in ${p.color === 'light-green' ? 'var(--is-foreground-high-contrast-primary-foreground) (Grey 4 / Pure White)' : selVar(p.color)}`,
    '',
    'BEHAVIOUR  tap picks it and calls onChange(true); picking it again keeps it picked; role="radio"',
  ]);
};
