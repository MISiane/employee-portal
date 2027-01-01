import { forwardRef } from 'react';
import { cn } from './cn';

// One button set for the whole portal.
//   <Button>Save</Button>                       primary, medium
//   <Button variant="secondary" size="sm">View</Button>
//   <Button as={Link} to="/leave-calendar" variant="secondary">Leave calendar</Button>
// Variants: primary, secondary, ghost, danger.  Sizes: sm, md.
const VARIANTS = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700',
  secondary: 'border border-brand-200 bg-white text-brand-600 hover:bg-brand-100',
  ghost: 'text-gray-600 hover:bg-brand-100 hover:text-brand-900',
  danger: 'bg-red-100 text-red-800 hover:bg-red-200',
};
const SIZES = {
  sm: 'gap-1.5 rounded-[9px] px-3 py-1.5 text-[13px]',
  md: 'gap-2 rounded-[10px] px-4 py-2 text-sm',
};

const Spinner = () => (
  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

const Button = forwardRef(function Button(
  { as: Tag = 'button', variant = 'primary', size = 'md', icon: Icon, loading = false, className, children, type, disabled, ...rest },
  ref
) {
  const isButton = Tag === 'button';
  return (
    <Tag
      ref={ref}
      type={isButton ? type || 'button' : undefined}
      disabled={isButton ? disabled || loading : undefined}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap font-semibold transition-colors',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant] || VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className
      )}
      {...rest}
    >
      {loading ? <Spinner /> : Icon ? <Icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> : null}
      {children}
    </Tag>
  );
});

export default Button;
