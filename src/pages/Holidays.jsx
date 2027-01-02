import { useCallback, useEffect, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, PencilIcon, TrashIcon, XMarkIcon, CalendarDaysIcon, SunIcon } from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import { getHolidays, createHoliday, updateHoliday, deleteHoliday } from '../api/holidays';
import { todayManila } from '../components/LeaveCalendar/dates';
import { HOLIDAY_TYPES, holidayType, weekdayName, longDate } from '../utils/holidayTypes';
import { Badge, Button, DataTable, EmptyState, Field, Input, Modal, Notice, PageHeader } from '../components/ui';

const TYPE_TONE = { regular: 'rose', special: 'info', special_working: 'warn' };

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
    <Modal
      isOpen
      onClose={onClose}
      title={editing ? 'Edit holiday' : 'Add a holiday'}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="holiday-form" loading={saving}>{saving ? 'Saving...' : 'Save holiday'}</Button>
        </>
      }
    >
      <form id="holiday-form" onSubmit={submit} className="space-y-4 p-6">
        <Field label="Date" required hint={date ? weekdayName(date) : undefined}>
          {(id) => <Input id={id} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />}
        </Field>
        <Field label="Name" required>
          {(id) => (
            <Input id={id} type="text" required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Eid al-Fitr" />
          )}
        </Field>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-gray-800">Type</legend>
          <div className="flex flex-wrap gap-4">
            {HOLIDAY_TYPES.map((t) => (
              <label key={t.value} className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="holiday-type"
                  className="accent-brand-600"
                  checked={type === t.value}
                  onChange={() => { setType(t.value); setPremium(String(t.premium)); }}
                />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Premium pay (%)" hint="Usually 100% for a regular holiday, 30% for a special non-working day, 0% for a special working day.">
          {(id) => (
            <Input id={id} type="number" min="0" max="300" step="1" inputMode="numeric" value={premium} onChange={(e) => setPremium(e.target.value)} />
          )}
        </Field>
        {error && <Notice tone="bad">{error}</Notice>}
      </form>
    </Modal>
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

  const columns = [
    { key: 'date', header: 'Date', render: (h) => longDate(h.holiday_date) },
    { key: 'day', header: 'Day', render: (h) => weekdayName(h.holiday_date) },
    { key: 'name', header: 'Holiday', render: (h) => <span className="font-semibold text-gray-900">{h.name}</span> },
    {
      key: 'type',
      header: 'Type',
      render: (h) => <Badge tone={TYPE_TONE[h.holiday_type] || 'brand'}>{holidayType(h.holiday_type).label}</Badge>,
    },
    { key: 'premium', header: 'Premium pay', align: 'right', render: (h) => `${h.premium_pay}%` },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (h) => (
        <div className="flex justify-end gap-1">
          <button onClick={() => setEditing(h)} aria-label={`Edit ${h.name}`} className="rounded-lg p-1.5 text-gray-500 hover:bg-brand-100 hover:text-brand-600">
            <PencilIcon className="h-4 w-4" />
          </button>
          <button onClick={() => { setRemoveError(''); setRemoving(h); }} aria-label={`Remove ${h.name}`} className="rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-red-600">
            <TrashIcon className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        icon={SunIcon}
        title="Holidays"
        subtitle="Shown on the leave calendar for everyone."
        actions={<Button icon={PlusIcon} onClick={() => setEditing({})}>Add holiday</Button>}
      />

      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" aria-label="Previous year" onClick={() => setYear((y) => y - 1)}>
          <ChevronLeftIcon className="h-4 w-4" />
        </Button>
        <h2 className="min-w-[4rem] text-center text-lg font-semibold text-gray-900">{year}</h2>
        <Button variant="secondary" size="sm" aria-label="Next year" onClick={() => setYear((y) => y + 1)}>
          <ChevronRightIcon className="h-4 w-4" />
        </Button>
      </div>

      {flash && (
        <Notice tone="ok">
          <span className="flex items-center justify-between gap-3">
            <span>{flash}</span>
            <button onClick={() => setFlash('')} aria-label="Dismiss"><XMarkIcon className="h-4 w-4" /></button>
          </span>
        </Notice>
      )}
      {error && (
        <Notice tone="bad">
          <span className="flex items-center justify-between gap-3">
            <span>{error}</span>
            <button onClick={load} className="font-semibold underline">Try again</button>
          </span>
        </Notice>
      )}

      <DataTable
        columns={columns}
        rows={list}
        loading={loading}
        minWidth={700}
        empty={
          error ? <span /> : (
            <EmptyState
              icon={CalendarDaysIcon}
              title={`No holidays added for ${year}`}
              text="Add the fixed-date holidays, then the moving ones (Holy Week, Eid, Monday holidays) once the official list is out."
              action={<Button variant="secondary" size="sm" onClick={() => setEditing({})}>Add a holiday</Button>}
            />
          )
        }
      />

      {editing && <HolidayForm holiday={editing} year={year} onClose={() => setEditing(null)} onSaved={saved} />}

      <Modal
        isOpen={Boolean(removing)}
        onClose={() => setRemoving(null)}
        title="Remove this holiday?"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setRemoving(null)}>Keep it</Button>
            <Button variant="danger" onClick={confirmRemove}>Remove</Button>
          </>
        }
      >
        {removing && (
          <div className="space-y-3 p-6 text-sm text-gray-600">
            <p>{removing.name} ({longDate(removing.holiday_date)}) will disappear from the leave calendar.</p>
            {removeError && <Notice tone="bad">{removeError}</Notice>}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Holidays;
