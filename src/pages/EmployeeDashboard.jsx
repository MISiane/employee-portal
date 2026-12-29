import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  UserCircleIcon,
  ClockIcon,
  CalendarIcon,
  DocumentTextIcon,
  BriefcaseIcon,
  ArrowRightIcon,
  MegaphoneIcon,
  ExclamationTriangleIcon,
  BanknotesIcon,
  InboxIcon,
} from "@heroicons/react/24/outline";
import { getPayslips } from "../api/payslips";
import { getMyLeaveRequests, getLeaveBalances } from "../api/leave";
import { getLatestAnnouncements } from "../api/announcements";
import { getTodayBirthdays, getTodayAnniversaries } from "../api/employees";
import BirthdayComments from "../components/BirthdayComments";
import CelebrationBanner from "../components/Dashboard/CelebrationBanner";
import TriviaStrip from "../components/Trivia/TriviaStrip";
import HolidayStrip from "../components/Dashboard/HolidayStrip";
import { CARD, CARD_TINT, CARD_HOVER } from "../components/Dashboard/cardStyles";
import { SkeletonCard, SkeletonTiles } from "../components/Dashboard/Skeleton";
import EmptyState from "../components/Dashboard/EmptyState";
import RefreshButton from "../components/Dashboard/RefreshButton";
import useAutoRefresh from "../hooks/useAutoRefresh";
import { previewHtml } from "../utils/sanitize";

// Remaining-day bars. Vacation and sick are the types employees can request today;
// emergency/special only appear if an older balance is still left.
const LEAVE_BALANCE_ROWS = [
  { key: "vacation_leave", label: "Vacation Leave", entitlement: 15, bar: "bg-blue-500", always: true },
  { key: "sick_leave", label: "Sick Leave", entitlement: 10, bar: "bg-green-500", always: true },
  { key: "emergency_leave", label: "Emergency Leave", entitlement: 3, bar: "bg-rose-400", always: false },
  { key: "special_leave", label: "Special Leave", entitlement: 3, bar: "bg-violet-400", always: false },
];

const EmployeeDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [stats, setStats] = useState({
    pendingLeaves: 0,
    nextPayday: "",
    nextPaydayDate: null,
    leaveBalances: null, // null = not loaded / failed (never show made-up numbers)
  });
  const [recentPayslips, setRecentPayslips] = useState([]);
  const [recentLeaves, setRecentLeaves] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [urgentAnnouncements, setUrgentAnnouncements] = useState([]);
  const [birthdayCelebrants, setBirthdayCelebrants] = useState([]);
  const [showCommentsFor, setShowCommentsFor] = useState(null);
  const [anniversaryCelebrants, setAnniversaryCelebrants] = useState([]);

  const fetchTodayBirthdays = async () => {
    try {
      const response = await getTodayBirthdays();
      setBirthdayCelebrants(response.birthdays || []);
    } catch (error) {
      console.error("Error fetching birthdays:", error);
    }
  };

  const fetchTodayAnniversaries = async () => {
    try {
      const response = await getTodayAnniversaries();
      setAnniversaryCelebrants(response.anniversaries || []);
    } catch (error) {
      console.error("Error fetching anniversaries:", error);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    fetchTodayBirthdays();
    fetchTodayAnniversaries();
    return () => clearInterval(timer);
  }, []);

  // Loads on mount, then refreshes quietly every few minutes / when the tab returns
  const { refreshing, lastUpdated, refresh } = useAutoRefresh(async (opts) => {
    await fetchDashboardData(opts);
    if (opts?.silent) {
      await Promise.all([fetchTodayBirthdays(), fetchTodayAnniversaries()]);
    }
  });

  const fetchDashboardData = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const [
        payslipsData,
        leaveRequestsData,
        leaveBalancesData,
        announcementsData,
      ] = await Promise.all([
        getPayslips({ limit: 3 }),
        getMyLeaveRequests({ limit: 3 }).catch(() => ({ leaveRequests: [] })),
        getLeaveBalances().catch(() => null),
        getLatestAnnouncements(5).catch(() => []),
      ]);

      setRecentPayslips(payslipsData.payslips || []);
      setRecentLeaves(leaveRequestsData.leaveRequests || []);

      const allAnnouncements = announcementsData || [];
      const urgent = allAnnouncements.filter((a) => {
        if (a.expires_at) {
          const expiresIn = new Date(a.expires_at) - new Date();
          const daysUntilExpire = expiresIn / (1000 * 60 * 60 * 24);
          return daysUntilExpire <= 3;
        }
        return false;
      });

      setUrgentAnnouncements(urgent);
      setAnnouncements(allAnnouncements.slice(0, 3));

      const pendingCount = (leaveRequestsData.leaveRequests || []).filter(
        (l) => l.status === "pending" || l.status === "pending_supervisor",
      ).length;

      const today = new Date();
      let nextPayday;
      if (today.getDate() < 15) {
        nextPayday = new Date(today.getFullYear(), today.getMonth(), 15);
      } else {
        nextPayday = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      }

      setStats({
        pendingLeaves: pendingCount,
        nextPaydayDate: nextPayday,
        nextPayday: nextPayday.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
        leaveBalances: leaveBalancesData || null,
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "PHP",
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const formatAnnouncementDate = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getGreeting = () => {
    const hour = currentTime.getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const daysUntilPayday = (() => {
    if (!stats.nextPaydayDate) return null;
    const t = new Date();
    const today = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    return Math.round((stats.nextPaydayDate - today) / 86400000);
  })();

  const MetricTile = ({ label, value, hint, icon: Icon, tone, onClick, warn }) => (
    <button
      type="button"
      onClick={onClick}
      className={`${CARD} ${CARD_HOVER} !p-3 sm:!p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080] focus-visible:ring-offset-2`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] sm:text-xs font-medium uppercase tracking-wide text-gray-500">
          {label}
        </p>
        <Icon className={`h-4 w-4 flex-shrink-0 ${tone}`} />
      </div>
      <p className={`mt-1 text-xl sm:text-2xl font-bold ${warn ? "text-amber-600" : "text-gray-800"}`}>
        {value}
      </p>
      {hint && <p className="mt-0.5 truncate text-[10px] sm:text-xs text-gray-400">{hint}</p>}
    </button>
  );

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Welcome Section */}
      <div className="rounded-xl sm:rounded-[30px] bg-[#800080] p-4 sm:p-6 text-white shadow-[0_20px_60px_-20px_rgba(128,0,128,0.45)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
          <div>
            <h1 className="mb-1 sm:mb-2 text-xl sm:text-2xl font-bold">
              {getGreeting()}, {user?.first_name}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-white/85">
              {currentTime.toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
            <p className="mt-1 text-xs sm:text-sm text-white/80">
              {currentTime.toLocaleTimeString()}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="inline-block sm:block rounded-xl bg-white/10 p-2 sm:p-4 backdrop-blur-sm">
              <p className="text-xs sm:text-sm text-white/75">Employee ID</p>
              <p className="text-base sm:text-xl font-bold">
                {user?.employee_code || "N/A"}
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* Today's holiday, or the next one, with a shortcut to the leave calendar */}
      <HolidayStrip />

      {/* Daily trivia strip (hides itself if it can't load) */}
      <TriviaStrip />

      {/* Today's birthdays & work anniversaries */}
      <CelebrationBanner
        kind="birthday"
        people={birthdayCelebrants}
        onWish={setShowCommentsFor}
      />
      <CelebrationBanner kind="anniversary" people={anniversaryCelebrants} />
      {/* Comments Modal */}
      {showCommentsFor && (
        <BirthdayComments
          birthdayPersonId={showCommentsFor.id}
          birthdayPersonName={`${showCommentsFor.first_name} ${showCommentsFor.last_name}`}
          onClose={() => setShowCommentsFor(null)}
        />
      )}
      {/* Urgent Announcements Banner */}
      {urgentAnnouncements.length > 0 && (
        <div className="rounded-xl sm:rounded-[20px] border border-orange-200 bg-orange-50 p-3 sm:p-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-0">
            <div className="flex items-start">
              <ExclamationTriangleIcon className="mr-2 sm:mr-3 mt-0.5 h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0 text-orange-500" />
              <div className="flex-1">
                <p className="text-xs sm:text-sm font-medium text-orange-800">
                  Urgent Announcements
                </p>
                <div className="mt-1 space-y-1">
                  {urgentAnnouncements.slice(0, 2).map((announcement) => (
                    <p
                      key={announcement.id}
                      className="text-xs sm:text-sm text-orange-700"
                    >
                      • {announcement.title} - Expires soon!
                    </p>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/announcements")}
              className="rounded text-xs sm:text-sm font-medium text-orange-600 hover:text-orange-700 sm:ml-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
            >
              View All
            </button>
          </div>
        </div>
      )}

      {/* Refresh + last updated */}
      <RefreshButton
        onClick={refresh}
        refreshing={refreshing}
        lastUpdated={lastUpdated}
        className="-mb-1"
      />

      {loading ? (
        <>
          <SkeletonTiles count={4} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <SkeletonCard rows={4} />
            <SkeletonCard rows={3} />
            <SkeletonCard rows={3} />
          </div>
        </>
      ) : (
        <>
      {/* Key Metrics: one compact row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <MetricTile
          label="Vacation left"
          value={stats.leaveBalances ? `${Number(stats.leaveBalances.vacation_leave)}d` : "—"}
          hint={stats.leaveBalances ? "days remaining" : "Couldn't load"}
          icon={BriefcaseIcon}
          tone="text-blue-500"
          warn={stats.leaveBalances && Number(stats.leaveBalances.vacation_leave) <= 2}
          onClick={() => navigate("/my-leave-requests")}
        />
        <MetricTile
          label="Sick left"
          value={stats.leaveBalances ? `${Number(stats.leaveBalances.sick_leave)}d` : "—"}
          hint={stats.leaveBalances ? "days remaining" : "Couldn't load"}
          icon={BriefcaseIcon}
          tone="text-green-500"
          warn={stats.leaveBalances && Number(stats.leaveBalances.sick_leave) <= 2}
          onClick={() => navigate("/my-leave-requests")}
        />
        <MetricTile
          label="Pending requests"
          value={stats.pendingLeaves}
          hint="awaiting approval"
          icon={ClockIcon}
          tone="text-yellow-500"
          onClick={() => navigate("/my-leave-requests")}
        />
        <MetricTile
          label="Next payday"
          value={stats.nextPaydayDate ? stats.nextPaydayDate.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}
          hint={
            daysUntilPayday === null
              ? ""
              : daysUntilPayday === 0
                ? "today"
                : `in ${daysUntilPayday} ${daysUntilPayday === 1 ? "day" : "days"}`
          }
          icon={BanknotesIcon}
          tone="text-[#800080]"
          onClick={() => navigate("/my-payslips")}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Column */}
        <div className="lg:col-span-1 space-y-6">
          <div className={CARD}>
            <h2 className="mb-3 sm:mb-4 text-base sm:text-lg font-semibold text-gray-800">
              Quick Actions
            </h2>
            <div className="space-y-2 sm:space-y-3">
              <button
                type="button"
                onClick={() => navigate("/my-leave-requests")}
                className="flex w-full items-center justify-between rounded-lg sm:rounded-xl bg-[#f5e6f7] p-2.5 sm:p-3 transition-colors hover:bg-[#edd8ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
              >
                <div className="flex items-center">
                  <CalendarIcon className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 text-[#800080]" />
                  <span className="text-xs sm:text-sm text-gray-700">
                    Request Leave
                  </span>
                </div>
                <ArrowRightIcon className="h-3 w-3 sm:h-4 sm:w-4 text-[#800080]" />
              </button>

              <button
                type="button"
                onClick={() => navigate("/my-payslips")}
                className="flex w-full items-center justify-between rounded-lg sm:rounded-xl bg-[#f5e6f7] p-2.5 sm:p-3 transition-colors hover:bg-[#edd8ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
              >
                <div className="flex items-center">
                  <DocumentTextIcon className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 text-[#800080]" />
                  <span className="text-xs sm:text-sm text-gray-700">
                    View Payslip
                  </span>
                </div>
                <ArrowRightIcon className="h-3 w-3 sm:h-4 sm:w-4 text-[#800080]" />
              </button>

              <button
                type="button"
                onClick={() => navigate("/my-profile")}
                className="flex w-full items-center justify-between rounded-lg sm:rounded-xl bg-[#f5e6f7] p-2.5 sm:p-3 transition-colors hover:bg-[#edd8ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
              >
                <div className="flex items-center">
                  <UserCircleIcon className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 text-[#800080]" />
                  <span className="text-xs sm:text-sm text-gray-700">
                    My Profile
                  </span>
                </div>
                <ArrowRightIcon className="h-3 w-3 sm:h-4 sm:w-4 text-[#800080]" />
              </button>

              <button
                type="button"
                onClick={() => navigate("/announcements")}
                className="flex w-full items-center justify-between rounded-lg sm:rounded-xl bg-[#f5e6f7] p-2.5 sm:p-3 transition-colors hover:bg-[#edd8ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
              >
                <div className="flex items-center">
                  <MegaphoneIcon className="mr-2 sm:mr-3 h-4 w-4 sm:h-5 sm:w-5 text-[#800080]" />
                  <span className="text-xs sm:text-sm text-gray-700">
                    View Announcements
                  </span>
                </div>
                <ArrowRightIcon className="h-3 w-3 sm:h-4 sm:w-4 text-[#800080]" />
              </button>
            </div>
          </div>

          {/* Leave Balance Details */}
          <div className={CARD}>
            <div className="mb-3 sm:mb-4 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-semibold text-gray-800">
                Leave Balance
              </h2>
              <span className="text-xs text-gray-400">
                {new Date().getFullYear()}
              </span>
            </div>
            {stats.leaveBalances ? (
              <div className="space-y-3 sm:space-y-4">
                {LEAVE_BALANCE_ROWS.filter(
                  (row) =>
                    row.always || Number(stats.leaveBalances[row.key]) > 0,
                ).map((row) => {
                  const remaining = Number(stats.leaveBalances[row.key]) || 0;
                  // Entitlement can be adjusted by HR, so never let a bar overflow
                  const total = Math.max(row.entitlement, remaining);
                  const low = remaining <= 2;
                  return (
                    <div key={row.key}>
                      <div className="mb-1 flex justify-between text-xs sm:text-sm">
                        <span className="text-gray-600">{row.label}</span>
                        <span className="font-medium">
                          {remaining} {remaining === 1 ? "day" : "days"}
                          {low && (
                            <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                              Low
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 sm:h-2 w-full rounded-full bg-gray-200">
                        <div
                          className={`h-1.5 sm:h-2 rounded-full ${low ? "bg-amber-500" : row.bar}`}
                          style={{ width: `${Math.min(100, (remaining / total) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="py-2 text-sm text-gray-500">
                We couldn't load your leave balance. Please refresh the page.
              </p>
            )}
            <button
              type="button"
              onClick={() =>
                navigate("/my-leave-requests", { state: { openNew: true } })
              }
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#800080] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#660066] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080] focus-visible:ring-offset-2"
            >
              <CalendarIcon className="h-4 w-4" />
              Request leave
            </button>
          </div>
        </div>

        {/* Middle Column */}
        <div className="lg:col-span-1 space-y-6">
          <div className={CARD}>
            <div className="mb-3 sm:mb-4 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-semibold text-gray-800">
                Recent Payslips
              </h2>
              <button
                type="button"
                onClick={() => navigate("/my-payslips")}
                className="rounded text-xs sm:text-sm text-[#800080] hover:text-[#660066] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
              >
                View All →
              </button>
            </div>
            {recentPayslips.length === 0 ? (
              <EmptyState
                icon={InboxIcon}
                title="No payslips yet"
                hint="Your payslips will show up here once HR uploads them."
              />
            ) : (
              <div className="space-y-2 sm:space-y-3">
                {recentPayslips.map((payslip) => (
                  <button
                    type="button"
                    key={payslip.id}
                    className="block w-full cursor-pointer rounded-lg sm:rounded-xl p-2 sm:p-3 text-left transition hover:bg-[#faf5fb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
                    onClick={() => navigate("/my-payslips")}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs sm:text-sm font-medium text-gray-800">
                          {formatDate(payslip.pay_period_start)} -{" "}
                          {formatDate(payslip.pay_period_end)}
                        </p>
                        <p className="text-xs text-gray-500">
                          Net: {formatCurrency(payslip.net_salary)}
                        </p>
                      </div>
                      <DocumentTextIcon className="h-4 w-4 sm:h-5 sm:w-5 text-[#800080]" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className={CARD}>
            <div className="mb-3 sm:mb-4 flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-semibold text-gray-800">
                Recent Leave Requests
              </h2>
              <button
                type="button"
                onClick={() => navigate("/my-leave-requests")}
                className="rounded text-xs sm:text-sm text-[#800080] hover:text-[#660066] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
              >
                View All →
              </button>
            </div>
            {recentLeaves.length === 0 ? (
              <EmptyState
                icon={CalendarIcon}
                title="No leave requests yet"
                hint="Planning a day off? You can file one in a minute."
                actionLabel="Request leave"
                onAction={() =>
                  navigate("/my-leave-requests", { state: { openNew: true } })
                }
              />
            ) : (
              <div className="space-y-2 sm:space-y-3">
                {recentLeaves.map((leave) => (
                  <div
                    key={leave.id}
                    className="rounded-lg sm:rounded-xl p-2 sm:p-3 transition hover:bg-[#faf5fb]"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                      <div>
                        <p className="text-xs sm:text-sm font-medium text-gray-800">
                          {leave.leave_type}
                        </p>
                        <p className="text-xs text-gray-500">
                          {formatDate(leave.start_date)} -{" "}
                          {formatDate(leave.end_date)}
                        </p>
                      </div>
                      <span
                        className={`self-start sm:self-center rounded-full px-2 py-0.5 sm:py-1 text-[10px] sm:text-xs font-medium ${
                          leave.status === "approved"
                            ? "bg-green-100 text-green-800"
                            : leave.status === "rejected"
                              ? "bg-red-100 text-red-800"
                              : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {leave.status === "pending_supervisor"
                          ? "WAITING FOR SUPERVISOR"
                          : leave.status === "pending" && leave.supervisor_decision === "approved"
                            ? "WAITING FOR ADMIN"
                            : leave.status.toUpperCase()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column. On phones (single column) announcements come first, on desktop they stay in the right-hand column */}
        <div className="order-first lg:order-none lg:col-span-1">
          <div className={`h-full ${CARD_TINT}`}>
            <div className="mb-3 sm:mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2 className="flex items-center text-base sm:text-lg font-semibold text-gray-800">
                <MegaphoneIcon className="mr-2 h-4 w-4 sm:h-5 sm:w-5 text-[#800080]" />
                Latest Announcements
              </h2>
              <button
                type="button"
                onClick={() => navigate("/announcements")}
                className="flex items-center rounded text-xs sm:text-sm text-[#800080] hover:text-[#660066] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
              >
                View All{" "}
                <ArrowRightIcon className="ml-1 h-3 w-3 sm:h-4 sm:w-4" />
              </button>
            </div>
            {announcements.length === 0 ? (
              <EmptyState
                icon={MegaphoneIcon}
                title="No new announcements"
                hint="Company news will appear here."
              />
            ) : (
              <div className="max-h-[400px] sm:max-h-[500px] space-y-3 sm:space-y-4 overflow-y-auto pr-1 sm:pr-2">
                {announcements.map((announcement) => (
                  <button
                    type="button"
                    key={announcement.id}
                    className="block w-full cursor-pointer rounded-lg sm:rounded-xl border-l-4 border-[#800080] bg-white p-3 sm:p-4 text-left transition hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800080]"
                    onClick={() => navigate("/announcements")}
                  >
                    <p className="text-xs sm:text-sm font-semibold text-gray-800">
                      {announcement.title}
                    </p>
                    <div
                      className="rich-content mt-1 text-xs text-gray-500 line-clamp-2"
                      dangerouslySetInnerHTML={{
                        __html: previewHtml(announcement.content, 80),
                      }}
                    />
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] sm:text-xs text-gray-400">
                        {formatAnnouncementDate(announcement.created_at)}
                      </p>
                      {announcement.expires_at &&
                        new Date(announcement.expires_at) <
                          new Date(
                            new Date().setDate(new Date().getDate() + 3),
                          ) && (
                          <span className="text-[10px] sm:text-xs text-orange-500">
                            Expiring soon
                          </span>
                        )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

        </>
      )}
    </div>
  );
};

export default EmployeeDashboard;
