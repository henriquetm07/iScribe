import { useEffect, useState } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../../icons/Icon';
import './Calendar.css';

export type CalendarDevice = 'iphone' | 'ipad';

export interface CalendarProps {
  /** The applied day. The calendar opens on its month and shows it picked. */
  value?: Date;
  /** Called with the picked day when Apply is tapped */
  onApply?: (day: Date) => void;
  /** Called when Cancel is tapped */
  onCancel?: () => void;
  /** Figma Device: iPhone 335 wide, 36px days · iPad 360 wide, 40px days */
  device?: CalendarDevice;
  /** Labels of the two buttons */
  cancelLabel?: string;
  applyLabel?: string;
  className?: string;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * Calendar (Figma "Calendar" 925:9946): a card with the month and ‹ › to turn it, the weekday initials (Sunday
 * first), the month's days, and Cancel / Apply. Tapping a day picks it; Apply hands it back, Cancel drops the pick.
 * Device iPhone (Default) or iPad (Variant2) sets the sizes.
 */
export const Calendar = ({
  value,
  onApply,
  onCancel,
  device = 'iphone',
  cancelLabel = 'Cancel',
  applyLabel = 'Apply',
  className = '',
}: CalendarProps) => {
  const start = value ?? new Date();
  const [month, setMonth] = useState(() => new Date(start.getFullYear(), start.getMonth(), 1));
  const [picked, setPicked] = useState<Date | undefined>(value);
  // A new value from outside opens on its month and shows it picked
  useEffect(() => {
    if (!value) return;
    setPicked(value);
    setMonth(new Date(value.getFullYear(), value.getMonth(), 1));
  }, [value?.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps

  const year = month.getFullYear();
  const m = month.getMonth();
  const lead = new Date(year, m, 1).getDay();
  const count = new Date(year, m + 1, 0).getDate();
  const title = month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const turn = (by: number) => setMonth(new Date(year, m + by, 1));
  const ipad = device === 'ipad';

  return (
    <div className={`is-calendar is-calendar--${device} ${className}`.trim()} role="group" aria-label="Calendar">
      <div className="is-calendar__header">
        <button type="button" className="is-calendar__turn" onClick={() => turn(-1)} aria-label="Previous month">
          <Icon name="chevron-left" size={ipad ? 20 : 16} />
        </button>
        <span className="is-calendar__title" aria-live="polite">
          {title}
        </span>
        <button type="button" className="is-calendar__turn" onClick={() => turn(1)} aria-label="Next month">
          <Icon name="chevron-right" size={ipad ? 20 : 16} />
        </button>
      </div>
      <div className="is-calendar__grid">
        {WEEKDAYS.map((d) => (
          <span key={d} className="is-calendar__weekday" aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`blank-${i}`} className="is-calendar__blank" aria-hidden="true" />
        ))}
        {Array.from({ length: count }, (_, i) => {
          const day = new Date(year, m, i + 1);
          const on = !!picked && sameDay(day, picked);
          return (
            <button
              key={i}
              type="button"
              className={`is-calendar__day${on ? ' is-calendar__day--value' : ''}`}
              aria-pressed={on}
              aria-label={day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
              onClick={() => setPicked(day)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <div className="is-calendar__buttons">
        <Button
          variant="outline"
          size={ipad ? 'big' : 'regular'}
          className="is-calendar__button"
          onClick={() => {
            setPicked(value);
            onCancel?.();
          }}
        >
          {cancelLabel}
        </Button>
        <Button
          variant="primary"
          size={ipad ? 'big' : 'regular'}
          className="is-calendar__button"
          disabled={!picked}
          onClick={() => picked && onApply?.(picked)}
        >
          {applyLabel}
        </Button>
      </div>
    </div>
  );
};
