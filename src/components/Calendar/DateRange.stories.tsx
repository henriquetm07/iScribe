import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { DateRange } from './DateRange';
import { Calendar } from './Calendar';

const meta = {
  title: 'Components/Calendar/Date Range',
  component: DateRange,
  parameters: { layout: 'centered' },
  args: { device: 'iphone', start: new Date(2026, 6, 19), end: new Date(2026, 6, 30), onStartClick: fn(), onEndClick: fn() },
  argTypes: {
    device: { control: 'inline-radio', options: ['iphone', 'ipad'] },
    start: { control: 'date' },
    end: { control: 'date' },
    editing: { control: 'inline-radio', options: [undefined, 'start', 'end'] },
    className: { table: { disable: true } },
  },
  render: (args) => (
    <DateRange {...args} start={new Date(args.start as unknown as number)} end={new Date(args.end as unknown as number)} />
  ),
} satisfies Meta<typeof DateRange>;

export default meta;
type Story = StoryObj<typeof meta>;

export const IPhone: Story = { name: 'iPhone' };

export const IPad: Story = { name: 'iPad', args: { device: 'ipad' } };

/** Tap a date to open the Calendar for it; Apply sets it, Cancel closes it */
export const WithCalendar: Story = {
  name: 'With Calendar',
  parameters: { controls: { include: ['device'] } },
  render: function WithCalendarStory(args) {
    const [range, setRange] = useState({ start: new Date(2026, 6, 19), end: new Date(2026, 6, 30) });
    const [editing, setEditing] = useState<'start' | 'end' | undefined>();
    const toggle = (which: 'start' | 'end') => setEditing((e) => (e === which ? undefined : which));
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, minHeight: 520 }}>
        <DateRange
          device={args.device}
          start={range.start}
          end={range.end}
          editing={editing}
          onStartClick={() => toggle('start')}
          onEndClick={() => toggle('end')}
        />
        {editing && (
          <Calendar
            device={args.device}
            value={range[editing]}
            onCancel={() => setEditing(undefined)}
            onApply={(day) => {
              setRange((r) => {
                const next = { ...r, [editing]: day };
                // keep the range in order
                return next.start > next.end ? { start: next.end, end: next.start } : next;
              });
              setEditing(undefined);
            }}
          />
        )}
      </div>
    );
  },
};
