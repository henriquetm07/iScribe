import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Icon } from '../../icons/Icon';
import { Button } from '../Button/Button';
import { PatientInfoDrawer, patientName, type PatientInfo, type PatientInfoDrawerProps } from './PatientInfoDrawer';

/** Screen sizes from Figma (iPhone 375 × 812, iPad 1024 × 1366), shown smaller to fit */
const SCREEN = {
  iphone: { w: 375, h: 812, scale: 0.85, radius: 40 },
  ipad: { w: 1024, h: 1366, scale: 0.5, radius: 36 },
} as const;

/** A device screen with the Patient button; tapping it opens the drawer, closing keeps what was typed */
const Screen = (args: PatientInfoDrawerProps) => {
  const device = args.device ?? 'iphone';
  const s = SCREEN[device];
  const [open, setOpen] = useState(args.open ?? true);
  const [patient, setPatient] = useState<PatientInfo | null>(args.patient ?? null);
  return (
    <div style={{ width: s.w * s.scale, height: s.h * s.scale, flex: 'none' }}>
      <div
        style={{
          position: 'relative',
          width: s.w,
          height: s.h,
          transform: `scale(${s.scale})`,
          transformOrigin: '0 0',
          overflow: 'hidden',
          borderRadius: s.radius,
          border: '1px solid var(--is-surface-soft-contrast-background)',
          background: 'var(--is-background-base-background)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Button variant="secondary" size={device === 'ipad' ? 'big' : 'small'} rounded iconLeft={<Icon name="patient-flat" />} onClick={() => setOpen(true)}>
          {patientName(patient) || 'Patient'}
        </Button>
        <PatientInfoDrawer
          key={device}
          {...args}
          device={device}
          contained
          open={open}
          patient={patient}
          onClose={(p) => {
            setPatient(p);
            setOpen(false);
          }}
        />
      </div>
    </div>
  );
};

const meta = {
  title: 'Components/Drawer/Patient Info',
  component: PatientInfoDrawer,
  args: { device: 'iphone', open: true, warning: false },
  argTypes: {
    device: { control: 'inline-radio', options: ['iphone', 'ipad'] },
    warning: { control: 'boolean', description: 'Generate Note without a patient: the red line under the title' },
    open: { table: { disable: true } },
    patient: { table: { disable: true } },
    onClose: { table: { disable: true } },
    contained: { table: { disable: true } },
  },
  parameters: {
    docs: {
      description: {
        component:
          'Figma "Drawer - Patient Info" (3077:37631), state V.0. First name, Last name, Date of Birth (MM/DD/YYYY, checked when you leave the field), Age (from the date of birth) and Sex. Closing the drawer (×, the dimmed page or Escape) keeps what was typed; the Patient button then shows the name.',
      },
    },
  },
  render: (args) => <Screen {...args} />,
} satisfies Meta<typeof PatientInfoDrawer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const IPhone: Story = { name: 'iPhone' };

export const IPad: Story = { name: 'iPad', args: { device: 'ipad' } };

/** Generate Note without demographics: the drawer opens with the warning */
export const Warning: Story = { args: { warning: true } };

/** Filled in */
export const Filled: Story = {
  args: { patient: { firstName: 'Mary', lastName: 'Johnson', dob: '03/15/1982', sex: 'female' } },
};
