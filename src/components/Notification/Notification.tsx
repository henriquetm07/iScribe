import type { HTMLAttributes } from 'react';
import './Notification.css';

export type NotificationDevice = 'iphone' | 'ipad' | 'web';

export interface NotificationProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The number shown. Nothing is drawn for 0, an empty string or no value. */
  count?: number | string;
  /** Above this, the badge shows "max+" (e.g. 99+). Leave out to always show the full number. */
  max?: number;
  /** Figma Device: iPhone 16px · iPad 20px · Web 18px high */
  device?: NotificationDevice;
}

/**
 * Notification (Figma "Notification" 813:17835): a periwinkle pill with a white Mono / Small count, at least as wide
 * as it is high. Used as the count on Tabs and on the Drawer Header filter.
 */
export const Notification = ({ count, max, device = 'iphone', className, ...props }: NotificationProps) => {
  if (count === undefined || count === '' || count === 0) return null;
  const n = typeof count === 'number' ? count : Number(count);
  const text = max !== undefined && Number.isFinite(n) && n > max ? `${max}+` : String(count);
  return (
    <span className={['is-notification', `is-notification--${device}`, className].filter(Boolean).join(' ')} {...props}>
      {text}
    </span>
  );
};
