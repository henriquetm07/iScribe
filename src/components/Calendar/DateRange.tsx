import { Button } from '../Button/Button';
import { Icon } from '../../icons/Icon';
import type { CalendarDevice } from './Calendar';
import './Calendar.css';

export interface DateRangeProps {
  /** First day of the range */
  start: Date;
  /** Last day of the range */
  end: Date;
  /** Tapping the first date (e.g. to open the Calendar for it) */
  onStartClick?: () => void;
  /** Tapping the last date */
  onEndClick?: () => void;
  /** Which date is being edited, shown pressed */
  editing?: 'start' | 'end';
  /** Figma Device: iPhone 40px buttons · iPad 50px buttons */
  device?: CalendarDevice;
  className?: string;
}

const label = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/**
 * Date Range (Figma "Calendar" page, 914:18264): two Outline buttons with the calendar icon and a date, an arrow
 * between them. Each date is a button, so it can open the Calendar.
 */
export const DateRange = ({ start, end, onStartClick, onEndClick, editing, device = 'iphone', className = '' }: DateRangeProps) => {
  const ipad = device === 'ipad';
  const size = ipad ? 'big' : 'regular';
  const icon = <Icon name="calendar" size={ipad ? 20 : 18} />;
  return (
    <div className={`is-date-range is-date-range--${device} ${className}`.trim()}>
      <Button
        variant="outline"
        size={size}
        iconLeft={icon}
        className="is-date-range__date"
        data-state={editing === 'start' ? 'active' : undefined}
        aria-label={`From ${label(start)}`}
        onClick={onStartClick}
      >
        {label(start)}
      </Button>
      <Icon name="arrow-right" size={20} className="is-date-range__arrow" aria-hidden="true" />
      <Button
        variant="outline"
        size={size}
        iconLeft={icon}
        className="is-date-range__date"
        data-state={editing === 'end' ? 'active' : undefined}
        aria-label={`To ${label(end)}`}
        onClick={onEndClick}
      >
        {label(end)}
      </Button>
    </div>
  );
};
