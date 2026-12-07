import type { ReactNode } from 'react';
import { Icon } from '../../icons/Icon';
import type { IconName } from '../../icons/icons';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import './AlertBanner.css';

/*
 * Alert Banner — Figma "Alert Banner" (1051:7787). Three kinds:
 *   critical     — red edge (in line) and a red alert icon: something went wrong (Reprocess)
 *   non-critical — dark edge (in line) and alert icon: something went wrong (Reprocess)
 *   upgrade      — soft edge and the AI icon: a free-trial reminder (Upgrade now, Button Accent)
 * In line: a 620px card with 16px corners. Full width: square corners, only a line underneath.
 */

export type AlertBannerKind = 'critical' | 'non-critical' | 'upgrade';
export type AlertBannerLayout = 'inline' | 'full-width';

/** What each kind shows unless told otherwise (the Figma samples) */
export const alertBannerDefaults: Record<AlertBannerKind, { icon: IconName; title: string; message: ReactNode; action: string }> = {
  critical: {
    icon: 'alert',
    title: 'Something went wrong',
    message: (
      <>
        Please reprocess the note or <a href="#support">contact support</a>.
      </>
    ),
    action: 'Reprocess',
  },
  'non-critical': {
    icon: 'alert',
    title: 'Something went wrong',
    message: (
      <>
        Please reprocess the note or <a href="#support">contact support</a>.
      </>
    ),
    action: 'Reprocess',
  },
  upgrade: {
    icon: 'ai-flat',
    title: 'Your free trial ends in 3 days',
    message: 'Upgrade to keep uninterrupted access to ambient scribing.',
    action: 'Upgrade now',
  },
};

export interface AlertBannerProps {
  /** Critical (red), Non-critical or Upgrade */
  kind?: AlertBannerKind;
  /** In line (a card) or Full width (a strip with a line underneath) */
  layout?: AlertBannerLayout;
  /** The icon on the left (default: alert, or AI for Upgrade); false hides it */
  icon?: IconName | false;
  title?: ReactNode;
  message?: ReactNode;
  /** The button on the right (Reprocess / Upgrade now), or false to hide it */
  action?: string | false;
  onAction?: () => void;
  /** The × on the right, shown when this is set */
  onClose?: () => void;
  className?: string;
}

/**
 * Alert Banner: elevated background, title Figtree SemiBold 13px over the message Figtree 13px (5px apart), both high
 * contrast; the action and × on the right, 10px apart (Button Secondary or Primary in Button Accent, regular 40px;
 * Icon Button Ghost, 18px close icon). In line: 620px, padding 12 12 12 20, 20px gap, icon 20px 12px from the text,
 * 16px corners and a 1px edge (Status Alert · High Contrast · Soft Contrast). Full width: padding 10 × 12, the icon
 * in a 40px box 5px from the text, a 1px soft-contrast line underneath.
 */
export const AlertBanner = ({
  kind = 'critical',
  layout = 'inline',
  icon,
  title,
  message,
  action,
  onAction,
  onClose,
  className = '',
}: AlertBannerProps) => {
  const d = alertBannerDefaults[kind];
  const iconName = icon === undefined ? d.icon : icon;
  const label = action === undefined ? d.action : action;
  return (
    <div
      role={kind === 'upgrade' ? 'status' : 'alert'}
      className={`is-alert-banner is-alert-banner--${kind} is-alert-banner--${layout} ${className}`.trim()}
    >
      <div className="is-alert-banner__body">
        {iconName && (
          <span className="is-alert-banner__icon">
            <Icon name={iconName} size={20} />
          </span>
        )}
        <div className="is-alert-banner__text">
          <p className="is-alert-banner__title">{title ?? d.title}</p>
          <p className="is-alert-banner__message">{message ?? d.message}</p>
        </div>
      </div>
      {(label || onClose) && (
        <div className="is-alert-banner__side">
          {label && (
            <Button
              variant={kind === 'upgrade' ? 'primary' : 'secondary'}
              size="regular"
              className={kind === 'upgrade' ? 'is-alert-banner__accent' : undefined}
              iconLeft={kind === 'upgrade' ? undefined : <Icon name="reload" />}
              onClick={onAction}
            >
              {label}
            </Button>
          )}
          {onClose && <IconButton variant="ghost" size="regular" icon={<Icon name="close" />} label="Close" onClick={onClose} />}
        </div>
      )}
    </div>
  );
};
