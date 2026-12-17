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
import { SuccessScreen } from '../../components/SuccessScreen/SuccessScreen';
import { formatRTNDate, formatRTNTime } from '../../components/RTNHeader/RTNHeader';
import '../../components/RTNItems/RTNItems.css';
import '../../components/RTNItems/PreviousNote.css';
import './NonIntegratedMobileRecording.css';

/*
 * Pages / Non-integrated Mobile Recording — Figma Record Screen V3, "Non-Integrated Mobile Recording" (14:68010).
 * The iOS app recording a visit that isn't linked to an EHR appointment, built only from library components:
 * Navigation Bar · Patient button (Button) · Record Feature (Focus Mode) · RTN Main Frame (Today) with Drawers ·
 * Mini Record Widget · Bottom Tab (Slide to Send) · Modal BG + Popup Message · Success Screen.
 */

export type MobileDevice = RecordDevice;

/** Where the note sheet sits: under the recorder (Default), pulled down to an Add button, or pulled up over the recorder */
type Sheet = 'collapsed' | 'default' | 'expanded';
const ORDER: Sheet[] = ['collapsed', 'default', 'expanded'];

/** Recordings shorter than this can't be sent (Figma "Stopping when audio < 5s") */
const MIN_SECONDS = 5;

/** Topics on the note, as in Figma. Their + opens the matching Drawer. */
const TOPICS: DrawerSampleKind[] = ['macros', 'diagnoses', 'orders'];
type Picks = Record<DrawerSampleKind, string[]>;
const NO_PICKS: Picks = { macros: [], diagnoses: [], orders: [] };

/** Figma sizes per device */
const dims = {
  iphone: { focus: 312, add: 110, tab: 100, addSize: 'big', patient: 'small' },
  ipad: { focus: 630, add: 180, tab: 160, addSize: 'xxl', patient: 'big' },
} as const;

const popups = {
  short: { title: 'Keep recording a bit longer', message: 'Recordings need at least 5 seconds of audio before they can be sent.' },
  busy: { title: 'Recording in progress', message: 'Please stop the recording before you move on. Your progress will be saved.' },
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
}

export const NonIntegratedMobileRecording = ({ device = 'iphone' }: NonIntegratedMobileRecordingProps) => {
  const d = dims[device];
  const now = useNow();

  /* ---- One recording, shared by Focus Mode and the Mini Record Widget ---- */
  const rec = useRecorder();
  const [popup, setPopup] = useState<keyof typeof popups | null>(null);
  const recorder = {
    ...rec,
    // Stopping a recording under 5 seconds keeps it, but asks for more before it can be sent
    stop: () => {
      rec.stop();
      if (rec.duration < MIN_SECONDS) setPopup('short');
    },
  };
  const recording = rec.state === 'recording';
  const stopped = rec.state === 'paused' || rec.state === 'playing';
  const canSend = stopped && rec.duration >= MIN_SECONDS;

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

  /* ---- Generate Note → Success, then a fresh recording ---- */
  const [success, setSuccess] = useState(false);
  const [round, setRound] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const reset = () => {
    clearTimeout(timer.current);
    setSuccess(false);
    rec.discard();
    setPicks(NO_PICKS);
    setActiveProblems([]);
    setTab('current-note');
    setSheet('default');
    setRound((r) => r + 1);
  };
  const onSend = () => {
    // Let the slider's check mark play, then the full-screen confirmation, then start over
    timer.current = setTimeout(() => {
      setSuccess(true);
      timer.current = setTimeout(reset, 3500);
    }, 1100);
  };

  const bottom = canSend ? d.tab : 0;
  const sheetTop = sheet === 'expanded' ? 0 : sheet === 'default' ? d.focus : null;

  return (
    <div className={`is-nimr is-nimr--${device} is-nimr--${sheet}`}>
      <div className="is-nimr__status" aria-hidden="true" />
      <NavigationBar device={device} date={formatRTNDate(now)} time={formatRTNTime(now)} onLeft={onMenu} />

      {/* Patient (Button), and the Mini Record Widget once the note covers the recorder */}
      <div className="is-nimr__patient">
        <Button variant="secondary" size={d.patient} rounded iconLeft={<Icon name="patient-flat" />}>
          Patient
        </Button>
        {sheet === 'expanded' && <MiniRecordWidget device={device} recorder={recorder} className="is-nimr__mini" />}
      </div>

      <div className="is-nimr__main" style={{ ['--nimr-bottom' as string]: `${bottom}px` }}>
        <div className="is-nimr__focus" aria-hidden={sheet === 'expanded'}>
          <RecordFocusMode device={device} recorder={recorder} className="is-nimr__recorder" />
        </div>

        {sheet === 'collapsed' && (
          <div className="is-nimr__add">
            <Button variant="secondary" size={d.addSize} rounded iconLeft={<Icon name="add" />} onClick={() => setSheet('default')}>
              Add
            </Button>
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
            <RtnMainFrame device={device} tab={tab} onTabChange={setTab} autosaved={tab === 'current-note'}>
              {tab === 'current-note' ? (
                TOPICS.map((t) => (
                  <RtnItem
                    key={t}
                    device={device}
                    topic={t}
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
          </div>
        </div>
      </div>

      {/* Generate Note: once there's a recording of 5 seconds or more */}
      {canSend && (
        <div className="is-nimr__bottom">
          <BottomTab key={round} device={device} content="slide" sendLabel="Generate Note" sentLabel="Generating Note" showReview={false} onSend={onSend} />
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

      {popup && (
        <ModalBackground onDismiss={() => setPopup(null)}>
          <PopupMessage
            device={device}
            icon={false}
            title={popups[popup].title}
            message={popups[popup].message}
            mainButton="OK"
            secondaryButton={false}
            onMain={() => setPopup(null)}
          />
        </ModalBackground>
      )}

      {success && (
        <div className="is-nimr__success" onClick={reset} role="presentation">
          <SuccessScreen
            device={device}
            title="Your note is on the way"
            message="Your note is being generated and will be added to your visits in the web app."
          />
        </div>
      )}
    </div>
  );
};
