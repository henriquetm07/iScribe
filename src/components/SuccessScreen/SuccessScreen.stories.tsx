import type { Meta, StoryObj } from '@storybook/react-vite';
import { SuccessScreen, type SuccessScreenProps } from './SuccessScreen';
import { successScreenSpecComment } from './SuccessScreen.docs';

const meta = {
  title: 'Components/Success Screen',
  component: SuccessScreen,
  args: { device: 'iphone' },
  argTypes: {
    device: { control: 'inline-radio', options: ['iphone', 'ipad'], labels: { iphone: 'iPhone', ipad: 'iPad' } },
    title: { control: 'text' },
    message: { control: 'text' },
    className: { table: { disable: true } },
  },
  parameters: {
    layout: 'centered',
    docs: {
      source: {
        transform: (_code: string, ctx: { args: SuccessScreenProps }) => {
          const { device = 'iphone' } = ctx.args;
          return `${successScreenSpecComment(device)}\n<SuccessScreen device="${device}" />`;
        },
      },
    },
  },
  decorators: [
    (Story, ctx) => {
      const ipad = ctx.args.device === 'ipad';
      return (
        <div style={{ padding: 30 }}>
          <div
            style={{
              width: ipad ? 768 : 375,
              height: ipad ? 640 : 812,
              maxWidth: '100%',
              borderRadius: 40,
              overflow: 'hidden',
              border: '1px solid var(--is-surface-soft-contrast-background)',
            }}
          >
            {Story()}
          </div>
        </div>
      );
    },
  ],
} satisfies Meta<typeof SuccessScreen>;

export default meta;
type Story = StoryObj<typeof meta>;

/** "Note Generated" */
export const Default: Story = {};

/** The Record screen's copy: "Your note is on the way" */
export const OnTheWay: Story = {
  name: 'On the way',
  args: {
    title: 'Your note is on the way',
    message: 'Your note is being generated and will be added to your visits in the web app.',
  },
};
