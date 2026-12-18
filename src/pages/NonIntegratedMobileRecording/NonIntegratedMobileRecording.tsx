import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react';
import { Icon } from '../../icons/Icon';
import { Button } from '../../components/Button/Button';
import { NavigationBar } from '../../components/NavigationBar/NavigationBar';
import { RecordFocusMode } from '../../components/Record/RecordFocusMode';
import { MiniRecordWidget } from '../../components/Record/MiniRecordWidget';
import { useRecorder, type RecordDevice } from '../../components/Record/RecordParts';
import { RtnDiagnosis, RtnItem, RtnItemContent, RtnMainFrame, RtnOrder, RtnText } from '../../components/RTNItems/RTNItems';
import { DrawerSample, drawerSampleKinds, type DrawerSampleKind } from '../../components/Drawer/DrawerSample';
import { BottomTab } from '../../components/BottomTab/BottomTab';
import { ModalBackground } from '../../components/ModalBackground/ModalBackground';
import { PopupMessage } from '../../components/PopupMessage/PopupMessage';
import { Toast } from '../../components/Toast/Toast';
import { GeneratedNoteFrame } from '../../components/RTNItems/GeneratedNote';
import { sampleGeneratedNote, sampleTranscript } from '../../components/RTNItems/sampleGeneratedNote';
import { formatRTNDate, formatRTNTime } from '../../components/RTNHeader/RTNHeader';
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
/** After the Generate Note knob shows its check mark, before the bar becomes Mark as Complete */
const CHECK_HOLD_MS = 700;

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
  iphone: { focus: 312, add: 110, tab: 100, addSize: 'big', patient: 'small' },
  ipad: { focus: 630, add: 180, tab: 160, addSize: 'xxl', patient: 'big' },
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
}

export const NonIntegratedMobileRecording = ({ device = 'iphone', fullscreen = false }: NonIntegratedMobileRecordingProps) => {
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
  // Drag the sheet's top edge: it follows the finger, then settles one step up or down (40px is enough)
  const onGripDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    dragRef.current = { y: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onGripMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current.dy = e.clientY - dragRef.current.y;
    setDrag(dragRef.current.dy);
  };
  const onGripUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dy = e.clientY - dragRef.current.y;
    if (dy < -40) move(1);
    else if (dy > 40) move(-1);
    dragRef.current = null;
    setDrag(0);
  };
  // Scrolling the note up past its top pulls the sheet up; scrolling down from its top lets it back down
  const listRef = useRef<HTMLDivElement>(null);
  const wheelLock = useRef(0);
  const onWheel = (e: ReactWheelEvent) => {
    const t = performance.now();
    if (t < wheelLock.current) return;
    if (sheet === 'default' && e.deltaY > 8) {
      setSheet('expanded');
      wheelLock.current = t + 500;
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

  /* ---- Generate Note → Note in Review (generated in 3s); Mark as Complete → a fresh recording ---- */
  const [round, setRound] = useState(0);
  const reset = () => {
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
    setCompleteSent(false);
    setRound((r) => r + 1);
  };
  // Generate Note: the note opens in review at once, with its skeleton, while the knob spins. The skeleton ends when
  // the knob's spinner becomes the check mark; a moment later the bar becomes Mark as Complete.
  const onGenerate = () => {
    setReview('generating');
    setSheet('expanded');
  };
  const onGenerated = () => {
    setReview('ready');
    later(() => setCompleteBar(true), CHECK_HOLD_MS);
  };
  // "Note marked as complete!" (Toast, Full width: check mark, sub text, no action) slides down from the top as the screen returns to a fresh recording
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
    // Marked as Complete: the next visit starts from a fresh recording
    later(() => {
      reset();
      showToast();
    }, 2500);
  };

  const bottom = canSend ? d.tab : 0;
  // Default: the sheet hugs its note (cards + 60px under the last one, plus the Bottom Tab when it shows) and sits on
  // the bottom of the screen, never higher than under the recorder; a longer note scrolls inside it.
  const mainRef = useRef<HTMLDivElement>(null);
  const [fitTop, setFitTop] = useState<number | null>(null);
  useEffect(() => {
    const main = mainRef.current;
    const frame = listRef.current?.firstElementChild as HTMLElement | null;
    if (!main || !frame) return;
    const fit = () => setFitTop(Math.max(d.focus, main.clientHeight - frame.offsetHeight));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(main);
    ro.observe(frame);
    return () => ro.disconnect();
  }, [d.focus, review, round, tab]);
  const sheetTop = sheet === 'expanded' ? 0 : sheet === 'default' ? (fitTop ?? d.focus) : null;

  return (
    <div className={`is-nimr is-nimr--${device} is-nimr--${sheet}${fullscreen ? ' is-nimr--fullscreen' : ''}`}>
      <div className="is-nimr__status" aria-hidden="true" />
      <NavigationBar device={device} date={formatRTNDate(now)} time={formatRTNTime(now)} onLeft={onMenu} />

      {/* Patient (Button), and the Mini Record Widget once the note covers the recorder */}
      <div className="is-nimr__patient">
        <Button variant="secondary" size={d.patient} rounded iconLeft={<Icon name="patient-flat" />}>
          Patient
        </Button>
        {sheet === 'expanded' && <MiniRecordWidget device={device} recorder={recorder} className="is-nimr__mini" />}
      </div>

      <div className="is-nimr__main" ref={mainRef} style={{ ['--nimr-bottom' as string]: `${bottom}px` }}>
        <div className="is-nimr__focus" aria-hidden={sheet === 'expanded'}>
          <RecordFocusMode device={device} recorder={recorder} className="is-nimr__recorder" />
        </div>

        {sheet === 'collapsed' && (
          <div className="is-nimr__add">
            {/* Before a note is generated: + Add brings the note back. After: Review Note opens the note in review */}
            {review === 'off' ? (
              <Button variant="secondary" size={d.addSize} rounded iconLeft={<Icon name="add" />} onClick={() => setSheet('default')}>
                Add
              </Button>
            ) : (
              <Button variant="secondary" size={d.addSize} rounded onClick={() => setSheet('expanded')}>
                Review Note
              </Button>
            )}
          </div>
        )}

        <div
          className={`is-nimr__sheet${drag ? ' is-nimr__sheet--dragging' : ''}`}
          style={{
            top: sheetTop === null ? '100%' : `${sheetTop}px`,
            transform: drag ? `translateY(${drag}px)` : undefined,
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
            onPointerCancel={() => {
              dragRef.current = null;
              setDrag(0);
            }}
          />
          <div className="is-nimr__scroll" ref={listRef}>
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
        <div className="is-nimr__bottom">
          {/* One slider: Generate Note → (spinner, check) Note Generated → the knob glides back → Mark as Complete */}
          <BottomTab
            key={`g${round}-${take}`}
            device={device}
            content="slide"
            sendLabel={completeBar ? 'Mark as Complete' : 'Generate Note'}
            sentLabel={completeBar ? 'Marked as Complete' : 'Note Generated'}
            showReview={false}
            sent={completeBar ? completeSent : review !== 'off'}
            onSend={completeBar ? onComplete : onGenerate}
            onSendComplete={completeBar ? undefined : onGenerated}
          />
        </div>
      )}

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
            message="Note marked as complete!"
            showSubtext
            subtext="Tap record to start a new note"
            showAction={false}
          />
        </div>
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
