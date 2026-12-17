import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { PopupMessage } from '../PopupMessage/PopupMessage';
import { ModalBackground } from './ModalBackground';
import { modalBackgroundSpecComment } from './ModalBackground.docs';

const meta = {
  title: 'Components/Modal BG',
  component: ModalBackground,
  args: { onDismiss: fn() },
  argTypes: {
    children: { table: { disable: true } },
    fullScreen: { table: { disable: true } },
    onDismiss: { table: { disable: true } },
    className: { table: { disable: true } },
  },
  parameters: {
    layout: 'centered',
    docs: {
      controls: false,
      source: {
        transform: () =>
          `${modalBackgroundSpecComment()}\n<ModalBackground onDismiss={close}>\n  <PopupMessage … />\n</ModalBackground>`,
      },
    },
  },
  decorators: [
    (Story) => (
      <div style={{ padding: 30 }}>
        <div
          style={{
            position: 'relative',
            width: 375,
            height: 812,
            maxWidth: '100%',
            borderRadius: 40,
            overflow: 'hidden',
            background: 'var(--is-background-elevated-background)',
            border: '1px solid var(--is-surface-soft-contrast-background)',
          }}
        >
          {Story()}
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof ModalBackground>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The dim layer over an iPhone screen, holding a Popup Message (Record Screen: "Keep recording a bit longer") */
export const Default: Story = {
  render: (args) => (
    <ModalBackground {...args}>
      <PopupMessage
        icon={false}
        title="Keep recording a bit longer"
        message="Recordings need at least 5 seconds of audio before they can be sent."
        mainButton="OK"
        secondaryButton={false}
      />
    </ModalBackground>
  ),
};

/** Empty: only the dim layer */
export const Empty: Story = {};
