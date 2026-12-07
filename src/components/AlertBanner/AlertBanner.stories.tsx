import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { AlertBanner, type AlertBannerKind, type AlertBannerProps } from './AlertBanner';
import { alertBannerSpecComment } from './AlertBanner.docs';

const kinds: { value: AlertBannerKind; label: string }[] = [
  { value: 'critical', label: 'Critical' },
  { value: 'non-critical', label: 'Non-critical' },
  { value: 'upgrade', label: 'Upgrade' },
];

const meta = {
  title: 'Components/Alert Banner',
  component: AlertBanner,
  args: { kind: 'critical', layout: 'inline', onAction: fn(), onClose: fn() },
  argTypes: {
    kind: { table: { disable: true } },
    layout: {
      control: 'inline-radio',
      options: ['inline', 'full-width'],
      labels: { inline: 'In line', 'full-width': 'Full width' },
    },
    title: { control: 'text' },
    message: { control: 'text' },
    action: { control: 'text', description: 'The button on the right ("" or false hides it)' },
    icon: { control: 'text', description: 'The icon on the left (an icon name), or false for none' },
    onAction: { table: { disable: true } },
    onClose: { table: { disable: true } },
    className: { table: { disable: true } },
  },
  parameters: {
    layout: 'centered',
    // Critical / Non-critical / Upgrade dropdown on the canvas
    canvasSelect: { arg: 'kind', label: 'Kind', options: kinds, width: 160 },
    docs: {
      source: {
        transform: (_code: string, ctx: { args: AlertBannerProps }) => {
          const { kind = 'critical', layout = 'inline' } = ctx.args;
          return `${alertBannerSpecComment(kind, layout)}\n<AlertBanner kind="${kind}"${
            layout === 'inline' ? '' : ' layout="full-width"'
          } onAction={${kind === 'upgrade' ? 'upgrade' : 'reprocess'}} onClose={close} />`;
        },
      },
    },
  },
  decorators: [(Story) => <div style={{ padding: 30, width: 620, maxWidth: '100%', boxSizing: 'content-box' }}>{Story()}</div>],
} satisfies Meta<typeof AlertBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One banner: pick the kind in the dropdown, and In line or Full width in Controls */
export const Default: Story = {};

/** Every kind, in line (cards) */
export const InLine: Story = {
  name: 'In line',
  parameters: { canvasSelect: false, controls: { disable: true } },
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {kinds.map((k) => (
        <AlertBanner key={k.value} {...args} kind={k.value} layout="inline" />
      ))}
    </div>
  ),
};

/** Every kind, full width (strips with a line underneath) */
export const FullWidth: Story = {
  name: 'Full width',
  parameters: { canvasSelect: false, controls: { disable: true } },
  render: (args) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {kinds.map((k) => (
        <AlertBanner key={k.value} {...args} kind={k.value} layout="full-width" />
      ))}
    </div>
  ),
};
