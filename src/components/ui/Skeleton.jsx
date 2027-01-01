import { cn } from './cn';

export const SkeletonLine = ({ className }) => (
  <div className={cn('h-3.5 animate-pulse rounded-full bg-brand-100', className)} aria-hidden="true" />
);

// Placeholder rows for a table that is loading.
export const TableSkeleton = ({ rows = 5, cols = 4 }) => (
  <div className="divide-y divide-brand-200/50" role="status" aria-label="Loading">
    {Array.from({ length: rows }, (_, r) => (
      <div key={r} className="flex items-center gap-6 px-4 py-4">
        {Array.from({ length: cols }, (_, c) => (
          <SkeletonLine key={c} className={c === 0 ? 'w-1/4' : 'flex-1'} />
        ))}
      </div>
    ))}
  </div>
);
