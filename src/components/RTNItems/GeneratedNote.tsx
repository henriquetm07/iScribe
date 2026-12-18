import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../../icons/Icon';
import { Button } from '../Button/Button';
import { IconButton } from '../IconButton/IconButton';
import { Tabs, type TabsOption } from '../Tabs/Tabs';
import './RTNItems.css';
import './GeneratedNote.css';

/*
 * RTN Notes · Generated Note — Figma "RTN Items (Generated Note)" (3628:16776) on Web; "RTN Main Frame (Note in
 * Review)" on iPhone and iPad (a bottom sheet with the dragger, full-width tabs, Copy Transcript under the transcript).
 *   GeneratedNoteItem  — a section of the generated note: title, Copy Icon Button, divider, the text
 *   GeneratedNoteFrame — the panel with Transcript · Note tabs, Copy Transcript / Copy All, and the transcript
 *                        (with its search field) or the note sections
 */

/** Copies text to the clipboard and reports "copied" for a moment, so the button can show a check */
const useCopy = () => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = (text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1500);
  };
  return { copied, copy };
};

export interface GeneratedNoteSection {
  id: string;
  title: string;
  /** The section's text. Line breaks are kept. */
  text: string;
}

/** Web (Chrome Extension), or the iPhone / iPad app (Note in Review) */
export type GeneratedNoteDevice = 'web' | 'iphone' | 'ipad';

export interface GeneratedNoteItemProps {
  device?: GeneratedNoteDevice;
  title: string;
  /** The section's text; line breaks are kept */
  children: ReactNode;
  /** Text the Copy button copies (default: the title and the text, when the text is a string) */
  copyText?: string;
  /** Called after the text is copied */
  onCopy?: () => void;
  /** Show the Copy button (default). Off for patients integrated with an EHR: the note is sent, not copied. */
  copyable?: boolean;
  className?: string;
}

/**
 * Note (Generated Note Items): a card, 20px corners, 10px × 12px padding. Header: the title (List Item) and the Copy
 * Icon Button (secondary, 40px); a hairline; then the text (Body). Web: white on the soft note background. iPhone /
 * iPad: super-soft background with a soft edge, on the white sheet (iPad List Item / Body iPad). Copy shows a check
 * for a moment.
 */
export const GeneratedNoteItem = ({ device = 'web', title, children, copyText, onCopy, copyable = true, className }: GeneratedNoteItemProps) => {
  const { copied, copy } = useCopy();
  const text = copyText ?? (typeof children === 'string' ? `${title}\n${children}` : title);
  return (
    <section className={['is-gen-item', `is-gen-item--${device}`, className].filter(Boolean).join(' ')}>
      <header className="is-gen-item__header">
        <h3 className="is-gen-item__title">{title}</h3>
        {copyable && (
        <IconButton
          variant="secondary"
          size="regular"
          icon={<Icon name={copied ? 'check' : 'copy'} />}
          label={copied ? `${title} copied` : `Copy ${title}`}
          onClick={() => {
            copy(text);
            onCopy?.();
          }}
        />
        )}
      </header>
      <hr className="is-gen-item__divider" />
      <div className="is-gen-item__text">{children}</div>
    </section>
  );
};

export interface TranscriptLine {
  /** "00:00:02" */
  time: string;
  text: string;
}

export const generatedNoteTabs: TabsOption[] = [
  { value: 'transcript', label: 'Transcript' },
  { value: 'note', label: 'Note' },
];

export type GeneratedNoteTab = 'transcript' | 'note';

export interface GeneratedNoteFrameProps {
  /** Web (a rounded panel), or iPhone / iPad (Note in Review: a bottom sheet with the dragger) */
  device?: GeneratedNoteDevice;
  /** Selected tab (controlled). Leave undefined to let the frame manage it. */
  tab?: GeneratedNoteTab;
  /** Initially selected tab when uncontrolled (default: Note) */
  defaultTab?: GeneratedNoteTab;
  onTabChange?: (tab: GeneratedNoteTab) => void;
  /** The generated note's sections */
  sections: GeneratedNoteSection[];
  /** The visit's transcript, one line per timestamp */
  transcript: TranscriptLine[];
  /** Initial text in the transcript search */
  defaultSearch?: string;
  /**
   * Show the copy buttons (Copy Transcript / Copy All and each section's Copy). Default on: for patients that aren't
   * integrated with an EHR, whose note is copied over. Off for integrated patients, whose note is sent to the EHR.
   */
  copyable?: boolean;
  /**
   * The note is still being generated: the tabs are there (and can be switched) but the transcript and the note
   * show skeleton placeholders, and Copy is disabled
   */
  loading?: boolean;
  className?: string;
}

/** A shimmering placeholder bar; `width` as a CSS length */
const Bone = ({ width, height = 12 }: { width: string; height?: number }) => (
  <span className="is-gen-skeleton__bone" style={{ width, height }} aria-hidden="true" />
);

/** Placeholder line widths, so the skeleton reads like text */
const SKELETON_NOTE = [
  { title: '42%', lines: ['100%', '96%', '88%', '62%'] },
  { title: '34%', lines: ['100%', '92%', '70%'] },
  { title: '48%', lines: ['100%', '98%', '94%', '90%', '54%'] },
  { title: '30%', lines: ['86%', '40%'] },
];
const SKELETON_TRANSCRIPT = ['96%', '100%', '72%', '100%', '94%', '58%', '100%', '88%', '80%'];

/** Skeleton for the note: cards with a title bar and a few lines of text */
const NoteSkeleton = ({ device = 'web' }: { device?: GeneratedNoteDevice }) => (
  <div className="is-rtn-frame__list is-gen-skeleton" aria-hidden="true">
    {SKELETON_NOTE.map((s, i) => (
      <div key={i} className={`is-gen-item is-gen-item--${device} is-gen-skeleton__item`}>
        <div className="is-gen-item__header">
          <Bone width={s.title} height={16} />
        </div>
        <hr className="is-gen-item__divider" />
        <div className="is-gen-skeleton__lines">
          {s.lines.map((w, j) => (
            <Bone key={j} width={w} />
          ))}
        </div>
      </div>
    ))}
  </div>
);

/** Skeleton for the transcript: the search field, then timestamped paragraphs */
const TranscriptSkeleton = ({ device = 'web' }: { device?: GeneratedNoteDevice }) => (
  <div className="is-gen-skeleton" aria-hidden="true">
    <div className={`is-gen-search is-gen-search--${device} is-gen-skeleton__search`}>
      <Bone width="40%" />
    </div>
    <div className="is-gen-skeleton__lines is-gen-skeleton__transcript">
      {SKELETON_TRANSCRIPT.map((w, i) => (
        <Bone key={i} width={w} height={14} />
      ))}
    </div>
  </div>
);

/** Splits a line around the search matches, so they can be highlighted */
const highlight = (text: string, query: string) => {
  const q = query.trim();
  if (!q) return text;
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
  return parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));
};

/**
 * RTN Main Frame (Generated Note): the 30px rounded panel (as RTN Main Frame), with the Transcript · Note Tabs
 * (Web, 240px) and Copy Transcript / Copy All (secondary Button, 40px) on top; below, on the soft background, either
 * the transcript with its search field or the note sections 20px apart. Search highlights the matches and hides the
 * lines without any.
 */
export const GeneratedNoteFrame = ({
  device = 'web',
  tab: tabProp,
  defaultTab = 'note',
  onTabChange,
  sections,
  transcript,
  defaultSearch = '',
  copyable = true,
  loading = false,
  className,
}: GeneratedNoteFrameProps) => {
  const [own, setOwn] = useState<GeneratedNoteTab>(defaultTab);
  const tab = tabProp ?? own;
  const [query, setQuery] = useState(defaultSearch);
  const { copied, copy } = useCopy();
  const lines = query.trim() ? transcript.filter((l) => `${l.time} ${l.text}`.toLowerCase().includes(query.trim().toLowerCase())) : transcript;
  const copyAll = () =>
    tab === 'transcript'
      ? copy(transcript.map((l) => `[${l.time}] ${l.text}`).join('\n\n'))
      : copy(sections.map((s) => `${s.title}\n${s.text}`).join('\n\n'));
  const label = tab === 'transcript' ? 'Copy Transcript' : 'Copy All';

  const mobile = device !== 'web';
  const setTab = (v: string) => {
    if (tabProp === undefined) setOwn(v as GeneratedNoteTab);
    onTabChange?.(v as GeneratedNoteTab);
  };
  const copyButton = copyable && (
    <Button
      variant="secondary"
      size={device === 'ipad' ? 'big' : 'regular'}
      iconLeft={<Icon name={copied ? 'check' : 'copy'} />}
      onClick={copyAll}
      disabled={loading}
      className={mobile ? 'is-gen-frame__copy' : undefined}
    >
      {copied ? 'Copied' : label}
    </Button>
  );
  const transcriptView = (
    <>
      <label className={`is-gen-search is-gen-search--${device}`}>
        <Icon name="search" size={20} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search in transcript..."
          aria-label="Search in transcript"
        />
        {query && (
          <button type="button" className="is-gen-search__clear" aria-label="Clear search" onClick={() => setQuery('')}>
            <Icon name="close" size={12} />
          </button>
        )}
      </label>
      <div className={`is-gen-transcript is-gen-transcript--${device}`}>
        {lines.map((l) => (
          <p key={l.time}>
            [{l.time}] {highlight(l.text, query)}
          </p>
        ))}
        {lines.length === 0 && <p className="is-gen-transcript__empty">No matches in the transcript.</p>}
      </div>
    </>
  );
  const noteView = (
    <div className="is-rtn-frame__list">
      {sections.map((s) => (
        <GeneratedNoteItem key={s.id} device={device} title={s.title} copyable={copyable}>
          {s.text}
        </GeneratedNoteItem>
      ))}
    </div>
  );
  const status = loading && <span className="is-gen-skeleton__status" role="status">Generating the {tab === 'transcript' ? 'transcript' : 'note'}…</span>;

  // iPhone / iPad (Note in Review): dragger, full-width tabs; Copy Transcript under the transcript
  if (mobile)
    return (
      <div
        className={['is-rtn-frame', `is-rtn-frame--${device}`, 'is-rtn-frame--sheet', 'is-gen-frame', `is-gen-frame--${device}`, loading && 'is-gen-frame--loading', className]
          .filter(Boolean)
          .join(' ')}
        aria-busy={loading || undefined}
      >
        {/* Dragger + tabs stay pinned at the top while the note or transcript scrolls under them */}
        <div className="is-rtn-frame__head">
          <div className="is-rtn-frame__dragger" aria-hidden="true" />
          <Tabs device={device} options={generatedNoteTabs} value={tab} onChange={setTab} aria-label="Generated note" />
        </div>
        {status}
        {loading ? (
          tab === 'transcript' ? (
            <TranscriptSkeleton device={device} />
          ) : (
            <NoteSkeleton device={device} />
          )
        ) : tab === 'transcript' ? (
          <div className="is-gen-frame__transcript">
            {transcriptView}
            {copyButton}
          </div>
        ) : (
          noteView
        )}
      </div>
    );

  return (
    <div
      className={['is-rtn-frame', 'is-rtn-frame--web', 'is-gen-frame', loading && 'is-gen-frame--loading', className].filter(Boolean).join(' ')}
      aria-busy={loading || undefined}
    >
      <div className="is-rtn-frame__tabs is-gen-frame__top">
        <Tabs device="web" width={240} options={generatedNoteTabs} value={tab} onChange={setTab} aria-label="Generated note" />
        {copyButton}
      </div>
      <div className="is-rtn-frame__note">
        {status}
        {loading ? tab === 'transcript' ? <TranscriptSkeleton /> : <NoteSkeleton /> : tab === 'transcript' ? transcriptView : noteView}
      </div>
    </div>
  );
};
