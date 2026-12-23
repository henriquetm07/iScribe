import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScheduleList, type ScheduleListProps } from './ScheduleList';
import { sampleAppointments } from './sampleAppointments';

const meta = {
  title: 'Components/Schedule List/Schedule List',
  component: ScheduleList,
  args: { appointments: sampleAppointments, expanded: false, selectedId: '6' },
  argTypes: {
    expanded: { control: 'boolean' },
    appointments: { table: { disable: true } },
    selectedId: { table: { disable: true } },
    onSelect: { table: { disable: true } },
    onMoreInfo: { table: { disable: true } },
    onDelete: { table: { disable: true } },
    height: { table: { disable: true } },
    loading: { table: { disable: true } },
    className: { table: { disable: true } },
  },
} satisfies Meta<typeof ScheduleList>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The day's appointments. Click one to select it; switch Collapsed / Expanded with "expanded" in Controls. */
export const Default: Story = {
  render: function Render(args: ScheduleListProps) {
    const [selected, setSelected] = useState(args.selectedId);
    return <ScheduleList {...args} selectedId={selected} onSelect={setSelected} />;
  },
};

/** Collapsed and expanded side by side, as in the Figma sheet. */
export const CollapsedAndExpanded: Story = {
  name: 'Collapsed and expanded',
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [selected, setSelected] = useState<string | undefined>('6');
    return (
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        <ScheduleList appointments={sampleAppointments} selectedId={selected} onSelect={setSelected} />
        <ScheduleList appointments={sampleAppointments} expanded selectedId={selected} onSelect={setSelected} />
      </div>
    );
  },
};

/** While a note syncs, its appointment shows "Syncing note…" over the loading animation. */
export const Syncing: Story = {
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [selected, setSelected] = useState<string | undefined>();
    const appointments = sampleAppointments.slice(0, 4).map((a) => (a.id === '2' ? { ...a, syncing: true } : a));
    return (
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        <ScheduleList appointments={appointments} selectedId={selected} onSelect={setSelected} />
        <ScheduleList appointments={appointments} expanded selectedId={selected} onSelect={setSelected} />
      </div>
    );
  },
};

/** Loading (e.g. right after the day changes): skeleton items, compact and expanded. */
export const Loading: Story = {
  parameters: { controls: { disable: true } },
  render: () => (
    <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
      <ScheduleList appointments={[]} loading={4} />
      <ScheduleList appointments={[]} loading={4} expanded />
    </div>
  ),
};

/** Slide an appointment left (touch or mouse) to show its Delete button; tap it to remove the appointment. */
export const SlideToDelete: Story = {
  name: 'Slide to delete',
  parameters: { controls: { disable: true } },
  render: function Render() {
    const [list, setList] = useState(sampleAppointments.slice(0, 6));
    const remove = (id: string) => setList((l) => l.filter((a) => a.id !== id));
    return (
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>
        <ScheduleList appointments={list} onDelete={remove} />
        <ScheduleList appointments={list} expanded onDelete={remove} />
      </div>
    );
  },
};

/** Pending (Figma List=Pending): appointments grouped under their day — each entry's `group` heads its first appointment. */
export const PendingByDay: Story = {
  name: 'Pending (by day)',
  parameters: { controls: { disable: true } },
  render: () => {
    const days = ['December, 18', 'December, 20', 'December, 12'];
    const list = sampleAppointments.slice(0, 8).map((a, i) => ({ ...a, group: days[i < 3 ? 0 : i < 6 ? 1 : 2] }));
    return <ScheduleList appointments={list} expanded />;
  },
};
