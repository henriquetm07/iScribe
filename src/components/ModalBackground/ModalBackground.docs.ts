/** Human-readable reference for the Modal BG, shown in "Show code". Mirrors ModalBackground.css. */
import { asComment } from '../Button/Button.docs';

export const modalBackgroundSpecComment = () =>
  asComment([
    'Modal BG',
    '',
    '  Layer       covers its container (or the window with fullScreen), padding 20, content centred',
    '  Colour      Background / Modal Background: TBlack 60 (light), TBlack 80 (dark)',
  ]);
