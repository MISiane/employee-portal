import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeftIcon, ChevronRightIcon, CalendarDaysIcon } from '@heroicons/react/24/outline';
import { getLeaveCalendar } from '../api/leave';
import { currentPeriod, periodLabel, periodRange, shiftPeriod } from '../utils/cutoff';
import { useAuth } from '../context/AuthContext';
import { SkeletonBar } from '../components/Dashboard/Skeleton';
import EmptyState from '../components/Dashboard/EmptyState';
import RefreshButton from '../components/Dashboard/RefreshButton';
import { PersonAvatar } from '../components/Dashboard/CelebrationBanner';
import MonthGrid from '../components/LeaveCalendar/MonthGrid';
import DayList from '../components/LeaveCalendar/DayList';
import DayDetail from '../components/LeaveCalendar/DayDetail';
import { chipClass, personOf } from '../components/LeaveCalendar/Chip';
import {
  addMonths, eachDay, entriesOn, gridRange, holidayMap, monthEnd, monthLabel, monthStart, todayManila,
} from '../components/LeaveCalendar/dates';

const btn =
  'rounded-lg border border-[#e6cce6] bg-white px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-[#f5e6f7] hover:text-[#800080]';

const LeaveCalendar = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const today = todayManila();

  // A link from a leave request can open the calendar on that request's month and
  // department, with the requested days outlined: ?month=2027-01&department=Kitchen&from=..&to=..
  const [params] = useSearchParams();
  const isMonth = (v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v || '');
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  const highlight =
    isDay(params.get('from')) && isDay(params.get('to'))
      ? { from: params.get('from'), to: params.get('to') }
      : null;

  const [mode, setMode] = useState('month'); // 'month' | 'cutoff' (admin only)
  const [month, setMonth] = useState(isMonth(params.get('month')) ? params.get('month') : today.slice(0, 7));
  const [period, setPeriod] = useState(currentPeriod());
  const [department, setDepartment] = useState(params.get('department') || '');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  // The days being looked at, and the whole weeks that contain them.
  const visible = useMemo(
    () => (mode === 'cutoff' ? periodRange(period) : { from: monthStart(month), to: monthEnd(month) }),
    [mode, month, period]
  );
  const grid = useMemo(() => gridRange(visible.from, visible.to), [visible]);
  const days = useMemo(() => eachDay(grid.start, grid.end), [grid]);

  useEffect(() => {
    let cancelled = false;
    setError('');
    setLoading(true);
    getLeaveCalendar({ from: grid.start, to: grid.end, ...(department ? { department } : {}) })
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setLastUpdated(new Date());
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.response?.data?.error || 'Could not load the leave calendar. Please try again.');
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [grid.start, grid.end, department, reloadKey]);

  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  const viewer = data?.viewer;
  const entries = data?.entries || [];
  const holidays = useMemo(() => holidayMap(data?.holidays), [data]);
  const monthHolidays = Object.keys(holidays).filter((d) => d >= visible.from && d <= visible.to).length;
  const offToday = entriesOn(entries, today).filter((e) => e.status === 'approved');
  const todayLoaded = today >= grid.start && today <= grid.end;
  const monthCount = new Set(
    entries.filter((e) => e.start_date <= visible.to && e.end_date >= visible.from).map((e) => e.user_id)
  ).size;

  const title = mode === 'cutoff' ? periodLabel(period) : monthLabel(month);
  const go = (n) =>
    mode === 'cutoff' ? setPeriod((p) => shiftPeriod(p, n)) : setMonth((m) => addMonths(m, n));
  const goToday = () => {
    setMonth(today.slice(0, 7));
    setPeriod(currentPeriod());
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-1 sm:p-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">Leave Calendar</h1>
          <p className="text-sm text-gray-600">
            {isAdmin
              ? 'Who is off, across all departments.'
              : viewer?.sees_pending
                ? 'Who is off in your department and the departments you supervise.'
                : 'Who is off in your department.'}
          </p>
        </div>
        <RefreshButton onClick={refresh} refreshing={loading} lastUpdated={lastUpdated} />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <button className={btn} onClick={() => go(-1)} aria-label="Previous">
            <ChevronLeftIcon className="h-4 w-4" />
          </button>
          <button className={btn} onClick={() => go(1)} aria-label="Next">
            <ChevronRightIcon className="h-4 w-4" />
          </button>
          <button className={btn} onClick={goToday}>Today</button>
        </div>
        <h2 className="min-w-[10rem] text-base font-semibold text-gray-900 sm:text-lg">{title}</h2>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {isAdmin && (
            <div className="inline-flex rounded-lg border border-[#e6cce6] bg-white p-0.5 text-sm">
              {[['month', 'Month'], ['cutoff', 'Cutoff period']].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setMode(key)}
                  className={`rounded-md px-3 py-1 font-medium transition ${
                    mode === key ? 'bg-[#800080] text-white' : 'text-gray-600 hover:text-[#800080]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {viewer?.can_filter_department && data?.departments?.length > 1 && (
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              aria-label="Department"
              className="rounded-lg border border-[#e6cce6] bg-white px-3 py-1.5 text-sm text-gray-700"
            >
              <option value="">All departments</option>
              {data.departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={refresh} className="font-medium underline">Try again</button>
        </div>
      )}

      {/* Off today */}
      {!error && data && todayLoaded && (
        <div className="rounded-xl border border-[#e6cce6] bg-[#f5e6f7] p-3 sm:p-4">
          <p className="mb-2 text-sm font-semibold text-[#800080]">
            {offToday.length === 0 ? 'No one is off today' : `Off today (${offToday.length})`}
            {holidays[today] && (
              <span className="ml-2 rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-700">
                Holiday: {holidays[today].name}
              </span>
            )}
          </p>
          {offToday.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              {offToday.map((e) => (
                <div key={e.id} className="flex items-center gap-2">
                  <PersonAvatar person={personOf(e)} className="h-7 w-7" />
                  <span className="text-sm text-gray-800">{e.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Legend */}
      {(viewer?.sees_pending || highlight || monthHolidays > 0) && (
        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
          {monthHolidays > 0 && (
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-6 rounded bg-rose-100" /> Holiday
            </span>
          )}
          {highlight && (
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-3 w-6 rounded border-2 border-amber-400" /> Requested dates
            </span>
          )}
          {viewer?.sees_pending && (<>
          <span className="flex items-center gap-1.5">
            <span className={`inline-block h-3 w-6 rounded ${chipClass('approved')}`} /> Approved
          </span>
          <span className="flex items-center gap-1.5">
            <span className={`inline-block h-3 w-6 rounded ${chipClass('pending')}`} /> Waiting for approval
          </span>
          </>)}
        </div>
      )}

      {/* Calendar */}
      {loading && !data ? (
        <div className="space-y-2" aria-hidden="true">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBar key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : data ? (
        <>
          <div className={`${loading ? 'opacity-60' : ''} transition-opacity`}>
            <div className="hidden md:block">
              <MonthGrid
                days={days}
                visibleFrom={visible.from}
                visibleTo={visible.to}
                entries={entries}
                today={today}
                highlight={highlight}
                holidays={holidays}
                onSelectDay={setSelectedDay}
              />
            </div>
            <div className="md:hidden">
              {monthCount === 0 && monthHolidays === 0 ? (
                <div className="rounded-xl border border-[#e6cce6] bg-white">
                  <EmptyState icon={CalendarDaysIcon} title="No one is off" hint={`Nothing booked for ${title}.`} />
                </div>
              ) : (
                <DayList days={days} visibleFrom={visible.from} visibleTo={visible.to} entries={entries} today={today} highlight={highlight} holidays={holidays} />
              )}
            </div>
          </div>
          {monthCount === 0 && (
            <p className="hidden text-center text-sm text-gray-500 md:block">No one is off during {title}.</p>
          )}
        </>
      ) : null}

      {selectedDay && (
        <DayDetail day={selectedDay} entries={entries} holiday={holidays[selectedDay]} onClose={() => setSelectedDay(null)} />
      )}
    </div>
  );
};

export default LeaveCalendar;
