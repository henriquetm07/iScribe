/**
 * Human-readable reference for Schedule List Item, shown in the Storybook "Show code" panel. Mirrors ScheduleList.css.
 */
import { asComment } from '../Button/Button.docs';
import type { ScheduleListItemProps } from './ScheduleList';

export const scheduleListItemSpecLines = ({ state = 'active', size = 'compact' }: ScheduleListItemProps) => [
  `Schedule List Item · ${state} · ${size}`,
  '',
  `  Box         ${size === 'compact' ? '130' : '360'} × 100px, corners 16px (Round XL)`,
  state === 'syncing'
    ? '  Background  var(--is-background-elevated-background) with a periwinkle tint; the loading-appointment animation behind'
    : state === 'selected'
      ? '  Background  var(--is-background-elevated-background), drawn in the other mode (dark on a light page)'
      : '  Background  var(--is-background-elevated-background)',
  ...(state === 'syncing'
    ? ['  Content     phone icon 20 × 30, then "Syncing note…" Caption/SemiBold, 10px apart, centred']
    : size === 'compact'
      ? [
          '  Content     stacked and centred, 3px apart, 10px side padding:',
          '              status icon 20px · name Caption/SemiBold (cut off with …) · time Mono/Default · visit type',
        ]
      : [
          '  Left        120px, 1px line on the right (soft contrast; medium when selected):',
          '              photo 30px (corners 10px) · time Mono/Default · visit type, 5px apart',
          '  Right       10px / 20px padding: name Title/Default · sex, date of birth, "Age 50" Caption/Regular',
          '              medium contrast, 10px apart · 8px · Appointment Status',
        ]),
  '  Visit type  EHR Icon 20px + label Caption/Medium, 4px apart',
  '  More        ⋮ Icon Button (ghost, mini), 5px from the top right corner (when onMoreInfo is set)',
  ...(state === 'deleting'
    ? [
        '  Deleting    the appointment slid 100px left (clipped by its 16px corners); behind it on the right a 100 × 100',
        '              area with the Icon Button destructive Regular (40px, corners 12px), trash 18px, centred',
      ]
    : []),
  ...(state === 'completing'
    ? [
        '  Completing  the appointment slid 240px left; behind it a 240 × 100 area, centred, 10px apart: the Icon Button',
        '              Destructive Outline Regular (trash) and Button Regular "Mark as Complete" on Button Accent',
      ]
    : []),
];

export const scheduleListItemSpecComment = (props: ScheduleListItemProps) => asComment(scheduleListItemSpecLines(props));
