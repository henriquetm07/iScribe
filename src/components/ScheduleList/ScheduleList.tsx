import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react';
import { Animation } from '../../animations/Animation';
import { Icon } from '../../icons/Icon';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { AppointmentStatus, AppointmentStatusIcon, type AppointmentStatusValue } from '../AppointmentStatus/AppointmentStatus';
import { EhrIcon, type EhrName } from '../EhrIcon/EhrIcon';
import './ScheduleList.css';

/*
 * Schedule List — Figma "Schedule List" (1133:6822), web and Chrome extension.
 *   VisitType          EHR Icon + the visit type ("Visit")
 *   ScheduleListItem   one appointment: Syncing / Active / Selected / Deleting, Compact (130px) or Expanded (360px)
 *   ScheduleList       the column of appointments, Collapsed (compact items) or Expanded
 * Built from the existing pieces: EHR Icon, Appointment Status (Note in Progress animates) and the
 * loading-appointment animation, which plays behind "Syncing note…".
 */

/* ---------- Visit type ---------- */

export interface VisitTypeProps {
  /** Label (Figma: "Visit") */
  label?: string;
  /** The appointment's EHR, shown as its logo when integrated */
  ehr?: EhrName;
  /** Integrated with the EHR: its logo. Not integrated: the link icon. */
  integrated?: boolean;
  className?: string;
}

/** Figma "Visit type": the EHR Icon and the visit type, 4px apart, Figtree Medium 11px */
export const VisitType = ({ label = 'Visit', ehr, integrated = false, className = '' }: VisitTypeProps) => (
  <span className={`is-visit-type ${className}`}>
    <EhrIcon ehr={ehr} integrated={integrated && !!ehr} />
    <span className="is-visit-type__label">{label}</span>
  </span>
);

/* ---------- Theme of the page around an element (for Selected, which is drawn in the other mode) ---------- */

const themeAround = (el: Element | null): 'light' | 'dark' =>
  el?.parentElement?.closest('[data-theme]')?.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';

/** The mode (light / dark) of the page around an element, following the Light / Dark toggle */
export const useThemeAround = (ref: RefObject<HTMLElement | null>) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    const update = () => setTheme(themeAround(ref.current));
    update();
    // Follows the Light / Dark toggle (and any data-theme block around it)
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, [ref]);
  return theme;
};

/* ---------- Item ---------- */

export type ScheduleListItemState = 'syncing' | 'active' | 'selected' | 'deleting' | 'completing';

/** How far the appointment slides left to show its Delete button (Figma "Deleting": 100px) */
export const SCHEDULE_DELETE_WIDTH = 100;
/** …and to show Delete and Mark as Complete (Figma "Mark as Complete": 240px) */
export const SCHEDULE_COMPLETE_WIDTH = 240;
export type ScheduleListItemSize = 'compact' | 'expanded';

/** One appointment on the schedule */
export interface ScheduleAppointment {
  /** Patient name */
  name: string;
  /** Appointment time, e.g. "8:00 AM" */
  time: string;
  /** Appointment status (Appointment Status component) */
  status: AppointmentStatusValue;
  /** Shown when expanded: sex, date of birth and age */
  sex?: string;
  dateOfBirth?: string;
  /** The patient's age, shown as "Age 50" */
  age?: number | string;
  /** Patient photo URL, shown when expanded; leave out when there is none */
  photo?: string;
  /** Visit type label (default "Visit") */
  visitType?: string;
  /** The appointment's EHR and whether it is integrated (EHR Icon) */
  ehr?: EhrName;
  integrated?: boolean;
}

export interface ScheduleListItemProps extends Partial<ScheduleAppointment> {
  /** Syncing: the note is being synced (animated background). Active: a regular appointment. Selected: the one open. */
  state?: ScheduleListItemState;
  /** Compact: 130px, everything stacked. Expanded: 360px, time and visit type on the left, patient on the right. */
  size?: ScheduleListItemSize;
  /** Show the ⋮ button in the top right corner; called when it is clicked */
  onMoreInfo?: () => void;
  /** Called when the appointment is clicked (or Enter / Space) */
  onClick?: () => void;
  /**
   * The Delete button behind the appointment (Figma State=Deleting): called when it is tapped. With it, the item can be
   * slid left (`offset`) to show the button.
   */
  onDelete?: () => void;
  /**
   * Mark as Complete beside the Delete button (Figma State=Mark as Complete): called when it is tapped. With it, the
   * appointment slides 240px to show both. Completing shows it open.
   */
  onComplete?: () => void;
  /** How far the appointment is slid left, in px (0 closed, 100 or 240 open). Deleting / Completing show it open. */
  offset?: number;
  /** Syncing: the words under the phone (default "Syncing note…"), e.g. "Mobile recording in progress…" */
  syncingLabel?: string;
  /** Just arrived (e.g. synced from the mobile app): a periwinkle rim runs once around the appointment */
  arrived?: boolean;
  className?: string;
}

/** Figma "Schedule List Item Web and Chrome": one appointment, 100px tall, 16px corners */
/**
 * The rim animation, redrawn at the card's own size: its rectangle fills the card less 1px and keeps 16px
 * corners (Round XL, the card's radius) instead of being stretched.
 */
const fitRimToCard = (data: object, { width, height }: { width: number; height: number }): object => {
  const d = JSON.parse(JSON.stringify(data));
  d.w = width;
  d.h = height;
  for (const layer of d.layers ?? []) {
    if (layer.ks?.p?.k) layer.ks.p.k = [width / 2, height / 2, 0];
    const visit = (items: any[]) => {
      for (const it of items ?? []) {
        if (it.ty === 'rc') {
          it.s.k = [width - 1, height - 1];
          it.r.k = 16;
        }
        if (it.it) visit(it.it);
      }
    };
    visit(layer.shapes);
  }
  return d;
};

export const ScheduleListItem = ({
  state = 'active',
  size = 'compact',
  name = '',
  time = '',
  status = 'not-checked-in',
  sex,
  dateOfBirth,
  age,
  photo,
  visitType = 'Visit',
  ehr,
  integrated = false,
  onMoreInfo,
  onClick,
  onDelete,
  onComplete,
  offset,
  syncingLabel,
  arrived,
  className = '',
}: ScheduleListItemProps) => {
  // Deleting (Figma State=Deleting): the appointment slid 100px left over the Delete button. Completing (Figma
  // State=Mark as Complete): slid 240px over Delete (outline) and Mark as Complete
  if (state === 'deleting' || state === 'completing' || onDelete || onComplete) {
    // Compact items are too narrow for Mark as Complete: they keep Delete alone
    const completing = size === 'expanded' && (state === 'completing' || !!onComplete);
    const width = completing ? SCHEDULE_COMPLETE_WIDTH : SCHEDULE_DELETE_WIDTH;
    const shift = state === 'deleting' || state === 'completing' ? width : (offset ?? 0);
    const hidden = shift < width / 2;
    return (
      <div className={`is-sli-swipe is-sli-swipe--${size}`} style={{ ['--sli-shift' as string]: `${-shift}px` }}>
        <div className={`is-sli-swipe__delete${completing ? ' is-sli-swipe__delete--complete' : ''}`} aria-hidden={hidden ? true : undefined}>
          <IconButton
            variant={completing ? 'destructive-outline' : 'destructive'}
            size="regular"
            label={`Delete ${name}`}
            icon={<Icon name="trash" />}
            tabIndex={hidden ? -1 : undefined}
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.();
            }}
          />
          {completing && (
            <Button
              variant="primary"
              size="regular"
              className="is-sli-swipe__complete"
              tabIndex={hidden ? -1 : undefined}
              onClick={(e) => {
                e.stopPropagation();
                onComplete?.();
              }}
            >
              Mark as Complete
            </Button>
          )}
        </div>
        <ScheduleListItem
          {...{ size, name, time, status, sex, dateOfBirth, age, photo, visitType, ehr, integrated, onMoreInfo, onClick, syncingLabel, arrived }}
          state={state === 'deleting' || state === 'completing' ? 'active' : state}
          className={`is-sli-swipe__item ${className}`}
        />
      </div>
    );
  }
  return (
    <ScheduleListItemCard
      {...{ state, size, name, time, status, sex, dateOfBirth, age, photo, visitType, ehr, integrated, onMoreInfo, onClick, syncingLabel, arrived, className }}
    />
  );
};

const ScheduleListItemCard = ({
  state = 'active',
  size = 'compact',
  name = '',
  time = '',
  status = 'not-checked-in',
  sex,
  dateOfBirth,
  age,
  photo,
  visitType = 'Visit',
  ehr,
  integrated = false,
  onMoreInfo,
  onClick,
  syncingLabel = 'Syncing note…',
  arrived = false,
  className = '',
}: ScheduleListItemProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const around = useThemeAround(ref);
  const classes = `is-sli is-sli--${state} is-sli--${size}${arrived && state !== 'syncing' ? ' is-sli--arrived' : ''} ${className}`;

  if (state === 'syncing') {
    return (
      <div ref={ref} className={classes} role="status" aria-label={syncingLabel.replace(/…|\.\.\.$/, '')}>
        {/* The loading-appointment animation (Foundations / Animations) in place of Figma's two still circles */}
        <span className="is-sli__pulse" aria-hidden="true">
          <Animation name="loading-appointment" width={size === 'expanded' ? 360 : 240} height={size === 'expanded' ? 360 : 240} />
        </span>
        <SyncingNoteIcon />
        <span key={syncingLabel} className="is-sli__syncing-label">
          {syncingLabel}
        </span>
      </div>
    );
  }

  const ageLabel = age === undefined || age === '' ? undefined : /^age\b/i.test(String(age)) ? String(age) : `Age ${age}`;
  const info = [sex, dateOfBirth, ageLabel].filter((v) => v !== undefined && v !== '');
  const visit = <VisitType label={visitType} ehr={ehr} integrated={integrated} />;
  const clock = <span className="is-sli__time">{time}</span>;
  const onKeyDown = (e: KeyboardEvent) => {
    if (onClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onClick();
    }
  };

  let content: ReactNode;
  if (size === 'compact') {
    content = (
      <div className="is-sli__summary">
        <AppointmentStatusIcon status={status} />
        <span className="is-sli__name is-sli__name--compact">{name}</span>
        {clock}
        {visit}
      </div>
    );
  } else {
    content = (
      <>
        <div className="is-sli__side">
          {photo && (
            <span className="is-sli__photo">
              <img src={photo} alt="" />
            </span>
          )}
          {clock}
          {visit}
        </div>
        <div className="is-sli__visit">
          <span className="is-sli__name">{name}</span>
          {info.length > 0 && (
            <span className="is-sli__info">
              {info.map((v, i) => (
                <span key={i}>{v}</span>
              ))}
            </span>
          )}
          <AppointmentStatus status={status} className="is-sli__status" />
        </div>
      </>
    );
  }

  return (
    <div
      ref={ref}
      className={classes}
      // Selected is drawn in the other mode: dark on a light page, light on a dark page
      data-theme={state === 'selected' ? (around === 'dark' ? 'light' : 'dark') : undefined}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-pressed={onClick ? state === 'selected' : undefined}
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      {content}
      {/* Arrived: the loading-appointment-rim animation (Foundations / Animations) runs once around the card */}
      {arrived && (
        <span className="is-sli__rim" aria-hidden="true">
          <Animation name="loading-appointment-rim" width="100%" height="100%" loop={false} adapt={fitRimToCard} />
        </span>
      )}
      {onMoreInfo && (
        <IconButton
          variant="ghost"
          size="mini"
          label={`More about ${name}`}
          icon={<Icon name="kebab" />}
          className="is-sli__more"
          onClick={(e) => {
            e.stopPropagation();
            onMoreInfo();
          }}
        />
      )}
    </div>
  );
};

/** Figma "Icon Syncing Note": a phone with the iScribe waves, 20 × 30 */
const SyncingNoteIcon = () => (
  <svg className="is-sli__phone" width="20" height="30" viewBox="0 0 20 30" aria-hidden="true">
    <path
      className="is-sli__phone-body"
      d="M16 0C18.2091 0 20 1.79086 20 4V26C20 28.2091 18.2091 30 16 30H4C1.79086 30 1.12747e-07 28.2091 0 26V4C0 1.79086 1.79086 3.22128e-08 4 0H16ZM7.31836 27C7.04222 27 6.81836 27.2239 6.81836 27.5C6.81836 27.7761 7.04222 28 7.31836 28H12.3184C12.5945 28 12.8184 27.7761 12.8184 27.5C12.8184 27.2239 12.5945 27 12.3184 27H7.31836Z"
    />
    <g className="is-sli__phone-waves" fillRule="evenodd" clipRule="evenodd">
      <path d="M12.1975 18.3074C10.9804 17.0089 9.02247 17.0089 7.80535 18.3074C7.57408 18.5541 7.18797 18.5653 6.94294 18.3324C6.69791 18.0996 6.68675 17.7108 6.91802 17.4641C8.61668 15.6519 11.3861 15.6519 13.0848 17.4641C13.3161 17.7108 13.3049 18.0996 13.0599 18.3324C12.8148 18.5653 12.4287 18.5541 12.1975 18.3074Z" />
      <path d="M15.2463 15.0503C12.3446 11.9547 7.65544 11.9546 4.75374 15.0503C4.52248 15.297 4.13636 15.3083 3.89133 15.0754C3.6463 14.8425 3.63514 14.4538 3.8664 14.207C7.24965 10.5977 12.7504 10.5977 16.1336 14.207C16.3649 14.4538 16.3537 14.8425 16.1087 15.0754C15.8636 15.3083 15.4775 15.297 15.2463 15.0503Z" />
      <path d="M13.7242 16.68C11.6642 14.4824 8.33976 14.4824 6.2798 16.68C6.04854 16.9268 5.66242 16.938 5.41739 16.7051C5.17236 16.4723 5.1612 16.0835 5.39246 15.8368C7.93397 13.1254 12.07 13.1254 14.6115 15.8368C14.8428 16.0835 14.8316 16.4723 14.5866 16.7051C14.3416 16.938 13.9554 16.9268 13.7242 16.68Z" />
    </g>
  </svg>
);

/* ---------- List ---------- */

export interface ScheduleListEntry extends ScheduleAppointment {
  /** Unique id, used for selection */
  id: string;
  /** Show "Syncing note…" in place of this appointment */
  syncing?: boolean;
  /** Syncing: other words under the phone, e.g. "Mobile recording in progress…" */
  syncingLabel?: string;
  /** New in the list: its slot opens between the appointments around it instead of appearing at once */
  entering?: boolean;
  /** Just arrived: a periwinkle rim runs once around it */
  arrived?: boolean;
  /**
   * The group it belongs to, e.g. its day ("December, 18") on the Pending list (Figma List=Pending): a heading goes
   * above the first appointment of each group. Keep a group's appointments together, in order
   */
  group?: string;
}

export interface ScheduleListProps {
  /** The appointments, in order */
  appointments: ScheduleListEntry[];
  /** Collapsed: compact items (150px wide). Expanded: expanded items (380px wide). */
  expanded?: boolean;
  /** Id of the selected appointment */
  selectedId?: string;
  /** Called with an appointment's id when it is clicked */
  onSelect?: (id: string) => void;
  /** Show each appointment's ⋮ button; called with its id */
  onMoreInfo?: (id: string) => void;
  /**
   * Slide to delete (touch or mouse): an appointment slid left past half the Delete button stays open on it
   * (Figma State=Deleting); tapping the button collapses the row and calls this with its id. Only one opens at a time;
   * a tap on an open appointment, or sliding it back right, closes it.
   */
  onDelete?: (id: string) => void;
  /**
   * Asked when the Delete button is tapped, before the row goes (e.g. a confirmation popup): resolve true to delete,
   * false to keep it (the row slides closed). Without it, the row is deleted right away.
   */
  confirmDelete?: (id: string) => boolean | Promise<boolean>;
  /**
   * Mark as Complete on appointments in Note in Review: sliding one left shows Delete and Mark as Complete (240px,
   * Figma State=Mark as Complete). Tapping it slides the row closed and calls this with its id
   */
  onComplete?: (id: string) => void;
  /** Mark as Complete takes the appointment off this list (e.g. Pending): the row collapses first, as on delete */
  completeLeaves?: boolean;
  /** Height of the list (it scrolls inside). Default: as tall as its appointments. */
  height?: number | string;
  /**
   * Loading (e.g. right after the day changes): skeleton items in place of the appointments — the shape of each item
   * with shimmering bars, like the Generated Note's skeleton. `true` shows 6; a number shows that many.
   */
  loading?: boolean | number;
  className?: string;
}

/** A skeleton line (every line is the same height, fully rounded), or the photo's square */
const Bone = ({ w, square = false }: { w: number; square?: boolean }) => (
  <span className={`is-sli-skeleton__bone${square ? ' is-sli-skeleton__bone--square' : ''}`} style={{ width: w }} />
);

/** One skeleton item: the item's frame (compact or expanded) with bars where its photo, time, visit, name and status go */
export const ScheduleListItemSkeleton = ({ expanded = false }: { expanded?: boolean }) =>
  expanded ? (
    <div className="is-sli is-sli--expanded is-sli-skeleton" aria-hidden="true">
      <div className="is-sli__side">
        <Bone w={30} square />
        <Bone w={58} />
        <Bone w={58} />
      </div>
      <div className="is-sli__visit is-sli-skeleton__visit">
        <Bone w={137} />
        <Bone w={167} />
        <Bone w={73} />
      </div>
    </div>
  ) : (
    <div className="is-sli is-sli--compact is-sli-skeleton" aria-hidden="true">
      <div className="is-sli__summary">
        <Bone w={58} />
        <Bone w={90} />
        <Bone w={58} />
      </div>
    </div>
  );

/** Figma "Schedule List": the day's appointments on a soft panel, 10px apart, 20px top corners */
export const ScheduleList = ({
  appointments,
  expanded = false,
  selectedId,
  onSelect,
  onMoreInfo,
  onDelete,
  confirmDelete,
  onComplete,
  completeLeaves = false,
  height,
  loading = false,
  className = '',
}: ScheduleListProps) => {
  const completable = (a: ScheduleListEntry) => expanded && !!onComplete && a.status === 'note-in-review' && !a.syncing;
  const widthOf = (id: string) => {
    const a = appointments.find((x) => x.id === id);
    return a && completable(a) ? SCHEDULE_COMPLETE_WIDTH : SCHEDULE_DELETE_WIDTH;
  };
  const swipe = useSwipeToDelete(onDelete, confirmDelete, widthOf, onComplete, completeLeaves);
  return (
    <div
      className={`is-schedule-list${expanded ? ' is-schedule-list--expanded' : ''} ${className}`}
      style={height !== undefined ? { height } : undefined}
      role="list"
      aria-busy={loading ? true : undefined}
    >
      {loading ? (
        <>
          <span className="is-sli-skeleton__status" role="status">
            Loading appointments…
          </span>
          {Array.from({ length: typeof loading === 'number' ? loading : 6 }, (_, i) => (
            <div key={i} role="listitem" className="is-schedule-list__row">
              <ScheduleListItemSkeleton expanded={expanded} />
            </div>
          ))}
        </>
      ) : (
        appointments.map(({ id, syncing, syncingLabel, entering, arrived, group, ...appointment }, i) => [
          group && group !== appointments[i - 1]?.group ? (
            <p key={`group-${group}`} className="is-schedule-list__group">
              {group}
            </p>
          ) : null,
          <div
            key={id}
            role="listitem"
            className={`is-schedule-list__row${entering ? ' is-schedule-list__row--entering' : ''}${swipe.removing === id ? ' is-schedule-list__row--removing' : ''}${swipe.dragging === id ? ' is-schedule-list__row--dragging' : ''}`}
            {...((onDelete || (onComplete && appointment.status === 'note-in-review')) && !syncing ? swipe.handlers(id) : {})}
          >
            <ScheduleListItem
              {...appointment}
              size={expanded ? 'expanded' : 'compact'}
              state={syncing ? 'syncing' : id === selectedId ? 'selected' : 'active'}
              syncingLabel={syncingLabel}
              arrived={arrived}
              onClick={onSelect || onDelete || onComplete ? () => (swipe.consumeTap(id) ? undefined : onSelect?.(id)) : undefined}
              onMoreInfo={onMoreInfo ? () => onMoreInfo(id) : undefined}
              onDelete={onDelete && !syncing ? () => swipe.remove(id) : undefined}
              onComplete={onComplete && appointment.status === 'note-in-review' && !syncing ? () => swipe.complete(id) : undefined}
              offset={swipe.offsetOf(id)}
            />
          </div>,
        ])
      )}
    </div>
  );
};

/** Drags that start this close to the list's sides (px) aren't slide-to-delete (they slide the Schedule's day) */
const SWIPE_EDGE = 24;

/** How long a deleted row takes to collapse before it leaves the list, in ms (matches ScheduleList.css) */
const REMOVE_MS = 260;

/** Slide-to-delete for the list's rows: one row open at a time, horizontal drags only (vertical ones scroll) */
const useSwipeToDelete = (
  onDelete?: (id: string) => void,
  confirmDelete?: (id: string) => boolean | Promise<boolean>,
  widthOf: (id: string) => number = () => SCHEDULE_DELETE_WIDTH,
  onComplete?: (id: string) => void,
  completeLeaves = false,
) => {
  const [open, setOpen] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; dx: number } | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const start = useRef<{ id: string; x: number; y: number; base: number; horizontal: boolean | null } | null>(null);
  const dragged = useRef(false);

  const onDown = (id: string) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement).closest('.is-sli-swipe__delete')) return;
    // A drag that starts on the list's outer edge (24px each side) is left to the Schedule's day slide
    const box = e.currentTarget.closest('.is-schedule-list')?.getBoundingClientRect();
    if (box && (e.clientX - box.left < SWIPE_EDGE || box.right - e.clientX < SWIPE_EDGE)) return;
    start.current = { id, x: e.clientX, y: e.clientY, base: open === id ? widthOf(id) : 0, horizontal: null };
    dragged.current = false;
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (s.horizontal === null) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      s.horizontal = Math.abs(dx) > Math.abs(dy);
      if (!s.horizontal) {
        start.current = null;
        return;
      }
      dragged.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* the pointer may already be gone */
      }
      if (open && open !== s.id) setOpen(null);
    }
    // Left opens; past the button it moves with some resistance; right closes
    const W = widthOf(s.id);
    let shift = s.base - dx;
    if (shift > W) shift = W + (shift - W) * 0.3;
    setDrag({ id: s.id, dx: Math.max(0, shift) });
  };
  const onUp = () => {
    const s = start.current;
    start.current = null;
    if (!s || !s.horizontal) return;
    const shift = drag?.id === s.id ? drag.dx : s.base;
    setOpen(shift > widthOf(s.id) / 2 ? s.id : null);
    setDrag(null);
  };

  return {
    dragging: drag?.id ?? null,
    removing,
    offsetOf: (id: string) => (drag?.id === id ? drag.dx : open === id ? widthOf(id) : 0),
    handlers: (id: string) => ({ onPointerDown: onDown(id), onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp }),
    /** A tap after a drag, or on an open row (which closes it), doesn't open the appointment */
    consumeTap: (id: string) => {
      if (dragged.current) {
        dragged.current = false;
        return true;
      }
      if (open) {
        setOpen(null);
        return true;
      }
      void id;
      return false;
    },
    /** Mark as Complete: the row slides closed (or collapses, when it leaves the list), then onComplete */
    complete: (id: string) => {
      if (!completeLeaves) {
        setOpen(null);
        setTimeout(() => onComplete?.(id), REMOVE_MS);
        return;
      }
      setRemoving(id);
      setTimeout(() => {
        setRemoving(null);
        setOpen(null);
        onComplete?.(id);
      }, REMOVE_MS);
    },
    remove: async (id: string) => {
      if (confirmDelete && !(await confirmDelete(id))) {
        setOpen(null);
        return;
      }
      setRemoving(id);
      setTimeout(() => {
        setRemoving(null);
        setOpen(null);
        onDelete?.(id);
      }, REMOVE_MS);
    },
  };
};
