/**
 * Human-readable reference for Check Box and Radio Button, shown in the Storybook "Show code" panel. Mirrors CheckBox.css.
 */
import { asComment } from '../Button/Button.docs';
import type { CheckSize } from './CheckBox';

const px = (s: CheckSize | undefined) => (s === 'big' ? 30 : 20);

export const checkBoxSpecComment = (p: { size?: CheckSize; checked?: boolean; defaultChecked?: boolean; disabled?: boolean }) => {
  const n = px(p.size);
  const on = !!(p.checked ?? p.defaultChecked);
  return asComment([
    `Check Box · ${p.size === 'big' ? 'Big' : 'Small'} · ${on ? 'Selected' : 'Default'}${p.disabled ? ' · Disabled' : ''}`,
    '',
    `SIZE       ${n} × ${n}px, ${p.size === 'big' ? 'var(--is-round-s) 8px' : 'var(--is-round-xs) 4px'} corners, 14px icon centred`,
    '',
    'DEFAULT    var(--is-button-secondary-default-bg), "add" icon in var(--is-foreground-high-contrast-primary-foreground)',
    'HOVER      var(--is-button-outline-active-bg), 1px var(--is-foreground-low-contrast-primary-foreground) (pointer only)',
    'ACTIVE     var(--is-button-secondary-default-bg), 1px var(--is-button-accent) (press / keyboard focus)',
    'DISABLED   var(--is-surface-medium-contrast-background), 1px and icon var(--is-foreground-low-contrast-primary-foreground)',
    'SELECTED   var(--is-checkbox-and-radio-selected-background), white "check" icon, no stroke',
    '',
    'BEHAVIOUR  tap, Space or Enter flips it and calls onChange(checked); role="checkbox"',
  ]);
};

export const radioSpecComment = (p: { size?: CheckSize; checked?: boolean; defaultChecked?: boolean; disabled?: boolean }) => {
  const n = px(p.size);
  const on = !!(p.checked ?? p.defaultChecked);
  return asComment([
    `Radio Button · ${p.size === 'big' ? 'Big' : 'Small'} · ${on ? 'Selected' : 'Default'}${p.disabled ? ' · Disabled' : ''}`,
    '',
    `SIZE       ${n} × ${n}px circle, 1px var(--is-foreground-low-contrast-primary-foreground) stroke`,
    '',
    'DEFAULT    var(--is-surface-high-contrast-background)',
    'HOVER      var(--is-button-secondary-default-bg) (pointer only)',
    'ACTIVE     var(--is-button-secondary-default-bg), stroke var(--is-button-accent) (press / keyboard focus)',
    'DISABLED   var(--is-surface-medium-contrast-background)',
    `SELECTED   no fill, ${p.size === 'big' ? 20 : 12}px var(--is-checkbox-and-radio-selected-background) dot centred`,
    '',
    'BEHAVIOUR  tap picks it and calls onChange(true); picking it again keeps it picked; role="radio"',
  ]);
};
