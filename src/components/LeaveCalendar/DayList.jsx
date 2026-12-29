import { dayHeading, entriesOn } from './dates';
import PersonRow from './PersonRow';

// The phone layout: only the days that have someone off, in date order.
const DayList = ({ days, visibleFrom, visibleTo, entries, today, highlight, holidays = {} }) => {
  const shown = days
    .filter((d) => d >= visibleFrom && d <= visibleTo)
    .map((d) => ({ day: d, list: entriesOn(entries, d) }))
    .filter((x) => x.list.length > 0 || holidays[x.day]);

  return (
    <div className="space-y-3">
      {shown.map(({ day, list }) => (
        <section
          key={day}
          className={`rounded-xl border bg-white p-3 ${
            highlight && day >= highlight.from && day <= highlight.to ? 'border-2 border-amber-400' : 'border-[#e6cce6]'
          }`}
        >
          <h3 className={`text-sm font-semibold ${day === today ? 'text-[#800080]' : 'text-gray-800'}`}>
            {dayHeading(day)}
            {day === today && <span className="ml-2 rounded-full bg-[#800080] px-2 py-0.5 text-[10px] font-medium text-white">Today</span>}
          </h3>
          {holidays[day] && (
            <p className="mt-1 inline-block rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-700">
              Holiday: {holidays[day].name}
            </p>
          )}
          <ul className="divide-y divide-gray-100">
            {list.map((e) => (
              <PersonRow key={e.id} entry={e} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
};

export default DayList;
