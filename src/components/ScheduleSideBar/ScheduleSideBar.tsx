import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { Icon } from '../../icons/Icon';
import { AnimatedIcon } from '../../icons/AnimatedIcon';
import { appointmentStatuses } from '../AppointmentStatus/AppointmentStatus';
import { Button } from '../Button/Button';
import { CalendarMonthView } from '../Calendar/CalendarMonthView';
import { IconButton } from '../IconButton/IconButton';
import { ScheduleList, type ScheduleListEntry } from '../ScheduleList/ScheduleList';
import { Tabs } from '../Tabs/Tabs';
import {
  AppliedFilters,
  appliedFilterChips,
  emptyScheduleFilters,
  ScheduleCalendarPanel,
  ScheduleFilterPanel,
  ScheduleSortPanel,
  type ScheduleEhrFilter,
  type ScheduleFilterGroup,
  type ScheduleFilters,
  type ScheduleSort,
} from './SchedulePanels';
import './ScheduleSideBar.css';

/*
 * Schedule Side Bar — Figma "Schedule Side Tab" (1133:4037).
 *   Web               Expanded (420px) or Collapsed (180px), toggled with the sidebar button
 *   Chrome extension  360px: the provider's name on top, a "New Note" button at the bottom
 *   Mobile            the iOS app's Schedule screen (Record Screen V3 898:73713): full width; the tabs, the day
 *                     (40px ‹ ›) and Filter; the list edge to edge; a big "+ New Note" button at the bottom
 * Header: New Note, Schedule / Pending tabs (Tabs, web), the day with ‹ › and the Calendar panel, Filter and
 * Sort panels. Below: the applied-filter chips and the Schedule List, filtered and sorted.
 */

/** An appointment on the side bar: a Schedule List entry, plus what the filters look at */
export interface ScheduleSideBarAppointment extends ScheduleListEntry {
  /** e.g. "Office Visit", "Surgery" (Appointment Type filter) */
  appointmentType?: string;
  /** Provider and department (their filter lists) */
  provider?: string;
  department?: string;
}

export type ScheduleSideBarPlatform = 'web' | 'chrome' | 'mobile';

export interface ScheduleSideBarProps {
  /** Web (collapsible) or Chrome extension */
  platform?: ScheduleSideBarPlatform;
  /** Web: start collapsed (180px, compact appointments) */
  defaultCollapsed?: boolean;
  /** Web: collapsed or expanded, when you control it; use with onCollapsedChange */
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** The day's appointments (Schedule tab) */
  appointments: ScheduleSideBarAppointment[];
  /** Notes waiting to be finished (Pending tab, with its count) */
  pending?: ScheduleSideBarAppointment[];
  /** The selected appointment, and when another is clicked */
  selectedId?: string;
  onSelect?: (id: string) => void;
  /** Slide an appointment left to show its Delete button; called with its id when it's tapped (ScheduleList onDelete) */
  onDelete?: (id: string) => void;
  /** Slide a Note in Review left for Delete and Mark as Complete; called with its id (ScheduleList onComplete) */
  onComplete?: (id: string) => void;
  /** Asked before an appointment is deleted (e.g. a confirmation popup); resolve true to delete it */
  confirmDelete?: (id: string) => boolean | Promise<boolean>;
  /** The day shown (default today), and when it changes (‹ ›, Calendar) */
  date?: Date;
  onDateChange?: (date: Date) => void;
  /** Today (default: now) — for "Today, March 4" and the calendar */
  today?: Date;
  /** Chrome extension: the provider's name on top; onProviderMenu adds the ⋯ button */
  providerName?: string;
  onProviderMenu?: () => void;
  /**
   * Mobile: the Schedule tab's empty state (Figma 1317:76500): a Display title and a line under it, centred on white,
   * and New Note turns Primary. Left out: the plain "No appointments" line
   */
  emptyTitle?: string;
  /** The line under it; a function gets the day shown (also the day sliding in) */
  emptyText?: string | ((date: Date) => string);
  /**
   * Mobile: a day's appointments, for the day next to this one while the Schedule slides left / right — that day's
   * list (or empty state) comes in with the finger. Left out: the slide still changes day, showing an empty day beside
   */
  appointmentsForDay?: (date: Date) => ScheduleSideBarAppointment[];
  /** New Note button */
  onNewNote?: () => void;
  /** Filter panel options */
  appointmentTypes?: string[];
  ehrs?: ScheduleEhrFilter[];
  /** The Filter panel's option groups above Departments / Providers (default: all); [] for non-integrated users */
  filterGroups?: ScheduleFilterGroup[];
  /**
   * false: Departments / Providers can be chosen in the Filter panel, but neither filter the list nor show as chips
   * on the Schedule (prototypes). Default true
   */
  filterByDepartmentAndProvider?: boolean;
  departments?: string[];
  providers?: string[];
  /** Start with these filters / this order */
  defaultFilters?: ScheduleFilters;
  defaultSort?: ScheduleSort;
  /** Height (the list scrolls inside). Default: fills its container. */
  height?: number | string;
  /** The list is loading (e.g. right after the day changes): skeleton items in place of the appointments */
  loading?: boolean;
  /** Mobile: pull the list down (from its top) to refresh — called on release past the threshold */
  onRefresh?: () => void;
  /** Mobile: refreshing — the spinner stays at the top of the list until this goes back to false */
  refreshing?: boolean;
  className?: string;
}

/* ---------- Helpers ---------- */

const minutes = (time: string) => {
  const m = time.trim().match(/^(\d{1,2}):(\d{2})\s*([AP]M)?$/i);
  if (!m) return 0;
  let h = Number(m[1]) % 12;
  if (m[3]?.toUpperCase() === 'PM') h += 12;
  if (!m[3]) h = Number(m[1]);
  return h * 60 + Number(m[2]);
};
const statusOrder = (s: string) => appointmentStatuses.findIndex((x) => x.value === s);
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** "Today, March 4", "Yesterday, March 3", "Thursday, March 5" (month 'short': "Today, Mar 4", as on mobile) */
export const scheduleDayLabel = (date: Date, today = new Date(), month: 'long' | 'short' = 'long') => {
  const day = date.toLocaleDateString('en-US', { month, day: 'numeric' });
  if (sameDay(date, today)) return `Today, ${day}`;
  if (sameDay(date, addDays(today, -1))) return `Yesterday, ${day}`;
  if (sameDay(date, addDays(today, 1))) return `Tomorrow, ${day}`;
  return `${date.toLocaleDateString('en-US', { weekday: 'long' })}, ${day}`;
};
/** Mobile: "Today, December 24, 2026" (or Yesterday / Tomorrow); any other day "Monday, December 21, 2026" */
export const scheduleFullDate = (date: Date, today = new Date()) => {
  const day = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  if (sameDay(date, today)) return `Today, ${day}`;
  if (sameDay(date, addDays(today, -1))) return `Yesterday, ${day}`;
  if (sameDay(date, addDays(today, 1))) return `Tomorrow, ${day}`;
  return `${date.toLocaleDateString('en-US', { weekday: 'long' })}, ${day}`;
};
/** "Mar 4, 26" (collapsed) */
export const scheduleShortDate = (date: Date) =>
  `${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}, ${String(date.getFullYear()).slice(-2)}`;

export const filterAndSortAppointments = (
  list: ScheduleSideBarAppointment[],
  filters: ScheduleFilters,
  sort: ScheduleSort,
  /** false: Departments / Providers are chosen but don't narrow the list (prototypes) */
  byDepartmentAndProvider = true,
) => {
  const f = byDepartmentAndProvider ? filters : { ...filters, departments: [], providers: [] };
  const shown = list.filter(
    (a) =>
      (!f.appointmentTypes.length || (a.appointmentType && f.appointmentTypes.includes(a.appointmentType))) &&
      (!f.ehrs.length || f.ehrs.includes(a.integrated && a.ehr ? a.ehr : 'none')) &&
      (!f.statuses.length || f.statuses.includes(a.status)) &&
      (!f.departments.length || (a.department && f.departments.includes(a.department))) &&
      (!f.providers.length || (a.provider && f.providers.includes(a.provider))),
  );
  const dir = sort.direction === 'asc' ? 1 : -1;
  const key = (a: ScheduleSideBarAppointment) => (sort.by === 'time' ? minutes(a.time) : sort.by === 'status' ? statusOrder(a.status) : 0);
  // Grouped lists (Pending, by day) keep their groups in the order given and sort inside each
  const groups = new Map<string | undefined, number>();
  for (const a of list) if (!groups.has(a.group)) groups.set(a.group, groups.size);
  return [...shown].sort(
    (a, b) =>
      (groups.get(a.group) ?? 0) - (groups.get(b.group) ?? 0) ||
      (sort.by === 'name' ? dir * a.name.localeCompare(b.name) : dir * (key(a) - key(b)) || minutes(a.time) - minutes(b.time)),
  );
};

/** Closes a floating panel on a click outside it or Escape */
const useDismiss = (open: boolean, close: () => void, ref: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      // The buttons that open panels toggle them themselves
      if ((e.target as Element).closest?.('[data-ssb-toggle]')) return;
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close, ref]);
};

/* ---------- Provider name (Chrome extension) ---------- */

export interface ProviderNameProps {
  name: string;
  /** Adds the ⋯ button */
  onMenu?: () => void;
  className?: string;
}

/** Figma "Provider Name": avatar icon and the provider's name (Figtree Medium 14px), ⋯ on the right */
export const ProviderName = ({ name, onMenu, className = '' }: ProviderNameProps) => (
  <div className={`is-provider-name ${className}`}>
    <span className="is-provider-name__who">
      <Icon name="avatar" size={18} />
      <span>{name}</span>
    </span>
    {onMenu && <IconButton variant="ghost" size="small" label="Provider options" icon={<Icon name="meatballs" />} onClick={onMenu} />}
  </div>
);

/* ---------- Side bar ---------- */

/** Day slide (mobile): past DAY_SWIPE px it changes day; it can start on an appointment within DAY_EDGE px of the side */
const DAY_SWIPE = 80;
/** How long the mobile calendar sheet takes to slide back up */
const SHEET_CLOSE_MS = 260;
export const DAY_EDGE = 24;
const DAY_OUT_MS = 220;

/** Pull to refresh (mobile): past PULL_REFRESH it refreshes; the spinner holds the list PULL_HOLD down meanwhile */
const PULL_REFRESH = 70;
const PULL_HOLD = 50;
const PULL_MAX = 140;

type PanelName = 'filter' | 'sort' | 'calendar';

/** Figma "Schedule Side Bar": the day's schedule beside the note — web (collapsible) or Chrome extension */
export const ScheduleSideBar = ({
  platform = 'web',
  defaultCollapsed = false,
  collapsed: collapsedProp,
  onCollapsedChange,
  appointments,
  pending = [],
  selectedId: selectedProp,
  onSelect,
  onDelete,
  onComplete,
  confirmDelete,
  date: dateProp,
  onDateChange,
  today = new Date(),
  providerName = 'Dr. Chris Bulkey-Jones',
  onProviderMenu,
  onNewNote,
  emptyTitle,
  appointmentsForDay,
  emptyText,
  appointmentTypes,
  ehrs,
  filterGroups,
  filterByDepartmentAndProvider = true,
  departments,
  providers,
  defaultFilters = emptyScheduleFilters,
  defaultSort = { by: 'time', direction: 'asc' },
  height,
  loading = false,
  onRefresh,
  refreshing = false,
  className = '',
}: ScheduleSideBarProps) => {
  const mobile = platform === 'mobile';
  const chrome = platform === 'chrome' || mobile;
  const [collapsedState, setCollapsedState] = useState(defaultCollapsed);
  const collapsed = !chrome && (collapsedProp ?? collapsedState);
  const setCollapsed = (next: boolean) => {
    setCollapsedState(next);
    onCollapsedChange?.(next);
  };
  const [dateState, setDateState] = useState(today);
  const date = dateProp ?? dateState;
  const setDate = (next: Date) => {
    setDateState(next);
    onDateChange?.(next);
  };
  const [selectedState, setSelectedState] = useState(selectedProp);
  useEffect(() => setSelectedState(selectedProp), [selectedProp]);
  const select = (id: string) => {
    setSelectedState(id);
    onSelect?.(id);
  };
  const [tab, setTab] = useState('schedule');
  const [filters, setFilters] = useState(defaultFilters);
  const [sort, setSort] = useState(defaultSort);
  const [panel, setPanel] = useState<PanelName | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // Loading: as many skeleton items as fill the list's height (each 100px + 10px apart), kept up to date if it resizes
  const listRef = useRef<HTMLDivElement>(null);
  const [skeletons, setSkeletons] = useState(6);
  useEffect(() => {
    const list = listRef.current;
    if (!loading || !list) return;
    const fit = () => setSkeletons(Math.max(1, Math.ceil((list.clientHeight - 10) / 110)));
    fit();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : undefined;
    observer?.observe(list);
    return () => observer?.disconnect();
  }, [loading]);
  /*
   * Pull to refresh (mobile, touch): with the list at its top, pulling down drags it with some resistance and
   * reveals a spinner; let go past PULL_REFRESH and the list holds the spinner open while it refreshes, then springs
   * back. Less than that, it springs back without refreshing.
   */
  const [pull, setPull] = useState(0);
  const [pulling, setPulling] = useState(false);
  const pullRef = useRef({ refresh: onRefresh, refreshing });
  pullRef.current = { refresh: onRefresh, refreshing };
  useEffect(() => {
    const el = listRef.current;
    if (!mobile || !el) return;
    const scroller = () => el.querySelector<HTMLElement>('.is-ssb__schedule');
    let y0: number | null = null;
    let active = false;
    let distance = 0;
    const start = (e: TouchEvent) => {
      if (pullRef.current.refreshing) return;
      y0 = (scroller()?.scrollTop ?? 0) <= 0 ? e.touches[0].clientY : null;
      active = false;
    };
    const move = (e: TouchEvent) => {
      if (y0 === null) return;
      const dy = e.touches[0].clientY - y0;
      if (!active) {
        if (dy < 0) {
          y0 = null;
          return;
        }
        if (dy < 6) return;
        active = true;
        setPulling(true);
      }
      e.preventDefault();
      // Resistance: the list moves less than the finger, and less the further it goes
      distance = Math.max(0, PULL_MAX * (1 - Math.exp(-dy / (PULL_MAX * 1.6))));
      setPull(distance);
    };
    const end = () => {
      if (active) {
        setPulling(false);
        if (distance >= PULL_REFRESH && pullRef.current.refresh) {
          setPull(PULL_HOLD);
          pullRef.current.refresh();
        } else setPull(0);
      }
      y0 = null;
      active = false;
      distance = 0;
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [mobile]);
  // Refreshed: spring back
  useEffect(() => {
    if (!refreshing && !pulling) setPull(0);
  }, [refreshing, pulling]);
  const pullShown = mobile && (pull > 0 || refreshing);

  // Mobile: the calendar sheet slides back up before it goes (the reverse of how it came down)
  const [sheetClosing, setSheetClosing] = useState(false);
  const sheetNow = useRef(false);
  sheetNow.current = mobile && panel === 'calendar';
  const close = useMemo(
    () => () => {
      if (!sheetNow.current) return setPanel(null);
      setSheetClosing(true);
      window.setTimeout(() => {
        setPanel(null);
        setSheetClosing(false);
      }, SHEET_CLOSE_MS);
    },
    [],
  );
  useDismiss(panel !== null && !sheetClosing, close, panelRef);
  const toggle = (name: PanelName) => {
    if (panel === name) close();
    else setPanel(name);
  };

  const chips = appliedFilterChips(
    filterByDepartmentAndProvider ? filters : { ...filters, departments: [], providers: [] },
    // Removing a chip keeps the (unshown) departments / providers as they are
    (next) => setFilters(filterByDepartmentAndProvider ? next : { ...next, departments: filters.departments, providers: filters.providers }),
  );
  const shown = filterAndSortAppointments(tab === 'pending' ? pending : appointments, filters, sort, filterByDepartmentAndProvider);
  // Mobile empty Schedule (no appointments that day, no filters showing): the Figma empty state
  const emptyState = mobile && !!emptyTitle && tab === 'schedule' && !loading && shown.length === 0 && chips.length === 0;

  const newNote = (
    <Button variant="secondary" size="small" iconLeft={<Icon name="add" />} onClick={onNewNote}>
      New Note
    </Button>
  );
  const sidebarToggle = (
    <IconButton variant="ghost" size="small" label={collapsed ? 'Expand schedule' : 'Collapse schedule'} icon={<Icon name="sidebar" />} onClick={() => setCollapsed(!collapsed)} />
  );
  // Mobile: 40px buttons, and Filter only (Figma hides Sort)
  const toolSize = mobile ? 'regular' : 'small';
  const tools = (
    <div className="is-ssb__tools">
      <IconButton variant="secondary" size={toolSize} data-ssb-toggle label="Filter" icon={<Icon name="filter" />} aria-expanded={panel === 'filter'} onClick={() => toggle('filter')} />
      {!mobile && (
        <IconButton variant="secondary" size="small" data-ssb-toggle label="Sort" icon={<Icon name="reorder" />} aria-expanded={panel === 'sort'} onClick={() => toggle('sort')} />
      )}
    </div>
  );
  const dayButton = (label: string) => (
    <Button data-ssb-toggle variant="ghost" size="small" aria-expanded={panel === 'calendar'} onClick={() => toggle('calendar')} className="is-ssb__day">
      {label}
    </Button>
  );

  let panelNode: ReactNode = null;
  if (panel === 'filter')
    panelNode = (
      <ScheduleFilterPanel filters={filters} onChange={setFilters} appointmentTypes={appointmentTypes} ehrs={ehrs} groups={filterGroups} departments={departments} providers={providers} listPlacement={chrome ? 'replace' : 'side'} onClose={close} />
    );
  if (panel === 'sort') panelNode = <ScheduleSortPanel sort={sort} onChange={setSort} onClose={close} />;
  if (panel === 'calendar' && !mobile)
    panelNode = (
      <ScheduleCalendarPanel
        value={date}
        today={today}
        onChange={(d) => {
          setDate(d);
          close();
        }}
        onClose={close}
      />
    );

  let header: ReactNode;
  if (collapsed) {
    header = (
      <div className="is-ssb__header">
        <div className="is-ssb__row">
          {newNote}
          {sidebarToggle}
        </div>
        <div className="is-ssb__title-row">
          <IconButton variant="ghost" size="small" label="Expand schedule" icon={<Icon name="sandwich" />} onClick={() => setCollapsed(false)} />
          <span className="is-ssb__title">Schedule</span>
        </div>
        <hr className="is-ssb__separator" />
        <div className="is-ssb__row">
          {dayButton(scheduleShortDate(date))}
          {tools}
        </div>
      </div>
    );
  } else {
    header = (
      <div className="is-ssb__header">
        {mobile ? null : chrome ? (
          <ProviderName name={providerName} onMenu={onProviderMenu} />
        ) : (
          <div className="is-ssb__row">
            {newNote}
            {sidebarToggle}
          </div>
        )}
        <Tabs
          device={mobile ? 'iphone' : 'web'}
          tint="white"
          value={tab}
          onChange={(v: string) => {
            if (v === 'pending' && panel === 'calendar') setPanel(null);
            setTab(v);
          }}
          aria-label="Schedule or pending notes"
          options={[
            { value: 'schedule', label: 'Schedule' },
            { value: 'pending', label: 'Pending', count: pending.length || undefined },
          ]}
        />
        {/* Mobile: Pending lists every past day, so the date line folds away while it is open, and unfolds back */}
        <div
          className={`is-ssb__date-line${mobile && tab === 'pending' ? ' is-ssb__date-line--hidden' : ''}`}
          aria-hidden={mobile && tab === 'pending' ? true : undefined}
          inert={mobile && tab === 'pending' ? true : undefined}
        >
        <div className="is-ssb__row">
          {mobile ? (
            // Mobile (Record Screen V3 1330:104211): ‹ · the full date (Yesterday / Today / Tomorrow, else the weekday), centred · ›, and no filter
            <div className="is-ssb__days is-ssb__days--mobile">
              <IconButton variant="ghost" size={toolSize} label="Previous day" icon={<Icon name="chevron-left" />} onClick={() => setDate(addDays(date, -1))} />
              {dayButton(scheduleFullDate(date, today))}
              <IconButton variant="ghost" size={toolSize} label="Next day" icon={<Icon name="chevron-right" />} onClick={() => setDate(addDays(date, 1))} />
            </div>
          ) : (
            <>
              <div className="is-ssb__days">
                <IconButton variant="ghost" size={toolSize} label="Previous day" icon={<Icon name="chevron-left" />} onClick={() => setDate(addDays(date, -1))} />
                <IconButton variant="ghost" size={toolSize} label="Next day" icon={<Icon name="chevron-right" />} onClick={() => setDate(addDays(date, 1))} />
                {dayButton(scheduleDayLabel(date, today, 'long'))}
              </div>
              {tools}
            </>
          )}
        </div>
        </div>
      </div>
    );
  }

  /*
   * Mobile: slide the Schedule left or right to go to the next or previous day. Kept apart from sliding an appointment
   * left to delete it: a day slide starts anywhere but on an appointment — the day bar, the gaps, the empty list — or
   * on the outer edge of the list (24px each side), even over an appointment. While it moves, the list follows the
   * finger with the day it leads to right beside it; let go past 80px and that day slides in.
   */
  const daySwipe = useRef<{ x: number; y: number; horizontal: boolean | null; id: number } | null>(null);
  const [dayDx, setDayDx] = useState(0);
  const [dayDragging, setDayDragging] = useState(false);
  const swallowClick = useRef(false);
  const daySwipeOn = mobile && tab === 'schedule' && panel === null && !loading;
  const onDayDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (!daySwipeOn || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const t = e.target as HTMLElement;
    if (t.closest('.is-ssb__panel, .is-ssb__bottom, .is-tabs, .is-sli-swipe__delete, .is-applied-filters')) return;
    const box = (listRef.current ?? e.currentTarget).getBoundingClientRect();
    const edge = e.clientX - box.left < DAY_EDGE || box.right - e.clientX < DAY_EDGE;
    if (t.closest('.is-sli') && !edge) return;
    daySwipe.current = { x: e.clientX, y: e.clientY, horizontal: null, id: e.pointerId };
  };
  const onDayMove = (e: ReactPointerEvent<HTMLElement>) => {
    const s = daySwipe.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (s.horizontal === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      s.horizontal = Math.abs(dx) > Math.abs(dy) * 1.2;
      if (!s.horizontal) {
        daySwipe.current = null;
        return;
      }
      setDayDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* the pointer may already be gone */
      }
    }
    setDayDx(dx);
  };
  const onDayUp = (e: ReactPointerEvent<HTMLElement>) => {
    const s = daySwipe.current;
    daySwipe.current = null;
    if (!s || !s.horizontal) return;
    swallowClick.current = true;
    setDayDragging(false);
    const dx = e.clientX - s.x;
    if (Math.abs(dx) < DAY_SWIPE) {
      setDayDx(0);
      return;
    }
    // Left → the next day comes in from the right; right → the previous day from the left
    // The day beside finishes sliding into view, then becomes the day shown (in place, so nothing jumps)
    const step = dx < 0 ? 1 : -1;
    const width = listRef.current?.clientWidth ?? 375;
    setDayDx(-step * width);
    window.setTimeout(() => {
      setDayDragging(true);
      setDate(addDays(date, step));
      setDayDx(0);
      requestAnimationFrame(() => requestAnimationFrame(() => setDayDragging(false)));
    }, DAY_OUT_MS);
  };
  // The day beside, while the Schedule slides: its own list or empty state, moving with the finger
  const sideStep = dayDx < 0 ? 1 : -1;
  const sideDate = addDays(date, sideStep);
  const sideShown =
    mobile && dayDx !== 0 ? filterAndSortAppointments(appointmentsForDay?.(sideDate) ?? [], filters, sort, filterByDepartmentAndProvider) : [];
  const emptyLine = (d: Date) => (typeof emptyText === 'function' ? emptyText(d) : emptyText);
  const emptyNode = (d: Date) => (
    <div className="is-ssb__empty-state">
      <p className="is-ssb__empty-title">{emptyTitle}</p>
      {emptyLine(d) && <p className="is-ssb__empty-text">{emptyLine(d)}</p>}
    </div>
  );

  return (
    <aside
      className={`is-ssb is-ssb--${mobile ? 'chrome is-ssb--mobile' : chrome ? 'chrome' : 'web'}${collapsed ? ' is-ssb--collapsed' : ''} ${className}`}
      style={height !== undefined ? { height } : undefined}
      aria-label="Schedule"
      onPointerDown={mobile ? onDayDown : undefined}
      onPointerMove={mobile ? onDayMove : undefined}
      onPointerUp={mobile ? onDayUp : undefined}
      onPointerCancel={mobile ? onDayUp : undefined}
      onClickCapture={
        mobile
          ? (e) => {
              // The tap that ends a day slide doesn't open an appointment
              if (swallowClick.current) {
                swallowClick.current = false;
                e.stopPropagation();
                e.preventDefault();
              }
            }
          : undefined
      }
    >
      {header}
      {panelNode && (
        <div ref={panelRef} className="is-ssb__panel">
          {panelNode}
        </div>
      )}
      {/* Mobile: the date opens Calendar / Month view (Record Screen V3 1332:15165), dropping down under the date over a dimmed list */}
      {mobile && panel === 'calendar' && (
        <div className={`is-ssb__sheet${sheetClosing ? ' is-ssb__sheet--closing' : ''}`}>
          <button type="button" className="is-ssb__sheet-scrim" aria-label="Close calendar" tabIndex={-1} onClick={close} />
          <div ref={panelRef} className="is-ssb__sheet-body">
            <CalendarMonthView
              value={date}
              today={today}
              onChange={(d) => {
                setDate(d);
                close();
              }}
              onClose={close}
            />
          </div>
        </div>
      )}
      <div
        ref={listRef}
        className={`is-ssb__list${pulling ? ' is-ssb__list--pulling' : ''}${emptyState ? ' is-ssb__list--empty' : ''}${dayDragging ? ' is-ssb__list--day-drag' : ''}`}
        style={
          mobile
            ? { ['--ssb-pull' as string]: `${refreshing ? Math.max(pull, PULL_HOLD) : pull}px`, ['--ssb-day' as string]: `${dayDx}px` }
            : undefined
        }
      >
        {mobile && dayDx !== 0 && (
          <div className={`is-ssb__day-side is-ssb__day-side--${sideStep > 0 ? 'next' : 'prev'}`} aria-hidden="true">
            <AppliedFilters chips={chips} />
            {sideShown.length ? (
              <ScheduleList appointments={sideShown} expanded={!collapsed} className="is-ssb__schedule" />
            ) : emptyTitle && chips.length === 0 ? (
              emptyNode(sideDate)
            ) : (
              <p className="is-ssb__empty">{chips.length ? 'No appointments match these filters' : 'No appointments'}</p>
            )}
          </div>
        )}
        {pullShown && (
          <div className="is-ssb__refresh" style={{ opacity: refreshing ? 1 : Math.min(1, pull / PULL_REFRESH) }} aria-hidden={!refreshing}>
            <AnimatedIcon name="spinner" size={20} title={refreshing ? 'Refreshing' : ''} />
          </div>
        )}
        <AppliedFilters chips={chips} />
        {loading ? (
          <ScheduleList appointments={[]} loading={skeletons} expanded={!collapsed} className="is-ssb__schedule is-ssb__schedule--loading" />
        ) : shown.length ? (
          <ScheduleList
            key={mobile ? date.toDateString() : undefined}
            appointments={shown}
            expanded={!collapsed}
            selectedId={selectedState}
            onSelect={select}
            onDelete={onDelete}
            onComplete={onComplete}
            completeLeaves={tab === 'pending'}
            confirmDelete={confirmDelete}
            className="is-ssb__schedule"
          />
        ) : emptyState ? (
          emptyNode(date)
        ) : (
          <p className="is-ssb__empty">{tab === 'pending' ? 'No pending notes' : chips.length ? 'No appointments match these filters' : 'No appointments'}</p>
        )}
      </div>
      {chrome && (
        <div className="is-ssb__bottom">
          {mobile ? (
            <Button variant={emptyState ? 'primary' : 'secondary'} size="big" iconLeft={<Icon name="add" />} onClick={onNewNote} className="is-ssb__new-note">
              New Note
            </Button>
          ) : (
            <Button variant="secondary" size="regular" onClick={onNewNote} className="is-ssb__new-note">
              New Note
            </Button>
          )}
        </div>
      )}
    </aside>
  );
};
