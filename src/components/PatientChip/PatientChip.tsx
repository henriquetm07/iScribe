import { Icon } from '../../icons/Icon';
import { Button } from '../Button/Button';

/*
 * Patient chip — the "Patient" button at the top of the Record screen (Figma Record Screen V3, "Patient Container").
 * A rounded Button Secondary with icon/patient flat: Small on iPhone, Big on iPad.
 */

export type PatientChipDevice = 'iphone' | 'ipad';

export interface PatientChipProps {
  device?: PatientChipDevice;
  /** Default "Patient"; the patient's name once one is picked */
  label?: string;
  onClick?: () => void;
  className?: string;
}

/**
 * Patient chip: Button Secondary, rounded (pill). iPhone: Small — 30px high, padding 10, gap 5, 14px icon, Figtree
 * SemiBold 12px. iPad: Big — 50px high, padding 16, gap 8, 20px icon, 14px.
 */
export const PatientChip = ({ device = 'iphone', label = 'Patient', onClick, className }: PatientChipProps) => (
  <Button
    variant="secondary"
    size={device === 'ipad' ? 'big' : 'small'}
    rounded
    iconLeft={<Icon name="patient-flat" />}
    onClick={onClick}
    className={className}
  >
    {label}
  </Button>
);
