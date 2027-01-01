import { useId } from 'react';
import { cn } from './cn';

// Shared look for inputs, selects and text areas.
export const controlClass =
  'block min-w-0 rounded-[10px] border border-brand-200 bg-white px-3 py-2 text-sm text-gray-900 ' +
  'placeholder:text-gray-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/30 ' +
  'disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500';

// Full width unless the caller sets its own width class (for example w-auto in a filter bar).
const width = (className) => (/(^|\s)w-/.test(className || '') ? '' : 'w-full');

export const Input = ({ className, ...rest }) => <input className={cn(controlClass, width(className), className)} {...rest} />;

export const Textarea = ({ className, rows = 3, ...rest }) => (
  <textarea rows={rows} className={cn(controlClass, width(className), className)} {...rest} />
);

export const Select = ({ className, children, ...rest }) => (
  <select className={cn(controlClass, width(className), 'pr-8', className)} {...rest}>
    {children}
  </select>
);

// Label + control + help or error text.
//   <Field label="Name" hint="Shown to everyone" error={errors.name}>{(id) => <Input id={id} ... />}</Field>
export const Field = ({ label, hint, error, required, className, children }) => {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-gray-800">
          {label}
          {required && <span className="text-red-600"> *</span>}
        </label>
      )}
      {typeof children === 'function' ? children(id) : children}
      {error ? (
        <p className="mt-1.5 text-xs text-red-700" role="alert">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-gray-500">{hint}</p>
      )}
    </div>
  );
};
