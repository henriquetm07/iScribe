import { useState, type ButtonHTMLAttributes, type MouseEvent, type Ref } from 'react';
import type { CheckColor, CheckPreviewState, CheckSize } from './CheckBox';
import './CheckBox.css';

export interface RadioButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value' | 'defaultValue' | 'children'> {
  /** Picked or not. Pass it to control the radio yourself (as a group does); leave it out and use defaultChecked otherwise. */
  checked?: boolean;
  /** Starting state when the radio manages itself */
  defaultChecked?: boolean;
  /** Called with true when the radio is picked */
  onChange?: (checked: boolean) => void;
  /** Figma Size: Small 20 × 20 · Big 30 × 30 */
  size?: CheckSize;
  /** Figma Color: Green (default), Periwinkle, or Light Green (a High Contrast Primary Foreground dot) when selected */
  color?: CheckColor;
  /** What the radio picks, for screen readers (the radio has no visible text) */
  label?: string;
  /** Figma Hover / Active, shown without the pointer */
  previewState?: CheckPreviewState;
  ref?: Ref<HTMLButtonElement>;
}

/**
 * Radio Button (Figma "Check Box and Radio Button" 718:108). A grey ring; picked, it shows a green dot inside a clear
 * ring (periwinkle with color="periwinkle"). Tapping picks it (one of a group: picking it again keeps it picked). Hover only shows where there is a pointer.
 */
export const RadioButton = ({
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
}: RadioButtonProps) => {
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  const pick = (e: MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || disabled || on) return;
    if (checked === undefined) setOwn(true);
    onChange?.(true);
  };
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      className={[
        'is-radio',
        `is-radio--${size}`,
        color !== 'green' ? `is-radio--${color}` : '',
        on ? 'is-radio--on' : '',
        previewState ? `is-radio--${previewState}` : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={pick}
      {...props}
    >
      <span className="is-radio__dot" aria-hidden="true" />
    </button>
  );
};
