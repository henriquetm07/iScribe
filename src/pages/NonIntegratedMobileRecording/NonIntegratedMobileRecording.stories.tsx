import type { Meta, StoryObj } from '@storybook/react-vite';
import { NonIntegratedMobileRecording } from './NonIntegratedMobileRecording';

const meta = {
  title: 'Pages/Non-integrated Mobile Recording',
  component: NonIntegratedMobileRecording,
  // The same app as the Mobile Test (the web app at /app/): it opens on the Schedule
  args: { device: 'iphone', initialScreen: 'schedule' },
  argTypes: {
    device: { control: 'inline-radio', options: ['iphone', 'ipad'], labels: { iphone: 'iPhone', ipad: 'iPad' } },
    initialScreen: { control: 'inline-radio', options: ['schedule', 'record'], labels: { schedule: 'Schedule', record: 'Record' } },
    fullscreen: { table: { disable: true } },
  },
  parameters: { layout: 'centered', docs: { controls: false } },
  decorators: [(Story) => <div style={{ padding: 30 }}>{Story()}</div>],
  render: (args) => <NonIntegratedMobileRecording key={`${args.device}-${args.initialScreen}`} {...args} />,
} satisfies Meta<typeof NonIntegratedMobileRecording>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The iOS app for visits that aren't linked to an EHR appointment — the same app as the Mobile Test (the web app at
 * /app/), in the device's frame. It opens on the Schedule: Schedule / Pending, slide the day left / right, pull to
 * refresh, slide an appointment left to delete it (or Mark as Complete a Note in Review), and New Note opens the recorder:
 *
 * - **Record**: tap the mic in Focus Mode; tap stop, then play back, scrub, or tap the mic to record more.
 * - **Under 5 seconds**: stopping asks to keep recording a bit longer (Modal BG + Popup Message), and Generate Note waits.
 * - **The note**: drag its top edge (or scroll) up to cover the recorder — the Mini Record Widget takes over next to
 *   Patient, on the same recording — or down (drag, or pull the note down from its top) and, past a threshold, the note
 *   itself rounds and shrinks into the Add button (Review Note once the note is generated), landing with an iOS-style
 *   bounce; tap it and it grows back into the note. + on Macros, Diagnoses or
 *   Orders opens its Drawer.
 * - **Menu while recording**: the sandwich asks to stop the recording first.
 * - **Login Flow** (in the sandwich menu): the iScribe Flex sign-in screen and the free trial's email step
 *   (Figma Log In Screen). Sign in, or Send the code with a valid email, comes back to the Schedule.
 * - **Stop**: as in the web app, the + on Macros, Diagnoses and Orders turns into a spinner while the recording is
 *   processed (3s), then the note fills in.
 * - **Generate Note**: once processed, slide the Bottom Tab; the note opens in review over the recorder (Transcript ·
 *   Note, generated in 3s), and the Bottom Tab becomes Mark as Complete, which starts a new recording. Recording
 *   again from the Mini Record Widget asks first: the next note replaces this one.
 */
export const Default: Story = { name: 'Non-integrated Mobile Recording' };
