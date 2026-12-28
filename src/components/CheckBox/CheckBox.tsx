import { useState, type ButtonHTMLAttributes, type MouseEvent, type Ref } from 'react';
import { Icon } from '../../icons/Icon';
import './CheckBox.css';

export type CheckSize = 'small' | 'big';
/** Figma Color: the look when selected — Green (default), Periwinkle or Light Green */
export type CheckColor = 'green' | 'periwinkle' | 'light-green';
/** Shows a Figma state without the pointer (Storybook sheets); leave it out in the product */
export type CheckPreviewState = 'hover' | 'active';

export interface CheckBoxProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'defaultValue' | 'children'> {
  /** Ticked or not. Pass it to control the box yourself; leave it out and use defaultChecked otherwise. */
  checked?: boolean;
  /** Starting state when the box manages itself */
  defaultChecked?: boolean;
  /** Called with the new state when the box is tapped */
  onChange?: (checked: boolean) => void;
  /** Figma Size: Small 20 × 20 · Big 30 × 30 */
  size?: CheckSize;
  /** Figma Color: Green (default), Periwinkle, or Light Green with a dark check when selected */
  color?: CheckColor;
  /** What the box ticks, for screen readers (the box has no visible text) */
  label?: string;
  /** Figma Hover / Active, shown without the pointer */
  previewState?: CheckPreviewState;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Check Box (Figma "Check Box and Radio Button" 712:7535). Unticked it shows a "+"; ticked it turns green with a
 * white check (or periwinkle, with color="periwinkle"). Tapping flips it. Hover only shows where there is a pointer (no hover on iPhone or iPad).
 */
export const CheckBox = ({
  checked,
  defaultChecked = false,
  onChange,
  size = 'small',
  color = 'green',
  label,
  previewState,
  disabled,
  className = '',
  onClick,
  ...props
}: CheckBoxProps) => {
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  const flip = (e: MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || disabled) return;
    if (checked === undefined) setOwn(!on);
    onChange?.(!on);
  };
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={[
        'is-check',
        `is-check--${size}`,
        color !== 'green' ? `is-check--${color}` : '',
        on ? 'is-check--on' : '',
        previewState ? `is-check--${previewState}` : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={flip}
      {...props}
    >
      <Icon name={on ? 'check' : 'add'} size={14} className="is-check__icon" />
    </button>
  );
};
