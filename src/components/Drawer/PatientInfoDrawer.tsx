import { useEffect, useState } from 'react';
import { Icon } from '../../icons/Icon';
import { Dropdown } from '../Dropdown/Dropdown';
import { Drawer } from './Drawer';
import type { DrawerDevice } from './DrawerHeader';
import './PatientInfoDrawer.css';

/*
 * Components / Drawer / Patient Info — Figma "Drawer - Patient Info" (3077:37631), state V.0, with the behavior of
 * the Flex Users prototype (Figma Make): First name, Last name, Date of Birth (typed as MM/DD/YYYY, checked when the
 * field is left), Age (worked out from the date of birth, "-" until then) and Sex. Closing the drawer (×, a tap on
 * the dimmed page or Escape) keeps what was typed. With `warning`, a red line asks for the demographics (Generate
 * Note without a patient). iPhone: a sheet that hugs its fields; iPad: the panel from the right.
 */

export type PatientSex = 'male' | 'female' | 'other';

export interface PatientInfo {
  firstName: string;
  lastName: string;
  /** MM/DD/YYYY */
  dob: string;
  sex: PatientSex | '';
}

export const emptyPatient: PatientInfo = { firstName: '', lastName: '', dob: '', sex: '' };

/** Whether any demographic is filled in (what Generate Note needs) */
export const hasDemographics = (p: PatientInfo | null | undefined) =>
  !!p && !!(p.firstName.trim() || p.lastName.trim() || p.dob || p.sex);

/** "Mary Johnson" (or "" with no name) */
export const patientName = (p: PatientInfo | null | undefined) => (p ? [p.firstName.trim(), p.lastName.trim()].filter(Boolean).join(' ') : '');

/** Typing a date of birth: digits only, shown as MM/DD/YYYY */
const maskDob = (text: string) => {
  const d = text.replace(/\D/g, '').slice(0, 8);
  if (d.length > 4) return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
  if (d.length > 2) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return d;
};

/** A real past date, from 1900 */
const validDob = (dob: string) => {
  if (dob.length !== 10) return false;
  const [mm, dd, yyyy] = dob.split('/').map(Number);
  const b = new Date(yyyy, mm - 1, dd);
  return b.getFullYear() === yyyy && b.getMonth() === mm - 1 && b.getDate() === dd && yyyy >= 1900 && b <= new Date();
};

/** Age in whole years from a valid date of birth, else null */
export const ageFromDob = (dob: string) => {
  if (!validDob(dob)) return null;
  const [mm, dd, yyyy] = dob.split('/').map(Number);
  const t = new Date();
  let age = t.getFullYear() - yyyy;
  if (t.getMonth() + 1 < mm || (t.getMonth() + 1 === mm && t.getDate() < dd)) age--;
  return age;
};

const SEX_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

export interface PatientInfoDrawerProps {
  device?: Exclude<DrawerDevice, 'web'>;
  open?: boolean;
  /** The patient when it opens (the fields start from it) */
  patient?: PatientInfo | null;
  /** Called when the drawer closes, with what was typed */
  onClose?: (patient: PatientInfo) => void;
  /** "Please add demographic data about this patient to generate the note" under the title */
  warning?: boolean;
  /** Cover the nearest positioned parent instead of the window (inside a device frame) */
  contained?: boolean;
  className?: string;
}

export const PatientInfoDrawer = ({ device = 'iphone', open = false, patient, onClose, warning = false, contained = false, className = '' }: PatientInfoDrawerProps) => {
  const [draft, setDraft] = useState<PatientInfo>(patient ?? emptyPatient);
  const [dobError, setDobError] = useState(false);
  const [dobHint, setDobHint] = useState(false);
  // Each time it opens, start from the patient as it is
  useEffect(() => {
    if (!open) return;
    setDraft(patient ?? emptyPatient);
    setDobError(false);
    setDobHint(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // The warning goes once something is filled in
  const showWarning = warning && !hasDemographics(draft);
  const set = (part: Partial<PatientInfo>) => setDraft((d) => ({ ...d, ...part }));
  const age = ageFromDob(draft.dob);
  const close = () => onClose?.({ ...draft, firstName: draft.firstName.trim(), lastName: draft.lastName.trim() });

  return (
    <Drawer
      device={device}
      open={open}
      onClose={close}
      contained={contained}
      icon="none"
      title="Patient"
      search={false}
      filter={false}
      className={['is-patient-drawer', `is-patient-drawer--${device}`, showWarning && 'is-patient-drawer--warning', className].filter(Boolean).join(' ')}
    >
      {showWarning && <p className="is-patient-drawer__warning">Please add demographic data about this patient to generate the note</p>}
      <div className="is-patient-drawer__fields">
        <div className="is-patient-drawer__row">
          <label className="is-patient-field">
            <span className="is-patient-field__label">First name</span>
            <input
              className="is-patient-field__input"
              value={draft.firstName}
              onChange={(e) => set({ firstName: e.target.value })}
              placeholder="e.g. Mary"
              autoComplete="off"
              autoCapitalize="words"
            />
          </label>
          <label className="is-patient-field">
            <span className="is-patient-field__label">Last name</span>
            <input
              className="is-patient-field__input"
              value={draft.lastName}
              onChange={(e) => set({ lastName: e.target.value })}
              placeholder="e.g. Johnson"
              autoComplete="off"
              autoCapitalize="words"
            />
          </label>
        </div>
        <div className="is-patient-drawer__row">
          <div className={`is-patient-field${dobError ? ' is-patient-field--error' : ''}`}>
            <span className="is-patient-field__label">
              <label htmlFor="is-patient-dob">Date of Birth</label>
              {dobError && (
                <span className="is-patient-field__hint">
                  <button type="button" aria-label="Why is this date wrong?" onClick={() => setDobHint((v) => !v)}>
                    <Icon name="alert-flat" size={12} />
                  </button>
                  {dobHint && <span className="is-patient-field__tip" role="tooltip">Please insert a valid Date of Birth</span>}
                </span>
              )}
            </span>
            <input
              id="is-patient-dob"
              className="is-patient-field__input"
              value={draft.dob}
              inputMode="numeric"
              placeholder="MM/DD/YYYY"
              autoComplete="off"
              onFocus={() => {
                setDobError(false);
                setDobHint(false);
              }}
              onChange={(e) => set({ dob: maskDob(e.target.value) })}
              onBlur={() => setDobError(draft.dob.length > 0 && !validDob(draft.dob))}
            />
          </div>
          <div className="is-patient-field">
            <span className="is-patient-field__label">Age</span>
            <span className={`is-patient-field__value${age === null ? ' is-patient-field__value--empty' : ''}`}>{age ?? '-'}</span>
          </div>
        </div>
        <div className="is-patient-field">
          <span className="is-patient-field__label">Sex</span>
          <Dropdown
            device={device}
            width="100%"
            placement="top"
            options={SEX_OPTIONS}
            value={draft.sex || null}
            onChange={(v) => set({ sex: v as PatientSex })}
            placeholder="Select Sex"
            aria-label="Sex"
            visibleRows={3}
          />
        </div>
      </div>
    </Drawer>
  );
};
