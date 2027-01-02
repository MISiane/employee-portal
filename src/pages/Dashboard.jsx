import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  UsersIcon,
  CalendarIcon,
  MegaphoneIcon,
  UserGroupIcon,
  CheckBadgeIcon,
  GiftIcon,
  ChevronRightIcon,
  ExclamationTriangleIcon,
  CurrencyDollarIcon,
  ClockIcon,
  SunIcon,
  UserPlusIcon,
  LightBulbIcon,
  InboxIcon,
  KeyIcon,
  ClipboardDocumentIcon,
  CheckIcon,
} from '@heroicons/react/24/outline';
import api from '../api/config';
import { getLatestAnnouncements } from '../api/announcements';
import { resetEmployeePassword } from '../api/employees';
import { previewHtml } from '../utils/sanitize';
import { CARD, CARD_TINT, CARD_HOVER } from '../components/Dashboard/cardStyles';
import { SkeletonCard, SkeletonTiles } from '../components/Dashboard/Skeleton';
import EmptyState from '../components/Dashboard/EmptyState';
import RefreshButton from '../components/Dashboard/RefreshButton';
import { PersonAvatar } from '../components/Dashboard/CelebrationBanner';
import HolidayStrip from '../components/Dashboard/HolidayStrip';
import useAutoRefresh from '../hooks/useAutoRefresh';
import Modal from '../components/Common/Modal';
import ConfirmModal from '../components/Common/ConfirmModal';
import CredentialCard from '../components/Employees/CredentialCard';

// "2 d ago" style time; falls back to a short date for older items
const timeAgo = (value) => {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return '';
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const shortDate = (value) => {
  if (!value) return '';
  const date = new Date(String(value).slice(0, 10) + 'T00:00:00');
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const fullName = (p) => `${p.first_name || ''} ${p.last_name || ''}`.trim();

const celebrationWhen = (c) => {
  if (c.days_until === 0) return 'Today';
  if (c.days_until === 1) return 'Tomorrow';
  return new Date(String(c.next_date).slice(0, 10) + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

const STATUS_BADGE = {
  approved: 'bg-green-100 text-green-700',
  pending: 'bg-yellow-100 text-yellow-700',
  pending_supervisor: 'bg-yellow-100 text-yellow-700',
  rejected: 'bg-red-100 text-red-700',
};

const ACTIVITY_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'leave', label: 'Leave' },
  { key: 'announcement', label: 'Announcements' },
];

const CELEBRATION_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'birthday', label: 'Birthdays' },
  { key: 'anniversary', label: 'Anniversaries' },
];

const Chips = ({ options, value, onChange }) => (
  <div className="flex flex-wrap gap-1.5">
    {options.map((o) => (
      <button
        type="button"
        key={o.key}
        onClick={() => onChange(o.key)}
        className={`rounded-full px-2.5 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
          value === o.key
            ? 'bg-brand-600 text-white'
            : 'bg-brand-100 text-brand-600 hover:bg-brand-200'
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

const CardHeader = ({ icon: Icon, title, count, onViewAll }) => (
  <div className="mb-4 flex items-center justify-between">
    <h2 className="flex items-center text-base font-semibold text-gray-800 sm:text-lg">
      <Icon className="mr-2 h-5 w-5 text-brand-600" />
      {title}
      {count > 0 && (
        <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-600">
          {count}
        </span>
      )}
    </h2>
    {onViewAll && (
      <button
        type="button"
        onClick={onViewAll}
        className="flex items-center rounded text-sm font-medium text-brand-600 hover:text-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        View all <ChevronRightIcon className="ml-1 h-4 w-4" />
      </button>
    )}
  </div>
);

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [stats, setStats] = useState(null); // null until loaded (never show 0 for "unknown")
  const [summary, setSummary] = useState(null); // pending count, on leave today, recent leave
  const [pendingList, setPendingList] = useState([]);
  const [pendingLoadFailed, setPendingLoadFailed] = useState(false);
  const [departmentStats, setDepartmentStats] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [celebrations, setCelebrations] = useState([]);
  const [activityFilter, setActivityFilter] = useState('all');
  const [celebrationFilter, setCelebrationFilter] = useState('all');
  const [resetConfirmTarget, setResetConfirmTarget] = useState(null);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetPasswordData, setResetPasswordData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [cardInfo, setCardInfo] = useState(null);

  const load = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    // Each part loads on its own, so one failing endpoint does not blank the page
    const safe = (promise) => promise.then((r) => r.data).catch(() => null);
    const [employees, adminSummary, pending, departments, latest, celebs] = await Promise.all([
      safe(api.get('/employees/stats')),
      safe(api.get('/dashboard/admin-summary')),
      safe(api.get('/leave/all-requests', { params: { limit: 5, status: 'pending' } })),
      safe(api.get('/employees/department-distribution')),
      getLatestAnnouncements(5).catch(() => null),
      safe(api.get('/dashboard/celebrations')),
    ]);

    setLoadFailed(!employees || !adminSummary);
    if (employees) {
      setStats({
        total: employees.total || 0,
        active: employees.active || 0,
        newThisMonth: employees.newThisMonth || 0,
      });
    }
    if (adminSummary) setSummary(adminSummary);
    setPendingLoadFailed(!pending);
    if (pending) setPendingList(pending.leaveRequests || []);
    if (departments) setDepartmentStats(departments);
    if (latest) setAnnouncements(latest);
    if (celebs) setCelebrations(celebs.celebrations || []);
    setLoading(false);
  };

  const { refreshing, lastUpdated, refresh } = useAutoRefresh(load);

  const handleConfirmResetPassword = async () => {
    if (!resetConfirmTarget) return;
    setResettingPassword(true);
    setResetError('');
    try {
      const response = await resetEmployeePassword(resetConfirmTarget.empId);
      if (response.success) {
        setResetPasswordData({
          password: response.temporary_password,
          employeeName: response.employee_name || resetConfirmTarget.name,
          employeeEmail: response.employee_email || resetConfirmTarget.email,
          department: resetConfirmTarget.department,
          employeeCode: resetConfirmTarget.employee_code,
        });
        setResetConfirmTarget(null);
        load({ silent: true });
      }
    } catch (error) {
      setResetError(error.response?.data?.error || 'Failed to reset password. Please try again.');
      setResetConfirmTarget(null);
    } finally {
      setResettingPassword(false);
    }
  };

  const handleCopyPassword = () => {
    if (!resetPasswordData?.password) return;
    navigator.clipboard.writeText(resetPasswordData.password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const pendingCount = summary?.pendingApprovals ?? 0;
  const onLeave = summary?.onLeaveToday || [];
  const resetRequests = summary?.passwordRequests || [];
  const oldestDays = summary?.oldestPendingDays ?? 0;

  // Activity feed: leave events + announcements, newest first
  const activities = [
    ...(summary?.recentLeave || []).map((l) => {
      const name = fullName(l) || 'An employee';
      const decided = l.status === 'approved' || l.status === 'rejected';
      return {
        id: `leave-${l.id}-${l.status}`,
        type: 'leave',
        at: new Date(decided ? l.updated_at || l.created_at : l.created_at),
        text: decided
          ? `${name}'s ${l.leave_type} was ${l.status}`
          : `${name} requested ${l.leave_type}`,
        status: l.status,
        icon: CalendarIcon,
        iconColor: 'text-yellow-500',
        iconBg: 'bg-yellow-100',
        to: `/leave-requests?search=${encodeURIComponent(name)}`,
      };
    }),
    ...announcements.map((a) => ({
      id: `ann-${a.id}`,
      type: 'announcement',
      at: new Date(String(a.created_at).replace(' ', 'T')),
      text: `${a.first_name ? fullName(a) : 'HR Department'} posted: ${a.title}`,
      status: null,
      icon: MegaphoneIcon,
      iconColor: 'text-brand-600',
      iconBg: 'bg-brand-100',
      to: '/announcements',
    })),
  ]
    .filter((a) => !Number.isNaN(a.at.getTime()))
    .sort((a, b) => b.at - a.at)
    .filter((a) => activityFilter === 'all' || a.type === activityFilter)
    .slice(0, 6);

  const shownCelebrations = celebrations
    .filter((c) => celebrationFilter === 'all' || c.kind === celebrationFilter)
    .slice(0, 6);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const Tile = ({ label, value, hint, icon: Icon, tone, warn, onClick }) => (
    <button
      type="button"
      onClick={onClick}
      className={`${CARD} ${CARD_HOVER} !p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
          <p className={`mt-1 text-2xl font-bold sm:text-3xl ${warn ? 'text-amber-600' : 'text-gray-800'}`}>
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-gray-400">{hint}</p>}
        </div>
        <div className={`rounded-xl p-2.5 ${tone}`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
    </button>
  );

  const onLeaveHint = () => {
    if (onLeave.length === 0) return 'Everyone is in today';
    const names = onLeave.slice(0, 2).map((p) => p.first_name).join(', ');
    return onLeave.length > 2 ? `${names} +${onLeave.length - 2}` : names;
  };

  const quickLinks = [
    { label: 'Add employee', icon: UserPlusIcon, to: '/employees' },
    { label: 'Post announcement', icon: MegaphoneIcon, to: '/announcements' },
    { label: 'Upload payslips', icon: CurrencyDollarIcon, to: '/payslips' },
    { label: 'Trivia questions', icon: LightBulbIcon, to: '/trivia?tab=manage' },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-brand-600 p-4 text-white shadow-[0_20px_60px_-20px_rgba(128,0,128,0.45)] sm:rounded-2xl sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="mb-2 text-xl font-bold sm:text-2xl">
              {getGreeting()}, {user?.first_name}! 👋
            </h1>
            <p className="text-sm text-white/85">
              Welcome to your admin dashboard. Here's an overview of your organization.
            </p>
            {!loading && pendingCount > 0 && (
              <div className="mt-3 inline-flex items-center space-x-2 rounded-lg bg-white/20 px-3 py-1.5">
                <ExclamationTriangleIcon className="h-4 w-4" />
                <span className="text-sm">
                  {pendingCount} pending {pendingCount === 1 ? 'request needs' : 'requests need'} your attention
                </span>
              </div>
            )}
          </div>
          <div className="hidden md:block">
            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-sm font-medium">Today's Date</p>
              <p className="text-2xl font-bold">
                {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>
          </div>
        </div>
      </div>

      <HolidayStrip />

      <RefreshButton
        onClick={refresh}
        refreshing={refreshing}
        lastUpdated={lastUpdated}
        className="-mb-1"
      />

      {loadFailed && !loading && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <ExclamationTriangleIcon className="h-5 w-5 flex-shrink-0" />
          We couldn't load the dashboard numbers. Use the refresh button to try again.
        </div>
      )}

      {loading ? (
        <>
          <SkeletonTiles count={4} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <SkeletonCard rows={4} />
            <SkeletonCard rows={4} />
            <SkeletonCard rows={4} />
          </div>
        </>
      ) : (
        <>
          {/* Numbers that need attention first */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Tile
              label="Pending approvals"
              value={summary ? pendingCount : '—'}
              hint={
                !summary
                  ? "Couldn't load"
                  : pendingCount === 0
                    ? 'All caught up'
                    : oldestDays >= 1
                      ? `Oldest waiting ${oldestDays} ${oldestDays === 1 ? 'day' : 'days'}`
                      : 'Waiting for you'
              }
              icon={ClockIcon}
              tone="bg-gradient-to-r from-orange-500 to-orange-600"
              warn={pendingCount > 0 && oldestDays >= 3}
              onClick={() => navigate('/leave-requests?status=pending')}
            />
            <Tile
              label="On leave today"
              value={summary ? onLeave.length : '—'}
              hint={summary ? onLeaveHint() : "Couldn't load"}
              icon={SunIcon}
              tone="bg-gradient-to-r from-sky-500 to-sky-600"
              onClick={() => navigate('/leave-requests?status=approved')}
            />
            <Tile
              label="Active employees"
              value={stats ? stats.active : '—'}
              hint={stats ? `of ${stats.total} total` : "Couldn't load"}
              icon={CheckBadgeIcon}
              tone="bg-gradient-to-r from-green-500 to-green-600"
              onClick={() => navigate('/employees?status=active')}
            />
            <Tile
              label="New this month"
              value={stats ? stats.newThisMonth : '—'}
              hint={!stats ? "Couldn't load" : stats.newThisMonth === 1 ? 'new hire' : 'new hires'}
              icon={UserPlusIcon}
              tone="bg-gradient-to-r from-brand-600 to-brand-600"
              onClick={() => navigate('/employees')}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Column 1: what needs a decision */}
            <div className="space-y-6">
              {resetRequests.length > 0 && (
                <div className={CARD}>
                  <CardHeader icon={KeyIcon} title="Password Resets" count={resetRequests.length} />
                  {resetError && (
                    <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                      {resetError}
                    </div>
                  )}
                  <div className="space-y-1">
                    {resetRequests.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-2 rounded-lg p-1.5 transition hover:bg-brand-50"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/employees?search=${encodeURIComponent(r.employee_code || fullName(r))}`)
                          }
                          className="min-w-0 flex-1 rounded-lg p-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                        >
                          <p className="truncate font-medium text-gray-800">{fullName(r) || 'Employee'}</p>
                          <p className="truncate text-sm text-gray-500">
                            {[r.employee_code, r.department].filter(Boolean).join(' · ') || 'Asked for a new password'}
                            {' · '}
                            <span className="text-xs text-gray-400">{timeAgo(r.created_at)}</span>
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetError('');
                            setResetConfirmTarget({
                              empId: r.employee_id ?? r.user_id ?? r.id,
                              name: fullName(r) || 'Employee',
                              email: r.email || '',
                              department: r.department,
                              employee_code: r.employee_code,
                            });
                          }}
                          className="flex-shrink-0 rounded-lg bg-brand-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1"
                        >
                          Reset password
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className={CARD}>
                <CardHeader
                  icon={CalendarIcon}
                  title="Pending Requests"
                  count={pendingCount}
                  onViewAll={() => navigate('/leave-requests?status=pending')}
                />
                {pendingList.length > 0 ? (
                  <div className="space-y-1">
                    {pendingList.map((request) => (
                      <button
                        type="button"
                        key={request.id}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg p-2.5 text-left transition hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                        onClick={() =>
                          navigate(`/leave-requests?status=pending&search=${encodeURIComponent(fullName(request))}`)
                        }
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-gray-800">{fullName(request)}</p>
                          <p className="truncate text-sm text-gray-500">
                            {request.leave_type} · {shortDate(request.start_date)}
                            {request.end_date && request.end_date !== request.start_date
                              ? ` – ${shortDate(request.end_date)}`
                              : ''}
                          </p>
                        </div>
                        <span className="flex-shrink-0 text-xs text-gray-400">{timeAgo(request.created_at)}</span>
                      </button>
                    ))}
                    {pendingCount > pendingList.length && (
                      <p className="px-2.5 pt-1 text-xs text-gray-400">
                        +{pendingCount - pendingList.length} more waiting
                      </p>
                    )}
                  </div>
                ) : pendingLoadFailed ? (
                  <EmptyState icon={ExclamationTriangleIcon} title="Couldn't load requests" hint="Try the refresh button above." />
                ) : summary ? (
                  <EmptyState icon={CheckBadgeIcon} title="All caught up" hint="No leave requests are waiting for you." />
                ) : (
                  <EmptyState icon={ExclamationTriangleIcon} title="Couldn't load requests" hint="Try the refresh button above." />
                )}
              </div>

              <div className={CARD}>
                <CardHeader
                  icon={SunIcon}
                  title="On Leave Today"
                  count={onLeave.length}
                  onViewAll={() => navigate('/leave-requests?status=approved')}
                />
                {onLeave.length > 0 ? (
                  <ul className="space-y-1">
                    {onLeave.slice(0, 6).map((p) => (
                      <li key={p.id} className="flex items-center gap-3 rounded-lg p-2">
                        <PersonAvatar person={p} className="h-9 w-9" ring="ring-sky-100" small />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-gray-800">{fullName(p)}</p>
                          <p className="truncate text-xs text-gray-500">
                            {p.department || '—'} · {p.leave_type}
                          </p>
                        </div>
                        <span className="flex-shrink-0 text-xs text-gray-400">
                          until {shortDate(p.end_date)}
                        </span>
                      </li>
                    ))}
                    {onLeave.length > 6 && (
                      <li className="px-2 text-xs text-gray-400">+{onLeave.length - 6} more</li>
                    )}
                  </ul>
                ) : (
                  summary ? (
                    <EmptyState icon={SunIcon} title="Nobody is on leave today" hint="Approved leave will show up here." />
                  ) : (
                    <EmptyState icon={ExclamationTriangleIcon} title="Couldn't load this list" hint="Try the refresh button above." />
                  )
                )}
              </div>
            </div>

            {/* Column 2: activity and news */}
            <div className="space-y-6">
              <div className={CARD}>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center text-base font-semibold text-gray-800 sm:text-lg">
                    <ClockIcon className="mr-2 h-5 w-5 text-brand-600" />
                    Recent Activity
                  </h2>
                </div>
                <Chips options={ACTIVITY_FILTERS} value={activityFilter} onChange={setActivityFilter} />
                <div className="mt-3 space-y-1">
                  {activities.length > 0 ? (
                    activities.map((a) => (
                      <button
                        type="button"
                        key={a.id}
                        onClick={() => navigate(a.to)}
                        className="flex w-full cursor-pointer items-start gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                      >
                        <div className={`${a.iconBg} rounded-lg p-2`}>
                          <a.icon className={`h-4 w-4 ${a.iconColor}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm text-gray-800">{a.text}</p>
                          <p className="mt-0.5 text-xs text-gray-500">{timeAgo(a.at)}</p>
                        </div>
                        {a.status && (
                          <span
                            className={`flex-shrink-0 rounded-full px-2 py-0.5 text-xs ${
                              STATUS_BADGE[a.status] || 'bg-brand-100 text-brand-600'
                            }`}
                          >
                            {a.status === 'pending_supervisor' ? 'with supervisor' : a.status}
                          </span>
                        )}
                      </button>
                    ))
                  ) : (
                    <EmptyState icon={InboxIcon} title="Nothing here yet" hint="New requests and posts will appear here." />
                  )}
                </div>
              </div>

              <div className={CARD_TINT}>
                <CardHeader icon={MegaphoneIcon} title="Latest Announcements" onViewAll={() => navigate('/announcements')} />
                <div className="space-y-3">
                  {announcements.length > 0 ? (
                    announcements.map((announcement) => (
                      <button
                        type="button"
                        key={announcement.id}
                        className="block w-full cursor-pointer rounded-lg border border-brand-200 bg-white p-3 text-left transition hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                        onClick={() => navigate('/announcements')}
                      >
                        <p className="text-sm font-medium text-gray-800">{announcement.title}</p>
                        <div
                          className="rich-content mt-1 text-xs text-gray-500 line-clamp-2"
                          dangerouslySetInnerHTML={{ __html: previewHtml(announcement.content, 80) }}
                        />
                        <p className="mt-2 text-xs text-gray-400">{timeAgo(announcement.created_at)}</p>
                      </button>
                    ))
                  ) : (
                    <EmptyState icon={MegaphoneIcon} title="No recent announcements" />
                  )}
                </div>
              </div>
            </div>

            {/* Column 3: people and shortcuts */}
            <div className="space-y-6">
              <div className={CARD_TINT}>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="flex items-center text-base font-semibold text-gray-800 sm:text-lg">
                    <GiftIcon className="mr-2 h-5 w-5 text-brand-600" />
                    Upcoming Celebrations
                  </h2>
                  <span className="text-xs text-gray-400">next 30 days</span>
                </div>
                <Chips options={CELEBRATION_FILTERS} value={celebrationFilter} onChange={setCelebrationFilter} />
                <div className="mt-3 space-y-2">
                  {shownCelebrations.length > 0 ? (
                    shownCelebrations.map((c) => (
                      <div
                        key={`${c.kind}-${c.id}`}
                        className="flex items-center gap-3 rounded-xl bg-white p-2.5"
                      >
                        <PersonAvatar
                          person={c}
                          className="h-10 w-10"
                          ring={c.kind === 'birthday' ? 'ring-pink-100' : 'ring-sky-100'}
                          badge={c.kind === 'birthday' ? '🎂' : '⭐'}
                          small
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-gray-800">{fullName(c)}</p>
                          <p className="truncate text-xs text-gray-500">
                            {c.kind === 'anniversary'
                              ? `${c.years} ${c.years === 1 ? 'year' : 'years'} with us`
                              : 'Birthday'}
                            {c.department ? ` · ${c.department}` : ''}
                          </p>
                        </div>
                        <p
                          className={`flex-shrink-0 text-sm font-semibold ${
                            c.days_until === 0 ? 'text-pink-600' : 'text-brand-600'
                          }`}
                        >
                          {celebrationWhen(c)}
                        </p>
                      </div>
                    ))
                  ) : (
                    <EmptyState icon={GiftIcon} title="Nothing coming up" hint="No birthdays or anniversaries in the next 30 days." />
                  )}
                </div>
              </div>

              <div className={CARD}>
                <CardHeader icon={UserGroupIcon} title="Departments" onViewAll={() => navigate('/employees?status=all')} />
                <div className="space-y-1">
                  {departmentStats.length > 0 ? (
                    departmentStats.map((dept, index) => {
                      const count = Number(dept.count) || 0;
                      const clickable = dept.department && dept.department !== 'Unassigned';
                      return (
                        <button
                          type="button"
                          key={dept.department || `dept-${index}`}
                          disabled={!clickable}
                          onClick={() =>
                            navigate(`/employees?department=${encodeURIComponent(dept.department)}&status=all`)
                          }
                          className={`block w-full rounded-lg p-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                            clickable ? 'transition hover:bg-brand-50' : 'cursor-default'
                          }`}
                        >
                          <div className="mb-1 flex justify-between text-sm">
                            <span className="text-gray-600">{dept.department}</span>
                            <span className="font-medium text-gray-800">{count}</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-brand-100">
                            <div
                              className="h-2 rounded-full bg-brand-600"
                              style={{ width: `${stats?.total ? Math.min(100, (count / stats.total) * 100) : 0}%` }}
                            ></div>
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <EmptyState icon={UserGroupIcon} title="No department data yet" />
                  )}
                </div>
              </div>

              <div className={CARD}>
                <h2 className="mb-3 text-base font-semibold text-gray-800 sm:text-lg">Shortcuts</h2>
                <div className="grid grid-cols-2 gap-2">
                  {quickLinks.map((q) => (
                    <button
                      type="button"
                      key={q.label}
                      onClick={() => navigate(q.to)}
                      className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3 py-2.5 text-left text-sm font-medium text-gray-700 transition hover:border-brand-600 hover:text-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                    >
                      <q.icon className="h-5 w-5 flex-shrink-0 text-brand-600" />
                      <span className="leading-tight">{q.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <ConfirmModal
        isOpen={!!resetConfirmTarget}
        onClose={() => !resettingPassword && setResetConfirmTarget(null)}
        onConfirm={handleConfirmResetPassword}
        title="Reset Password"
        message={
          resetConfirmTarget
            ? `Reset password for ${resetConfirmTarget.name}? They will need to use the new temporary password to log in.`
            : ''
        }
        confirmText="Reset password"
        variant="primary"
        loading={resettingPassword}
      />

      <Modal
        isOpen={!!resetPasswordData}
        onClose={() => setResetPasswordData(null)}
        title="Password Reset"
        size="md"
      >
        {resetPasswordData && (
          <div className="p-6">
            <p className="mb-2 text-sm text-gray-600">
              New temporary password for <strong>{resetPasswordData.employeeName}</strong>
              {resetPasswordData.employeeEmail ? ` (${resetPasswordData.employeeEmail})` : ''}:
            </p>

            <div className="mb-4 flex items-center justify-between rounded-lg bg-yellow-50 p-3">
              <code className="font-mono text-lg font-bold text-yellow-800">
                {resetPasswordData.password}
              </code>
              <button
                type="button"
                onClick={handleCopyPassword}
                aria-label="Copy temporary password"
                className="rounded-lg p-1.5 text-yellow-600 transition hover:bg-yellow-100 hover:text-yellow-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                title="Copy to clipboard"
              >
                {copied ? (
                  <CheckIcon className="h-5 w-5 text-green-600" />
                ) : (
                  <ClipboardDocumentIcon className="h-5 w-5" />
                )}
              </button>
            </div>

            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs text-amber-800">
                <strong>Important:</strong> Please save this password now and provide it to the employee.
                This is the only time it will be displayed. The employee will be prompted to change it on first login.
              </p>
            </div>

            <div className="flex space-x-3">
              <button
                type="button"
                onClick={handleCopyPassword}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-gray-100 px-4 py-2 text-gray-700 transition hover:bg-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                <ClipboardDocumentIcon className="h-4 w-4" />
                {copied ? 'Copied' : 'Copy Password'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setCardInfo({
                    password: resetPasswordData.password,
                    employee: {
                      name: resetPasswordData.employeeName,
                      email: resetPasswordData.employeeEmail,
                      department: resetPasswordData.department,
                      employee_code: resetPasswordData.employeeCode,
                    },
                  })
                }
                className="flex-1 rounded-lg bg-gray-100 px-4 py-2 text-gray-700 transition hover:bg-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                Credential card
              </button>
              <button
                type="button"
                onClick={() => setResetPasswordData(null)}
                className="flex-1 rounded-lg bg-brand-600 px-4 py-2 text-white transition hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-1"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      <CredentialCard
        isOpen={!!cardInfo}
        onClose={() => setCardInfo(null)}
        employee={cardInfo?.employee}
        password={cardInfo?.password}
      />
    </div>
  );
};

export default Dashboard;
