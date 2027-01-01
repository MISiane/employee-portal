import { cn } from './cn';

// "Nothing here" with the next step.
//   <EmptyState icon={CalendarIcon} title="No leave requests yet" text="..." action={<Button>...</Button>} />
const EmptyState = ({ icon: Icon, title, text, action, className }) => (
  <div className={cn('flex flex-col items-center gap-2 px-4 py-10 text-center', className)}>
    {Icon && (
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
    )}
    <p className="text-base font-semibold text-gray-900">{title}</p>
    {text && <p className="max-w-sm text-sm text-gray-600">{text}</p>}
    {action && <div className="mt-2">{action}</div>}
  </div>
);

export default EmptyState;
