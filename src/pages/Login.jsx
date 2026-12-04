import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  EnvelopeIcon,
  LockClosedIcon,
  EyeIcon,
  EyeSlashIcon,
  ExclamationCircleIcon
} from '@heroicons/react/24/outline';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.removeItem('token');
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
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
    }

    setLoading(false);
  };

  useEffect(() => {
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  return (
    <div className="flex min-h-screen flex-col lg:flex-row bg-neutral-50">
      {/* Left Side - hotel photo, hidden on mobile */}
      <div className="relative hidden lg:block lg:w-[55%]">
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage:
              "url('https://d384rxa9e2cak.cloudfront.net/public/venuebanner/venues_1456269174_1844_6117.jpg')"
          }}
        >
          {/* Neutral scrim so white text reads; no color wash */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/20 to-black/55"></div>
        </div>

        <div className="relative z-10 flex h-full w-full flex-col justify-between p-10 xl:p-14 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white">
              <img
                src="https://lemonethotel.ph/wp-content/uploads/2025/12/le-monet-logo-1024x909.png"
                alt="Le Monet"
                className="h-10 w-10 object-contain"
              />
            </div>
            <span className="font-display text-lg text-white">Employee Portal</span>
          </div>

          {/* The one bright element: the photo speaks; text sits calm on its empty part */}
          <div className="max-w-lg pb-6">
            <h1 className="font-display text-4xl xl:text-5xl font-medium leading-[1.15] text-white">
              One place for your leave, payslips and announcements
            </h1>
            <p className="mt-4 max-w-md text-base text-white/80">
              For every Le Monet employee
            </p>
          </div>

          <div className="text-xs text-white/70">© 2026 Le Monet Hotel</div>
        </div>
      </div>

      {/* Right Side - Login form */}
      <div className="flex w-full flex-1 items-center justify-center bg-neutral-50 p-6 sm:p-8 lg:w-[45%]">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="mb-8 text-center lg:hidden">
            <img
              src="https://lemonethotel.ph/wp-content/uploads/2025/12/le-monet-logo-1024x909.png"
              alt="Le Monet"
              className="mx-auto h-20 w-20 object-contain"
            />
          </div>

          <h2 className="font-display text-3xl font-medium text-neutral-900">Sign in</h2>
          <p className="mb-8 mt-1 text-sm text-neutral-500">
            Use your Le Monet employee account
          </p>

          {error && (
            <div className="mb-6 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <ExclamationCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-neutral-700">
                Email address
              </label>
              <div className="relative">
                <EnvelopeIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full rounded-lg border border-neutral-300 bg-white py-2.5 pl-9 pr-3 text-sm text-neutral-900 placeholder-neutral-400 transition-colors focus:border-[#800080] focus:outline-none focus:ring-2 focus:ring-[#800080]/20"
                  placeholder="you@lemonet.ph"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-neutral-700">
                Password
              </label>
              <div className="relative">
                <LockClosedIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full rounded-lg border border-neutral-300 bg-white py-2.5 pl-9 pr-10 text-sm text-neutral-900 placeholder-neutral-400 transition-colors focus:border-[#800080] focus:outline-none focus:ring-2 focus:ring-[#800080]/20"
                  placeholder="Your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 top-1/2 flex -translate-y-1/2 items-center p-3 text-neutral-400 transition-colors hover:text-neutral-700"
                >
                  {showPassword ? <EyeSlashIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-neutral-300 text-[#800080] focus:ring-[#800080] cursor-pointer"
                />
                <span className="text-sm text-neutral-600">Remember me</span>
              </label>
              <button
                type="button"
                className="text-sm text-[#800080] transition-colors hover:text-[#660066]"
                onClick={() => alert('Please contact MIS to reset your password.')}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#800080] py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#660066] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-8 text-xs text-neutral-400">
            Trouble signing in? Contact MIS at the IT office
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
