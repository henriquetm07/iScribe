import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { Calendar } from './Calendar';

const meta = {
  title: 'Components/Calendar/Calendar',
  component: Calendar,
  parameters: { layout: 'centered' },
  args: { device: 'iphone', value: new Date(2026, 6, 19), onApply: fn(), onCancel: fn() },
  argTypes: {
    device: { control: 'inline-radio', options: ['iphone', 'ipad'] },
    value: { control: 'date' },
    className: { table: { disable: true } },
  },
  render: (args) => {
    // Storybook's date control hands back a number
    const value = args.value === undefined ? undefined : new Date(args.value as unknown as number);
    return <Calendar key={String(value?.getTime())} {...args} value={value} />;
  },
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma Default (iPhone): tap a day to pick it, ‹ › to turn the month, Apply to hand it back */
export const IPhone: Story = { name: 'iPhone' };

/** Figma Variant2 (iPad): 360 wide with 40px days */
export const IPad: Story = { name: 'iPad', args: { device: 'ipad' } };

/** Apply sets the day shown below; Cancel goes back to it */
export const Applied: Story = {
  parameters: { controls: { include: ['device'] } },
  render: function AppliedStory(args) {
    const [day, setDay] = useState(new Date(2026, 6, 19));
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
        <Calendar device={args.device} value={day} onApply={setDay} />
        <span style={{ font: 'var(--is-font-weight-semibold) var(--is-font-size-15) / var(--is-line-height-20) var(--is-font-family-sans)', color: 'var(--is-foreground-high-contrast-primary-foreground)' }}>
          {day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </span>
      </div>
    );
  },
};
