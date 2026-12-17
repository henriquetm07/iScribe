/** Human-readable reference for the Navigation Bar, shown in "Show code". Mirrors NavigationBar.css. */
import { asComment } from '../Button/Button.docs';
import type { NavigationBarDevice } from './NavigationBar';

export const navigationBarSpecComment = (device: NavigationBarDevice = 'iphone', title = false) => {
  const ipad = device === 'ipad';
  return asComment([
    `Navigation Bar · ${ipad ? 'iPad' : 'iPhone'} · ${title ? 'Title' : 'Date and Time'}`,
    '',
    `  Bar         full width, ${ipad ? 50 : 40}px high, padding 0 ${ipad ? 40 : 10}, space between`,
    `  Sides       ${ipad ? 100 : 60}px wide: Icon Button Ghost (regular, 40px, 18px icon): sandwich · meatballs`,
    title
      ? `  Title       ${ipad ? 'Display/Medium' : 'Display/Small'}, high contrast`
      : `  Date, time  ${ipad ? 'Body/Default' : 'Label/Default/Regular'}, low contrast, 10px apart`,
  ]);
};
