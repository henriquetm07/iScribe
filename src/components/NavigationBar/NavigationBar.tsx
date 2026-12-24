import { Icon } from '../../icons/Icon';
import type { IconName } from '../../icons/icons';
import { IconButton } from '../IconButton/IconButton';
import './NavigationBar.css';

/*
 * Navigation Bar (iOS) — Figma "Navigation Bar" (729:2571), Title=on · Device=iPhone / iPad.
 * A left and a right Icon Button (Ghost) around a centre: the date and time, or a title (the patient's name).
 */

export type NavigationBarDevice = 'iphone' | 'ipad';

export interface NavigationBarProps {
  device?: NavigationBarDevice;
  /** A title in the middle (e.g. the patient's name). When set, it replaces the date and time */
  title?: string;
  /** The date in the middle (default "Oct 23, 2026"), or false to hide the date and time */
  date?: string | false;
  /** The time next to the date (default "9:41 AM") */
  time?: string;
  /** The icon on the left (default sandwich), or false for none */
  leftIcon?: IconName | false;
  /** The icon on the right (default meatballs), or false for none */
  rightIcon?: IconName | false;
  onLeft?: () => void;
  onRight?: () => void;
  /** Makes the date a button (e.g. to open a calendar and change the note's date); the time stays plain */
  onDate?: () => void;
  /** With onDate: whether what it opens is open (aria-expanded) */
  dateExpanded?: boolean;
  /** Makes the date and time one button (e.g. to open one date and time editor); takes over from onDate / onTime */
  onDateTime?: () => void;
  /** With onDateTime: whether what it opens is open (the one highlight covers both) */
  dateTimeExpanded?: boolean;
  /** Makes the time a button too (e.g. to type a new time) */
  onTime?: () => void;
  /** With onTime: whether what it opens is open */
  timeExpanded?: boolean;
  className?: string;
}

const LABELS: Partial<Record<IconName, string>> = { sandwich: 'Menu', meatballs: 'More', close: 'Close' };

/**
 * Navigation Bar: full width, space between. iPhone 40px high, padding 0 10, sides 60px wide; iPad 50px high,
 * padding 0 40, sides 100px wide. Sides: Icon Button Ghost (regular, 40px, 18px icon). Centre: the date and time
 * (Figtree 13 / 15px, low contrast, 10px apart) or a title (Season Mix 20 / 24px, high contrast).
 */
export const NavigationBar = ({
  device = 'iphone',
  title,
  date = 'Oct 23, 2026',
  time = '9:41 AM',
  leftIcon = 'sandwich',
  rightIcon = 'meatballs',
  onLeft,
  onRight,
  onDate,
  dateExpanded,
  onTime,
  timeExpanded,
  onDateTime,
  dateTimeExpanded,
  className = '',
}: NavigationBarProps) => (
  <nav className={`is-nav-bar is-nav-bar--${device} ${className}`.trim()}>
    <div className="is-nav-bar__side">
      {leftIcon && (
        <IconButton variant="ghost" size="regular" icon={<Icon name={leftIcon} />} label={LABELS[leftIcon] ?? leftIcon} onClick={onLeft} />
      )}
    </div>
    {title ? (
      <p className="is-nav-bar__title">{title}</p>
    ) : (
      date !== false &&
      (onDateTime ? (
        <button type="button" className="is-nav-bar__date is-nav-bar__date-button" aria-expanded={dateTimeExpanded} aria-label={`Change date and time, ${date}${time ? ` ${time}` : ''}`} onClick={onDateTime}>
          <span>{date}</span>
          {time && <span>{time}</span>}
        </button>
      ) : (
        <p className="is-nav-bar__date">
          {/* With onDate only the date is the button (and lights up): the time stays as it is */}
          {onDate ? (
            <button type="button" className="is-nav-bar__date-button" aria-expanded={dateExpanded} aria-label={`Change date, ${date}`} onClick={onDate}>
              {date}
            </button>
          ) : (
            <span>{date}</span>
          )}
          {time &&
            (onTime ? (
              <button type="button" className="is-nav-bar__date-button" aria-expanded={timeExpanded} aria-label={`Change time, ${time}`} onClick={onTime}>
                {time}
              </button>
            ) : (
              <span>{time}</span>
            ))}
        </p>
      ))
    )}
    <div className="is-nav-bar__side is-nav-bar__side--right">
      {rightIcon && (
        <IconButton variant="ghost" size="regular" icon={<Icon name={rightIcon} />} label={LABELS[rightIcon] ?? rightIcon} onClick={onRight} />
      )}
    </div>
  </nav>
);
