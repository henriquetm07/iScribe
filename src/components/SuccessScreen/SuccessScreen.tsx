import type { ReactNode } from 'react';
import { Icon } from '../../icons/Icon';
import './SuccessScreen.css';

/*
 * Success — Figma "Success" (3118:428), Device=iPhone / iPad. Shown once the recording is sent:
 * a green check in a circle, a title and a line about where the note goes.
 */

export type SuccessScreenDevice = 'iphone' | 'ipad';

export interface SuccessScreenProps {
  device?: SuccessScreenDevice;
  /** Default "Note Generated" */
  title?: ReactNode;
  /** Default "Your note was generated and added to your schedule in the web app." */
  message?: ReactNode;
  className?: string;
}

/**
 * Success: elevated background, filling its container, content centred. A 60px circle (iPad 80px) in Status
 * Background Positive with a 30px check (iPad 40px) in Status Foreground Positive; 20px below, the title (Season Mix
 * 30px / 36, iPad 40px / 48, high contrast) over the message (Figtree 15px / 20, iPad 17px / 22, medium contrast,
 * up to 360px wide), 10px apart, centred.
 */
export const SuccessScreen = ({
  device = 'iphone',
  title = 'Note Generated',
  message = 'Your note was generated and added to your schedule in the web app.',
  className = '',
}: SuccessScreenProps) => (
  <section className={`is-success is-success--${device} ${className}`.trim()} role="status">
    <div className="is-success__note">
      <span className="is-success__icon">
        <Icon name="check" size={device === 'ipad' ? 40 : 30} />
      </span>
      <div className="is-success__text">
        <h2 className="is-success__title">{title}</h2>
        <p className="is-success__message">{message}</p>
      </div>
    </div>
  </section>
);
