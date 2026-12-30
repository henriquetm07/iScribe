import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button/Button';
import { Icon } from '../../icons/Icon';
import { Logo } from '../../icons/Logo';
import { FlexLogo } from '../../icons/FlexLogo';
import './LoginFlow.css';

/*
 * Login Flow (Figma Record-Screen-V3, "Log In Screen - iOS 722", 1348:23946). Drawn in dark mode, as in Figma.
 *
 * - Welcome (1348:23957): the iScribe logo; Sign in, and "New to iScribe Flex? Start your free trial."
 * - Free trial (1348:24306 empty, 1348:24650 filled): iScribe FLEX, the copy, the email Input, a Separator,
 *   "Send the code" (disabled until the email is valid), and "Already have an account? Sign in."
 *
 * Start your free trial slides the trial screen in from the right (an iOS push); Sign in. slides it back.
 * Sign in, and Send the code (the next screen isn't designed yet), end the flow: onDone.
 */
export interface LoginFlowProps {
  device?: 'iphone' | 'ipad';
  /** Signed in (or the trial's code sent): back to the app */
  onDone: () => void;
}

const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

export const LoginFlow = ({ device = 'iphone', onDone }: LoginFlowProps) => {
  const [step, setStep] = useState<'welcome' | 'trial'>('welcome');
  const [email, setEmail] = useState('');
  const trial = step === 'trial';
  const sendCode = (e: FormEvent) => {
    e.preventDefault();
    if (validEmail(email)) onDone();
  };
  return (
    <div className={`is-login is-login--${device}`} data-theme="dark" role="dialog" aria-modal="true" aria-label="Log in to iScribe">
      {/* Welcome */}
      <section className={`is-login__screen${trial ? ' is-login__screen--behind' : ''}`} aria-hidden={trial} inert={trial}>
        <div className="is-login__top">
          <Logo width={140} className="is-login__logo" />
        </div>
        <div className="is-login__bottom">
          <Button variant="primary" size="big" iconRight={<Icon name="arrow-right" />} className="is-login__button" onClick={onDone}>
            Sign in
          </Button>
          <p className="is-login__switch">
            <span>New to iScribe Flex?</span>
            <button type="button" className="is-login__link" onClick={() => setStep('trial')}>
              Start your free trial.
            </button>
          </p>
        </div>
      </section>

      {/* Free trial: the email */}
      <section className={`is-login__screen is-login__screen--trial${trial ? ' is-login__screen--in' : ''}`} aria-hidden={!trial} inert={!trial}>
        <div className="is-login__top is-login__top--copy">
          <div className="is-login__brand" aria-label="iScribe Flex" role="img">
            <Logo width={99} title="" />
            <FlexLogo title="" />
          </div>
          <div className="is-login__copy">
            <h1 className="is-login__title">Ready to start your complimentary, 14-day trial?</h1>
            <p className="is-login__text">The first thing we need is your email. We’ll send you a code momentarily to verify it.</p>
          </div>
        </div>
        <form className="is-login__bottom" onSubmit={sendCode} noValidate>
          <input
            className="is-login__input"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="provider@clinicname.com"
            aria-label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <hr className="is-login__separator" />
          <Button type="submit" variant="primary" size="big" iconRight={<Icon name="arrow-right" />} className="is-login__button" disabled={!validEmail(email)}>
            Send the code
          </Button>
          <p className="is-login__switch">
            <span>Already have an account?</span>
            <button type="button" className="is-login__link" onClick={() => setStep('welcome')}>
              Sign in.
            </button>
          </p>
        </form>
      </section>
    </div>
  );
};
