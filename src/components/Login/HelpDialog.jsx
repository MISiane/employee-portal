import { useEffect, useRef, useState } from 'react';
import { XMarkIcon, EnvelopeIcon, BuildingOfficeIcon, PhoneIcon } from '@heroicons/react/24/outline';
import { SUPPORT } from '../../config/support';
import { requestPasswordReset } from '../../api/auth';
import { loginErrorMessage } from '../../utils/loginErrors';

const COPY = {
  password: {
    title: 'Forgot your password?',
    intro:
      "Passwords are reset by the Admin office. Send a request below and we'll give you a new temporary password, usually the same working day.",
    subject: 'Password reset request',
  },
  support: {
    title: 'Need help signing in?',
    intro: 'Tell us what is happening and include your full name and employee ID so we can help quickly.',
    subject: 'Employee Portal help',
  },
};

// Replaces the old browser alert() pop-ups on the login page.
const HelpDialog = ({ kind, onClose, initialEmail = '' }) => {
  const closeRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [resetEmail, setResetEmail] = useState(initialEmail);
  const [resetState, setResetState] = useState({ status: 'idle', message: '' }); // idle | sending | sent | error
  const copy = COPY[kind] || COPY.support;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {
      /* clipboard not available: the address is still shown on screen */
    }
  };

  const sendResetRequest = async (e) => {
    e.preventDefault();
    const email = resetEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setResetState({ status: 'error', message: 'Enter the email address you sign in with.' });
      return;
    }
    setResetState({ status: 'sending', message: '' });
    try {
      const data = await requestPasswordReset(email);
      setResetState({ status: 'sent', message: data.message });
    } catch (error) {
      setResetState({ status: 'error', message: loginErrorMessage(error) });
    }
  };

  const mailto = `mailto:${SUPPORT.email}?subject=${encodeURIComponent(copy.subject)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-dialog-title"
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-6 shadow-2xl"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#800080]"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>

        <h2 id="help-dialog-title" className="pr-8 text-xl font-semibold text-neutral-900 dark:text-neutral-100">
          {copy.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">{copy.intro}</p>

        {kind === 'password' && (
          <div className="mt-5 rounded-xl border border-neutral-200 dark:border-neutral-700 p-4">
            {resetState.status === 'sent' ? (
              <p role="status" className="text-sm text-green-700 dark:text-green-400">{resetState.message}</p>
            ) : (
              <form onSubmit={sendResetRequest} noValidate>
                <label htmlFor="reset-email" className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">
                  Ask the Admin office to reset it
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Your work email"
                  autoComplete="email"
                  className="mt-2 block w-full rounded-lg border-2 border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2.5 text-sm text-neutral-900 dark:text-neutral-100 outline-none focus:border-[#800080] focus:ring-2 focus:ring-[#800080]/20"
                />
                {resetState.status === 'error' && (
                  <p role="alert" className="mt-2 text-sm text-red-600 dark:text-red-400">{resetState.message}</p>
                )}
                <button
                  type="submit"
                  disabled={resetState.status === 'sending'}
                  className="mt-3 w-full rounded-xl bg-[#800080] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#660066] disabled:opacity-60"
                >
                  {resetState.status === 'sending' ? 'Sending…' : 'Request password reset'}
                </button>
              </form>
            )}
          </div>
        )}

        <p className="mt-5 text-xs font-medium uppercase tracking-wide text-neutral-400">
          {kind === 'password' ? 'Or contact us directly' : 'Contact'}
        </p>
        <ul className="mt-2 space-y-3 text-sm text-neutral-700 dark:text-neutral-200">
          <li className="flex items-center gap-3">
            <EnvelopeIcon className="h-5 w-5 flex-shrink-0 text-[#800080]" aria-hidden="true" />
            <a href={mailto} className="break-all font-medium text-[#800080] hover:underline">
              {SUPPORT.email}
            </a>
          </li>
          <li className="flex items-center gap-3">
            <BuildingOfficeIcon className="h-5 w-5 flex-shrink-0 text-[#800080]" aria-hidden="true" />
            <span>Or visit the {SUPPORT.office}</span>
          </li>
          {SUPPORT.phone && (
            <li className="flex items-center gap-3">
              <PhoneIcon className="h-5 w-5 flex-shrink-0 text-[#800080]" aria-hidden="true" />
              <a href={`tel:${SUPPORT.phone}`} className="font-medium text-[#800080] hover:underline">
                {SUPPORT.phone}
              </a>
            </li>
          )}
        </ul>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={copyEmail}
            className="rounded-xl border border-neutral-300 dark:border-neutral-700 px-4 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            {copied ? 'Copied!' : 'Copy email'}
          </button>
          <a
            href={mailto}
            className="rounded-xl bg-[#800080] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#660066]"
          >
            Send an email
          </a>
        </div>
      </div>
    </div>
  );
};

export default HelpDialog;
