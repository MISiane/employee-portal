import { cn } from './cn';

// Status pill. The colours mean the same thing on every page.
//   <Badge tone="ok">Approved</Badge>
// Tones: ok, warn, bad, info, brand, rose, mute.
const TONES = {
  ok: 'bg-green-100 text-green-800',
  warn: 'bg-amber-100 text-amber-800',
  bad: 'bg-red-100 text-red-800',
  info: 'bg-blue-100 text-blue-800',
  brand: 'bg-brand-100 text-brand-900',
  rose: 'bg-rose-100 text-rose-700',
  mute: 'border border-brand-200 bg-brand-50 text-gray-600',
};

// Common portal statuses, so pages do not each invent a colour.
export const STATUS_TONE = {
  approved: 'ok',
  active: 'ok',
  published: 'ok',
  pending: 'warn',
  pending_supervisor: 'warn',
  rejected: 'bad',
  cancelled: 'mute',
  inactive: 'mute',
};

const Badge = ({ tone = 'brand', className, children, ...rest }) => (
  <span
    className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', TONES[tone] || TONES.brand, className)}
    {...rest}
  >
    {children}
  </span>
);

export default Badge;
