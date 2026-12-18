import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AnimatedIcon } from '../../icons/AnimatedIcon';
import type { AnimatedIconName } from '../../icons/animatedIcons';
import './AppointmentStatus.css';

/*
 * Appointment Status — Figma "Appointment Status" (1067:23721). Two parts:
 *   AppointmentStatusIcon   the 20px status icon (Figma "Appointment Status Icons")
 *   AppointmentStatus       the icon with its label (Figma "Appointment Status")
 * Each has two states (Figma "State"): Default, and Selected — for a selected row on the inverted background, drawn
 * with the Secondary variables (Foreground Secondary, Status Background / Foreground Secondary).
 * Colours are the Figma variables (Foreground and Status), so light and dark mode follow data-theme.
 */

export type AppointmentStatusValue =
  | 'new-note'
  | 'not-checked-in'
  | 'checked-in'
  | 'checked-out'
  | 'note-in-progress'
  | 'note-in-review'
  | 'sent-to-ehr'
  | 'copied-to-ehr'
  | 'signed-in-ehr'
  | 'failed';

/** The statuses in Figma order, with their labels */
export const appointmentStatuses: { value: AppointmentStatusValue; label: string }[] = [
  { value: 'new-note', label: 'New Note' },
  { value: 'not-checked-in', label: 'Not Checked-in' },
  { value: 'checked-in', label: 'Checked-in' },
  { value: 'checked-out', label: 'Checked-out' },
  { value: 'note-in-progress', label: 'Note in Progress' },
  { value: 'note-in-review', label: 'Note in Review' },
  { value: 'sent-to-ehr', label: 'Sent to EHR' },
  { value: 'copied-to-ehr', label: 'Copied to EHR' },
  { value: 'signed-in-ehr', label: 'Signed in EHR' },
  { value: 'failed', label: 'Failed' },
];

export const appointmentStatusLabel = (status: AppointmentStatusValue) =>
  appointmentStatuses.find((s) => s.value === status)?.label ?? status;

/* ---------- Icon artwork (20 × 20, exported from the Figma components) ---------- */

/** Dotted circle (Figma "Circle (Stroke)"): 1px dots, evenly spaced around a 20px circle */
const DottedCircle = () => (
  <circle className="is-apt-stroke-mid" cx="10" cy="10" r="9.5" pathLength="60" strokeDasharray="1.05 0.95" />
);

/** Each status's artwork; a function when it needs an id (for a mask), given one unique to the icon */
const artwork: Record<AppointmentStatusValue, ReactNode | ((id: string) => ReactNode)> = {
  // High contrast: patient in a dotted rounded square
  'new-note': (
    <>
      <rect className="is-apt-stroke-hi" x="0.5" y="0.5" width="19" height="19" rx="2.5" strokeDasharray="1 1" />
      <path className="is-apt-fill-hi" d="M10.0001 10.88C11.5668 10.88 13.0005 11.4348 14.1051 12.3538C15.4838 13.501 14.2401 15.28 12.4267 15.28H7.57253C5.75927 15.2798 4.51635 13.5009 5.89505 12.3538C6.99964 11.4349 8.43329 10.88 10.0001 10.88Z" />
      <path className="is-apt-fill-hi" d="M10.0001 4.71997C11.497 4.72012 12.7108 5.90203 12.7108 7.35997C12.7108 8.81791 11.497 9.99983 10.0001 9.99997C8.50293 9.99997 7.28927 8.818 7.28927 7.35997C7.28927 5.90194 8.50293 4.71997 10.0001 4.71997Z" />
    </>
  ),
  // Medium contrast: patient in a dotted circle
  'not-checked-in': (
    <>
      <path className="is-apt-fill-mid" d="M10.0001 10.88C11.5668 10.88 13.0005 11.4348 14.1051 12.3538C15.4838 13.501 14.2401 15.28 12.4267 15.28H7.57253C5.75927 15.2798 4.51635 13.5009 5.89505 12.3538C6.99964 11.4349 8.43329 10.88 10.0001 10.88Z" />
      <path className="is-apt-fill-mid" d="M10.0001 4.71997C11.497 4.72012 12.7108 5.90203 12.7108 7.35997C12.7108 8.81791 11.497 9.99983 10.0001 9.99997C8.50293 9.99997 7.28927 8.818 7.28927 7.35997C7.28927 5.90194 8.50293 4.71997 10.0001 4.71997Z" />
      <DottedCircle />
    </>
  ),
  // High contrast: patient in a circle
  'checked-in': (
    <>
      <path className="is-apt-stroke-hi" d="M10 0.5C15.2467 0.5 19.5 4.75329 19.5 10C19.5 15.2467 15.2467 19.5 10 19.5C4.75329 19.5 0.5 15.2467 0.5 10C0.5 4.75329 4.75329 0.5 10 0.5Z" />
      <path className="is-apt-fill-hi" d="M10.0001 10.88C11.5668 10.88 13.0005 11.4348 14.1051 12.3538C15.4838 13.501 14.2401 15.28 12.4267 15.28H7.57253C5.75927 15.2798 4.51635 13.5009 5.89505 12.3538C6.99964 11.4349 8.43329 10.88 10.0001 10.88Z" />
      <path className="is-apt-fill-hi" d="M10.0001 4.71997C11.497 4.72012 12.7108 5.90203 12.7108 7.35997C12.7108 8.81791 11.497 9.99983 10.0001 9.99997C8.50293 9.99997 7.28927 8.818 7.28927 7.35997C7.28927 5.90194 8.50293 4.71997 10.0001 4.71997Z" />
    </>
  ),
  // Medium contrast: dotted circle with a dotted diagonal through the patient
  'checked-out': (
    <>
      <DottedCircle />
      <path className="is-apt-fill-mid" d="M10.0001 10.88C11.5668 10.88 13.0005 11.4348 14.1051 12.3538C15.4838 13.501 14.2401 15.28 12.4267 15.28H7.57253C5.75927 15.2798 4.51635 13.5009 5.89505 12.3538C6.99964 11.4349 8.43329 10.88 10.0001 10.88Z" />
      <path className="is-apt-fill-mid" d="M10.0001 4.71997C11.497 4.72012 12.7108 5.90203 12.7108 7.35997C12.7108 8.81791 11.497 9.99983 10.0001 9.99997C8.50293 9.99997 7.28927 8.818 7.28927 7.35997C7.28927 5.90194 8.50293 4.71997 10.0001 4.71997Z" />
      <path className="is-apt-fill-mid" d="M4.44356 14.8492L5.15067 15.5563L4.45668 16.2503L3.74957 15.5432L4.44356 14.8492ZM5.83084 13.4619L6.53795 14.1691L5.84396 14.863L5.13686 14.1559L5.83084 13.4619ZM7.21812 12.0747L7.92523 12.7818L7.23124 13.4758L6.52414 12.7686L7.21812 12.0747ZM8.60541 10.6874L9.31251 11.3945L8.61922 12.0878L7.91211 11.3807L8.60541 10.6874ZM9.99338 9.2994L10.7005 10.0065L10.0065 10.7005L9.29939 9.99339L9.99338 9.2994ZM11.3807 7.91212L12.0878 8.61923L11.3938 9.31322L10.6867 8.60611L11.3807 7.91212ZM12.7679 6.52484L13.4751 7.23195L12.7811 7.92593L12.074 7.21883L12.7679 6.52484ZM14.1552 5.13756L14.8623 5.84466L14.169 6.53796L13.4619 5.83085L14.1552 5.13756ZM15.5432 3.74958L16.2503 4.45669L15.5563 5.15068L14.8492 4.44357L15.5432 3.74958Z" />
    </>
  ),
  // High contrast: the iScribe waves in a circle
  'note-in-progress': (
    <>
      <path className="is-apt-stroke-hi" d="M10 0.5C15.2467 0.5 19.5 4.75329 19.5 10C19.5 15.2467 15.2467 19.5 10 19.5C4.75329 19.5 0.5 15.2467 0.5 10C0.5 4.75329 4.75329 0.5 10 0.5Z" />
      <path className="is-apt-fill-hi" fillRule="evenodd" d="M15.8292 10.0559C12.6051 6.61625 7.39494 6.61625 4.17082 10.0559C3.91386 10.33 3.48485 10.3425 3.21259 10.0837C2.94033 9.82501 2.92793 9.39304 3.18489 9.1189C6.94405 5.10848 13.056 5.10848 16.8151 9.1189C17.0721 9.39304 17.0597 9.82502 16.7874 10.0838C16.5151 10.3425 16.0861 10.33 15.8292 10.0559Z" />
      <path className="is-apt-fill-hi" fillRule="evenodd" d="M14.1377 11.8664C11.8488 9.42453 8.15498 9.42453 5.86614 11.8664C5.60918 12.1405 5.18016 12.153 4.9079 11.8943C4.63565 11.6355 4.62324 11.2036 4.8802 10.9294C7.7041 7.91676 12.2997 7.91676 15.1236 10.9294C15.3806 11.2036 15.3682 11.6355 15.0959 11.8943C14.8236 12.153 14.3946 12.1405 14.1377 11.8664Z" />
      <path className="is-apt-fill-hi" fillRule="evenodd" d="M12.4416 13.6749C11.0892 12.2322 8.9138 12.2322 7.56144 13.6749C7.30448 13.949 6.87546 13.9615 6.60321 13.7028C6.33095 13.444 6.31856 13.0121 6.57552 12.7379C8.46293 10.7244 11.5401 10.7244 13.4275 12.7379C13.6845 13.0121 13.6721 13.444 13.3998 13.7028C13.1275 13.9615 12.6985 13.949 12.4416 13.6749Z" />
    </>
  ),
  // High contrast: a note (four lines in a rounded frame) in a dotted circle
  'note-in-review': (
    <path className="is-apt-fill-hi" fillRule="evenodd" d="M10.4902 19.9873C10.3278 19.9951 10.1644 20 10 20C9.83529 20 9.67155 19.9952 9.50879 19.9873L9.55762 18.9893C9.70411 18.9963 9.85159 19 10 19C10.1484 19 10.2959 18.9963 10.4424 18.9893L10.4902 19.9873Z M7.81152 18.7324C8.09503 18.8032 8.38409 18.8601 8.67773 18.9033L8.53223 19.8916C8.20583 19.8436 7.88468 19.7799 7.56934 19.7012L7.81152 18.7324Z M12.4297 19.7012C12.1143 19.7799 11.7932 19.8436 11.4668 19.8916L11.3223 18.9033C11.6159 18.8601 11.905 18.8032 12.1885 18.7324L12.4297 19.7012Z M6.15137 18.1387C6.4163 18.2642 6.68851 18.377 6.9668 18.4766L6.79785 18.9463L6.62988 19.416C6.32039 19.3052 6.01816 19.1796 5.72363 19.04L6.15137 18.1387Z M14.2754 19.04C13.9808 19.1796 13.6787 19.3053 13.3691 19.416L13.2012 18.9473L13.0332 18.4766C13.3115 18.377 13.5837 18.2642 13.8486 18.1387L14.2754 19.04Z M4.63867 17.2295C4.87482 17.4049 5.12003 17.5697 5.37305 17.7217L5.11523 18.1494L4.8584 18.5781C4.57707 18.4091 4.30443 18.2272 4.04199 18.0322L4.63867 17.2295Z M15.957 18.0322C15.6946 18.2272 15.422 18.4092 15.1406 18.5781L15.0801 18.4766L14.8838 18.1504L14.627 17.7217C14.88 17.5697 15.1252 17.4049 15.3613 17.2295L15.957 18.0322Z M3.33105 16.0439C3.52908 16.2623 3.73769 16.4709 3.95605 16.6689L3.28418 17.4082C3.04193 17.1885 2.81052 16.9571 2.59082 16.7148L3.33105 16.0439Z M17.4082 16.7148C17.1885 16.9571 16.9571 17.1885 16.7148 17.4082L16.0439 16.6689C16.2623 16.4709 16.4709 16.2623 16.6689 16.0439L17.4082 16.7148Z M2.27832 14.627C2.43029 14.88 2.59509 15.1252 2.77051 15.3613L1.9668 15.957C1.77185 15.6946 1.58984 15.422 1.4209 15.1406L2.27832 14.627Z M18.1494 14.8838L18.5781 15.1406C18.4092 15.422 18.2272 15.6946 18.0322 15.957L17.2295 15.3613C17.4049 15.1252 17.5697 14.88 17.7217 14.627L18.1494 14.8838Z M1.52344 13.0332C1.62303 13.3115 1.73581 13.5837 1.86133 13.8486L1.40918 14.0615L0.958984 14.2754C0.819459 13.9809 0.693745 13.6786 0.583008 13.3691L1.52344 13.0332Z M19.416 13.3691C19.3053 13.6787 19.1796 13.9808 19.04 14.2754L18.1387 13.8486C18.2642 13.5837 18.377 13.3115 18.4766 13.0332L19.416 13.3691Z M1.09668 11.3223C1.13987 11.6159 1.19678 11.905 1.26758 12.1885L0.297852 12.4297C0.21914 12.1144 0.155398 11.7932 0.107422 11.4668L1.09668 11.3223Z M19.8916 11.4668C19.8436 11.7932 19.7799 12.1143 19.7012 12.4297L18.7324 12.1885C18.8032 11.905 18.8601 11.6159 18.9033 11.3223L19.8916 11.4668Z M1.01074 9.55762C1.00366 9.70411 1 9.85159 1 10C1 10.1484 1.00366 10.2959 1.01074 10.4424L0.0117188 10.4902C0.00387813 10.3278 0 10.1644 0 10C0 9.83531 0.00384693 9.67153 0.0117188 9.50879L1.01074 9.55762Z M20 10C20 10.1644 19.9951 10.3278 19.9873 10.4902L18.9893 10.4424C18.9963 10.2959 19 10.1484 19 10C19 9.85159 18.9963 9.70411 18.9893 9.55762L19.9873 9.50879C19.9952 9.67155 20 9.83529 20 10Z M1.26758 7.81152C1.19678 8.09503 1.13987 8.38409 1.09668 8.67773L0.107422 8.53223C0.155429 8.20586 0.219111 7.88465 0.297852 7.56934L1.26758 7.81152Z M19.7012 7.56934C19.7799 7.88468 19.8436 8.20583 19.8916 8.53223L18.9033 8.67773C18.8601 8.38409 18.8032 8.09503 18.7324 7.81152L19.7012 7.56934Z M1.09375 5.78809L1.86133 6.15137C1.73581 6.4163 1.62303 6.68851 1.52344 6.9668L1.05273 6.79785L0.583008 6.62988C0.69377 6.32042 0.819438 6.01814 0.958984 5.72363L1.09375 5.78809Z M19.04 5.72363C19.1796 6.01816 19.3052 6.32039 19.416 6.62988L18.9473 6.79883L18.9463 6.79785L18.4766 6.9668C18.377 6.68851 18.2642 6.4163 18.1387 6.15137L18.9062 5.78809L19.04 5.72363Z M1.96777 4.04297L2.77051 4.63867C2.59509 4.87482 2.43029 5.12003 2.27832 5.37305L1.84961 5.11523L1.4209 4.8584C1.58985 4.57709 1.77184 4.30442 1.9668 4.04199L1.96777 4.04297Z M18.0322 4.04199C18.2272 4.30443 18.4091 4.57707 18.5781 4.8584L18.1504 5.11621L18.1494 5.11523L17.7217 5.37305C17.5697 5.12003 17.4049 4.87482 17.2295 4.63867L18.0322 4.04199Z M3.95605 3.33105C3.7377 3.52908 3.52908 3.7377 3.33105 3.95605L2.59082 3.28418C2.81053 3.04194 3.04194 2.81053 3.28418 2.59082L3.95605 3.33105Z M16.7148 2.59082C16.9571 2.81052 17.1885 3.04193 17.4082 3.28418L16.6689 3.95605C16.4709 3.7377 16.2623 3.52908 16.0439 3.33105L16.7148 2.59082Z M5.11621 1.84961L5.37305 2.27832C5.12003 2.43029 4.87482 2.59509 4.63867 2.77051L4.04297 1.96777L4.04199 1.9668C4.30442 1.77184 4.57709 1.58985 4.8584 1.4209L5.11621 1.84961Z M15.1406 1.4209C15.422 1.58984 15.6946 1.77185 15.957 1.9668L15.3613 2.77051C15.1252 2.59509 14.88 2.43029 14.627 2.27832L15.1406 1.4209Z M6.9668 1.52344C6.68851 1.62303 6.4163 1.73581 6.15137 1.86133L5.72363 0.958984C6.01814 0.819438 6.32042 0.69377 6.62988 0.583008L6.9668 1.52344Z M13.3691 0.583008C13.6786 0.693745 13.9809 0.819459 14.2754 0.958984L13.8486 1.86133C13.5837 1.73581 13.3115 1.62303 13.0332 1.52344L13.2168 1.01074L13.3691 0.583008Z M8.67773 1.09668C8.38409 1.13987 8.09503 1.19678 7.81152 1.26758L7.56934 0.297852C7.88465 0.219111 8.20586 0.155429 8.53223 0.107422L8.67773 1.09668Z M11.4668 0.107422C11.7932 0.155398 12.1144 0.21914 12.4297 0.297852L12.1885 1.26758C11.905 1.19678 11.6159 1.13987 11.3223 1.09668L11.4668 0.107422Z M10.4902 0.0117188L10.4424 1.01074C10.2959 1.00366 10.1484 1 10 1C9.85159 1 9.70411 1.00366 9.55762 1.01074L9.50879 0.0117188C9.67153 0.00384693 9.83531 0 10 0C10.1644 0 10.3278 0.00387813 10.4902 0.0117188Z M12.4033 12.3604C12.6513 12.3608 12.8533 12.5625 12.8535 12.8105C12.8535 13.0588 12.6514 13.2603 12.4033 13.2607H7.59766C7.34913 13.2607 7.14746 13.0591 7.14746 12.8105C7.1477 12.5622 7.34927 12.3604 7.59766 12.3604H12.4033Z M12.4033 10.4873C12.6514 10.4878 12.8534 10.6894 12.8535 10.9375C12.8533 11.1855 12.6513 11.3872 12.4033 11.3877H7.59766C7.34929 11.3877 7.14773 11.1858 7.14746 10.9375C7.14757 10.6891 7.34919 10.4873 7.59766 10.4873H12.4033Z M12.4033 8.61328C12.6514 8.61377 12.8534 8.81534 12.8535 9.06348C12.8534 9.31159 12.6514 9.51318 12.4033 9.51367H7.59766C7.34921 9.51367 7.14759 9.31189 7.14746 9.06348C7.14757 8.81504 7.34919 8.61328 7.59766 8.61328H12.4033Z M12.4033 6.73926C12.6514 6.73975 12.8534 6.94132 12.8535 7.18945C12.8535 7.43768 12.6514 7.63916 12.4033 7.63965H7.59766C7.34913 7.63965 7.14746 7.43798 7.14746 7.18945C7.14757 6.94101 7.34919 6.73926 7.59766 6.73926H12.4033Z M12.9043 4.71094C13.9128 4.81338 14.7002 5.66468 14.7002 6.7002V13.2998L14.6895 13.5049C14.5937 14.4459 13.8454 15.1945 12.9043 15.29L12.7002 15.2998H7.2998C6.1954 15.2997 5.29994 14.4042 5.2998 13.2998V6.7002C5.2998 5.66462 6.08713 4.81329 7.0957 4.71094L7.2998 4.7002H12.7002L12.9043 4.71094ZM7.2998 5.60059C6.69238 5.60068 6.2002 6.09274 6.2002 6.7002V13.2998C6.20033 13.9071 6.69246 14.4003 7.2998 14.4004H12.7002C13.3074 14.4002 13.7997 13.9071 13.7998 13.2998V6.7002C13.7998 6.09281 13.3075 5.6008 12.7002 5.60059H7.2998Z" />
  ),
  // Positive: "send" on a green disc. The plane is drawn exactly as in the "sent-to-ehr" animation
  // (a thin round-cornered line on its 240 grid), so the animation hands back to this icon without a jump.
  'sent-to-ehr': (
    <>
      <path className="is-apt-fill-bg-positive" fillRule="evenodd" d="M10 0C15.5228 0 20 4.47715 20 10C20 15.5228 15.5228 20 10 20C4.47715 20 0 15.5228 0 10C0 4.47715 4.47715 0 10 0Z" />
      <svg width="20" height="20" viewBox="0 0 240 240" className="is-apt-plane">
        <g transform="translate(114.387 123.627)">
          <path d="M44.8 -42.2L11.8 50L-6.6 8.4L-48 -10Z" />
          <path d="M44.8 -42.2L-6.6 8.4" />
        </g>
      </svg>
    </>
  ),
  // Positive: "copy" on a green disc. The squares are drawn exactly as the first and last frame of the
  // "copied-to-ehr" animation (two 62px rounded squares on its 240 grid; the back one cut away by a 72px,
  // 13px-radius square around the front one), so the animation and the icon match.
  'copied-to-ehr': (id) => (
    <>
      <path className="is-apt-fill-bg-positive" fillRule="evenodd" d="M10 0C15.5228 0 20 4.47715 20 10C20 15.5228 15.5228 20 10 20C4.47715 20 0 15.5228 0 10C0 4.47715 4.47715 0 10 0Z" />
      <svg width="20" height="20" viewBox="0 0 240 240" className="is-apt-squares">
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="240">
          <rect width="240" height="240" fill="white" />
          <rect x="74" y="92" width="72" height="72" rx="13" fill="black" />
        </mask>
        <rect x="97" y="79" width="62" height="62" rx="8" mask={`url(#${id})`} />
        <rect x="79" y="97" width="62" height="62" rx="8" />
      </svg>
    </>
  ),
  // Positive: a check in a seal on a green disc (its check keeps Status / Foreground / Positive when selected)
  'signed-in-ehr': (
    <>
      <path className="is-apt-fill-bg-positive" fillRule="evenodd" d="M10 0C15.5228 0 20 4.47715 20 10C20 15.5228 15.5228 20 10 20C4.47715 20 0 15.5228 0 10C0 4.47715 4.47715 0 10 0Z" />
      <path className="is-apt-fill-fg-positive-fixed" d="M12.5085 7.87181C12.6841 7.69643 12.9695 7.69646 13.1452 7.87181C13.3207 8.04747 13.3206 8.33281 13.1452 8.50853L9.20769 12.4451L6.85417 10.0915C6.67883 9.91576 6.67856 9.63042 6.85417 9.45482C7.0298 9.27947 7.31521 9.27956 7.49089 9.45482L9.20769 11.1716L12.5085 7.87181Z" />
      <path className="is-apt-fill-fg-positive-fixed" fillRule="evenodd" d="M8.71843 3.65111C9.26679 2.62704 10.7345 2.62704 11.2829 3.65111C11.4343 3.93295 11.7932 4.02891 12.0651 3.86009C13.0518 3.24804 14.3226 3.98172 14.2858 5.14232C14.2758 5.46224 14.5381 5.72471 14.8581 5.71458C16.0188 5.67779 16.7536 6.94951 16.1413 7.93626C15.9724 8.20842 16.0679 8.56729 16.3503 8.71849C17.3735 9.26712 17.3739 10.7346 16.3503 11.2829C16.0679 11.4342 15.9723 11.793 16.1413 12.0652C16.7527 13.0518 16.0184 14.3226 14.8581 14.2859C14.5381 14.2758 14.2757 14.5381 14.2858 14.8581C14.3226 16.0185 13.0518 16.7528 12.0651 16.1413C11.7929 15.9724 11.4341 16.0679 11.2829 16.3503C10.7346 17.3739 9.26706 17.3736 8.71843 16.3503C8.56723 16.068 8.20836 15.9725 7.9362 16.1413C6.94944 16.7536 5.67772 16.0188 5.71452 14.8581C5.72464 14.5382 5.46217 14.2759 5.14226 14.2859C3.98165 14.3227 3.24796 13.0519 3.86003 12.0652C4.02885 11.7932 3.93288 11.4344 3.65105 11.2829C2.62698 10.7346 2.62698 9.26685 3.65105 8.71849C3.9331 8.56729 4.02849 8.20829 3.86003 7.93626C3.24757 6.94949 3.98152 5.67779 5.14226 5.71458C5.46207 5.72455 5.72449 5.46214 5.71452 5.14232C5.67772 3.98158 6.94942 3.24763 7.9362 3.86009C8.20824 4.02855 8.56724 3.93317 8.71843 3.65111ZM10.4899 4.07591C10.2808 3.68538 9.72052 3.68538 9.5114 4.07591C9.11484 4.816 8.1751 5.06727 7.46159 4.62474C7.08524 4.39117 6.60075 4.67126 6.61491 5.114C6.64148 5.95321 5.95315 6.64153 5.11394 6.61497C4.6712 6.60081 4.39111 7.0853 4.62468 7.46165C5.06721 8.17516 4.81592 9.11489 4.07585 9.51146C3.68532 9.72058 3.68532 10.2809 4.07585 10.49C4.81571 10.8868 5.06757 11.8264 4.62468 12.5398C4.3915 12.9161 4.67133 13.4006 5.11394 13.3865C5.95333 13.3599 6.64177 14.048 6.61491 14.8874C6.60131 15.3297 7.08546 15.61 7.46159 15.3767C8.17527 14.9337 9.11488 15.185 9.5114 15.9255C9.72074 16.3154 10.2808 16.3157 10.4899 15.9255C10.8865 15.185 11.8261 14.9336 12.5397 15.3767C12.9157 15.6091 13.4 15.3294 13.3864 14.8874C13.3595 14.0478 14.0478 13.3596 14.8874 13.3865C15.3293 13.4 15.609 12.9158 15.3766 12.5398C14.9336 11.8261 15.185 10.8865 15.9255 10.49C16.3156 10.2809 16.3153 9.7208 15.9255 9.51146C15.1849 9.11494 14.9337 8.17534 15.3766 7.46165C15.6099 7.08553 15.3296 6.60138 14.8874 6.61497C14.0479 6.64183 13.3598 5.9534 13.3864 5.114C13.4006 4.6714 12.916 4.39158 12.5397 4.62474C11.8263 5.06763 10.8867 4.81578 10.4899 4.07591Z" />
    </>
  ),
  // Alert: "alert" on a pink disc
  failed: (
    <>
      <path className="is-apt-fill-bg-alert" fillRule="evenodd" d="M10 0C15.5228 0 20 4.47715 20 10C20 15.5228 15.5228 20 10 20C4.47715 20 0 15.5228 0 10C0 4.47715 4.47715 0 10 0Z" />
      <path className="is-apt-fill-fg-alert" d="M10 11.667C10.4602 11.667 10.833 12.0398 10.833 12.5C10.833 12.9602 10.4602 13.333 10 13.333C9.53976 13.333 9.16699 12.9602 9.16699 12.5C9.167 12.0398 9.53977 11.667 10 11.667Z" />
      <path className="is-apt-fill-fg-alert" d="M10 6.66699C10.46 6.66717 10.8338 7.04002 10.834 7.5V10C10.8338 10.46 10.46 10.8338 10 10.834C9.54001 10.8338 9.16716 10.46 9.16699 10V7.5C9.16717 7.04002 9.54002 6.66717 10 6.66699Z" />
      <path className="is-apt-fill-fg-alert" fillRule="evenodd" d="M10 5C12.7614 5 15 7.23858 15 10C15 12.7614 12.7614 15 10 15C7.23858 15 5 12.7614 5 10C5 7.23858 7.23858 5 10 5ZM10 6C7.79086 6 6 7.79086 6 10C6 12.2091 7.79086 14 10 14C12.2091 14 14 12.2091 14 10C14 7.79086 12.2091 6 10 6Z" />
    </>
  ),
};

/* ---------- Icon ---------- */

export interface AppointmentStatusIconProps {
  /** Which status to show */
  status: AppointmentStatusValue;
  /** Width and height in px (Figma: 20) */
  size?: number;
  /** Accessible name. Defaults to the status label; pass "" when a visible label sits next to it. */
  title?: string;
  /**
   * Animate on arrival (default true): when the status changes to Sent to EHR or Copied to EHR, its animation
   * plays once (Foundations / Animated Icons, "sent-to-ehr" and "copied-to-ehr"). The first render is static.
   * Note in Progress plays "note-in-progress" every 2 seconds for as long as it is shown.
   */
  animate?: boolean;
  /** Figma State=Selected: for a selected row on the inverted background (Secondary colours) */
  selected?: boolean;
  className?: string;
}

/** Statuses that play a one-time animation when an appointment changes to them, on their green disc */
const arrivals: Partial<Record<AppointmentStatusValue, AnimatedIconName>> = {
  'sent-to-ehr': 'sent-to-ehr',
  'copied-to-ehr': 'copied-to-ehr',
};

/** Statuses that keep animating while shown: which animation, and how often it replays (seconds) */
const working: Partial<Record<AppointmentStatusValue, { name: AnimatedIconName; every: number }>> = {
  'note-in-progress': { name: 'note-in-progress', every: 2 },
};

/** Figma "Appointment Status Icons": the 20px icon for an appointment's status */
export const AppointmentStatusIcon = ({ status, size = 20, title, animate = true, selected = false, className: extra = '' }: AppointmentStatusIconProps) => {
  const name = title ?? appointmentStatusLabel(status);
  const className = `${selected ? 'is-apt--selected ' : ''}${extra}`;
  const uid = useId();
  const art = artwork[status];
  const drawing = (suffix: string) => (typeof art === 'function' ? art(`is-apt${uid}${suffix}`) : art);
  // Play the arrival animation once when the status becomes Sent to EHR or Copied to EHR (not when it starts there)
  const previous = useRef(status);
  const [flying, setFlying] = useState(false);
  useEffect(() => {
    if (status !== previous.current) setFlying(animate && status in arrivals);
    previous.current = status;
  }, [status, animate]);

  const arrival = flying ? arrivals[status] : undefined;
  if (arrival) {
    // The green disc stays put; the animation (240 grid, lined up with the static icon) plays on top, clipped to
    // the circle. When it ends it stays on its last frame — identical to the static icon — rather than swapping
    // back, so there is no hand-off to see. Changing the status again resets it.
    return (
      <span
        className={`is-apt-icon is-apt-flight ${className}`}
        style={{ width: size, height: size }}
        role={name ? 'img' : undefined}
        aria-label={name || undefined}
        aria-hidden={name ? undefined : true}
      >
        <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
          <path className="is-apt-fill-bg-positive" d="M10 0C15.5228 0 20 4.47715 20 10C20 15.5228 15.5228 20 10 20C4.47715 20 0 15.5228 0 10C0 4.47715 4.47715 0 10 0Z" />
        </svg>
        <AnimatedIcon
          name={arrival}
          size={size}
          className="is-apt-flight__plane"
          // The static icon, until the animation player has loaded
          fallback={
            <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
              {drawing('f')}
            </svg>
          }
        />
      </span>
    );
  }

  const work = animate ? working[status] : undefined;
  if (work) {
    // Plays now and every few seconds after; it starts and ends on the resting look, so the gaps look static
    return (
      <span
        className={`is-apt-icon is-apt-working ${className}`}
        style={{ width: size, height: size }}
        role={name ? 'img' : undefined}
        aria-label={name || undefined}
        aria-hidden={name ? undefined : true}
      >
        <AnimatedIcon
          name={work.name}
          size={size}
          repeatEvery={work.every}
          fallback={
            <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
              {drawing('f')}
            </svg>
          }
        />
      </span>
    );
  }

  return (
    <svg
      className={`is-apt-icon is-apt-icon--${status} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      role={name ? 'img' : undefined}
      aria-label={name || undefined}
      aria-hidden={name ? undefined : true}
    >
      {drawing('s')}
    </svg>
  );
};

/* ---------- Icon + label ---------- */

export interface AppointmentStatusProps {
  /** Which status to show */
  status: AppointmentStatusValue;
  /** Text next to the icon; defaults to the status name (e.g. "Sent to EHR") */
  label?: string;
  /** Play the one-time animation when the status changes to Sent to EHR or Copied to EHR (default true) */
  animate?: boolean;
  /** Figma State=Selected: for a selected row on the inverted background (Secondary colours, label included) */
  selected?: boolean;
  className?: string;
}

/** Figma "Appointment Status": the status icon followed by its label (Figtree Medium 11px, 8px apart) */
export const AppointmentStatus = ({ status, label, animate = true, selected = false, className = '' }: AppointmentStatusProps) => (
  <span className={`is-apt-status${selected ? ' is-apt--selected' : ''} ${className}`}>
    <AppointmentStatusIcon status={status} title="" animate={animate} selected={selected} />
    <span className="is-apt-status__label">{label ?? appointmentStatusLabel(status)}</span>
  </span>
);
