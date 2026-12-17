/** Human-readable reference for the Patient chip, shown in "Show code". */
import { asComment } from '../Button/Button.docs';
import type { PatientChipDevice } from './PatientChip';

export const patientChipSpecComment = (device: PatientChipDevice = 'iphone') =>
  asComment([
    `Patient chip · ${device === 'ipad' ? 'iPad' : 'iPhone'}`,
    '',
    `  Button      Secondary, rounded, ${
      device === 'ipad' ? 'Big: 50px, padding 16, gap 8, 20px icon, 14px' : 'Small: 30px, padding 10, gap 5, 14px icon, 12px'
    }`,
    '  Content     icon/patient flat + "Patient" (Figtree SemiBold, high contrast)',
  ]);
