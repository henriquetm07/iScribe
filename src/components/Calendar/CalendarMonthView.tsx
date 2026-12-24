import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Button } from '../Button/Button';
import './CalendarMonthView.css';

/*
 * Calendar / Month view (Record Screen V3 1332:15165): a Sunday-first month — the month (30px) and the year (mono),
 * the weekday labels, 44px days (weekends lighter, the chosen day in a black circle, today — when another day is
 * chosen — in a circle styled as the Today button) and Today. A sheet that drops
 * from the top: the bottom handle (drag or swipe up) closes it, and sliding the month left / right turns it.
 */

export interface CalendarMonthViewProps {
  /** The chosen day: its month opens, the day in the black circle */
  value: Date;
  /** Called with the day tapped, or today (Today) */
  onChange: (day: Date) => void;
  /** Today (Today button); default now */
  today?: Date;
  /** Swipe up, or drag the bottom handle up: close the sheet */
  onClose?: () => void;
  /** Show the Today button (default true) */
  todayButton?: boolean;
  /** Show the bottom handle (default true); off when more follows under the calendar */
  handle?: boolean;
  /** Actions under the weeks (e.g. Cancel · Change appointment date), above the bottom handle */
  actions?: ReactNode;
  className?: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SWIPE = 50;

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const CalendarMonthView = ({ value, onChange, today = new Date(), onClose, todayButton = true, handle = true, actions, className = '' }: CalendarMonthViewProps) => {
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  useEffect(() => setMonth(new Date(value.getFullYear(), value.getMonth(), 1)), [value]);
  const [turn, setTurn] = useState<'next' | 'prev' | null>(null);
  const go = (step: number) => {
    setTurn(step > 0 ? 'next' : 'prev');
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + step, 1));
  };

  // Weeks: blanks before the 1st and after the last day, 7 to a row
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: month.getDay() }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  // Slide left / right: next / previous month; up: close
  const drag = useRef<{ x: number; y: number; done: boolean } | null>(null);
  const swallow = useRef(false);
  const onDown = (e: ReactPointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, done: false };
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || d.done) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 1.2) {
      d.done = true;
      swallow.current = true;
      go(dx < 0 ? 1 : -1);
    } else if (dy < -SWIPE && Math.abs(dy) > Math.abs(dx) * 1.2) {
      d.done = true;
      swallow.current = true;
      onClose?.();
    }
  };
  const onUp = () => {
    drag.current = null;
  };

  const monthName = month.toLocaleDateString('en-US', { month: 'long' });
  return (
    <div
      className={`is-cal-month ${className}`.trim()}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onClickCapture={(e) => {
        if (!swallow.current) return;
        swallow.current = false;
        e.stopPropagation();
        e.preventDefault();
      }}
    >
      <div key={`${month.getFullYear()}-${month.getMonth()}`} className={`is-cal-month__body${turn ? ` is-cal-month__body--${turn}` : ''}`}>
        <div className="is-cal-month__title">
          <span className="is-cal-month__month">{monthName}</span>
          <span className="is-cal-month__year">{month.getFullYear()}</span>
        </div>
        <div className="is-cal-month__weekdays" aria-hidden="true">
          {WEEKDAYS.map((d) => (
            <span key={d} className="is-cal-month__weekday">
              {d}
            </span>
          ))}
        </div>
        <div className="is-cal-month__weeks" role="grid" aria-label={`${monthName} ${month.getFullYear()}`}>
          {weeks.map((week, w) => (
            <div key={w} className="is-cal-month__week" role="row">
              {week.map((day, i) =>
                day ? (
                  <button
                    key={i}
                    type="button"
                    role="gridcell"
                    className={`is-cal-month__day${i === 0 || i === 6 ? ' is-cal-month__day--weekend' : ''}${sameDay(day, value) ? ' is-cal-month__day--selected' : sameDay(day, today) ? ' is-cal-month__day--today' : ''}`}
                    aria-selected={sameDay(day, value)}
                    aria-current={sameDay(day, today) ? 'date' : undefined}
                    aria-label={day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    onClick={() => onChange(day)}
                  >
                    {day.getDate()}
                  </button>
                ) : (
                  <span key={i} className="is-cal-month__day is-cal-month__day--outside" role="gridcell" />
                ),
              )}
            </div>
          ))}
        </div>
      </div>
      {todayButton && (
        <div className="is-cal-month__today">
          <Button variant="secondary" size="regular" onClick={() => onChange(today)}>
            Today
          </Button>
        </div>
      )}
      {actions && <div className="is-cal-month__actions">{actions}</div>}
      {!todayButton && !actions && <div className="is-cal-month__spacer" />}
      {handle && (
        <button type="button" className="is-cal-month__handle" aria-label="Close calendar" onClick={() => onClose?.()}>
          <span className="is-cal-month__dragger" />
        </button>
      )}
    </div>
  );
};
