import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { CheckBox, type CheckBoxProps, type CheckPreviewState, type CheckSize } from './CheckBox';
import { checkBoxSpecComment } from './CheckBox.docs';

const caption = { fontFamily: 'var(--is-font-ui)', fontSize: 12, color: 'var(--is-foreground-low-contrast-primary-foreground)' } as const;

const meta = {
  title: 'Components/Check Box and Radio Button/Check Box',
  component: CheckBox,
  args: { defaultChecked: false, size: 'small', color: 'green', disabled: false, label: 'Include this item', onChange: fn() },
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
        transform: (code: string, ctx: { args: CheckBoxProps }) =>
          `${checkBoxSpecComment(ctx.args)}\n${code.replace(/^(\s*\/\*[\s\S]*?\*\/\s*)+/, '').replace(/\n\s*onChange=\{[^}]*\}\}?/g, '')}`,
      },
    },
  },
} satisfies Meta<typeof CheckBox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  // Remount when "selected" changes in Controls, so the box follows it
  render: (args) => <CheckBox key={String(args.defaultChecked)} {...args} />,
};

export const Selected: Story = { args: { defaultChecked: true } };

export const Big: Story = { args: { size: 'big' } };

export const Periwinkle: Story = { args: { color: 'periwinkle', defaultChecked: true } };

export const LightGreen: Story = { name: 'Light Green', args: { color: 'light-green', defaultChecked: true } };

const states: { name: string; preview?: CheckPreviewState; disabled?: boolean; on?: boolean }[] = [
  { name: 'Default' },
  { name: 'Hover', preview: 'hover' },
  { name: 'Active', preview: 'active' },
  { name: 'Disabled', disabled: true },
  { name: 'Selected', on: true },
];

/** Every size and state, as in the Figma "Check Box" sheet. Each box still flips when tapped. */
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
            <CheckBox key={s.name} size={size} color={args.color} previewState={s.preview} disabled={s.disabled} defaultChecked={s.on} label={`${size} ${s.name}`} />
          ))}
        </div>
      ))}
    </div>
  ),
};
