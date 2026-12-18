import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { iconNames } from '../../icons/icons';
import { Toast, toastLayouts, toastSubtextDefault, type ToastProps } from './Toast';
import { toastSpecComment } from './Toast.docs';

const meta = {
  title: 'Components/Toast',
  component: Toast,
  args: { device: 'iphone', layout: 'full', showSubtext: false, subtext: toastSubtextDefault, showAction: true, onAction: fn() },
  argTypes: {
    device: { control: 'inline-radio', options: ['iphone', 'ipad', 'web'] },
    layout: { control: 'inline-radio', options: toastLayouts.map((l) => l.value) },
    icon: { control: 'select', options: iconNames },
    tone: { control: 'inline-radio', options: ['alert', 'positive'] },
    message: { control: 'text' },
    showSubtext: { control: 'boolean', name: 'Sub text', description: 'Full width only: a second line under the message', if: { arg: 'layout', eq: 'full' } },
    subtext: { control: 'text', description: 'Full width only', if: { arg: 'showSubtext', truthy: true } },
    showAction: { control: 'boolean', name: 'Action (CTA)', description: 'Full width only: show or remove the button', if: { arg: 'layout', eq: 'full' } },
    actionLabel: { control: 'text', description: 'Full width only', if: { arg: 'showAction', truthy: true } },
    onAction: { table: { disable: true } },
    className: { table: { disable: true } },
  },
  parameters: {
    layout: 'centered',
    // Full width / Compact dropdown on the canvas, next to the device tabs
    canvasSelect: { arg: 'layout', label: 'Layout', options: toastLayouts },
    docs: {
      description: { component: 'A short confirmation after an action, with an optional action (e.g. Undo).' },
      source: {
        transform: (_code: string, ctx: { args: ToastProps }) => {
          const { layout = 'full', device = 'iphone', showSubtext = false, subtext, showAction = true } = ctx.args;
          const full = layout === 'full';
          const extra = full
            ? `${showSubtext ? ` showSubtext subtext="${String(subtext ?? toastSubtextDefault)}"` : ''}${showAction ? ' onAction={undo}' : ' showAction={false}'}`
            : '';
          return `${toastSpecComment(layout, device, full && showSubtext, full && showAction)}\n<Toast device="${device}" layout="${layout}"${extra} />`;
        },
      },
    },
  },
  decorators: [(Story) => <div style={{ padding: 30 }}>{Story()}</div>],
} satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Full width: "Recording Deleted" with Undo */
export const FullWidth: Story = { name: 'Full width' };

/** Compact: "Sent to EHR" */
export const Compact: Story = { args: { layout: 'compact' } };
