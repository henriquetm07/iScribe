import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { RadioButton, type RadioButtonProps } from './RadioButton';
import type { CheckPreviewState, CheckSize } from './CheckBox';
import { radioSpecComment } from './CheckBox.docs';

const caption = { fontFamily: 'var(--is-font-ui)', fontSize: 12, color: 'var(--is-foreground-low-contrast-primary-foreground)' } as const;
const text = { fontFamily: 'var(--is-font-ui)', fontSize: 15, color: 'var(--is-foreground-high-contrast-primary-foreground)' } as const;

const meta = {
  title: 'Components/Check Box and Radio Button/Radio Button',
  component: RadioButton,
  args: { defaultChecked: false, size: 'small', color: 'green', disabled: false, label: 'Pick this option', onChange: fn() },
  argTypes: {
    size: { control: 'inline-radio', options: ['small', 'big'] },
    color: { control: 'inline-radio', options: ['green', 'periwinkle', 'light-green'] },
    defaultChecked: { name: 'selected', control: 'boolean' },
    checked: { table: { disable: true } },
    onChange: { table: { disable: true } },
    label: { table: { disable: true } },
    previewState: { table: { disable: true } },
  },
  parameters: {
    docs: {
      source: {
        transform: (code: string, ctx: { args: RadioButtonProps }) =>
          `${radioSpecComment(ctx.args)}\n${code.replace(/^(\s*\/\*[\s\S]*?\*\/\s*)+/, '').replace(/\n\s*onChange=\{[^}]*\}\}?/g, '')}`,
      },
    },
  },
} satisfies Meta<typeof RadioButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => <RadioButton key={String(args.defaultChecked)} {...args} />,
};

export const Selected: Story = { args: { defaultChecked: true } };

export const Big: Story = { args: { size: 'big' } };

export const Periwinkle: Story = { args: { color: 'periwinkle', defaultChecked: true } };

export const LightGreen: Story = { name: 'Light Green', args: { color: 'light-green', defaultChecked: true } };

/** Radios work as a group: picking one clears the others. */
export const Group: Story = {
  parameters: { controls: { include: ['size', 'color', 'disabled'] } },
  render: function GroupStory(args) {
    const options = ['Ascending', 'Descending'];
    const [picked, setPicked] = useState(options[0]);
    return (
      <div role="radiogroup" aria-label="Order" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {options.map((o) => (
          <label key={o} style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
            <RadioButton size={args.size} color={args.color} disabled={args.disabled} checked={picked === o} onChange={() => setPicked(o)} label={o} />
            <span style={text}>{o}</span>
          </label>
        ))}
      </div>
    );
  },
};

const states: { name: string; preview?: CheckPreviewState; disabled?: boolean; on?: boolean }[] = [
  { name: 'Default' },
  { name: 'Hover', preview: 'hover' },
  { name: 'Active', preview: 'active' },
  { name: 'Disabled', disabled: true },
  { name: 'Selected', on: true },
];

/** Every size and state, as in the Figma "Radio Button" sheet. */
export const AllStates: Story = {
  name: 'All sizes & states',
  parameters: { controls: { include: ['color'] } },
  render: (args) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'auto repeat(5, 70px)', gap: '16px 0', alignItems: 'center', justifyItems: 'center' }}>
      <span />
      {states.map((s) => (
        <span key={s.name} style={caption}>{s.name}</span>
      ))}
      {(['small', 'big'] as CheckSize[]).map((size) => (
        <div key={size} style={{ display: 'contents' }}>
          <span style={{ ...caption, justifySelf: 'end', paddingRight: 12 }}>{size === 'small' ? 'Small' : 'Big'}</span>
          {states.map((s) => (
            <RadioButton key={s.name} size={size} color={args.color} previewState={s.preview} disabled={s.disabled} defaultChecked={s.on} label={`${size} ${s.name}`} />
          ))}
        </div>
      ))}
    </div>
  ),
};
