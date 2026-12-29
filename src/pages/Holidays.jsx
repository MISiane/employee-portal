import { useCallback, useEffect, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, PencilIcon, TrashIcon, XMarkIcon, CalendarDaysIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { getHolidays, createHoliday, updateHoliday, deleteHoliday } from '../api/holidays';
import EmptyState from '../components/Dashboard/EmptyState';
import { SkeletonBar } from '../components/Dashboard/Skeleton';
import { todayManila } from '../components/LeaveCalendar/dates';
import { HOLIDAY_TYPES, holidayType, weekdayName, longDate } from '../utils/holidayTypes';


const field =
  'w-full rounded-xl border border-[#e6cce6] px-3 py-2 text-gray-700 focus:border-[#800080] focus:outline-none focus:ring-2 focus:ring-[#800080]/20';

// The form for adding or editing one holiday.
const HolidayForm = ({ holiday, year, onClose, onSaved }) => {
  const editing = Boolean(holiday?.id);
  const [date, setDate] = useState(holiday?.holiday_date || `${year}-01-01`);
  const [name, setName] = useState(holiday?.name || '');
  const [type, setType] = useState(holiday?.holiday_type || 'regular');
  const [premium, setPremium] = useState(String(holiday?.premium_pay ?? 100));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const body = { holiday_date: date, name, holiday_type: type, premium_pay: premium === '' ? undefined : Number(premium) };
      if (editing) await updateHoliday(holiday.id, body);
      else await createHoliday(body);
      onSaved(date, editing ? 'Holiday updated.' : 'Holiday added.');
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save the holiday. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">{editing ? 'Edit holiday' : 'Add a holiday'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1 text-gray-500 hover:bg-gray-100">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4">
          <label className="block text-sm font-medium text-gray-700">
            Date
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={`mt-1 ${field}`} />
            {date && <span className="mt-1 block text-xs font-normal text-gray-500">{weekdayName(date)}</span>}
          </label>
          <label className="block text-sm font-medium text-gray-700">
            Name
            <input
              type="text"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Eid al-Fitr"
              className={`mt-1 ${field}`}
            />
          </label>
          <fieldset>
            <legend className="text-sm font-medium text-gray-700">Type</legend>
            <div className="mt-1 flex flex-wrap gap-4">
              {HOLIDAY_TYPES.map((t) => (
                <label key={t.value} className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="radio"
                    name="holiday-type"
                    checked={type === t.value}
                    onChange={() => { setType(t.value); setPremium(String(t.premium)); }}
                  />
                  {t.label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-medium text-gray-700">
            Premium pay (%)
            <input
              type="number"
              min="0"
              max="300"
              step="1"
              inputMode="numeric"
              value={premium}
              onChange={(e) => setPremium(e.target.value)}
              className={`mt-1 ${field}`}
            />
            <span className="mt-1 block text-xs font-normal text-gray-500">
              Usually 100% for a regular holiday, 30% for a special non-working day, 0% for a special working day.
            </span>
          </label>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-[#e6cce6] px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="rounded-xl bg-[#800080] px-4 py-2 text-sm font-medium text-white hover:bg-[#6b006b] disabled:opacity-60">
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
};

const Holidays = () => {
  const { user } = useAuth();
  const [year, setYear] = useState(Number(todayManila().slice(0, 4)));
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flash, setFlash] = useState('');
  const [editing, setEditing] = useState(null); // null | {} (new) | holiday
  const [removing, setRemoving] = useState(null);
  const [removeError, setRemoveError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getHolidays(year);
      setList(res.holidays || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not load the holidays. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [year]);

  useEffect(() => {
    if (user?.role === 'admin') load();
  }, [load, user?.role]);

  if (user?.role !== 'admin') {
    return <p className="p-6 text-center text-gray-600">Only HR can manage holidays.</p>;
  }

  const saved = (date, message) => {
    setEditing(null);
    setFlash(message);
    const y = Number(date.slice(0, 4));
    if (y !== year) setYear(y);
    else load();
  };

  const confirmRemove = async () => {
    setRemoveError('');
    try {
      await deleteHoliday(removing.id);
      setRemoving(null);
      setFlash('Holiday removed.');
      load();
    } catch (err) {
      setRemoveError(err.response?.data?.error || 'Could not remove the holiday.');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-1 sm:p-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Holidays</h1>
          <p className="text-sm text-gray-600">Shown on the leave calendar for everyone.</p>
        </div>
        <button
          onClick={() => setEditing({})}
          className="inline-flex items-center gap-2 rounded-xl bg-[#800080] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#6b006b]"
        >
          <PlusIcon className="h-5 w-5" /> Add holiday
        </button>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={() => setYear((y) => y - 1)} aria-label="Previous year" className="rounded-lg border border-[#e6cce6] bg-white p-1.5 hover:bg-[#f5e6f7]">
          <ChevronLeftIcon className="h-4 w-4" />
        </button>
        <h2 className="min-w-[4rem] text-center text-lg font-semibold text-gray-900">{year}</h2>
        <button onClick={() => setYear((y) => y + 1)} aria-label="Next year" className="rounded-lg border border-[#e6cce6] bg-white p-1.5 hover:bg-[#f5e6f7]">
          <ChevronRightIcon className="h-4 w-4" />
        </button>
      </div>

      {flash && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
          <span>{flash}</span>
          <button onClick={() => setFlash('')} aria-label="Dismiss"><XMarkIcon className="h-4 w-4" /></button>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={load} className="font-medium underline">Try again</button>
        </div>
      )}

      <div className="rounded-xl border border-[#e6cce6] bg-white">
        {loading ? (
          <div className="space-y-3 p-4" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, i) => <SkeletonBar key={i} className="h-10 w-full rounded-lg" />)}
          </div>
        ) : list.length === 0 && !error ? (
          <EmptyState
            icon={CalendarDaysIcon}
            title={`No holidays added for ${year}`}
            hint="Add the fixed-date holidays, then the moving ones (Holy Week, Eid, Monday holidays) once the official list is out."
            actionLabel="Add a holiday"
            onAction={() => setEditing({})}
          />
        ) : (
          <ul className="divide-y divide-gray-100">
            {list.map((h) => (
              <li key={h.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900">{h.name}</p>
                  <p className="text-xs text-gray-500">{weekdayName(h.holiday_date)}, {longDate(h.holiday_date)}</p>
                </div>
                <div className="flex flex-shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${holidayType(h.holiday_type).badge}`}>
                    {holidayType(h.holiday_type).label}
                  </span>
                  <span className="w-12 text-right text-xs font-semibold text-gray-700" title="Premium pay">{h.premium_pay}%</span>
                </div>
                <button onClick={() => setEditing(h)} aria-label={`Edit ${h.name}`} className="rounded-lg p-1.5 text-gray-500 hover:bg-[#f5e6f7] hover:text-[#800080]">
                  <PencilIcon className="h-4 w-4" />
                </button>
                <button onClick={() => { setRemoveError(''); setRemoving(h); }} aria-label={`Remove ${h.name}`} className="rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600">
                  <TrashIcon className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing && <HolidayForm holiday={editing} year={year} onClose={() => setEditing(null)} onSaved={saved} />}

      {removing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setRemoving(null)}>
          <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900">Remove this holiday?</h2>
            <p className="mt-2 text-sm text-gray-600">
              {removing.name} ({longDate(removing.holiday_date)}) will disappear from the leave calendar.
            </p>
            {removeError && <p className="mt-2 text-sm text-red-600">{removeError}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setRemoving(null)} className="rounded-xl border border-[#e6cce6] px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">Keep it</button>
              <button onClick={confirmRemove} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">Remove</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Holidays;
