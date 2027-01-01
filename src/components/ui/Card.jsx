import { cn } from './cn';

// White card with a soft border. variant="quiet" is the tinted, flat version for secondary groups.
const Card = ({ as: Tag = 'div', variant = 'default', padded = true, className, children, ...rest }) => (
  <Tag
    className={cn(
      'rounded-2xl border',
      variant === 'quiet' ? 'border-brand-200/60 bg-brand-50' : 'border-brand-200 bg-white shadow-sm',
      padded && 'p-4 md:p-5',
      className
    )}
    {...rest}
  >
    {children}
  </Tag>
);

export default Card;
