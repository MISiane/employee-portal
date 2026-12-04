import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  EnvelopeIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  ExclamationCircleIcon,
  CheckCircleIcon,
  ChevronRightIcon,
} from '@heroicons/react/24/outline';

const HERO_IMAGE = "https://d384rxa9e2cak.cloudfront.net/public/venuebanner/venues_1456269174_1844_6117.jpg";
const LOGO_URL = "https://lemonethotel.ph/wp-content/uploads/2025/12/le-monet-logo-1024x909.png";

// Semantic color tokens as CSS custom properties (defined in :root via index.css)
// --color-primary: #800080
// --color-primary-hover: #660066
// --color-primary-light: #d86fd8
// --color-surface: #ffffff / #1a1520
// --color-on-surface: #0f0c14 / #e6e0ea
// --color-surface-variant: #f5f5f5 / #2c2431
// --color-border: #e5e5e5 / #3d3440
// --color-error: #dc2626 / #ef4444
// --color-success: #16a34a / #22c55e

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [formSubmitted, setFormSubmitted] = useState(false);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const formRef = useRef(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  // Email validation
  const validateEmail = useCallback((value) => {
    if (!value) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return 'Enter a valid email address';
    if (!value.endsWith('@lemonet.ph')) return 'Use your @lemonet.ph email';
    return '';
  }, []);

  // Password validation
  const validatePassword = useCallback((value) => {
    if (!value) return 'Password is required';
    if (value.length < 8) return 'Password must be at least 8 characters';
    return '';
  }, []);

  // Real-time validation on blur
  const handleEmailBlur = () => {
    setEmailTouched(true);
    const err = validateEmail(email);
    setEmailError(err);
  };

  const handlePasswordBlur = () => {
    setPasswordTouched(true);
    const err = validatePassword(password);
    setPasswordError(err);
  };

  // Clear error on input change
  const handleEmailChange = (e) => {
    const value = e.target.value.trimStart();
    setEmail(value);
    if (emailTouched) {
      const err = validateEmail(value);
      setEmailError(err);
    }
    if (formSubmitted && error) setError('');
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    setPassword(value);
    if (passwordTouched) {
      const err = validatePassword(value);
      setPasswordError(err);
    }
    if (formSubmitted && error) setError('');
  };

  useEffect(() => {
    localStorage.removeItem('token');
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
    // Focus email on mount
    setTimeout(() => emailRef.current?.focus(), 100);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormSubmitted(true);
    setEmailTouched(true);
    setPasswordTouched(true);

    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);
    setEmailError(emailErr);
    setPasswordError(passwordErr);

    if (emailErr || passwordErr) {
      // Focus first invalid field
      if (emailErr) emailRef.current?.focus();
      else passwordRef.current?.focus();
      return;
    }

    setError('');
    setLoading(true);

    const result = await login(email, password);

    if (result.success) {
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }
      navigate('/dashboard');
    } else {
      setError(result.error);
      // Focus first field on error
      setTimeout(() => emailRef.current?.focus(), 100);
    }

    setLoading(false);
  };

  // Keyboard shortcut: Enter on password submits form
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !loading) {
      handleSubmit(e);
    }
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-neutral-50 dark:bg-neutral-950" role="main">
      {/* Left Panel - Brand Hero */}
      <div className="relative hidden lg:block lg:w-[55%] min-h-screen">
        {/* Hero Background */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-700"
          style={{ backgroundImage: `url('${HERO_IMAGE}')` }}
          aria-hidden="true"
        >
          {/* Content-aware gradient: darker at top for logo, lighter at bottom */}
          <div className="absolute inset-0 bg-gradient-to-br from-black/60 via-black/40 to-black/20" />
          {/* Subtle brand color accent */}
          <div className="absolute inset-0 bg-gradient-to-tr from-[#800080]/20 via-transparent to-transparent" />
        </div>

        {/* Floating decorative elements */}
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-[#800080]/10 rounded-full blur-3xl" aria-hidden="true" />
        <div className="absolute bottom-20 -left-20 w-96 h-96 bg-[#c9a84c]/10 rounded-full blur-3xl" aria-hidden="true" />

        <div className="relative z-10 flex h-full w-full flex-col justify-between p-8 sm:p-10 xl:p-14 text-white">
          {/* Top: Logo */}
          <div className="flex items-center gap-3 animate-fade-in-down">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
              <img src={LOGO_URL} alt="Le Monet" className="h-10 w-10 object-contain" />
            </div>
            <span className="font-display text-lg font-medium tracking-tight">Employee Portal</span>
          </div>

          {/* Center: Brand Message */}
          <div className="max-w-lg animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-medium leading-[1.1] tracking-tight">
              One place for your
              <br />
              <span className="text-[#c9a84c]">leave, payslips &amp; announcements</span>
            </h1>
            <p className="mt-5 text-lg text-white/80 max-w-md leading-relaxed">
              Secure access to schedules, time off, payslips, and company updates —
              built for every Le Monet team member.
            </p>

            {/* Feature highlights */}
            <div className="mt-8 flex flex-wrap gap-3" role="list" aria-label="Portal features">
              {[
                { icon: CheckCircleIcon, label: 'Instant leave requests' },
                { icon: CheckCircleIcon, label: 'Digital payslips' },
                { icon: CheckCircleIcon, label: 'Company announcements' },
                { icon: CheckCircleIcon, label: 'Shift schedules' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-white/90 text-sm animate-fade-in-up" style={{ animationDelay: `${200 + i * 80}ms` }}>
                  <item.icon className="h-5 w-5 text-[#c9a84c] flex-shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom: Copyright & Trust */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
            <span>© {new Date().getFullYear()} Le Monet Hotel</span>
            <div className="flex items-center gap-4 text-white/40">
              <span className="hidden sm:inline">Secure &amp; encrypted</span>
              <ChevronRightIcon className="h-4 w-4" aria-hidden="true" />
              <span>Privacy Policy</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex w-full flex-1 items-center justify-center bg-neutral-50 dark:bg-neutral-950 p-6 sm:p-8 lg:w-[45%] min-h-screen">
        <div className="w-full max-w-md animate-fade-in" style={{ animationDelay: '150ms' }}>
          {/* Mobile Logo */}
          <div className="mb-8 text-center lg:hidden animate-fade-in-down">
            <img
              src={LOGO_URL}
              alt="Le Monet"
              className="mx-auto h-20 w-20 object-contain drop-shadow-lg"
            />
            <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">Employee Portal</p>
          </div>

          {/* Form Card - Elevated with glassmorphism */}
          <div className="relative rounded-2xl bg-white dark:bg-neutral-900 shadow-xl dark:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] border border-neutral-200 dark:border-neutral-800 p-8 sm:p-10 transition-all duration-300">
            {/* Subtle top accent bar */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-[#800080] to-[#c9a84c] rounded-b-full" aria-hidden="true" />

            <div className="space-y-6">
              {/* Header */}
              <div className="text-center animate-fade-in-up">
                <h2 className="font-display text-3xl font-medium text-neutral-900 dark:text-neutral-100">
                  Welcome back
                </h2>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                  Sign in to access your employee portal
                </p>
              </div>

              {/* Global Error */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 animate-shake"
                  style={{ animationDuration: '400ms' }}
                >
                  <ExclamationCircleIcon className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-sm">Unable to sign in</p>
                    <p className="mt-1 text-sm">{error}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} onKeyDown={handleKeyDown} ref={formRef} className="space-y-5" noValidate>
                {/* Email Field */}
                <div className="relative">
                  <label
                    htmlFor="email"
                    className={`block text-sm font-medium transition-colors duration-200 ${
                      email || emailTouched ? 'text-[#800080] -translate-y-6 scale-75 origin-top-left' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    Email address
                  </label>
                  <div className="relative mt-1">
                    <div className="absolute inset-0 rounded-lg bg-neutral-50 dark:bg-neutral-800/50" aria-hidden="true" />
                    <EnvelopeIcon
                      className={`absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 transition-colors duration-200 ${
                        emailError ? 'text-red-500' : email ? 'text-[#800080]' : 'text-neutral-400 dark:text-neutral-500'
                      }`}
                      aria-hidden="true"
                    />
                    <input
                      ref={emailRef}
                      id="email"
                      type="email"
                      value={email}
                      onChange={handleEmailChange}
                      onBlur={handleEmailBlur}
                      onKeyDown={handleKeyDown}
                      className={`block w-full rounded-lg border-2 bg-white dark:bg-neutral-800 py-3 pl-11 pr-4 text-base text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 transition-all duration-200 outline-none ${
                        emailError
                          ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                          : email || emailTouched
                          ? 'border-[#800080] focus:border-[#800080] focus:ring-2 focus:ring-[#800080]/20'
                          : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600 focus:border-[#800080] focus:ring-2 focus:ring-[#800080]/20'
                      }`}
                      placeholder="you@lemonet.ph"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      required
                      aria-invalid={emailError ? 'true' : 'false'}
                      aria-describedby={emailError ? 'email-error' : emailTouched ? 'email-success' : undefined}
                    />
                    {/* Validation Icon */}
                    {(emailTouched && !emailError && email) && (
                      <CheckCircleIcon
                        className="absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-green-500 animate-pop-in"
                        aria-hidden="true"
                      />
                    )}
                    {(emailTouched && emailError) && (
                      <span
                        id="email-error"
                        className="absolute bottom-[-20px] left-3 text-xs text-red-500 animate-fade-in"
                        role="alert"
                      >
                        {emailError}
                      </span>
                    )}
                    {(emailTouched && !emailError && email) && (
                      <span
                        id="email-success"
                        className="absolute bottom-[-20px] left-3 text-xs text-green-500 animate-fade-in"
                        aria-live="polite"
                      >
                        Valid email
                      </span>
                    )}
                  </div>
                </div>

                {/* Password Field */}
                <div className="relative">
                  <label
                    htmlFor="password"
                    className={`block text-sm font-medium transition-colors duration-200 ${
                      password || passwordTouched ? 'text-[#800080] -translate-y-6 scale-75 origin-top-left' : 'text-neutral-600 dark:text-neutral-400'
                    }`}
                  >
                    Password
                  </label>
                  <div className="relative mt-1">
                    <div className="absolute inset-0 rounded-lg bg-neutral-50 dark:bg-neutral-800/50" aria-hidden="true" />
                    <LockClosedIcon
                      className={`absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 transition-colors duration-200 ${
                        passwordError ? 'text-red-500' : password ? 'text-[#800080]' : 'text-neutral-400 dark:text-neutral-500'
                      }`}
                      aria-hidden="true"
                    />
                    <input
                      ref={passwordRef}
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={handlePasswordChange}
                      onBlur={handlePasswordBlur}
                      onKeyDown={handleKeyDown}
                      className={`block w-full rounded-lg border-2 bg-white dark:bg-neutral-800 py-3 pl-11 pr-12 text-base text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 transition-all duration-200 outline-none ${
                        passwordError
                          ? 'border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                          : password || passwordTouched
                          ? 'border-[#800080] focus:border-[#800080] focus:ring-2 focus:ring-[#800080]/20'
                          : 'border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 dark:hover:border-neutral-600 focus:border-[#800080] focus:ring-2 focus:ring-[#800080]/20'
                      }`}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      required
                      aria-invalid={passwordError ? 'true' : 'false'}
                      aria-describedby={passwordError ? 'password-error' : passwordTouched ? 'password-success' : undefined}
                    />
                    {/* Show/Hide Toggle */}
                    <button
                      type="button"
                      aria-pressed={showPassword}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center gap-1 px-3 py-2 text-sm font-medium text-neutral-500 dark:text-neutral-400 hover:text-[#800080] dark:hover:text-[#d86fd8] transition-colors focus:outline-none focus:ring-2 focus:ring-[#800080] focus:rounded-r-lg"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                      {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                    </button>
                    {/* Validation Icon */}
                    {(passwordTouched && !passwordError && password) && (
                      <CheckCircleIcon
                        className="absolute right-10 top-1/2 h-5 w-5 -translate-y-1/2 text-green-500 animate-pop-in"
                        aria-hidden="true"
                      />
                    )}
                    {(passwordTouched && passwordError) && (
                      <span
                        id="password-error"
                        className="absolute bottom-[-20px] left-3 text-xs text-red-500 animate-fade-in"
                        role="alert"
                      >
                        {passwordError}
                      </span>
                    )}
                    {(passwordTouched && !passwordError && password) && (
                      <span
                        id="password-success"
                        className="absolute bottom-[-20px] left-3 text-xs text-green-500 animate-fade-in"
                        aria-live="polite"
                      >
                        Password entered
                      </span>
                    )}
                  </div>
                </div>

                {/* Remember Me & Forgot Password */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-neutral-300 dark:border-neutral-600 text-[#800080] focus:ring-2 focus:ring-[#800080] focus:ring-offset-2 dark:focus:ring-offset-neutral-900 transition-colors cursor-pointer"
                      aria-describedby="remember-me-hint"
                    />
                    <span className="text-sm text-neutral-600 dark:text-neutral-300">Remember me</span>
                  </label>
                  <span id="remember-me-hint" className="sr-only">Saves your email on this device for next time</span>
                  <button
                    type="button"
                    className="text-sm font-medium text-[#800080] dark:text-[#d86fd8] hover:text-[#660066] dark:hover:text-[#e07bff] underline-offset-2 hover:underline transition-colors"
                    onClick={() => alert('Password reset: Email mis@lemonet.ph or visit IT office in 2F Finance')}
                  >
                    Forgot password?
                  </button>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="group relative w-full rounded-xl bg-gradient-to-r from-[#800080] to-[#660066] dark:from-[#d86fd8] dark:to-[#b84ec8] py-3.5 text-base font-semibold text-white transition-all duration-200 hover:from-[#660066] hover:to-[#520052] dark:hover:from-[#b84ec8] dark:hover:to-[#9d3ac0] focus:outline-none focus:ring-2 focus:ring-[#800080] focus:ring-offset-2 dark:focus:ring-offset-neutral-900 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:from-[#800080] disabled:hover:to-[#660066] dark:disabled:hover:from-[#d86fd8] dark:disabled:hover:to-[#b84ec8]"
                  aria-busy={loading}
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      <span>Signing in…</span>
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      Sign in
                      <ChevronRightIcon className="h-5 w-5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                    </span>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-neutral-200 dark:border-neutral-700" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-4 bg-white dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400">
                    Need help?
                  </span>
                </div>
              </div>

              {/* Support Link */}
              <button
                type="button"
                className="w-full flex items-center justify-center gap-2 text-sm text-neutral-600 dark:text-neutral-400 hover:text-[#800080] dark:hover:text-[#d86fd8] transition-colors"
                onClick={() => alert('Contact MIS: mis@lemonet.ph or visit IT office, 2F Finance Building')}
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m5.656 5.656l-3.536 3.536m7.072 0l-3.536-3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Contact MIS Support
              </button>
            </div>
          </div>

          {/* Security Notice */}
          <p className="mt-6 text-center text-xs text-neutral-500 dark:text-neutral-400 animate-fade-in-up" style={{ animationDelay: '300ms' }}>
            This system is for authorized Le Monet employees only. All access is logged.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;