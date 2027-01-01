import { cn } from './cn';
import Badge from './Badge';

// Views of one page. items: [{ key, label, count? }]
//   <Tabs items={[{ key: 'pending', label: 'Pending', count: 4 }]} value={tab} onChange={setTab} />
const Tabs = ({ items, value, onChange, className, label = 'Views' }) => (
  <div role="tablist" aria-label={label} className={cn('flex gap-1 overflow-x-auto border-b border-brand-200', className)}>
    {items.map((item) => {
      const active = item.key === value;
      return (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange?.(item.key)}
          className={cn(
            '-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm font-semibold transition-colors',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2',
            active ? 'border-brand-600 text-brand-600' : 'border-transparent text-gray-600 hover:text-brand-900'
          )}
        >
          {item.label}
          {item.count !== undefined && item.count !== null && <Badge tone={active ? 'brand' : 'mute'}>{item.count}</Badge>}
        </button>
      );
    })}
  </div>
);

export default Tabs;
