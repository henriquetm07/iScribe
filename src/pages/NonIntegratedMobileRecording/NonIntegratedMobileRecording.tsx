import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import { flushSync } from 'react-dom';
import { Icon } from '../../icons/Icon';
import { Button } from '../../components/Button/Button';
import { CalendarMonthView } from '../../components/Calendar/CalendarMonthView';
import { NavigationBar } from '../../components/NavigationBar/NavigationBar';
import { Tabs } from '../../components/Tabs/Tabs';
import { Tooltip } from '../../components/Tooltip/Tooltip';
import { RecordFocusMode } from '../../components/Record/RecordFocusMode';
import { MiniRecordWidget } from '../../components/Record/MiniRecordWidget';
import { useRecorder, type RecordDevice } from '../../components/Record/RecordParts';
import { RtnDiagnosis, RtnItem, RtnItemContent, RtnMainFrame, RtnOrder, RtnText } from '../../components/RTNItems/RTNItems';
import { DrawerSample, drawerSampleKinds, type DrawerSampleKind } from '../../components/Drawer/DrawerSample';
import { PatientInfoDrawer, ageFromDob, hasDemographics, patientName, type PatientInfo } from '../../components/Drawer/PatientInfoDrawer';
import { BottomTab } from '../../components/BottomTab/BottomTab';
import { ModalBackground } from '../../components/ModalBackground/ModalBackground';
import { PopupMessage } from '../../components/PopupMessage/PopupMessage';
import { Toast } from '../../components/Toast/Toast';
import { GeneratedNoteFrame } from '../../components/RTNItems/GeneratedNote';
import { sampleGeneratedNote, sampleTranscript } from '../../components/RTNItems/sampleGeneratedNote';
import { formatRTNDate, formatRTNTime } from '../../components/RTNHeader/RTNHeader';
import { ScheduleSideBar, type ScheduleSideBarAppointment } from '../../components/ScheduleSideBar/ScheduleSideBar';
import type { AppointmentStatusValue } from '../../components/AppointmentStatus/AppointmentStatus';
import { NON_INTEGRATED_DEPARTMENTS, NON_INTEGRATED_PROVIDERS } from './nonIntegratedFilters';
import { SAMPLE_DAYS, scheduleForDay } from './scheduleSamples';
import { LoginFlow } from './LoginFlow';
import '../../components/RTNItems/RTNItems.css';
import '../../components/RTNItems/PreviousNote.css';
import '../../components/RTNItems/GeneratedNote.css';
import './NonIntegratedMobileRecording.css';

/*
 * Pages / Non-integrated Mobile Recording — Figma Record Screen V3, "Non-Integrated Mobile Recording" (14:68010).
 * The iOS app recording a visit that isn't linked to an EHR appointment, built only from library components:
 * Navigation Bar · Patient button (Button) · Record Feature (Focus Mode) · RTN Main Frame (Today) with Drawers ·
 * Mini Record Widget · Bottom Tab (Slide to Send) · Modal BG + Popup Message · RTN Main Frame (Note in Review).
 */

export type MobileDevice = RecordDevice;

/** Where the note sheet sits: under the recorder (Default), pulled down to an Add button, or pulled up over the recorder */
type Sheet = 'collapsed' | 'default' | 'expanded';
const ORDER: Sheet[] = ['collapsed', 'default', 'expanded'];

/** Recordings shorter than this can't be sent (Figma "Stopping when audio < 5s") */
const MIN_SECONDS = 5;
/** As in the web app: a stopped recording is processed for 3s (spinners on +) */
const PROCESS_MS = 3000;
/** How long the Patient button "listens" for the patient's demographics after a stop, before filling them in */
const CAPTURE_MS = 2200;
/** The demographics the recording "captures" (a sample) */
/** How long the date and time editor takes to slide back up */
const EDIT_CLOSE_MS = 260;
const CAPTURED_PATIENT: PatientInfo = { firstName: 'John', lastName: 'Doe', dob: '04/12/1968', sex: 'male' };
/** How long the note takes to generate (its skeleton shows meanwhile, with the Bottom Tab out of the way) */
const GENERATE_MS = 3000;

/** Topics on the note, as in Figma. Their + opens the matching Drawer. */
const TOPICS: DrawerSampleKind[] = ['macros', 'diagnoses', 'orders'];
type Picks = Record<DrawerSampleKind, string[]>;
const NO_PICKS: Picks = { macros: [], diagnoses: [], orders: [] };
/** 1 or 2 sample items of a kind that aren't in the note yet, picked at random (as in the web app) */
const randomPicks = (kind: DrawerSampleKind, have: string[]) => {
  const free = drawerSampleKinds[kind].items.map((x) => x.id).filter((id) => !have.includes(id));
  const n = Math.min(free.length, 1 + Math.floor(Math.random() * 2));
  return [...free].sort(() => Math.random() - 0.5).slice(0, n);
};

/** Figma sizes per device */
const dims = {
  // morphStart: how far the note is pulled down before it starts turning into the Add button; morphRange: how much
  // further it takes to become the button
  iphone: { focus: 312, add: 110, tab: 100, alertTab: 60, addSize: 'big', patient: 'small', morphStart: 60, morphRange: 170 },
  ipad: { focus: 630, add: 180, tab: 160, alertTab: 80, addSize: 'xxl', patient: 'big', morphStart: 80, morphRange: 240 },
} as const;

const popups = {
  short: { title: 'Keep recording a bit longer', message: 'Recordings need at least 5 seconds of audio before they can be sent.' },
  busy: { title: 'Recording in progress', message: 'Please stop the recording before you move on. Your progress will be saved.' },
  // As in the web app: recording more once a note was generated
  resume: { title: 'Resume Recording?', message: 'Your current note will be replaced when you generate a new one.' },
};

const emptyTab = {
  'chart-prep': { title: 'Chart Prep', body: 'Nothing to prepare for this visit yet.' },
  'previous-note': { title: 'No Previous Note', body: "We didn't find an earlier note for this patient with you at this clinic." },
} as const;

/** Today's date and time for the Navigation Bar, refreshed every 30 seconds */
const useNow = () => {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
};

export interface NonIntegratedMobileRecordingProps {
  device?: MobileDevice;
  /** Fill the real screen instead of the Figma-sized frame (the Home Screen web app at /app/) */
  fullscreen?: boolean;
  /** The screen it opens on: the recorder (default) or the Schedule (the web app opens on the Schedule) */
  initialScreen?: 'record' | 'schedule';
}

/** The side menu's items, as in Figma; heavy: the darker line under it (Schedule, My Account) */
const MENU: { label: string; heavy?: boolean }[] = [
  { label: 'Schedule', heavy: true },
  { label: 'Macros' },
  { label: 'AI Preferences' },
  { label: 'My Account', heavy: true },
  { label: 'Log Out' },
  { label: 'Support' },
];

/** The Schedule screen's appointments, as in Figma: two visits copied to the EHR */
/** "Mary Johnson" → first / last; "Female" → female */
const patientFromAppointment = (a: ScheduleSideBarAppointment): PatientInfo => {
  const [first, ...rest] = a.name.split(' ');
  const sex = (a.sex ?? '').toLowerCase();
  return { firstName: first ?? '', lastName: rest.join(' '), dob: a.dateOfBirth ?? '', sex: sex === 'male' || sex === 'female' ? sex : sex ? 'other' : '' };
};
/** A saved note's recording length, in seconds (the same for the same note: 3 to 9 minutes) */
const sampleDuration = (id: string) => 180 + ([...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) % 360);

export const NonIntegratedMobileRecording = ({
  device = 'iphone',
  fullscreen = false,
  initialScreen = 'record',
}: NonIntegratedMobileRecordingProps) => {
  const d = dims[device];
  const now = useNow();

  /* ---- One recording, shared by Focus Mode and the Mini Record Widget ---- */
  const rec = useRecorder();
  const [popup, setPopup] = useState<keyof typeof popups | null>(null);

  /* ---- After a stop: processing (spinners on +), then the note fills in; then Generate Note → Note in Review ---- */
  const [processing, setProcessing] = useState(false);
  const [processed, setProcessed] = useState(false);
  const [review, setReview] = useState<'off' | 'generating' | 'ready'>('off');
  // The bar switches to Mark as Complete only once the note has finished generating
  const [completeBar, setCompleteBar] = useState(false);
  const [completeSent, setCompleteSent] = useState(false);
  // The Bottom Tab slides away while the note generates (the skeleton is the only loader), then back up as Mark as Complete
  const [barAway, setBarAway] = useState(false);
  // A fresh Generate Note slider each time a note is replaced
  const [take, setTake] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const recorder = {
    ...rec,
    stop: () => {
      rec.stop();
      // Under 5 seconds: kept, but more is needed before it can be sent
      if (rec.duration < MIN_SECONDS) {
        setPopup('short');
        return;
      }
      // Stopping brings the note back to Current Note, and the recording is processed once (as in the web app)
      setTab('current-note');
      if (processing || processed) return;
      setProcessing(true);
      // The recording is "heard" for the patient's demographics: the Patient button shimmers, then shows the patient
      if (!hasDemographics(patient)) {
        setCapturing(true);
        later(() => {
          setCapturing(false);
          setPatient((p) => (hasDemographics(p) ? p : CAPTURED_PATIENT));
        }, CAPTURE_MS);
      }
      later(() => {
        setProcessing(false);
        setProcessed(true);
        setPicks((p) => ({
          macros: [...p.macros, ...randomPicks('macros', p.macros)],
          diagnoses: [...p.diagnoses, ...randomPicks('diagnoses', p.diagnoses)],
          orders: [...p.orders, ...randomPicks('orders', p.orders)],
        }));
      }, PROCESS_MS);
    },
    // Recording more once a note was generated asks first: the next note replaces this one
    resume: () => {
      if (review !== 'off') setPopup('resume');
      else rec.resume();
    },
  };
  const confirmResume = () => {
    setPopup(null);
    setReview('off');
    setCompleteBar(false);
    setBarAway(false);
    setTake((t) => t + 1);
    setSheet('default');
    rec.resume();
  };
  const recording = rec.state === 'recording';
  const stopped = rec.state === 'paused' || rec.state === 'playing';
  const canSend = stopped && rec.duration >= MIN_SECONDS && (processed || review !== 'off');

  /* ---- The note sheet ---- */
  const [sheet, setSheet] = useState<Sheet>('default');
  const [drag, setDrag] = useState(0);
  const dragRef = useRef<{ y: number; dy: number } | null>(null);
  const move = (step: -1 | 1) => setSheet((s) => ORDER[Math.max(0, Math.min(ORDER.length - 1, ORDER.indexOf(s) + step))]);

  /*
   * Pulling the note down (from its default position) turns it into the Add button: it follows the finger, then past
   * morphStart it rounds and shrinks onto the button; once it is the button it lands with an iOS-style bounce. Let go
   * early and it springs back (or finishes the change if it is more than a third of the way). Tapping the button grows
   * it back into the note.
   */
  const [morphing, setMorphing] = useState(false);
  const [bounce, setBounce] = useState(0);
  const addRef = useRef<HTMLDivElement>(null);
  const tweenRef = useRef(0);
  const morphFull = d.morphStart + d.morphRange;
  const progress = (dy: number) => Math.min(1, Math.max(0, (dy - d.morphStart) / d.morphRange));
  const tween = (from: number, to: number, ms: number, done?: () => void) => {
    cancelAnimationFrame(tweenRef.current);
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      setDrag(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) tweenRef.current = requestAnimationFrame(step);
      else done?.();
    };
    tweenRef.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(tweenRef.current), []);
  const becomeButton = () => {
    cancelAnimationFrame(tweenRef.current);
    dragRef.current = null;
    setMorphing(false);
    setDrag(0);
    setSheet('collapsed');
    setBounce((b) => b + 1);
  };
  const morphToButton = (from: number) => {
    setMorphing(true);
    tween(from, morphFull, 120 + 200 * (1 - progress(from)), becomeButton);
  };
  const morphBack = (from: number) => {
    setMorphing(true);
    tween(from, 0, 280, () => {
      setMorphing(false);
      setDrag(0);
    });
  };
  const openFromButton = (to: Sheet) => {
    setSheet(to);
    setMorphing(true);
    setDrag(morphFull);
    tween(morphFull, 0, 420, () => {
      setMorphing(false);
      setDrag(0);
    });
  };

  // Drag the sheet's top edge (or pull the note down from its top): it follows the finger, then settles one step up or
  // down (40px is enough) — from the default position, down turns it into the Add button
  const dragStart = (y: number) => {
    cancelAnimationFrame(tweenRef.current);
    setMorphing(false);
    dragRef.current = { y: y - drag, dy: drag };
  };
  const dragMove = (y: number) => {
    if (!dragRef.current) return;
    const dy = y - dragRef.current.y;
    dragRef.current.dy = dy;
    if (sheet === 'default' && progress(dy) >= 1) becomeButton();
    else setDrag(dy);
  };
  const dragEnd = (y: number) => {
    if (!dragRef.current) return;
    const dy = y - dragRef.current.y;
    dragRef.current = null;
    if (sheet === 'default' && dy > 0) {
      if (progress(dy) > 0.33) morphToButton(dy);
      else morphBack(dy);
      return;
    }
    if (dy < -40) move(1);
    else if (dy > 40) move(-1);
    setDrag(0);
  };
  const onGripDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragStart(e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onGripMove = (e: ReactPointerEvent<HTMLDivElement>) => dragMove(e.clientY);
  const onGripUp = (e: ReactPointerEvent<HTMLDivElement>) => dragEnd(e.clientY);
  const dragFns = useRef({ dragStart, dragMove, dragEnd });
  dragFns.current = { dragStart, dragMove, dragEnd };
  // Scrolling the note up past its top pulls the sheet up; scrolling down from its top lets it back down
  const listRef = useRef<HTMLDivElement>(null);
  const wheelLock = useRef(0);
  const onWheel = (e: ReactWheelEvent) => {
    const t = performance.now();
    if (t < wheelLock.current) return;
    if (morphing || drag) return;
    if (sheet === 'default' && e.deltaY > 8) {
      setSheet('expanded');
      wheelLock.current = t + 500;
    } else if (sheet === 'default' && e.deltaY < -8 && (listRef.current?.scrollTop ?? 0) <= 0) {
      // Scrolling down past the note's top: it turns into the Add button
      morphToButton(0);
      wheelLock.current = t + 700;
    } else if (sheet === 'expanded' && e.deltaY < -8 && (listRef.current?.scrollTop ?? 0) <= 0) {
      setSheet('default');
      wheelLock.current = t + 500;
    }
  };

  /* ---- Note content (Current Note), Drawers ---- */
  const [tab, setTab] = useState('current-note');
  const [picks, setPicks] = useState<Picks>(NO_PICKS);
  const [activeProblems, setActiveProblems] = useState<string[]>([]);
  const [drawer, setDrawer] = useState<DrawerSampleKind>('macros');
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Patient: the button opens the Patient Info drawer; closing it keeps what was typed, and the button shows the name.
  // Generate Note with no demographics opens it with the warning instead (as in the Flex Users prototype).
  const [patient, setPatient] = useState<PatientInfo | null>(null);
  const [patientOpen, setPatientOpen] = useState(false);
  const [patientWarning, setPatientWarning] = useState(false);
  const [capturing, setCapturing] = useState(false);
  /*
   * Saved notes: Generate Note adds the note to today's Schedule (Note in Review); Mark as Complete makes it Copied to
   * EHR. Tapping a note on the Schedule opens the Record screen in that note's state. `statusOf` keeps the status of
   * every note changed here (saved ones and the samples).
   */
  const [savedNotes, setSavedNotes] = useState<ScheduleSideBarAppointment[]>([]);
  const [statusOf, setStatusOf] = useState<Record<string, AppointmentStatusValue>>({});
  const noteId = useRef<string | null>(null);
  // Opened from the Schedule: its bar shows as it was, without rising or replaying the slider
  const [reopened, setReopened] = useState(false);
  // A note opened already Copied to EHR: the Bottom Tab is the Alert "Marked as complete" (check), no slider
  const [doneOnOpen, setDoneOnOpen] = useState(false);
  const patientRef = useRef(patient);
  patientRef.current = patient;
  const durationRef = useRef(0);
  durationRef.current = rec.duration;
  // Slide a note left on the Schedule and tap Delete: it leaves the Schedule (and Pending)
  const [deleted, setDeleted] = useState<string[]>([]);
  const deleteNote = (id: string) => setDeleted((d) => [...d, id]);
  // The trash asks first (Popup Message: Cancel / Delete); the answer resolves the Schedule List's confirmDelete
  const [confirming, setConfirming] = useState<{ name: string; answer: (yes: boolean) => void } | null>(null);
  const confirmDelete = (id: string) =>
    new Promise<boolean>((resolve) => {
      const a = findNote(id);
      setConfirming({
        name: a?.name ?? 'this appointment',
        answer: (yes) => {
          setConfirming(null);
          resolve(yes);
        },
      });
    });
  // Notes given another time on the record screen (its time at the top): id → "9:20 AM"
  const [timeOf, setTimeOf] = useState<Record<string, string>>({});
  const withStatus = (list: ScheduleSideBarAppointment[]) =>
    list
      .filter((a) => !deleted.includes(a.id))
      .map((a) => (statusOf[a.id] ? { ...a, status: statusOf[a.id] } : a))
      .map((a) => (timeOf[a.id] ? { ...a, time: timeOf[a.id] } : a));
  // Notes given another day on the record screen (its date at the top): id → that day
  const [movedTo, setMovedTo] = useState<Record<string, number>>({});
  // Every note, samples (today and the 4 days before) and saved ones
  const everyNote = () => [...Array.from({ length: SAMPLE_DAYS }, (_, n) => scheduleForDay(n)).flat(), ...savedNotes];
  // The day a note belongs to: the one it was given, else when it was made (saved) or its sample day
  const noteDay = (a: ScheduleSideBarAppointment) => {
    if (movedTo[a.id]) return new Date(movedTo[a.id]);
    const made = (a as { createdAt?: number }).createdAt;
    if (made) return new Date(made);
    const d = new Date();
    d.setDate(d.getDate() - Number(/^d(\d+)-/.exec(a.id)?.[1] ?? 0));
    return d;
  };
  // A day's notes, `k` days before today (negative: after today)
  const notesForDay = (k: number) => withStatus(everyNote().filter((a) => daysAgo(noteDay(a)) === k));
  const todayNotes = () => notesForDay(0);
  const allNotes = () => withStatus(everyNote());
  const findNote = (id: string) => allNotes().find((x) => x.id === id);
  // A note opened from the Schedule shows its own date and time at the top; a new note shows the current ones (its
  // date can be changed there, from the calendar: the note moves to that day)
  const [noteWhen, setNoteWhen] = useState<{ date: Date; time?: string } | null>(null);
  /*
   * The date and the time at the top: either one opens the same editor (Record Screen V3 1332:15165) — Calendar /
   * Month view, the time typed on the number keyboard into an hh:mm mask with AM / PM, and Cancel · Update date and
   * time, shown only once something changed. Tapping the time focuses its field (the keyboard); the date, the calendar.
   * The note moves to that day and time on the Schedule.
   */
  const [editOpen, setEditOpen] = useState(false);
  // New Note from a day other than today: a Tooltip under the date and time says they're now, and tap to edit
  const [editTip, setEditTip] = useState(false);
  const [pickDate, setPickDate] = useState<Date | null>(null);
  const [timeDigits, setTimeDigits] = useState('');
  const [timeAmPm, setTimeAmPm] = useState<'AM' | 'PM'>('AM');
  // The time when the editor opened (to tell whether anything changed)
  const [timeStart, setTimeStart] = useState('');
  const timeInput = useRef<HTMLInputElement>(null);
  // Closing slides the editor back up (the reverse of how it came down), then it goes
  const [editClosing, setEditClosing] = useState(false);
  const closeEdit = () => {
    setEditClosing(true);
    later(() => {
      setEditOpen(false);
      setEditClosing(false);
    }, EDIT_CLOSE_MS);
  };
  const openEdit = (focusTime: boolean) => {
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec((noteWhen?.time ?? formatRTNTime(now)).trim());
    // The keyboard opens only if the field is focused in the tap itself: render it now, then focus it
    flushSync(() => {
      setEditTip(false);
      setPickDate(null);
      setTimeDigits(m ? `${m[1].padStart(2, '0')}${m[2]}` : '');
      setTimeAmPm(m && m[3].toUpperCase() === 'PM' ? 'PM' : 'AM');
      setTimeStart(m ? `${m[1].padStart(2, '0')}${m[2]}${m[3].toUpperCase()}` : '');
      setEditClosing(false);
      setEditOpen(true);
    });
    if (focusTime) timeInput.current?.focus();
  };
  // Typed into the mask hh:mm, left to right: "0920" → 09:20 (shown 9:20 AM); hours 01–12, minutes 00–59
  const typedTime = (() => {
    if (timeDigits.length < 4) return null;
    const h = Number(timeDigits.slice(0, 2));
    const min = Number(timeDigits.slice(2));
    return h >= 1 && h <= 12 && min <= 59 ? `${h}:${timeDigits.slice(2)}` : null;
  })();
  const shownTime = timeDigits.length > 2 ? `${timeDigits.slice(0, 2)}:${timeDigits.slice(2)}` : timeDigits;
  const shownDate = noteWhen?.date ?? now;
  const dateChanged = !!pickDate && pickDate.toDateString() !== shownDate.toDateString();
  const timeChanged = `${timeDigits}${timeAmPm}` !== timeStart;
  const updateWhen = () => {
    if (timeChanged && !typedTime) return;
    const id = noteId.current;
    const day = dateChanged && pickDate ? new Date(pickDate.getFullYear(), pickDate.getMonth(), pickDate.getDate(), 12).getTime() : null;
    const time = timeChanged && typedTime ? `${typedTime} ${timeAmPm}` : null;
    setNoteWhen((w) => ({ date: day ? new Date(day) : (w?.date ?? new Date()), time: time ?? w?.time }));
    if (id && day) setMovedTo((m) => ({ ...m, [id]: day }));
    if (id && time) setTimeOf((m) => ({ ...m, [id]: time }));
    closeEdit();
  };
  /**
   * Pending: every note not yet copied to the EHR, today's and the days before, under its day ("December, 18"),
   * most recent day first (Figma Schedule List, List=Pending)
   */
  const pendingByDay = () => {
    const days = [...new Set(allNotes().map((a) => daysAgo(noteDay(a))))].sort((x, y) => x - y);
    return days
      .map((n) => {
        const day = new Date();
        day.setDate(day.getDate() - n);
        const group = `${day.toLocaleDateString('en-US', { month: 'long' })}, ${day.getDate()}`;
        return notesForDay(n)
          .filter((a) => a.status !== 'copied-to-ehr')
          .map((a) => ({ ...a, group }));
      })
      .flat();
  };
  const setNoteStatus = (id: string, status: AppointmentStatusValue) => setStatusOf((m) => ({ ...m, [id]: status }));
  // A saved note's patient fields; "New Patient" until the patient is captured or typed in
  const noteEntry = (p: PatientInfo | null) => {
    const age = p?.dob ? ageFromDob(p.dob) : null;
    return {
      name: patientName(p) || 'New Patient',
      sex: p?.sex ? p.sex[0].toUpperCase() + p.sex.slice(1) : undefined,
      dateOfBirth: p?.dob || undefined,
      age: age ?? undefined,
      patient: p,
    };
  };
  const isSaved = (id: string | null): id is string => !!id && id.startsWith('note-');
  // A new note goes on today's Schedule as soon as its recording starts (Note in Progress)
  useEffect(() => {
    if (rec.state !== 'recording' || noteId.current) return;
    const id = `note-${Date.now()}`;
    noteId.current = id;
    setSavedNotes((list) => [
      ...list,
      {
        id,
        // Now, or the time typed at the top before recording
        time: noteWhen?.time ?? formatRTNTime(new Date()),
        // Today, or the day picked at the top before recording
        createdAt: noteWhen ? new Date(noteWhen.date).setHours(new Date().getHours(), new Date().getMinutes()) : Date.now(),
        status: 'note-in-progress',
        integrated: false,
        appointmentType: 'Office Visit',
        duration: 0,
        ...noteEntry(patientRef.current),
      } as ScheduleSideBarAppointment,
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec.state]);
  // …and keeps its patient up to date (captured from the recording, or edited in the Patient drawer)
  useEffect(() => {
    const id = noteId.current;
    if (!isSaved(id)) return;
    setSavedNotes((list) => list.map((a) => (a.id === id ? { ...a, ...noteEntry(patient) } : a)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patient]);
  const [nudge, setNudge] = useState(0);
  const openPatient = (warn = false) => {
    setPatientWarning(warn);
    setPatientOpen(true);
  };
  const setPicked = (kind: DrawerSampleKind, ids: string[]) => setPicks((p) => ({ ...p, [kind]: ids }));
  const entry = (kind: DrawerSampleKind, id: string) => {
    const it = drawerSampleKinds[kind].items.find((x) => x.id === id);
    if (!it) return null;
    return (
      <RtnItemContent key={id} device={device} onRemove={() => setPicked(kind, picks[kind].filter((x) => x !== id))}>
        {kind === 'macros' ? (
          <RtnText device={device}>{it.name}</RtnText>
        ) : kind === 'diagnoses' ? (
          <RtnDiagnosis
            device={device}
            name={it.name}
            code={it.label}
            active={activeProblems.includes(id)}
            onActiveChange={(on) => setActiveProblems((a) => (on ? [...a, id] : a.filter((x) => x !== id)))}
          />
        ) : (
          <RtnOrder device={device} name={it.name} />
        )}
      </RtnItemContent>
    );
  };

  /* ---- Navigation Bar: the menu can't be left while recording ---- */
  const onMenu = () => {
    if (recording) setPopup('busy');
  };
  // Close (✕): back to the Schedule (not while recording); New Note there starts a fresh recording
  const [screen, setScreen] = useState<'record' | 'schedule'>(initialScreen);
  // The side menu (Record Screen V3 "Menu"): the Schedule slides 256px right to show it underneath
  const [menuOpen, setMenuOpen] = useState(false);
  // The Login Flow (Figma Log In Screen), opened from the menu's "Login Flow"; the app still opens on its Schedule
  const [loginOpen, setLoginOpen] = useState(false);
  /*
   * Light / Dark: always opens in light mode. The menu's last item, "Switch Mode", switches
   * between light and dark. The page carries data-theme, and so does the document while the
   * page is open (popups and the status bar follow it); the document's own mode comes back when the page goes.
   */
  const [mode, setMode] = useState<'light' | 'dark'>('light');
  useEffect(() => {
    const root = document.documentElement;
    const before = root.getAttribute('data-theme');
    root.setAttribute('data-theme', mode);
    return () => {
      if (before) root.setAttribute('data-theme', before);
      else root.removeAttribute('data-theme');
    };
  }, [mode]);
  // Pull to refresh on the Schedule: the spinner shows for a moment (a sample refresh)
  const [refreshing, setRefreshing] = useState(false);
  // The Schedule's day: days after today have no appointments yet (the empty state)
  const [scheduleDay, setScheduleDay] = useState<Date | null>(null);
  // Whole days from the Schedule's day back to today: 0 today, 1 yesterday…, negative after today
  const daysAgo = (d: Date | null) => {
    if (!d) return 0;
    const today = new Date();
    const day = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - day) / 86400000);
  };
  const futureDay = (d: Date | null) => daysAgo(d) < 0;
  // A day's appointments: its samples and the notes made or moved there (none yet after today, unless moved there)
  const dayAppointments = (d: Date | null) => notesForDay(daysAgo(d));
  const refreshSchedule = () => {
    setRefreshing(true);
    later(() => setRefreshing(false), 1200);
  };
  const onClose = () => {
    if (recording) {
      setPopup('busy');
      return;
    }
    reset();
    setScreen('schedule');
  };

  /* ---- Generate Note → Note in Review (generated in 3s); Mark as Complete → a fresh recording ---- */
  const [round, setRound] = useState(0);
  const reset = () => {
    // Leaving a saved note keeps its recording's length for when it's reopened
    const left = noteId.current;
    if (isSaved(left) && durationRef.current) {
      const duration = durationRef.current;
      setSavedNotes((list) => list.map((a) => (a.id === left ? { ...a, duration } : a)));
    }
    timers.current.forEach(clearTimeout);
    timers.current = [];
    rec.discard();
    setPicks(NO_PICKS);
    setActiveProblems([]);
    setTab('current-note');
    setSheet('default');
    setProcessing(false);
    setProcessed(false);
    setReview('off');
    setCompleteBar(false);
    setBarAway(false);
    setCompleteSent(false);
    setRound((r) => r + 1);
    setPatient(null);
    setPatientOpen(false);
    setCapturing(false);
    noteId.current = null;
    setReopened(false);
    setDoneOnOpen(false);
    setNoteWhen(null);
    setEditOpen(false);
    setEditTip(false);
  };
  // Open a note from the Schedule at its state: Note in Progress → the recording processed, Generate Note to slide;
  // Note in Review → the generated note, Mark as Complete to slide; Copied to EHR → the generated note, marked as complete
  const openNote = (id: string) => {
    const a = findNote(id);
    if (!a) return;
    reset();
    noteId.current = id;
    setReopened(true);
    setNoteWhen({ date: noteDay(a), time: a.time });
    // Saved notes keep the patient as entered (none yet: an empty Patient); samples have theirs from the Schedule
    setPatient('patient' in a ? ((a as { patient?: PatientInfo | null }).patient ?? null) : patientFromAppointment(a));
    rec.load((a as { duration?: number }).duration || sampleDuration(id));
    setProcessed(true);
    setPicks({
      macros: randomPicks('macros', []),
      diagnoses: randomPicks('diagnoses', []),
      orders: randomPicks('orders', []),
    });
    if (a.status === 'note-in-review' || a.status === 'copied-to-ehr') {
      setReview('ready');
      setCompleteBar(true);
      setSheet('expanded');
      setCompleteSent(a.status === 'copied-to-ehr');
      setDoneOnOpen(a.status === 'copied-to-ehr');
    }
    setMenuOpen(false);
    setScreen('record');
  };
  // Generate Note: the Bottom Tab slides down out of the way and the note opens in review with its skeleton — the only
  // loader. Once the note is generated, the Bottom Tab slides back up as Mark as Complete.
  const onGenerate = () => {
    if (!hasDemographics(patient)) {
      // A fresh slider (back at the start) behind the drawer
      setNudge((n) => n + 1);
      openPatient(true);
      return;
    }
    setReview('generating');
    setSheet('expanded');
    setBarAway(true);
    later(onGenerated, GENERATE_MS);
  };
  const onGenerated = () => {
    // The note (on today's Schedule since its recording started) moves on to Note in Review
    const id = noteId.current;
    if (id) {
      setNoteStatus(id, 'note-in-review');
      const duration = durationRef.current;
      if (isSaved(id)) setSavedNotes((list) => list.map((a) => (a.id === id ? { ...a, duration } : a)));
    } else {
      const nid = `note-${Date.now()}`;
      noteId.current = nid;
      setSavedNotes((list) => [
        ...list,
        {
          id: nid,
          time: formatRTNTime(new Date()),
          createdAt: Date.now(),
          status: 'note-in-review',
          integrated: false,
          appointmentType: 'Office Visit',
          duration: durationRef.current,
          ...noteEntry(patientRef.current ?? CAPTURED_PATIENT),
        } as ScheduleSideBarAppointment,
      ]);
    }
    setReview('ready');
    setCompleteBar(true);
    setBarAway(false);
  };
  // "Done!" (Toast, Full width: check mark, sub text, no action) slides down from the top as the screen returns to a fresh recording
  const [toast, setToast] = useState<'off' | 'in' | 'out'>('off');
  const toastTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => toastTimers.current.forEach(clearTimeout), []);
  const showToast = () => {
    toastTimers.current.forEach(clearTimeout);
    setToast('in');
    toastTimers.current = [setTimeout(() => setToast('out'), 2800), setTimeout(() => setToast('off'), 2800 + 360)];
  };
  const onComplete = () => {
    setCompleteSent(true);
    if (noteId.current) setNoteStatus(noteId.current, 'copied-to-ehr');
    // Marked as Complete: the next visit starts from a fresh recording
    later(() => {
      reset();
      showToast();
    }, 2500);
  };

  // The Bottom Tab's height: Slide to Send, or the Alert (Marked as complete) when the note was opened complete
  const bottom = canSend ? (doneOnOpen ? d.alertTab : d.tab) : 0;
  // Default: the sheet hugs its note (cards + 60px under the last one, plus the Bottom Tab when it shows) and sits on
  // the bottom of the screen, never higher than under the recorder; a longer note scrolls inside it.
  const mainRef = useRef<HTMLDivElement>(null);
  const [fitTop, setFitTop] = useState<number | null>(null);
  const [mainH, setMainH] = useState<number | null>(null);
  useEffect(() => {
    const main = mainRef.current;
    const frame = listRef.current?.firstElementChild as HTMLElement | null;
    if (!main || !frame) return;
    const fit = () => {
      setMainH(main.clientHeight);
      setFitTop(Math.max(d.focus, main.clientHeight - frame.offsetHeight));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(main);
    ro.observe(frame);
    return () => ro.disconnect();
  }, [d.focus, review, round, tab]);
  const sheetTop = sheet === 'expanded' ? 0 : (fitTop ?? d.focus);

  // The recorder — time, hint, button and the waves / playback under them — sits centred in the room between the
  // Patient row and the top of the note (or, with the note pulled down, the Add button)
  const focusRef = useRef<HTMLDivElement>(null);
  const [group, setGroup] = useState<{ h: number; below: number } | null>(null);
  useEffect(() => {
    const box = focusRef.current?.querySelector('.is-rec-focus');
    if (!box) return;
    const measure = () => {
      const kids = [...box.children] as HTMLElement[];
      const first = kids[0];
      const btn = kids[2];
      const last = kids[kids.length - 1];
      if (!first || !btn || !last) return;
      const top = first.getBoundingClientRect().top;
      const btnBottom = btn.getBoundingClientRect().bottom;
      setGroup({ h: btnBottom - top, below: last.getBoundingClientRect().bottom - btnBottom });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [device]);

  // On a touch screen, pulling the note down while it is scrolled to its top drags the sheet (as the grip does)
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    let y0: number | null = null;
    let pulling = false;
    const onStart = (e: TouchEvent) => {
      y0 = el.scrollTop <= 0 ? e.touches[0].clientY : null;
      pulling = false;
    };
    const onMove = (e: TouchEvent) => {
      if (y0 === null) return;
      const y = e.touches[0].clientY;
      if (!pulling) {
        if (y - y0 < 0) {
          y0 = null;
          return;
        }
        if (y - y0 < 6 || el.scrollTop > 0) return;
        pulling = true;
        dragFns.current.dragStart(y0);
      }
      e.preventDefault();
      dragFns.current.dragMove(y);
    };
    const onEnd = (e: TouchEvent) => {
      if (pulling) dragFns.current.dragEnd(e.changedTouches[0].clientY);
      y0 = null;
      pulling = false;
    };
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  // The morph: the sheet's visible shape goes from itself (following the finger) to the Add button's rectangle,
  // its corners rounding from 30px to the button's pill; the note fades out as the button fades in, in the same shape
  const morph = (() => {
    const main = mainRef.current;
    const btn = addRef.current?.querySelector('button');
    if (!(drag > 0 && (sheet === 'default' || morphing)) || !main || !btn) return null;
    const m = main.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    const W = main.clientWidth;
    const H = main.clientHeight;
    const S = sheetTop;
    const e = progress(drag);
    const ty = Math.min(drag, d.morphStart) + Math.max(0, drag - d.morphStart) * 0.4;
    const B = { l: b.left - m.left, t: b.top - m.top, r: b.right - m.left, b: b.bottom - m.top };
    const lerp = (a: number, z: number) => a + (z - a) * e;
    const V = { l: lerp(0, B.l), t: lerp(S + ty, B.t), r: lerp(W, B.r), b: lerp(H, B.b) };
    const top = V.t - (S + ty);
    const rt = lerp(30, b.height / 2);
    const rb = lerp(0, b.height / 2);
    return {
      e,
      ty,
      /** The top of the visible shape, in the main area */
      top: V.t,
      clip: `inset(${top}px ${W - V.r}px ${H + ty - V.b}px ${V.l}px round ${rt}px ${rt}px ${rb}px ${rb}px)`,
      box: { left: V.l, top, width: V.r - V.l, height: V.b - V.t, borderRadius: `${rt}px ${rt}px ${rb}px ${rb}px` },
    };
  })();

  // The room follows the note live: while it is dragged or morphing, the recorder re-centres frame by frame above
  // the note's visible top (which ends exactly on the Add button's top), so there is no catch-up after the change
  const settledRoom =
    sheet === 'collapsed' && mainH !== null ? mainH - d.add - bottom : sheet === 'expanded' ? (fitTop ?? d.focus) : sheetTop;
  const liveRoom = morph ? morph.top : sheet === 'default' && drag ? sheetTop + drag : null;
  const room = Math.max(0, liveRoom ?? settledRoom);
  const groupTop = group ? Math.max(0, (room - group.h - group.below) / 2) : null;

  return (
    <div
      data-theme={mode}
      className={`is-nimr is-nimr--${device} is-nimr--${sheet}${fullscreen ? ' is-nimr--fullscreen' : ''}`}
    >
      <div className="is-nimr__status" aria-hidden="true" />
      <NavigationBar
        device={device}
        date={formatRTNDate(noteWhen?.date ?? now)}
        time={noteWhen?.time ?? formatRTNTime(now)}
        // While the date or the time is being edited, ⋯ and × step aside (the bar keeps its layout)
        leftIcon={editOpen ? false : 'meatballs'}
        rightIcon={editOpen ? false : 'close'}
        onLeft={onMenu}
        onRight={onClose}
        // The date and time are one button: one highlight, one editor (nothing focused until a field is tapped)
        onDateTime={() => (editOpen ? closeEdit() : openEdit(false))}
        dateTimeExpanded={editOpen}
      />
      {editTip && !editOpen && (
        <div className="is-nimr__edit-tip">
          <Tooltip tone="periwinkle" tip="top" title="Tap to edit" onClose={() => setEditTip(false)}>
            The appointment is set to the current date and time.
          </Tooltip>
        </div>
      )}
      {/* The date and time editor: the calendar, then the time and AM / PM, then (once something changed) Cancel · Update */}
      {editOpen && (
        <div className={`is-nimr__date-sheet${editClosing ? ' is-nimr__date-sheet--closing' : ''}`}>
          <div className="is-nimr__date-clip">
          <button type="button" className="is-nimr__date-scrim" aria-label="Close" tabIndex={-1} onClick={closeEdit} />
          <div className="is-nimr__date-body is-nimr__when">
            <CalendarMonthView value={pickDate ?? shownDate} onChange={setPickDate} onClose={closeEdit} todayButton={false} handle={false} />
            <div className="is-nimr__when-rule" />
            <div className="is-nimr__time-row">
              <div className="is-nimr__time-box">
                {/* The mask hh:mm behind the field: what's still to type shows in it; emptied, the cursor is back at the start */}
                <div className="is-nimr__time-field">
                  <span className="is-nimr__time-mask" aria-hidden="true">
                    <span className="is-nimr__time-mask-typed">{shownTime}</span>
                    {'hh:mm'.slice(shownTime.length)}
                  </span>
                  <input
                    ref={timeInput}
                    className="is-nimr__time-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete="off"
                    aria-label="Time, hh:mm"
                    value={shownTime}
                    onChange={(e) => setTimeDigits(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    onFocus={(e) => {
                      const end = e.currentTarget.value.length;
                      e.currentTarget.setSelectionRange(end, end);
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && updateWhen()}
                  />
                </div>
                <Tabs
                  device="iphone"
                  width={120}
                  tint="periwinkle"
                  aria-label="AM or PM"
                  value={timeAmPm}
                  onChange={(v) => setTimeAmPm(v as 'AM' | 'PM')}
                  options={[
                    { value: 'AM', label: 'AM' },
                    { value: 'PM', label: 'PM' },
                  ]}
                />
              </div>
            </div>
            {(dateChanged || timeChanged) && (
              <>
                <div className="is-nimr__when-rule" />
                <div className="is-nimr__time-actions">
                  <Button variant="secondary" size="regular" onClick={closeEdit}>
                    Cancel
                  </Button>
                  <Button variant="primary" size="regular" disabled={timeChanged && !typedTime} onClick={updateWhen}>
                    Update date and time
                  </Button>
                </div>
              </>
            )}
          </div>
          </div>
        </div>
      )}

      {/* Patient (Button), and the Mini Record Widget once the note covers the recorder */}
      <div className="is-nimr__patient">
        <span className={`is-nimr__patient-chip${capturing ? ' is-nimr__patient-chip--capturing' : ''}`}>
          {capturing && <span className="is-nimr__patient-ray" aria-hidden="true" />}
          <Button
            variant="secondary"
            size={d.patient}
            rounded
            iconLeft={<Icon name="patient-flat" />}
            onClick={() => openPatient()}
            aria-busy={capturing || undefined}
          >
            {patientName(patient) || 'Patient'}
          </Button>
        </span>
        {sheet === 'expanded' && <MiniRecordWidget device={device} recorder={recorder} className="is-nimr__mini" />}
      </div>

      <div className="is-nimr__main" ref={mainRef} style={{ ['--nimr-bottom' as string]: `${bottom}px` }}>
        <div
          ref={focusRef}
          className={`is-nimr__focus${groupTop !== null ? ' is-nimr__focus--placed' : ''}${liveRoom !== null ? ' is-nimr__focus--live' : ''}`}
          aria-hidden={sheet === 'expanded'}
          style={groupTop !== null ? { height: `${room}px`, paddingTop: `${groupTop}px` } : undefined}
        >
          <RecordFocusMode device={device} recorder={recorder} className="is-nimr__recorder" />
        </div>

        {/* Always in place (hidden until the note becomes it), so the note knows where to shrink to */}
        <div ref={addRef} className={`is-nimr__add${sheet === 'collapsed' ? '' : ' is-nimr__add--ghost'}`} aria-hidden={sheet !== 'collapsed'}>
          <div key={bounce} className={sheet === 'collapsed' && bounce ? 'is-nimr__add-pop' : undefined}>
            {/* Before a note is generated: + Add brings the note back. After: Review Note opens the note in review */}
            {review === 'off' ? (
              <Button
                variant="secondary"
                size={d.addSize}
                rounded
                iconLeft={<Icon name="add" />}
                tabIndex={sheet === 'collapsed' ? undefined : -1}
                onClick={() => openFromButton('default')}
              >
                Add
              </Button>
            ) : (
              <Button
                variant="secondary"
                size={d.addSize}
                rounded
                tabIndex={sheet === 'collapsed' ? undefined : -1}
                onClick={() => openFromButton('expanded')}
              >
                Review Note
              </Button>
            )}
          </div>
        </div>

        <div
          className={`is-nimr__sheet${drag || morphing ? ' is-nimr__sheet--dragging' : ''}${sheet === 'collapsed' ? ' is-nimr__sheet--hidden' : ''}`}
          style={{
            top: `${sheetTop}px`,
            transform: morph ? `translateY(${morph.ty}px)` : drag ? `translateY(${drag}px)` : undefined,
            clipPath: morph?.clip,
          }}
          onWheel={onWheel}
        >
          <div
            className="is-nimr__grip"
            aria-label="Drag the note up or down"
            role="separator"
            onPointerDown={onGripDown}
            onPointerMove={onGripMove}
            onPointerUp={onGripUp}
            onPointerCancel={(e) => dragEnd(e.clientY)}
          />
          {/* The Add button the note is turning into (drawn in the same shape as the note) */}
          {morph && (
            <div
              className={`is-button is-button--secondary is-button--${d.addSize} is-nimr__morph`}
              aria-hidden="true"
              style={{
                ...morph.box,
                opacity: Math.min(1, morph.e * 2),
                ['--nimr-label' as string]: Math.max(0, (morph.e - 0.45) / 0.55),
              }}
            >
              {review === 'off' && (
                <span className="is-button__icon">
                  <Icon name="add" />
                </span>
              )}
              <span className="is-button__label">{review === 'off' ? 'Add' : 'Review Note'}</span>
            </div>
          )}
          <div className="is-nimr__scroll" ref={listRef} style={morph ? { opacity: 1 - morph.e } : undefined}>
            {review !== 'off' ? (
              <GeneratedNoteFrame
                key={round}
                device={device}
                loading={review === 'generating'}
                sections={sampleGeneratedNote}
                transcript={sampleTranscript}
              />
            ) : (
            <RtnMainFrame device={device} tab={tab} onTabChange={setTab} showTabs={false}>
              {tab === 'current-note' ? (
                TOPICS.map((t) => (
                  <RtnItem
                    key={t}
                    device={device}
                    topic={t}
                    loading={processing}
                    onAdd={() => {
                      setDrawer(t);
                      setDrawerOpen(true);
                    }}
                  >
                    {picks[t].map((id) => entry(t, id))}
                  </RtnItem>
                ))
              ) : (
                <div className="is-nimr__empty">
                  <p className="is-pn-empty__title">{emptyTab[tab as keyof typeof emptyTab].title}</p>
                  <p className="is-pn-empty__body">{emptyTab[tab as keyof typeof emptyTab].body}</p>
                </div>
              )}
            </RtnMainFrame>
            )}
          </div>
        </div>
      </div>

      {/* Generate Note once the recording (5 seconds or more) is processed; Mark as Complete on the note in review */}
      {canSend && (
        <div className={`is-nimr__bottom${barAway ? ' is-nimr__bottom--away' : ''}${reopened ? ' is-nimr__bottom--still' : ''}`} aria-hidden={barAway}>
          {/* Generate Note → (slides away while the note generates) → a fresh slider: Mark as Complete */}
          <BottomTab
            key={`g${round}-${take}-${nudge}-${completeBar ? 'complete' : 'generate'}`}
            device={device}
            content={doneOnOpen ? 'alert' : 'slide'}
            alert="Marked as complete"
            alertIcon="check"
            sendLabel={completeBar ? 'Mark as Complete' : 'Generate Note'}
            sentLabel={completeBar ? 'Marked as Complete' : 'Note Generated'}
            showReview={false}
            sent={completeBar ? completeSent : review !== 'off'}
            instant={reopened}
            onSend={completeBar ? onComplete : onGenerate}
          />
        </div>
      )}

      <PatientInfoDrawer
        device={device}
        contained
        open={patientOpen}
        patient={patient}
        warning={patientWarning}
        onClose={(p) => {
          setPatient(hasDemographics(p) ? p : null);
          setPatientOpen(false);
        }}
      />

      <DrawerSample
        key={`${drawer}-${round}`}
        kind={drawer}
        device={device}
        contained
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        added={picks[drawer]}
        onAddedChange={(ids) => setPicked(drawer, ids)}
      />

      {toast !== 'off' && (
        <div className={`is-nimr__toast${toast === 'out' ? ' is-nimr__toast--out' : ''}`}>
          <Toast
            device={device}
            layout="full"
            icon="check-flat"
            tone="positive"
            message="Done!"
            showSubtext
            subtext="Tap record to start a new note"
            showAction={false}
          />
        </div>
      )}

      {/* The Schedule (Record Screen V3 898:73713): where Close leads; + New Note comes back to a fresh recording */}
      {screen === 'schedule' && (
        <div className="is-nimr__schedule">
          {/* Menu, underneath: Figma "Menu" (256px, items Figtree Medium 20, 60px high, lines between) */}
          <nav className="is-nimr__menu" aria-label="Menu" aria-hidden={!menuOpen} inert={!menuOpen}>
            {MENU.map(({ label, heavy }) => (
              <div key={label} className={`is-nimr__menu-row${heavy ? ' is-nimr__menu-row--heavy' : ''}`}>
                <button type="button" className="is-nimr__menu-item" onClick={() => setMenuOpen(false)}>
                  {label}
                </button>
              </div>
            ))}
            <div className="is-nimr__menu-row">
              <button
                type="button"
                className="is-nimr__menu-item"
                onClick={() => {
                  setMenuOpen(false);
                  setLoginOpen(true);
                }}
              >
                Login Flow
              </button>
            </div>
            <div className="is-nimr__menu-row">
              <button
                type="button"
                className="is-nimr__menu-item"
                aria-pressed={mode === 'dark'}
                onClick={() => setMode((m) => (m === 'light' ? 'dark' : 'light'))}
              >
                Switch Mode
              </button>
            </div>
          </nav>
          <div className={`is-nimr__schedule-screen${menuOpen ? ' is-nimr__schedule-screen--shifted' : ''}`}>
            <div className="is-nimr__status" aria-hidden="true" />
            <NavigationBar device={device} title="Schedule" leftIcon="sandwich" rightIcon={false} onLeft={() => setMenuOpen((o) => !o)} />
            <ScheduleSideBar
              platform="mobile"
              appointments={dayAppointments(scheduleDay)}
              appointmentsForDay={dayAppointments}
              onSelect={openNote}
              onDelete={deleteNote}
              onComplete={(id) => setNoteStatus(id, 'copied-to-ehr')}
              confirmDelete={confirmDelete}
              // The Schedule keeps its day when a note closes (the list and the date always agree)
              date={scheduleDay ?? undefined}
              onDateChange={setScheduleDay}
              emptyTitle="No notes yet"
              emptyText={(d) => `Tap “New Note” to create ${futureDay(d) ? 'this day’s' : 'today’s'} first note.`}
              pending={pendingByDay()}
              today={now}
              onRefresh={refreshSchedule}
              refreshing={refreshing}
              filterGroups={[]}
              filterByDepartmentAndProvider={false}
              departments={NON_INTEGRATED_DEPARTMENTS}
              providers={NON_INTEGRATED_PROVIDERS}
              onNewNote={() => {
                setMenuOpen(false);
                setEditTip(daysAgo(scheduleDay) !== 0);
                setScreen('record');
              }}
              className="is-nimr__schedule-list"
            />
            {/* While the menu is open, a tap on the Schedule closes it */}
            {menuOpen && <button type="button" className="is-nimr__menu-scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
          </div>
        </div>
      )}

      {loginOpen && <LoginFlow device={device} onDone={() => setLoginOpen(false)} />}

      {confirming && (
        <ModalBackground onDismiss={() => confirming.answer(false)}>
          <PopupMessage
            device={device}
            title="Delete appointment?"
            message={`${confirming.name}’s appointment and its note will be removed from the Schedule. This can’t be undone.`}
            mainButton="Cancel"
            secondaryButton="Delete"
            onMain={() => confirming.answer(false)}
            onSecondary={() => confirming.answer(true)}
          />
        </ModalBackground>
      )}

      {popup && (
        <ModalBackground onDismiss={() => setPopup(null)}>
          {popup === 'resume' ? (
            <PopupMessage
              device={device}
              icon={false}
              title={popups.resume.title}
              message={popups.resume.message}
              mainButton="Cancel"
              secondaryButton="Resume"
              secondaryVariant="outline"
              onMain={() => setPopup(null)}
              onSecondary={confirmResume}
            />
          ) : (
            <PopupMessage
              device={device}
              icon={false}
              title={popups[popup].title}
              message={popups[popup].message}
              mainButton="OK"
              secondaryButton={false}
              onMain={() => setPopup(null)}
            />
          )}
        </ModalBackground>
      )}
    </div>
  );
};
