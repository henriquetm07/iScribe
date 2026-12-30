import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '../../icons/Icon';
import type { IconName } from '../../icons/icons';
import { formatRTNDate, RTNHeader, type RTNPatient } from '../../components/RTNHeader/RTNHeader';
import { RtnDiagnosis, RtnItem, RtnItemContent, RtnOrder, RtnText, rtnTabs } from '../../components/RTNItems/RTNItems';
import { DrawerSample, drawerSampleKinds, type DrawerSampleKind } from '../../components/Drawer/DrawerSample';
import { PreviousNoteDrawerSample, type PreviousNoteSection as ChecklistRow } from '../../components/Drawer/PreviousNoteDrawerSample';
import {
  CheckCounter,
  DateAndProvider,
  PreviousNoteSectionView,
  PreviousNoteSummary,
  previousNoteTimeSpan,
  type PreviousNoteSection,
} from '../../components/RTNItems/PreviousNote';
import { samplePreviousNote } from '../../components/RTNItems/samplePreviousNote';
import { ScheduleSideBar, type ScheduleSideBarAppointment } from '../../components/ScheduleSideBar/ScheduleSideBar';
import { samplePending, sampleDepartments, sampleProviders, sampleSideBarAppointments } from '../../components/ScheduleSideBar/sampleSchedule';
import { Tabs } from '../../components/Tabs/Tabs';
import { Tooltip } from '../../components/Tooltip/Tooltip';
import { WebNavBar, type WebNavBarItem } from '../../components/WebNavBar/WebNavBar';
import { WebNoteBottomBar } from '../../components/WebNoteBottomBar/WebNoteBottomBar';
import type { AppointmentStatusValue } from '../../components/AppointmentStatus/AppointmentStatus';
import { PopupMessage } from '../../components/PopupMessage/PopupMessage';
import { ConnectivityDialog } from '../../components/ConnectivityDialog/ConnectivityDialog';
import { useSampleConnectivityCheck } from '../../components/ConnectivityDialog/sampleConnectivity';
import { GeneratedNoteFrame } from '../../components/RTNItems/GeneratedNote';
import { sampleGeneratedNote, sampleTranscript } from '../../components/RTNItems/sampleGeneratedNote';
import '../../components/RTNItems/RTNItems.css';
import '../../components/RTNItems/PreviousNote.css';
import './WebApp.css';

/*
 * Pages / Web App — Figma "Web App V2" › Note Section (5094:35817).
 * Web Nav Bar on top; the Schedule Side Bar on the left (420px, or 180px collapsed); the Note Section on the right:
 * RTN Header (Web), with Mic Settings and (once there is a recording) Delete Recording on its top right, then the
 * note board with the RTN note (Chart Prep · Previous Note · Current Note). Every part is the Storybook component,
 * behaviour included.
 * The + on Macros, Diagnoses or Orders opens that Drawer from the right, over everything; what is picked there
 * shows up in the note (× removes it, here or in the drawer). Stopping the recording shows spinners on those three
 * for ~3s, fills each with 1 or 2 items, then slides up the Generate Note bar. Generate Note: the tabs switch at once to the
 * Generated Note's Transcript · Note, with skeletons for ~3s until its content is there; integrated patients (EHR logo) get no copy buttons and
 * Send to EHR, the others (broken link) copy buttons and Mark as Complete. Once sent / complete, recording is blocked. On the Previous Note tab, the big + opens Drawer › Previous Note
 * (the previous note as a checklist), in sync with the note's own + buttons.
 * A new note shows the "Say it, don't type it" tooltip next to the demographics until it is closed or a recording starts.
 */

export const webAppNavItems: WebNavBarItem[] = [
  { value: 'visits', label: 'Visits' },
  { value: 'work-list', label: 'Work List' },
  { value: 'coding-insights', label: 'Coding Insights' },
  { value: 'admin', label: 'Admin' },
  { value: 'support', label: 'Support' },
  { value: 'reports', label: 'Reports' },
  { value: 'my-account', label: 'My Account' },
  { value: 'log-out', label: 'Log Out', destructive: true },
];

const practices = ['Midlands Orthopaedics', 'Midlands Orthopaedics Surgery Center, LLC', 'Michigan Ear Institute', 'MI - OneHealth'].map(
  (label) => ({ value: label.toLowerCase().replace(/[^a-z0-9]+/g, '-'), label }),
);

/** Topics shown on today's note, as in the Figma page. Their + opens the matching Drawer. */
const TODAY_TOPICS: DrawerSampleKind[] = ['macros', 'diagnoses', 'orders'];

/** Previous-note sections that have a matching section on today's note: what's pulled from them also shows there */
const PREVIOUS_TO_TODAY: Record<string, DrawerSampleKind> = { macros: 'macros', dx: 'diagnoses', orders: 'orders' };

/** What was picked in each Drawer (ids, newest first) */
type Picks = Record<DrawerSampleKind, string[]>;
const NO_PICKS: Picks = { macros: [], diagnoses: [], orders: [] };

const toPatient = (a: ScheduleSideBarAppointment): RTNPatient => {
  const [firstName, ...rest] = a.name.split(' ');
  return { firstName, lastName: rest.join(' '), sex: a.sex ?? '', dob: a.dateOfBirth ?? '', age: a.age ?? '', photo: a.photo };
};

/** "4:49 PM": the time format the schedule uses */
const clockTime = (d: Date) => {
  const h = d.getHours();
  return `${h % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** A note started with "New Note": no patient yet, at the time it was created */
interface NewNote {
  id: string;
  created: Date;
  time: string;
  /** The demographics as typed in the RTN Header (none until the user fills them in) */
  patient?: RTNPatient;
  /** Becomes "Note in Progress" once the demographics change, a recording starts or an item is added */
  started: boolean;
}

/** The card for a new note in the Schedule Side Bar: placeholders until the demographics are filled in */
const newNoteCard = (n: NewNote): ScheduleSideBarAppointment => {
  const p = n.patient;
  const name = p ? `${p.firstName} ${p.lastName}`.trim() : '';
  return {
    id: n.id,
    name: name || 'Patient Name',
    time: n.time,
    status: n.started ? 'note-in-progress' : 'new-note',
    sex: p?.sex || 'Sex',
    dateOfBirth: p?.dob || 'DOB',
    age: p?.age || 'Age',
    visitType: 'Visit',
    ehr: 'athena',
    integrated: false,
    appointmentType: 'Office Visit',
  };
};

/** The note for one visit: tabs, then today's note, the previous note or chart prep. One Tabs, so the selector slides. */
/** 1 or 2 sample items of a kind that aren't in the note yet, picked at random */
const randomPicks = (kind: DrawerSampleKind, have: string[]) => {
  const free = drawerSampleKinds[kind].items.map((x) => x.id).filter((id) => !have.includes(id));
  const n = Math.min(free.length, 1 + Math.floor(Math.random() * 2));
  return [...free].sort(() => Math.random() - 0.5).slice(0, n);
};

/** Sticky tabs: the tabs alone, pinned under the header, the same size and in the same place as on the note */
const PinnedTabs = ({ top, left, width, children }: { top: number; left: number; width: number; children: ReactNode }) => (
  <div className="is-webapp__pinned-tabs" style={{ top, left, width }}>
    {children}
  </div>
);

/** Prototype: the patient with no previous note, and what the Previous Note tab shows for them */
const NO_PREVIOUS_NOTE_PATIENT = 'Anna Johnson';
const NO_PREVIOUS_NOTE = { title: 'No Previous Note', body: 'We didn’t find an earlier note for this patient with you at this clinic.' };

const VisitNote = ({
  sections,
  onActivity,
  loading = false,
  filled = false,
  showCurrent = 0,
  emptyPrevious = NO_PREVIOUS_NOTE,
  stickyTabs = false,
}: {
  sections: PreviousNoteSection[];
  /** The tabs stay at the top of the note area once it's scrolled past them */
  stickyTabs?: boolean;
  /** Previous Note tab when there are no sections: title and line, shown like Chart Prep's empty state */
  emptyPrevious?: { title: string; body: string };
  onActivity?: () => void;
  /** The recording is being processed: spinners instead of the + on Macros, Diagnoses and Orders */
  loading?: boolean;
  /** The recording has been processed: Macros, Diagnoses and Orders get 1 or 2 items each (once) */
  filled?: boolean;
  /** Bumped when the recording is stopped: the note switches back to Current Note (from Chart Prep / Previous Note) */
  showCurrent?: number;
}) => {
  const [tab, setTab] = useState('current-note');
  useEffect(() => {
    if (showCurrent) setTab('current-note');
  }, [showCurrent]);
  // Sticky tabs: once the tabs scroll up to the header, a copy of them stays pinned under the header (same size and
  // place, no bar behind them)
  const tabsRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState<null | { host: HTMLElement; top: number; left: number; width: number }>(null);
  useEffect(() => {
    const el = tabsRef.current;
    const board = el?.closest<HTMLElement>('.is-webapp__board');
    const host = board?.parentElement;
    if (!stickyTabs || !el || !board || !host) return;
    const check = () => {
      const tabs = el.querySelector('.is-tabs') ?? el;
      const b = board.getBoundingClientRect();
      if (tabs.getBoundingClientRect().top > b.top) return setPinned(null);
      // Same size and place as the tabs on the note
      const t = tabs.getBoundingClientRect();
      setPinned((p) => p ?? { host, top: board.offsetTop, left: board.offsetLeft + (t.left - b.left), width: t.width });
    };
    check();
    board.addEventListener('scroll', check, { passive: true });
    return () => board.removeEventListener('scroll', check);
  }, [stickyTabs, tab]);
  const tabsBar = <Tabs device="web" options={rtnTabs} value={tab} onChange={setTab} aria-label="Note" />;
  const [added, setAdded] = useState<string[]>([]);
  // + on Macros, Diagnoses or Orders opens that Drawer from the right, over the whole app
  const [picks, setPicks] = useState<Picks>(NO_PICKS);
  const didFill = useRef(false);
  useEffect(() => {
    if (!filled || didFill.current) return;
    didFill.current = true;
    setPicks((p) => ({
      macros: [...p.macros, ...randomPicks('macros', p.macros)],
      diagnoses: [...p.diagnoses, ...randomPicks('diagnoses', p.diagnoses)],
      orders: [...p.orders, ...randomPicks('orders', p.orders)],
    }));
  }, [filled]);
  const [drawer, setDrawer] = useState<DrawerSampleKind>('macros');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeProblems, setActiveProblems] = useState<string[]>([]);
  const setPicked = (kind: DrawerSampleKind, ids: string[]) => {
    setPicks((p) => ({ ...p, [kind]: ids }));
    onActivity?.();
  };
  const openDrawer = (kind: DrawerSampleKind) => {
    setDrawer(kind);
    setDrawerOpen(true);
  };
  /** The note entry for a picked item */
  const entry = (kind: DrawerSampleKind, id: string) => {
    const it = drawerSampleKinds[kind].items.find((x) => x.id === id);
    if (!it) return null;
    return (
      <RtnItemContent key={id} device="web" onRemove={() => setPicked(kind, picks[kind].filter((x) => x !== id))}>
        {kind === 'macros' ? (
          <RtnText device="web">{it.name}</RtnText>
        ) : kind === 'diagnoses' ? (
          <RtnDiagnosis
            device="web"
            name={it.name}
            code={it.label}
            active={activeProblems.includes(id)}
            onActiveChange={(on) => setActiveProblems((a) => (on ? [...a, id] : a.filter((x) => x !== id)))}
          />
        ) : (
          <RtnOrder device="web" name={it.name} />
        )}
      </RtnItemContent>
    );
  };
  /** Entries pulled from the previous note into a section of today's note, shown there with the previous-note icon (× un-pulls them) */
  const pulledEntries = (kind: DrawerSampleKind) =>
    sections
      .filter((s) => PREVIOUS_TO_TODAY[s.id] === kind)
      .flatMap((s) => s.entries.filter((e) => added.includes(e.id)))
      .map((e) => {
        const name = typeof e.text === 'string' ? e.text : '';
        return (
          <RtnItemContent key={e.id} device="web" onRemove={() => toggle(e.id)}>
            {kind === 'macros' ? (
              <RtnText device="web" previousNote>{name}</RtnText>
            ) : kind === 'diagnoses' ? (
              <RtnDiagnosis
                device="web"
                previousNote
                name={name}
                code={e.code ?? ''}
                active={activeProblems.includes(e.id)}
                onActiveChange={(on) => setActiveProblems((a) => (on ? [...a, e.id] : a.filter((x) => x !== e.id)))}
              />
            ) : (
              <RtnOrder device="web" previousNote name={name} />
            )}
          </RtnItemContent>
        );
      });
  const allIds = sections.flatMap((s) => s.entries.map((e) => e.id));
  // The big + (Check counter) opens Drawer › Previous Note: the previous note as a checklist, in sync with `added`.
  // A one-entry section is one row (the entry); Diagnoses, Orders and Billing are a section row with their entries.
  const [previousOpen, setPreviousOpen] = useState(false);
  const grouped = (s: PreviousNoteSection) => s.entries.length > 1 || s.entries.some((e) => e.code);
  const checklist: ChecklistRow[] = sections.flatMap((s) =>
    grouped(s)
      ? [
          { id: `section-${s.id}`, name: s.title, icon: s.icon as IconName },
          ...s.entries.map((e) => ({
            id: e.id,
            name: typeof e.text === 'string' ? e.text : s.title,
            label: e.code,
            labelTone: e.codeTone === 'accent' ? ('accent' as const) : ('neutral' as const),
          })),
        ]
      : [{ id: s.entries[0]?.id ?? s.id, name: s.title, icon: s.icon as IconName }],
  );
  const checklistAdded = [
    ...added,
    ...sections.filter((s) => grouped(s) && s.entries.every((e) => added.includes(e.id))).map((s) => `section-${s.id}`),
  ];
  const toggle = (id: string) => {
    setAdded((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
    onActivity?.();
  };
  // Sections with something added from the previous note are "pulled forward" into today's note
  const pulled = sections
    .filter((s) => s.entries.some((e) => added.includes(e.id)))
    // A section counts once, however many of its items were pulled forward
    .map((s) => ({ title: s.title, icon: s.icon as IconName }));
  const previous = tab === 'previous-note';

  // A new patient has no previous note
  const noPrevious = sections.length === 0;

  return (
    <div
      className={
        // No previous note: the plain note frame, with the empty state as on Chart Prep
        previous && !noPrevious
          ? 'is-pn-frame is-pn-frame--web is-pn-frame--default is-webapp__frame'
          : 'is-rtn-frame is-rtn-frame--web is-webapp__frame'
      }
    >
      {pinned &&
        createPortal(
          <PinnedTabs top={pinned.top} left={pinned.left} width={pinned.width}>
            {tabsBar}
          </PinnedTabs>,
          pinned.host,
        )}
      <div ref={tabsRef} className={previous && !noPrevious ? 'is-pn-frame__top' : 'is-rtn-frame__tabs'}>
        {tabsBar}
        {previous && !noPrevious && (
          <div className="is-pn-frame__header">
            <DateAndProvider
              device="web"
              date={samplePreviousNote.date}
              visitType={samplePreviousNote.visitType}
              // Counted from the previous visit to today
              timeSpan={previousNoteTimeSpan(new Date(samplePreviousNote.date))}
              provider={samplePreviousNote.provider}
            />
            <CheckCounter device="web" count={added.length} onClick={() => setPreviousOpen(true)} />
          </div>
        )}
      </div>
      {previous && !noPrevious && <hr className="is-pn-separator" />}
      {previous && noPrevious ? (
        <div className="is-rtn-frame__note is-webapp__chart-prep">
          <p className="is-pn-empty__title">{emptyPrevious.title}</p>
          <p className="is-pn-empty__body">{emptyPrevious.body}</p>
        </div>
      ) : previous ? (
        <div className="is-pn-frame__body">
          {sections.map((s) => <PreviousNoteSectionView key={s.id} device="web" section={s} added={added} onAdd={toggle} />)}
        </div>
      ) : tab === 'current-note' ? (
        <div className="is-rtn-frame__note">
          {pulled.length > 0 && <PreviousNoteSummary device="web" sections={pulled} />}
          <div className="is-rtn-frame__list">
            {TODAY_TOPICS.map((t) => (
              <RtnItem key={t} device="web" topic={t} loading={loading} onAdd={() => openDrawer(t)}>
                {pulledEntries(t)}
                {picks[t].map((id) => entry(t, id))}
              </RtnItem>
            ))}
          </div>
          <div className="is-rtn-frame__bottom">
            <span className="is-rtn-frame__autosaved">Autosaved <Icon name="check" size={12} /></span>
          </div>
        </div>
      ) : (
        <div className="is-rtn-frame__note is-webapp__chart-prep">
          <p className="is-pn-empty__title">Chart Prep</p>
          <p className="is-pn-empty__body">Nothing to prepare for this visit yet.</p>
        </div>
      )}
      {!noPrevious && (
        <PreviousNoteDrawerSample
          device="web"
          open={previousOpen}
          onClose={() => setPreviousOpen(false)}
          sections={checklist}
          added={checklistAdded}
          onAddedChange={(ids) => {
            setAdded(allIds.filter((id) => ids.includes(id)));
            onActivity?.();
          }}
        />
      )}
      <DrawerSample
        key={drawer}
        kind={drawer}
        device="web"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        added={picks[drawer]}
        onAddedChange={(ids) => setPicked(drawer, ids)}
      />
    </div>
  );
};

/**
 * "Say it, don't type it": on a new note, a Tooltip to the right of the patient's demographics (tip on its left,
 * pointing at them). Placed from the demographics' position in the Note section, and kept there as they change.
 */
const DemographicsTip = ({ onClose }: { onClose: () => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const note = ref.current?.parentElement;
    if (!note) return;
    // The demographics text itself (name + sex/DOB/age), so the tip follows it as the fields fill in
    const target = () => note.querySelector('.is-rtn-patient__info') ?? note.querySelector('.is-rtn-patient');
    const measure = () => {
      const patient = target();
      if (!patient) return;
      const n = note.getBoundingClientRect();
      const r = patient.getBoundingClientRect();
      setPos({ left: r.right - n.left + 14, top: r.top - n.top + r.height / 2 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(note);
    const patient = target();
    if (patient) ro.observe(patient);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="is-webapp__demo-tip" style={pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden' }}>
      <Tooltip tip="left" title="Say it, don't type it" onClose={onClose}>
        Just say the patient's demographics during your recording. We'll fill these fields in automatically.
      </Tooltip>
    </div>
  );
};

/** The RTN Header's Mic Settings, with an input level that moves like a voice while the card is open (sample data) */
const useMicSettings = () => {
  const [open, setOpen] = useState(false);
  const [level, setLevel] = useState(1 / 3);
  useEffect(() => {
    if (!open) return;
    let t = 0;
    const id = window.setInterval(() => {
      t += 1;
      setLevel(Math.max(0.04, 0.3 + 0.22 * Math.sin(t / 2.3) + 0.14 * Math.sin(t * 1.7) + (Math.random() - 0.5) * 0.12));
    }, 90);
    return () => window.clearInterval(id);
  }, [open]);
  return { open, onOpenChange: setOpen, level };
};

/** Statuses the Web App starts with that differ from the Schedule List sample: Sarah Johnson has just checked in */
const STATUS_OVERRIDES: Record<string, AppointmentStatusValue> = { '6': 'checked-in' };
const withStatus = (a: ScheduleSideBarAppointment): ScheduleSideBarAppointment =>
  STATUS_OVERRIDES[a.id] ? { ...a, status: STATUS_OVERRIDES[a.id] } : a;
const startAppointments = sampleSideBarAppointments.map(withStatus);
const startPending = samplePending.map(withStatus);

const isDone = (status?: AppointmentStatusValue) => status === 'sent-to-ehr' || status === 'copied-to-ehr';

/**
 * Made-up history for the appointments that start out Sent to EHR / Copied to EHR: when the note went out (the visit
 * date, 14–37 min after the appointment) and how long the recording was (4–12 min). Fixed per appointment.
 */
const pastNote = (a: ScheduleSideBarAppointment, visitDate: string) => {
  const seed = [...a.id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7);
  const at = new Date(`${visitDate} ${a.time}`);
  if (Number.isNaN(at.getTime())) at.setTime(Date.now());
  at.setMinutes(at.getMinutes() + 14 + (seed % 24));
  return { doneAt: at, duration: 240 + ((seed * 7) % 480) + (seed % 60) };
};

export interface WebAppProps {
  /** Start with the Schedule Side Bar collapsed (180px) */
  defaultCollapsed?: boolean;
  /** The appointment open on the right */
  defaultSelectedId?: string;
  /** The day the schedule opens on (default today); the RTN Header shows the schedule's day */
  visitDate?: string;
  /** Chart Prep · Previous Note · Current Note stay at the top of the note area once it's scrolled past them */
  stickyTabs?: boolean;
  /**
   * A recording is in progress on the mobile app (prototype): a slot opens in the schedule at 8:50 AM with
   * "Mobile recording in progress…", after 6 s it reads "Preparing your note…", then the appointment lands with a rim.
   */
  mobileRecording?: boolean;
}

/** The appointment the mobile recording turns into (prototype) */
const mobileAppointment: ScheduleSideBarAppointment = {
  ...sampleSideBarAppointments[0],
  id: 'mobile-recording',
  name: 'Avery Collins',
  time: '8:50 AM',
  status: 'note-in-progress',
  sex: 'Female',
  age: 36,
  dateOfBirth: '09/14/1988',
  photo: undefined,
  visitType: 'Visit',
  integrated: false,
};
/** Mobile recording prototype: how long each step shows, in ms */
const MOBILE_RECORDING_MS = 6000;
const MOBILE_SYNCING_MS = 3000;
type MobilePhase = 'off' | 'recording' | 'syncing' | 'arrived';

/** Pages / Web App: the iScribe web app with a visit open (Figma "Web App V2" › Note Section). */
export const WebApp = ({
  defaultCollapsed = false,
  defaultSelectedId = '6',
  visitDate: startDay,
  stickyTabs = false,
  mobileRecording = false,
}: WebAppProps) => {
  // Mobile recording in progress (prototype): recording 6 s → syncing → the appointment arrives
  const [mobilePhase, setMobilePhase] = useState<MobilePhase>('off');
  useEffect(() => {
    if (!mobileRecording) {
      setMobilePhase('off');
      return;
    }
    setMobilePhase('recording');
    const toSyncing = window.setTimeout(() => setMobilePhase('syncing'), MOBILE_RECORDING_MS);
    const toArrived = window.setTimeout(() => setMobilePhase('arrived'), MOBILE_RECORDING_MS + MOBILE_SYNCING_MS);
    return () => {
      window.clearTimeout(toSyncing);
      window.clearTimeout(toArrived);
    };
  }, [mobileRecording]);
  const mobileEntry = useMemo<ScheduleSideBarAppointment | null>(
    () =>
      mobilePhase === 'off'
        ? null
        : mobilePhase === 'arrived'
          ? { ...mobileAppointment, entering: true, arrived: true }
          : {
              ...mobileAppointment,
              entering: true,
              syncing: true,
              syncingLabel: mobilePhase === 'recording' ? 'Mobile recording in progress…' : 'Preparing your note…',
            },
    [mobilePhase],
  );
  // The day shown in the schedule on the left; the open visit is on that day, so the header shows it too
  const [scheduleDay, setScheduleDay] = useState(() => (startDay ? new Date(startDay) : new Date()));
  const visitDate = formatRTNDate(scheduleDay);
  const [selectedId, setSelectedId] = useState(defaultSelectedId);
  const [newNotes, setNewNotes] = useState<NewNote[]>([]);
  // Send to EHR / Mark as Complete: when each visit's note went out, and the status its appointment pill shows then
  // Appointments that start out Sent to EHR / Copied to EHR come with a finished note: generated, sent, recording
  // locked, with a made-up time it went out
  const past = useMemo<Record<string, { doneAt: Date; duration: number }>>(
    () =>
      Object.fromEntries(
        [...startAppointments, ...startPending].filter((a) => isDone(a.status)).map((a) => [a.id, pastNote(a, visitDate)]),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fixed from the day the page opens on
    [],
  );
  const [doneAt, setDoneAt] = useState<Record<string, Date>>(() => Object.fromEntries(Object.entries(past).map(([id, p]) => [id, p.doneAt])));
  const [doneStatus, setDoneStatus] = useState<Record<string, AppointmentStatusValue>>({});
  const appointments = useMemo(
    () =>
      [...startAppointments, ...(mobileEntry ? [mobileEntry] : []), ...newNotes.map(newNoteCard)].map((a) =>
        doneStatus[a.id] ? { ...a, status: doneStatus[a.id] } : a,
      ),
    [newNotes, doneStatus, mobileEntry],
  );
  const newNote = newNotes.find((n) => n.id === selectedId);
  const appointment = useMemo(
    () => [...appointments, ...startPending].find((a) => a.id === selectedId) ?? startAppointments[0],
    [appointments, selectedId],
  );
  const sections = samplePreviousNote.sections as PreviousNoteSection[];

  const updateNew = (id: string, change: Partial<NewNote>) => setNewNotes((list) => list.map((n) => (n.id === id ? { ...n, ...change } : n)));
  // New notes whose "Say it, don't type it" tip was closed or made obsolete by a recording
  const [tipDismissed, setTipDismissed] = useState<string[]>([]);
  const dismissTip = (id: string) => setTipDismissed((d) => (d.includes(id) ? d : [...d, id]));
  const start = (id: string) => setNewNotes((list) => list.map((n) => (n.id === id && !n.started ? { ...n, started: true } : n)));

  /** Leaving a new note that was never touched (no demographics, recording or items) erases it */
  const dropUntouched = (list: NewNote[], leaving: string) => list.filter((n) => n.id !== leaving || n.started);

  /** Open another note from the schedule */
  const select = (id: string) => {
    if (id === selectedId) return;
    setNewNotes((list) => dropUntouched(list, selectedId));
    setSelectedId(id);
  };

  // Stopping a visit's recording (paused, or played back) processes it the first time: ~3s of spinners on
  // Macros, Diagnoses and Orders, which then get 1 or 2 items each. Only then does the Web Note Bottom Bar slide up
  // with Generate Note; it slides away while recording again. Kept per visit.
  const visitId = newNote?.id ?? appointment.id;
  // The visit date per appointment, once changed in the header
  const [encounterDates, setEncounterDates] = useState<Record<string, string>>({});
  // Prototype: Anna Johnson has no previous note
  const noPreviousNote = !newNote && appointment.name === NO_PREVIOUS_NOTE_PATIENT;
  const micSettings = useMicSettings();
  const [stoppedVisit, setStoppedVisit] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string[]>([]);
  const [processed, setProcessed] = useState<string[]>([]);
  // Generate Note: the Generated Note (Transcript · Note) takes the note's place at once, with skeletons for 3s, then
  // the bar moves on to Mark as Complete. Per visit.
  const [generating, setGenerating] = useState<string[]>([]);
  const [generated, setGenerated] = useState<string[]>(() => Object.keys(past));
  const isGenerating = generating.includes(visitId);
  const isGenerated = generated.includes(visitId);
  const generateNote = (id: string) => {
    if (generating.includes(id) || generated.includes(id)) return;
    setGenerating((l) => [...l, id]);
    window.setTimeout(() => {
      setGenerating((l) => l.filter((x) => x !== id));
      setGenerated((l) => [...l, id]);
    }, 3000);
  };
  const showBottomBar = (stoppedVisit === visitId && processed.includes(visitId)) || isGenerating || isGenerated;
  // Integrated patients (EHR logo) get their note sent: no copy buttons, then Send to EHR. Not integrated (broken
  // link, and new notes): the note is copied over, then Mark as Complete.
  const integrated = !newNote && !!appointment.integrated && !!appointment.ehr;
  /** Send to EHR (integrated) or Mark as Complete (copied over): the pill shows Sent to EHR / Copied to EHR */
  const finish = (id: string, action: 'send-to-ehr' | 'mark-as-complete') => {
    if (doneAt[id]) return;
    setDoneAt((m) => ({ ...m, [id]: new Date() }));
    setDoneStatus((m) => ({ ...m, [id]: action === 'send-to-ehr' ? 'sent-to-ehr' : 'copied-to-ehr' }));
  };
  /** Delete Recording: back to Start Recording, with the note as before the recording */
  const deleteRecording = (id: string) => {
    setStoppedVisit((cur) => (cur === id ? null : cur));
    setProcessing((l) => l.filter((x) => x !== id));
    setProcessed((l) => l.filter((x) => x !== id));
    setGenerating((l) => l.filter((x) => x !== id));
    setGenerated((l) => l.filter((x) => x !== id));
  };

  /** Delete Note: the recording and everything in the note go; a new note is removed from the schedule altogether */
  const [noteResets, setNoteResets] = useState<Record<string, number>>({});
  const deleteNote = (id: string) => {
    deleteRecording(id);
    if (id.startsWith('new-')) {
      setNewNotes((list) => list.filter((n) => n.id !== id));
      setSelectedId(defaultSelectedId);
    } else setNoteResets((m) => ({ ...m, [id]: (m[id] ?? 0) + 1 }));
  };

  // Confirmations (Popup Message): Resume once a note was generated (a new note will replace it), Clear recording and
  // Delete note (from the trash's menu)
  const [ask, setAsk] = useState<{ kind: 'resume' | 'recording' | 'note'; id: string; go: () => void } | null>(null);
  const confirmResume = (id: string) => (generated.includes(id) ? (go: () => void) => setAsk({ kind: 'resume', id, go }) : undefined);
  const confirmDelete = (id: string) => (kind: 'recording' | 'note', go: () => void) => setAsk({ kind, id, go });
  const confirmAsk = () => {
    if (!ask) return;
    // Resume: record more, and the bar goes back to Generate Note (the next note replaces this one)
    if (ask.kind === 'resume') setGenerated((l) => l.filter((x) => x !== ask.id));
    ask.go();
    setAsk(null);
  };
  const askCopy = {
    resume: { title: 'Resume Recording?', message: 'Your current note will be replaced when you generate a new one.', action: 'Resume' },
    recording: { title: 'Clear recording?', message: 'This will permanently delete your current audio recording.', action: 'Clear' },
    note: { title: 'Delete note?', message: 'This will permanently delete your entire note.', action: 'Delete' },
  };
  useEffect(() => {
    if (!ask) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setAsk(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ask]);

  // Stopping a recording (recording → paused) brings the note back to Current Note, whatever tab it was on
  const lastRecordState = useRef<Record<string, string>>({});
  const [stopCount, setStopCount] = useState(0);
  const onRecordState = (id: string, state: string) => {
    if (lastRecordState.current[id] === 'recording' && state !== 'recording') setStopCount((n) => n + 1);
    lastRecordState.current[id] = state;
    const stopped = state === 'paused' || state === 'playing';
    setStoppedVisit((cur) => (stopped ? id : cur === id ? null : cur));
    if (!stopped || processing.includes(id) || processed.includes(id)) return;
    setProcessing((l) => [...l, id]);
    window.setTimeout(() => {
      setProcessing((l) => l.filter((x) => x !== id));
      setProcessed((l) => [...l, id]);
    }, 3000);
  };

  /** "New Note": an empty note at the current time, opened at once */
  const createNote = () => {
    const created = new Date();
    const note: NewNote = { id: `new-${created.getTime()}`, created, time: clockTime(created), started: false };
    setNewNotes((list) => [...dropUntouched(list, selectedId), note]);
    setSelectedId(note.id);
  };

  // Bring the newly selected card into view in the side bar
  useEffect(() => {
    if (!selectedId.startsWith('new-')) return;
    const frame = requestAnimationFrame(() =>
      document.querySelector('.is-webapp .is-ssb .is-sli--selected')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
    );
    return () => cancelAnimationFrame(frame);
  }, [selectedId]);

  // Changing the day loads the schedule: skeleton items for 2s
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const scheduleTimer = useRef<number | undefined>(undefined);
  const changeDay = (day: Date) => {
    setScheduleDay(day);
    // A date changed in the header belongs to the day it was changed on
    setEncounterDates({});
    window.clearTimeout(scheduleTimer.current);
    setScheduleLoading(true);
    scheduleTimer.current = window.setTimeout(() => setScheduleLoading(false), 2000);
  };
  useEffect(() => () => window.clearTimeout(scheduleTimer.current), []);

  // The nav bar's connectivity button opens the Connectivity Dialog (a simulated check; Reprocess runs it again)
  const connectivity = useSampleConnectivityCheck();

  return (
    <div className={`is-webapp${stickyTabs ? ' is-webapp--sticky-tabs' : ''}`}>
      <WebNavBar
        items={webAppNavItems}
        defaultValue="visits"
        chromeExtension
        practices={practices}
        defaultPractice={practices[0].value}
        onSearch={() => {}}
        connectivity={<ConnectivityDialog groups={connectivity.groups} checking={connectivity.checking} onReprocess={connectivity.reprocess} />}
        connectivityAlert={connectivity.alert}
      />
      <div className="is-webapp__main">
        <ScheduleSideBar
          platform="web"
          defaultCollapsed={defaultCollapsed}
          appointments={appointments}
          pending={startPending}
          selectedId={selectedId}
          onSelect={select}
          onNewNote={createNote}
          providers={sampleProviders}
          departments={sampleDepartments}
          loading={scheduleLoading}
          date={scheduleDay}
          onDateChange={changeDay}
        />
        <section className="is-webapp__note" aria-label="Visit note">
          {newNote ? (
            <RTNHeader
              key={newNote.id}
              labels={['Visit']}
              date={formatRTNDate(newNote.created)}
              time={newNote.time}
              checkedIn=""
              patient={newNote.patient ?? null}
              onPatientChange={(patient) => updateNew(newNote.id, { patient, started: true })}
              recordLocked={!!doneAt[newNote.id]}
              recordState={doneAt[newNote.id] ? 'paused' : undefined}
              confirmResume={confirmResume(newNote.id)}
              confirmDelete={confirmDelete(newNote.id)}
              onDeleteNote={() => deleteNote(newNote.id)}
              micSettings={micSettings}
              onDeleteRecording={() => deleteRecording(newNote.id)}
              onRecordStateChange={(state) => {
                onRecordState(newNote.id, state);
                if (state === 'idle') return;
                start(newNote.id);
                dismissTip(newNote.id);
              }}
            />
          ) : (
            <RTNHeader
              key={appointment.id}
              labels={[appointment.visitType ?? 'Visit', 'Room 12']}
              date={encounterDates[appointment.id] ?? visitDate}
              onDateChange={(d) => setEncounterDates((m) => ({ ...m, [appointment.id]: d }))}
              time={appointment.time}
              patient={toPatient(appointment)}
              recordLocked={!!doneAt[appointment.id]}
              confirmResume={confirmResume(appointment.id)}
              confirmDelete={confirmDelete(appointment.id)}
              onDeleteNote={() => deleteNote(appointment.id)}
              micSettings={micSettings}
              onDeleteRecording={() => deleteRecording(appointment.id)}
              // A finished visit (from the start, or sent / marked complete here) opens on its recording, ready to play back
              recordState={past[appointment.id] || doneAt[appointment.id] ? 'paused' : undefined}
              duration={past[appointment.id]?.duration}
              position={past[appointment.id] ? 0 : undefined}
              onRecordStateChange={(state) => onRecordState(appointment.id, state)}
            />
          )}
          {newNote && !tipDismissed.includes(newNote.id) && <DemographicsTip key={newNote.id} onClose={() => dismissTip(newNote.id)} />}
          <div className={`is-webapp__board${showBottomBar ? ' is-webapp__board--with-bar' : ''}`}>
            {/* Kept mounted (hidden) while the note is generated, so nothing picked is lost */}
            <div className="is-webapp__visit-note" hidden={isGenerating || isGenerated}>
              <VisitNote
                stickyTabs={stickyTabs}
                key={`${visitId}-${noteResets[visitId] ?? 0}`}
                sections={newNote || noPreviousNote ? [] : sections}
                onActivity={newNote ? () => start(newNote.id) : undefined}
                loading={processing.includes(visitId)}
                filled={processed.includes(visitId)}
                showCurrent={stopCount}
              />
            </div>
            {/* Generate Note swaps the tabs at once to Transcript · Note, with skeletons while they are generated */}
            {(isGenerating || isGenerated) && (
              <GeneratedNoteFrame
                key={visitId}
                loading={isGenerating}
                copyable={!integrated}
                sections={sampleGeneratedNote}
                transcript={sampleTranscript}
                className="is-webapp__frame"
              />
            )}
          </div>
          <WebNoteBottomBar
            action={isGenerated ? (integrated ? 'send-to-ehr' : 'mark-as-complete') : 'generate-note'}
            disabled={isGenerating}
            doneAt={isGenerated ? doneAt[visitId] : undefined}
            onAction={(action) => (action === 'generate-note' ? generateNote(visitId) : finish(visitId, action))}
            className={`is-webapp__bottom-bar${showBottomBar ? ' is-webapp__bottom-bar--shown' : ''}`}
          />
        </section>
      </div>
      {ask && (
        <div className="is-webapp__popup" onClick={(e) => e.target === e.currentTarget && setAsk(null)}>
          <PopupMessage
            device="web"
            icon={false}
            title={askCopy[ask.kind].title}
            message={askCopy[ask.kind].message}
            secondaryButton={askCopy[ask.kind].action}
            secondaryVariant={ask.kind === 'resume' ? 'outline' : 'destructive-outline'}
            mainButton="Cancel"
            onSecondary={confirmAsk}
            onMain={() => setAsk(null)}
          />
        </div>
      )}
    </div>
  );
};
