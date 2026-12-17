import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { NavigationBar, type NavigationBarProps } from './NavigationBar';
import { navigationBarSpecComment } from './NavigationBar.docs';

const meta = {
  title: 'Components/Navigation Bar',
  component: NavigationBar,
  args: { device: 'iphone', onLeft: fn(), onRight: fn() },
  argTypes: {
    device: { control: 'inline-radio', options: ['iphone', 'ipad'], labels: { iphone: 'iPhone', ipad: 'iPad' } },
    title: { control: 'text' },
    date: { control: 'text' },
    time: { control: 'text' },
    leftIcon: { control: 'text', description: 'The icon on the left (an icon name), or false for none' },
    rightIcon: { control: 'text', description: 'The icon on the right (an icon name), or false for none' },
    onLeft: { table: { disable: true } },
    onRight: { table: { disable: true } },
    className: { table: { disable: true } },
  },
  parameters: {
    layout: 'centered',
    docs: {
      source: {
        transform: (_code: string, ctx: { args: NavigationBarProps }) => {
          const { device = 'iphone', title } = ctx.args;
          return `${navigationBarSpecComment(device, !!title)}\n<NavigationBar device="${device}"${
            title ? ` title="${title}"` : ''
          } onLeft={openMenu} onRight={openMore} />`;
        },
      },
    },
  },
  decorators: [
    (Story, ctx) => (
      <div style={{ width: ctx.args.device === 'ipad' ? 768 : 375, maxWidth: '100%', background: 'var(--is-background-elevated-background)' }}>
        {Story()}
      </div>
    ),
  ],
} satisfies Meta<typeof NavigationBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Date and time in the middle, as on the Record screen */
export const Default: Story = {};

/** A title in the middle (the patient's name), with × on the right */
export const WithTitle: Story = {
  name: 'With title',
  args: { title: 'Sarah Johnson', leftIcon: 'meatballs', rightIcon: 'close' },
};
