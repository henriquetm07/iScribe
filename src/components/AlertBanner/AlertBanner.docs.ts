/** Human-readable reference for the Alert Banner, shown in "Show code". Mirrors AlertBanner.css. */
import { asComment } from '../Button/Button.docs';
import type { AlertBannerKind, AlertBannerLayout } from './AlertBanner';

const KIND: Record<AlertBannerKind, string> = { critical: 'Critical', 'non-critical': 'Non-critical', upgrade: 'Upgrade' };
const EDGE: Record<AlertBannerKind, string> = {
  critical: 'Status Alert (red)',
  'non-critical': 'High Contrast Primary Foreground',
  upgrade: 'Soft Contrast Background',
};

export const alertBannerSpecComment = (kind: AlertBannerKind = 'critical', layout: AlertBannerLayout = 'inline') =>
  asComment([
    `Alert Banner · ${KIND[kind]} · ${layout === 'inline' ? 'In line' : 'Full width'}`,
    '',
    layout === 'inline'
      ? `  Card        620px, padding 12 12 12 20, gap 20, corners 16px, 1px edge: ${EDGE[kind]}`
      : '  Strip       full width, padding 10 × 12, square, 1px Soft Contrast line underneath',
    `  Icon        ${kind === 'upgrade' ? 'icon/ai flat' : 'icon/alert'} 20px${kind === 'critical' ? ', Status Alert (red)' : ''}${
      layout === 'inline' ? ', 12px from the text' : ' in a 40px box, 5px from the text'
    }`,
    '  Text        title Label/Default/SemiBold over the message Label/Default/Regular, 5px apart, high contrast;',
    '              "contact support" Figtree Medium, underlined',
    `  Right       10px apart: ${
      kind === 'upgrade' ? 'Button Primary in Button Accent "Upgrade now"' : 'Button Secondary "Reprocess" (icon/reload)'
    } (regular, 40px) ·`,
    '              Icon Button Ghost × (regular, 18px icon)',
  ]);
