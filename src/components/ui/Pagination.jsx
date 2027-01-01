import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { cn } from './cn';

// Page numbers with ellipses, for example  1 … 4 5 6 … 20
export const pageWindow = (page, totalPages) => {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (page >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const out = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap-' + p);
    out.push(p);
  });
  return out;
};

const btn = 'inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-[9px] px-2.5 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600';

// The bar at the bottom of a table card: range on the left, page buttons on the right.
// Give it either total + pageSize, or totalPages.
//   <Pagination page={page} pageSize={10} total={24} onChange={setPage} />
const Pagination = ({ page, pageSize, total, totalPages: totalPagesProp, onChange, className, bare = false }) => {
  const totalPages = totalPagesProp || Math.max(1, Math.ceil((total || 0) / (pageSize || 1)));
  const showRange = total !== undefined && total !== null && pageSize;
  const from = showRange ? (total === 0 ? 0 : (page - 1) * pageSize + 1) : null;
  const to = showRange ? Math.min(page * pageSize, total) : null;
  if (totalPages <= 1 && !showRange) return null;

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[13px] text-gray-600',
        !bare && 'border-t border-brand-200 bg-white',
        className
      )}
    >
      <span>{showRange ? `Showing ${from}–${to} of ${total}` : `Page ${page} of ${totalPages}`}</span>
      {totalPages > 1 && (
        <nav className="flex items-center gap-1" aria-label="Pagination">
          <button type="button" className={cn(btn, 'text-gray-600 hover:bg-brand-100 disabled:opacity-40 disabled:hover:bg-transparent')} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
          {pageWindow(page, totalPages).map((p) =>
            typeof p === 'string' ? (
              <span key={p} className="px-1 text-gray-400" aria-hidden="true">…</span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p)}
                aria-current={p === page ? 'page' : undefined}
                className={cn(btn, p === page ? 'bg-brand-600 text-white' : 'text-gray-600 hover:bg-brand-100')}
              >
                {p}
              </button>
            )
          )}
          <button type="button" className={cn(btn, 'text-gray-600 hover:bg-brand-100 disabled:opacity-40 disabled:hover:bg-transparent')} disabled={page >= totalPages} onClick={() => onChange(page + 1)} aria-label="Next page">
            <ChevronRightIcon className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
};

export default Pagination;
