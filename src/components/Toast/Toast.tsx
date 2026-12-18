import type { ReactNode } from 'react';
import { Icon } from '../../icons/Icon';
import type { IconName } from '../../icons/icons';
import { Button } from '../Button/Button';
import './Toast.css';

/*
 * Toast — Figma "Toast" (778:7051). iPhone · iPad · Web, in two layouts:
 *   full    — 355px card: icon, message (with an optional sub text) and an optional action (e.g. "Recording Deleted" · Undo)
 *   compact — a pill that hugs its content: icon and message (e.g. "Sent to EHR")
 */

export type ToastDevice = 'iphone' | 'ipad' | 'web';
export type ToastLayout = 'full' | 'compact';
/** The icon's colour: Status / Foreground Alert or Positive */
export type ToastTone = 'alert' | 'positive';

export const toastLayouts: { value: ToastLayout; label: string }[] = [
  { value: 'full', label: 'Full width' },
  { value: 'compact', label: 'Compact' },
];

/** What each layout shows unless told otherwise (the Figma samples) */
export const toastDefaults: Record<ToastLayout, { icon: IconName; tone: ToastTone; message: string; actionLabel?: string }> = {
  full: { icon: 'trash', tone: 'alert', message: 'Recording Deleted', actionLabel: 'Undo' },
  compact: { icon: 'check-flat', tone: 'positive', message: 'Sent to EHR' },
};

/** The sub text's sample (the Figma layer is hidden by default) */
export const toastSubtextDefault = 'Tap Undo to restore it.';

/** The icon's size: Full width 16 / 20px, Compact 20 / 24px (iPhone / iPad and Web) */
export const iconSize = (layout: ToastLayout, small: boolean) => (layout === 'full' ? (small ? 16 : 20) : small ? 20 : 24);

export interface ToastProps {
  device?: ToastDevice;
  /** Full width (with an action) or Compact (a pill) */
  layout?: ToastLayout;
  /** Icon before the message (default: trash for Full width, check flat for Compact) */
  icon?: IconName;
  /** Any other icon in its place, e.g. an AnimatedIcon; it takes the tone's colour */
  iconElement?: ReactNode;
  /** Icon colour (default: alert for Full width, positive for Compact) */
  tone?: ToastTone;
  /** The message (default: "Recording Deleted" / "Sent to EHR") */
  message?: ReactNode;
  /** Full width only: show the sub text under the message (default false) */
  showSubtext?: boolean;
  /** Full width only: the sub text under the message */
  subtext?: ReactNode;
  /** Full width only: show the action button (default true) */
  showAction?: boolean;
  /** The action's label, Full width only (default: "Undo"). Pass "" for none. */
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

/**
 * Toast: a white card with a 20px soft shadow. Full width: 355px, 20px corners, padding 15 × 20, icon (16 / 20px),
 * the message (Label/Default/SemiBold, iPad and web Label/iPad/SemiBold) and a ghost Button (40 / 50px). Compact: a pill (20px corners on
 * Web) hugging the icon (20 / 24px) and the message; 80px tall on iPad and Web.
 */
export const Toast = ({
  device = 'iphone',
  layout = 'full',
  icon,
  iconElement,
  tone,
  message,
  showSubtext = false,
  subtext = toastSubtextDefault,
  showAction = true,
  actionLabel,
  onAction,
  className = '',
}: ToastProps) => {
  const d = toastDefaults[layout];
  const small = device === 'iphone';
  const full = layout === 'full';
  const label = full && showAction ? (actionLabel ?? d.actionLabel) : undefined;
  const sub = full && showSubtext && subtext ? subtext : null;
  return (
    <div
      className={`is-toast is-toast--${layout} is-toast--${device} is-toast--${tone ?? d.tone} ${className}`.trim()}
      role="status"
      aria-live="polite"
    >
      {iconElement ? (
        <span className="is-toast__icon is-toast__icon--custom">{iconElement}</span>
      ) : (
        <Icon name={icon ?? d.icon} size={iconSize(layout, small)} className="is-toast__icon" />
      )}
      {full ? (
        /* Text: the message and, when shown, the sub text 4px under it */
        <div className="is-toast__text">
          <p className="is-toast__message">{message ?? d.message}</p>
          {sub && <p className="is-toast__subtext">{sub}</p>}
        </div>
      ) : (
        <p className="is-toast__message">{message ?? d.message}</p>
      )}
      {label && (
        <Button variant="ghost" size={small ? 'regular' : 'big'} onClick={onAction} className="is-toast__action">
          {label}
        </Button>
      )}
    </div>
  );
};
