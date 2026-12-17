import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { PatientChip, type PatientChipProps } from './PatientChip';
import { patientChipSpecComment } from './PatientChip.docs';

const meta = {
  title: 'Components/Patient Chip',
  component: PatientChip,
  args: { device: 'iphone', label: 'Patient', onClick: fn() },
  argTypes: {
    device: { control: 'inline-radio', options: ['iphone', 'ipad'], labels: { iphone: 'iPhone', ipad: 'iPad' } },
    label: { control: 'text' },
    onClick: { table: { disable: true } },
    className: { table: { disable: true } },
  },
  parameters: {
    layout: 'centered',
    docs: {
      source: {
        transform: (_code: string, ctx: { args: PatientChipProps }) => {
          const { device = 'iphone', label = 'Patient' } = ctx.args;
          return `${patientChipSpecComment(device)}\n<PatientChip device="${device}"${
            label === 'Patient' ? '' : ` label="${label}"`
          } onClick={pickPatient} />`;
        },
      },
    },
  },
  decorators: [(Story) => <div style={{ padding: 30 }}>{Story()}</div>],
} satisfies Meta<typeof PatientChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** "Patient", before a patient is picked */
export const Default: Story = {};

/** With the patient's name */
export const WithName: Story = { name: 'With name', args: { label: 'Sarah Johnson' } };
