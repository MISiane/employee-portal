import { useEffect } from 'react';
import { holidayType, premiumLabel } from '../../utils/holidayTypes';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { dayHeading, entriesOn } from './dates';
import PersonRow from './PersonRow';

// Everyone who is off on one day, opened by clicking a day in the grid.
const DayDetail = ({ day, entries, holiday, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const list = entriesOn(entries, day);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={dayHeading(day)}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[80vh] w-full overflow-y-auto rounded-t-2xl bg-white p-4 shadow-xl sm:max-w-md sm:rounded-2xl"
      >
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">{dayHeading(day)}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1 text-gray-500 hover:bg-gray-100">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        {holiday && (
          <p className="mb-2 rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">
            Holiday: {holiday.name}
            <span className="block text-xs font-normal text-rose-600">
              {holidayType(holiday.holiday_type).label} · {premiumLabel(holiday)}
            </span>
          </p>
        )}
        {list.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">No one is off on this day.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {list.map((e) => (
              <PersonRow key={e.id} entry={e} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default DayDetail;
