import type { AppointmentStatusValue } from '../../components/AppointmentStatus/AppointmentStatus';
import type { ScheduleSideBarAppointment } from '../../components/ScheduleSideBar/ScheduleSideBar';
import { NON_INTEGRATED_DEPARTMENTS, NON_INTEGRATED_PROVIDERS } from './nonIntegratedFilters';

/*
 * Sample appointments for the non-integrated Schedule, one list per day: today and the 4 days before it (2 to 12
 * appointments a day; days further back repeat them). Non-integrated statuses only: Note in Progress, Note in
 * Review, Copied to EHR — only today has notes still in progress or in review (the Pending tab). Days after today
 * have none (the empty state).
 */
type Row = { name: string; time: string; status: AppointmentStatusValue; sex: string; dateOfBirth: string; age: number };

const DAYS: Row[][] = [
  // Today: 6 appointments
  [
    { name: 'Owen Moreau', time: '8:00 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '02/27/1946', age: 80 },
    { name: 'Elena Sullivan', time: '8:20 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '09/07/1947', age: 79 },
    { name: 'Sofia Nakamura', time: '8:40 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '02/08/1993', age: 33 },
    { name: 'Mei Nakamura', time: '9:00 AM', status: 'note-in-review', sex: 'Female', dateOfBirth: '10/04/1947', age: 79 },
    { name: 'Tessa Underwood', time: '9:20 AM', status: 'note-in-review', sex: 'Female', dateOfBirth: '01/19/2014', age: 12 },
    { name: 'Marcus Hayes', time: '9:40 AM', status: 'note-in-progress', sex: 'Male', dateOfBirth: '09/28/1945', age: 81 },
  ],
  // 1 day ago: 12 appointments
  [
    { name: 'Chloe Nakamura', time: '8:00 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '09/04/1958', age: 68 },
    { name: 'Caleb Carvalho', time: '8:20 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '02/19/1963', age: 63 },
    { name: 'Elena Dawson', time: '8:40 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '12/03/2010', age: 16 },
    { name: 'Rosa Greene', time: '9:00 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '11/18/2003', age: 23 },
    { name: 'Hugo Okafor', time: '9:20 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '08/12/2014', age: 12 },
    { name: 'Elijah Brennan', time: '9:40 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '12/25/1963', age: 62 },
    { name: 'Sofia Sullivan', time: '10:30 AM', status: 'note-in-review', sex: 'Female', dateOfBirth: '09/16/1978', age: 48 },
    { name: 'Luis Okafor', time: '10:50 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '10/03/1976', age: 50 },
    { name: 'Ivy Nakamura', time: '11:10 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '06/05/1961', age: 65 },
    { name: 'Omar Bennett', time: '11:30 AM', status: 'note-in-progress', sex: 'Male', dateOfBirth: '09/19/1949', age: 77 },
    { name: 'Hugo Whitaker', time: '11:50 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '10/16/1984', age: 42 },
    { name: 'Theo Carvalho', time: '12:10 PM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '05/16/1951', age: 75 },
  ],
  // 2 days ago: 2 appointments
  [
    { name: 'Priya Young', time: '8:00 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '11/19/1979', age: 47 },
    { name: 'Victor Whitaker', time: '8:20 AM', status: 'note-in-review', sex: 'Male', dateOfBirth: '11/12/1989', age: 37 },
  ],
  // 3 days ago: 9 appointments
  [
    { name: 'Clara Lopez', time: '8:00 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '10/04/1961', age: 65 },
    { name: 'Marcus Greene', time: '8:20 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '03/24/1976', age: 50 },
    { name: 'Ruth Moreau', time: '8:40 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '02/06/2003', age: 23 },
    { name: 'Felix Reyes', time: '9:00 AM', status: 'note-in-review', sex: 'Male', dateOfBirth: '03/27/1975', age: 51 },
    { name: 'Caleb Ibarra', time: '9:20 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '06/22/1993', age: 33 },
    { name: 'Elijah Ellis', time: '9:40 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '03/05/1950', age: 76 },
    { name: 'Naomi Hayes', time: '10:30 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '08/27/1941', age: 85 },
    { name: 'Hannah Jensen', time: '10:50 AM', status: 'note-in-progress', sex: 'Female', dateOfBirth: '03/14/1940', age: 86 },
    { name: 'Arjun Sullivan', time: '11:10 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '03/23/1980', age: 46 },
  ],
  // 4 days ago: 4 appointments
  [
    { name: 'Clara Haddad', time: '8:00 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '07/13/2011', age: 15 },
    { name: 'Felix Dawson', time: '8:20 AM', status: 'copied-to-ehr', sex: 'Male', dateOfBirth: '11/13/2001', age: 25 },
    { name: 'Isabel Castillo', time: '8:40 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '08/06/1966', age: 60 },
    { name: 'Zoe Tanaka', time: '9:00 AM', status: 'copied-to-ehr', sex: 'Female', dateOfBirth: '02/01/1946', age: 80 },
  ],
];

/** How many days the samples cover: today and the 4 before it */
export const SAMPLE_DAYS = DAYS.length;

/** Pending: the notes not yet copied to the EHR (in progress or in review), today's and the days before */
export const pendingNotes = (): ScheduleSideBarAppointment[] =>
  Array.from({ length: DAYS.length }, (_, n) => scheduleForDay(n)).flat().filter((a) => a.status !== 'copied-to-ehr');

/** The appointments for a day `daysAgo` days before today (0 = today) */

export const scheduleForDay = (daysAgo: number): ScheduleSideBarAppointment[] =>
  DAYS[((daysAgo % DAYS.length) + DAYS.length) % DAYS.length].map((r, i) => ({
    ...r,
    id: `d${daysAgo}-${i}`,
    integrated: false,
    appointmentType: 'Office Visit',
    department: NON_INTEGRATED_DEPARTMENTS[(daysAgo * 7 + i * 3) % NON_INTEGRATED_DEPARTMENTS.length],
    provider: NON_INTEGRATED_PROVIDERS[(daysAgo * 11 + i * 5) % NON_INTEGRATED_PROVIDERS.length],
  }));
