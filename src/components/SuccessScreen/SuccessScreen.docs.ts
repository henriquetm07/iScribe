/** Human-readable reference for the Success screen, shown in "Show code". Mirrors SuccessScreen.css. */
import { asComment } from '../Button/Button.docs';
import type { SuccessScreenDevice } from './SuccessScreen';

export const successScreenSpecComment = (device: SuccessScreenDevice = 'iphone') => {
  const ipad = device === 'ipad';
  return asComment([
    `Success · ${ipad ? 'iPad' : 'iPhone'}`,
    '',
    '  Screen      elevated background, fills its container, content centred, padding 0 20, 20px gap',
    `  Icon        ${ipad ? 80 : 60}px circle, Status Background Positive; icon/check ${ipad ? 40 : 30}px, Status Foreground Positive`,
    `  Title       Season Mix ${ipad ? '40px / 48' : '30px / 36'}, high contrast, centred`,
    `  Message     Figtree ${ipad ? '17px / 22' : '15px / 20'}, medium contrast, up to 360px wide, 10px under the title`,
  ]);
};
