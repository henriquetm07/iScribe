import type { ReactNode } from 'react';
import './ModalBackground.css';

/*
 * Modal BG — Figma "Modal BG" (704:6799). The dimmed layer behind a Popup Message or other modal:
 * Background / Modal Background (60% black, 80% in dark mode), content centred, 20px padding.
 */

export interface ModalBackgroundProps {
  /** The modal to show on top (e.g. a Popup Message) */
  children?: ReactNode;
  /** Cover the whole window (fixed) instead of the nearest positioned container (absolute) */
  fullScreen?: boolean;
  /** Called on a click on the dim layer itself (not on the modal) */
  onDismiss?: () => void;
  className?: string;
}

/** Modal BG: covers its container, Modal Background colour, padding 20, children centred */
export const ModalBackground = ({ children, fullScreen = false, onDismiss, className = '' }: ModalBackgroundProps) => (
  <div
    className={`is-modal-bg${fullScreen ? ' is-modal-bg--full-screen' : ''} ${className}`.trim()}
    onClick={onDismiss ? (e) => e.target === e.currentTarget && onDismiss() : undefined}
  >
    {children}
  </div>
);
