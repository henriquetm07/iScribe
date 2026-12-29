import type { Meta, StoryObj } from '@storybook/react-vite';
import { Notification, type NotificationColor, type NotificationDevice } from './Notification';

const caption = { fontFamily: 'var(--is-font-family-sans)', fontSize: 12, color: 'var(--is-foreground-low-contrast-primary-foreground)' } as const;

const meta = {
  title: 'Components/Notification',
  component: Notification,
  parameters: { layout: 'centered' },
  args: { count: 12, device: 'iphone', color: 'periwinkle' },
  argTypes: {
    device: { control: 'inline-radio', options: ['iphone', 'ipad', 'web'] },
    color: { control: 'inline-radio', options: ['periwinkle', 'light-green', 'primary'] },
    count: { control: 'text' },
    max: { control: 'number' },
    className: { table: { disable: true } },
  },
} satisfies Meta<typeof Notification>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const IPad: Story = { name: 'iPad', args: { device: 'ipad' } };

export const Web: Story = { args: { device: 'web' } };

export const LightGreen: Story = { name: 'Light Green', args: { color: 'light-green' } };

export const Primary: Story = { args: { color: 'primary' } };

/** Every colour on every device, as in the Figma "Notification" sheet */
export const AllColors: Story = {
  name: 'All colours',
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto repeat(3, 80px)', gap: '16px 0', alignItems: 'center', justifyItems: 'center' }}>
      <span />
      {['Periwinkle', 'Light Green', 'Primary'].map((c) => (
        <span key={c} style={caption}>{c}</span>
      ))}
      {(['iphone', 'ipad', 'web'] as NotificationDevice[]).map((d) => (
        <div key={d} style={{ display: 'contents' }}>
          <span style={{ ...caption, justifySelf: 'end', paddingRight: 12 }}>{d === 'iphone' ? 'iPhone' : d === 'ipad' ? 'iPad' : 'Web'}</span>
          {(['periwinkle', 'light-green', 'primary'] as NotificationColor[]).map((c) => (
            <Notification key={c} device={d} color={c} count={12} />
          ))}
        </div>
      ))}
    </div>
  ),
};

/** Each device with one, two and three digits; above max it shows "max+" */
export const AllSizes: Story = {
  name: 'All sizes',
  parameters: { controls: { include: ['color'] } },
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto repeat(4, 56px)', gap: '16px 0', alignItems: 'center', justifyItems: 'center' }}>
      <span />
      {['3', '12', '128', '128 (max 99)'].map((c) => (
        <span key={c} style={caption}>{c}</span>
      ))}
      {(['iphone', 'ipad', 'web'] as NotificationDevice[]).map((d) => (
        <div key={d} style={{ display: 'contents' }}>
          <span style={{ ...caption, justifySelf: 'end', paddingRight: 12 }}>{d === 'iphone' ? 'iPhone' : d === 'ipad' ? 'iPad' : 'Web'}</span>
          <Notification device={d} color={args.color} count={3} />
          <Notification device={d} color={args.color} count={12} />
          <Notification device={d} color={args.color} count={128} />
          <Notification device={d} color={args.color} count={128} max={99} />
        </div>
      ))}
    </div>
  ),
};
