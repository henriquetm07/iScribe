import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { CalendarMonthView } from './CalendarMonthView';

const meta = {
  title: 'Components/Calendar/Legacy Calendar',
  component: CalendarMonthView,
  parameters: { layout: 'centered' },
  args: { value: new Date(), onChange: () => {} },
  render: (args) => {
    const [day, setDay] = useState(args.value);
    return (
      <div style={{ width: 375 }}>
        <CalendarMonthView {...args} value={day} onChange={setDay} />
      </div>
    );
  },
} satisfies Meta<typeof CalendarMonthView>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Calendar / Month view (Record Screen V3 1332:15165): tap a day to choose it, Today to come back; slide the month
 * left or right to turn it. On the mobile Schedule it drops down under the date when the date is tapped, and swiping
 * up (or the bottom handle) closes it.
 */
export const MonthView: Story = { name: 'Month view' };
