import { dayNumber, entriesOn } from './dates';
import { chipClass } from './Chip';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_CHIPS = 3;

// Weeks of day cells, a few names per day. Days outside the month (or cutoff period)
// being viewed are shown but dimmed.
const MonthGrid = ({ days, visibleFrom, visibleTo, entries, today, highlight, holidays = {}, onSelectDay }) => (
  <div className="overflow-hidden rounded-xl border border-[#e6cce6] bg-white">
    <div className="grid grid-cols-7 border-b border-[#e6cce6] bg-[#f5e6f7] text-center text-xs font-semibold text-[#800080]">
      {WEEKDAYS.map((d) => (
        <div key={d} className="py-2">{d}</div>
      ))}
    </div>
    <div className="grid grid-cols-7">
      {days.map((day) => {
        const inView = day >= visibleFrom && day <= visibleTo;
        const list = entriesOn(entries, day);
        const extra = list.length - MAX_CHIPS;
        const isToday = day === today;
        const marked = highlight && day >= highlight.from && day <= highlight.to;
        const holiday = holidays[day];
        return (
          <button
            key={day}
            type="button"
            onClick={() => onSelectDay(day)}
            aria-label={`${day}, ${list.length} off${holiday ? `, holiday: ${holiday.name}` : ''}`}
            className={`flex min-h-[6.5rem] flex-col items-stretch gap-1 border-b border-r border-gray-100 p-1.5 text-left transition hover:bg-[#fbf3fc] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#800080] ${
              !inView ? 'bg-gray-50 opacity-60' : holiday ? 'bg-rose-50' : 'bg-white'
            } ${marked ? 'ring-2 ring-inset ring-amber-400' : ''}`}
          >
            <span className="flex items-center gap-1">
              <span
                className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-xs ${
                  isToday ? 'bg-[#800080] font-bold text-white' : 'text-gray-600'
                }`}
              >
                {dayNumber(day)}
              </span>
              {holiday && (
                <span title={holiday.name} className="truncate text-[10px] font-semibold text-rose-600">
                  {holiday.name}
                </span>
              )}
            </span>
            {list.slice(0, MAX_CHIPS).map((e) => (
              <span
                key={e.id}
                title={`${e.name}${e.status === 'pending' ? ' (pending)' : ''}`}
                className={`truncate rounded-md px-1.5 py-0.5 text-[11px] font-medium ${chipClass(e.status)}`}
              >
                {e.name}
              </span>
            ))}
            {extra > 0 && <span className="px-1 text-[11px] font-medium text-gray-500">+{extra} more</span>}
          </button>
        );
      })}
    </div>
  </div>
);

export default MonthGrid;
