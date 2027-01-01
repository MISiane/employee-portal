import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { cn } from './cn';
import Button from './Button';
import { controlClass } from './Field';

// The strip above every list: search first, then filters, then the result count.
//   <FilterBar
//     search={{ value: q, onChange: setQ, placeholder: 'Search by name' }}
//     filters={[{ key: 'dept', label: 'Department', value: dept, onChange: setDept,
//                 options: [{ value: '', label: 'All departments' }, ...] }]}
//     count={24} countLabel="results" onClear={clear} />
const FilterBar = ({ search, filters = [], count, countLabel = 'results', onClear, showClear, className, children }) => (
  <div className={cn('flex flex-wrap items-center gap-2.5 rounded-2xl border border-brand-200/60 bg-brand-50 p-2.5', className)}>
    {search && (
      <div className="relative min-w-[200px] flex-1 basis-60">
        <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
        <input
          type="search"
          value={search.value}
          onChange={(e) => search.onChange(e.target.value)}
          placeholder={search.placeholder || 'Search'}
          aria-label={search.label || search.placeholder || 'Search'}
          className={cn(controlClass, 'w-full pl-9')}
        />
      </div>
    )}
    {filters.map((f) => (
      <select
        key={f.key}
        value={f.value}
        onChange={(e) => f.onChange(e.target.value)}
        aria-label={f.label}
        className={cn(controlClass, 'w-auto min-w-[9.5rem] flex-none pr-8')}
      >
        {f.options.map((o) => (
          <option key={String(o.value)} value={o.value}>{o.label}</option>
        ))}
      </select>
    ))}
    {children}
    {onClear && (showClear ?? true) && (
      <Button variant="ghost" size="sm" onClick={onClear}>Clear</Button>
    )}
    {count !== undefined && count !== null && (
      <span className="ml-auto text-[13px] text-gray-600">{count} {countLabel}</span>
    )}
  </div>
);

export default FilterBar;
