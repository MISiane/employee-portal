// Friendly "nothing here yet" block with an optional next step.
const EmptyState = ({ icon: Icon, title, hint, actionLabel, onAction }) => (
  <div className="py-6 text-center">
    {Icon && (
      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#f5e6f7]">
        <Icon className="h-5 w-5 text-[#800080]" />
      </div>
    )}
    <p className="text-sm font-medium text-gray-700">{title}</p>
    {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="mt-3 text-xs font-medium text-[#800080] hover:text-[#660066] sm:text-sm"
      >
        {actionLabel} →
      </button>
    )}
  </div>
);

export default EmptyState;
