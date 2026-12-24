import type { IconName } from '../../icons/icons';
import { Button } from '../Button/Button';
import { BottomTabAlert } from './BottomTabAlert';
import { SendSlider, type BottomTabDevice } from './SendSlider';
import './BottomTab.css';

export type BottomTabContent = 'slide' | 'alert' | 'alert-button';

export interface BottomTabProps {
  /** iPhone or iPad layout */
  device?: BottomTabDevice;
  /** Slide to Send (+ Review) · Alert · Alert + Button */
  content?: BottomTabContent;

  /* ---- Slide to Send ---- */
  /** Text in the slider before sending */
  sendLabel?: string;
  /** Text in the slider once sent */
  sentLabel?: string;
  /** Called when the slider reaches the end */
  onSend?: () => void;
  /** Called when the knob's spinner turns into the check mark (sending finished) */
  onSendComplete?: () => void;
  /** Control the slider's sent state; setting it back to false glides the knob home (see SendSlider) */
  sent?: boolean;
  /** Show an already-sent slider finished, without the sending animation (see SendSlider `instant`) */
  instant?: boolean;
  /** Show the Review button next to the slider (Figma "Review Button" toggle) */
  showReview?: boolean;
  reviewLabel?: string;
  onReview?: () => void;

  /* ---- Alert / Alert + Button ---- */
  /** Alert message */
  alert?: string;
  /** The alert's icon (default alert-flat; check for "Marked as complete") */
  alertIcon?: IconName;
  /** Label of the button under the alert */
  buttonLabel?: string;
  onButtonClick?: () => void;
}

/**
 * Bottom Tab — the bar pinned to the bottom of the screen in the iOS app (Figma "Bottom Tab").
 * Built from existing iScribe components:
 *   Slide to Send → SendSlider (knob = IconButton) + Button (outline, rounded)
 *   Alert         → BottomTabAlert (Icon "alert-flat")
 *   Alert + Button→ BottomTabAlert + Button (secondary, rounded)
 */
export const BottomTab = ({
  device = 'iphone',
  content = 'slide',
  sendLabel = 'Send to EHR',
  sentLabel = 'Sent to EHR',
  onSend,
  onSendComplete,
  sent,
  instant = false,
  showReview = true,
  reviewLabel = 'Review',
  onReview,
  alert = 'Patient not checked in',
  alertIcon,
  buttonLabel = 'Button CTA',
  onButtonClick,
}: BottomTabProps) => {
  const ipad = device === 'ipad';
  return (
    <div className={`is-bottom-tab is-bottom-tab--${device} is-bottom-tab--${content}`}>
      {content === 'slide' ? (
        <div className="is-bottom-tab__send">
          <SendSlider device={device} label={sendLabel} sentLabel={sentLabel} onSend={onSend} onCheck={onSendComplete} sent={sent} instant={instant} />
          {showReview && (
            <Button variant="outline" size={ipad ? 'xxl' : 'xl'} rounded onClick={onReview}>
              {reviewLabel}
            </Button>
          )}
        </div>
      ) : (
        <>
          <BottomTabAlert device={device} icon={alertIcon}>
            {alert}
          </BottomTabAlert>
          {content === 'alert-button' && (
            <Button variant="secondary" size={ipad ? 'xl' : 'big'} rounded onClick={onButtonClick}>
              {buttonLabel}
            </Button>
          )}
        </>
      )}
    </div>
  );
};
