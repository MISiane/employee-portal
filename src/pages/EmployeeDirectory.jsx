import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  ArrowPathIcon,
  BuildingOfficeIcon,
  CakeIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HandThumbUpIcon,
  MagnifyingGlassIcon,
  SparklesIcon,
  UserGroupIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import api from "../api/config";
import Modal from "../components/Common/Modal";

const parseDate = (value) => {
  if (!value) return null;
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const fullName = (person) =>
  `${person?.first_name || ""} ${person?.last_name || ""}`.trim() || "Team member";

const initials = (person) =>
  `${person?.first_name?.charAt(0) || ""}${person?.last_name?.charAt(0) || ""}`.toUpperCase() || "?";

const formatBirthday = (value) => {
  const date = parseDate(value);
  return date
    ? date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : "Not set";
};

const getUpcomingBirthdays = (employeesList) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentYear = today.getFullYear();

  return employeesList
    .map((emp) => {
      const birthDate = parseDate(emp.date_of_birth);
      if (!birthDate) return null;

      let nextBirthday = new Date(currentYear, birthDate.getMonth(), birthDate.getDate());
      if (nextBirthday < today) {
        nextBirthday = new Date(currentYear + 1, birthDate.getMonth(), birthDate.getDate());
      }
      const daysUntil = Math.round((nextBirthday - today) / 86400000);
      return { ...emp, nextBirthday, daysUntil };
    })
    .filter((emp) => emp && emp.daysUntil <= 30)
    .sort((a, b) => a.daysUntil - b.daysUntil);
};

const getUpcomingAnniversaries = (employeesList) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentYear = today.getFullYear();

  return employeesList
    .map((emp) => {
      const hireDate = parseDate(emp.hire_date);
      if (!hireDate) return null;

      let nextAnniversary = new Date(currentYear, hireDate.getMonth(), hireDate.getDate());
      if (nextAnniversary < today) {
        nextAnniversary = new Date(currentYear + 1, hireDate.getMonth(), hireDate.getDate());
      }
      const daysUntil = Math.round((nextAnniversary - today) / 86400000);
      const yearsAtAnniversary = nextAnniversary.getFullYear() - hireDate.getFullYear();
      return { ...emp, nextAnniversary, daysUntil, yearsAtAnniversary };
    })
    .filter((emp) => emp && emp.daysUntil <= 30 && emp.yearsAtAnniversary >= 1)
    .sort((a, b) => a.daysUntil - b.daysUntil);
};

const getTenureRank = (years, months) => {
  const totalMonths = (years || 0) * 12 + (months || 0);

  if (totalMonths >= 120) {
    return {
      title: "Cornerstone",
      emoji: "💎",
      bgColor: "bg-gradient-to-r from-yellow-100 to-amber-100",
      textColor: "text-amber-700",
    };
  }
  if (totalMonths >= 60) {
    return {
      title: "Pillar",
      emoji: "🏛️",
      bgColor: "bg-gradient-to-r from-purple-100 to-indigo-100",
      textColor: "text-indigo-700",
    };
  }
  if (totalMonths >= 36) {
    return {
      title: "Veteran",
      emoji: "🚀",
      bgColor: "bg-gradient-to-r from-purple-100 to-purple-50",
      textColor: "text-brand-700",
    };
  }
  if (totalMonths >= 12) {
    return {
      title: "Expert",
      emoji: "⭐",
      bgColor: "bg-gradient-to-r from-green-100 to-emerald-100",
      textColor: "text-emerald-700",
    };
  }
  if (totalMonths >= 6) {
    return {
      title: "Rising Star",
      emoji: "📈",
      bgColor: "bg-gradient-to-r from-teal-100 to-green-100",
      textColor: "text-teal-700",
    };
  }
  if (totalMonths >= 3) {
    return {
      title: "Rookie",
      emoji: "⚡",
      bgColor: "bg-gradient-to-r from-orange-100 to-yellow-100",
      textColor: "text-orange-700",
    };
  }
  return {
    title: "Newbie",
    emoji: "🌱",
    bgColor: "bg-gradient-to-r from-gray-100 to-gray-100",
    textColor: "text-gray-600",
  };
};

const Avatar = ({ person, className = "h-10 w-10", textClassName = "text-sm" }) => (
  <div className={`relative shrink-0 overflow-hidden rounded-full bg-brand-100 ${className}`}>
    <span
      className={`absolute inset-0 flex items-center justify-center font-semibold text-brand-700 ${textClassName}`}
    >
      {initials(person)}
    </span>
    {person?.avatar_url && (
      <img
        src={person.avatar_url}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    )}
  </div>
);

const TenureBadge = ({ employee }) => {
  if (!employee?.hire_date || !employee.tenure || employee.tenure === "Not specified") {
    return null;
  }
  const rank = getTenureRank(employee.years_at_company, employee.months_at_company);
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${rank.bgColor} ${rank.textColor}`}
    >
      <span aria-hidden="true">{rank.emoji}</span>
      {rank.title}
    </span>
  );
};

const PropsButton = ({ employeeId, employeeName, count = 0, onPropsSuccess }) => {
  const { user } = useAuth();
  const [hasGivenProps, setHasGivenProps] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const checkProps = async () => {
      try {
        const response = await api.get(`/employees/${employeeId}/has-high-fived`);
        if (!cancelled) setHasGivenProps(Boolean(response.data.hasHighFived));
      } catch (err) {
        console.error("Error checking props:", err);
      }
    };
    if (user && employeeId) checkProps();
    return () => {
      cancelled = true;
    };
  }, [employeeId, user]);

  const handleGiveProps = async () => {
    if (hasGivenProps || loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await api.post(`/employees/${employeeId}/high-five`);
      setHasGivenProps(true);
      onPropsSuccess?.(response.data.high_five_count);
    } catch (err) {
      setError(err.response?.data?.error || "Could not send props. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={handleGiveProps}
        disabled={hasGivenProps || loading}
        title={hasGivenProps ? "Props already sent" : `Send props to ${employeeName}`}
        aria-label={
          hasGivenProps
            ? `Props already sent to ${employeeName}`
            : `Send props to ${employeeName}. ${count} props so far.`
        }
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 ${
          hasGivenProps
            ? "cursor-default bg-green-50 text-green-700"
            : "bg-brand-50 text-brand-700 hover:bg-brand-100 active:scale-95 disabled:opacity-60"
        }`}
      >
        {loading ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
        ) : (
          <HandThumbUpIcon className="h-4 w-4" />
        )}
        {count}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
};

const LeaderboardModal = ({ isOpen, onClose }) => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await api.get("/employees/leaderboard/high-fives");
      setLeaderboard(response.data || []);
    } catch (err) {
      console.error("Error fetching leaderboard:", err);
      setError("Could not load the props leaderboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) fetchLeaderboard();
  }, [isOpen, fetchLeaderboard]);

  const ranked = [...leaderboard]
    .sort((a, b) => {
      const countDiff = (b.high_five_count || 0) - (a.high_five_count || 0);
      if (countDiff !== 0) return countDiff;
      const aDate = parseDate(a.hire_date);
      const bDate = parseDate(b.hire_date);
      return (aDate?.getTime() ?? Infinity) - (bDate?.getTime() ?? Infinity);
    })
    .map((person, index) => ({ ...person, rank: index + 1 }));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Props Leaderboard" size="md">
      <div className="p-6">
        <p className="text-sm text-gray-500">
          The most high-fived colleagues in the company.
        </p>

        {loading ? (
          <div className="flex justify-center py-10">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" />
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <p className="text-sm text-gray-500">{error}</p>
            <button
              type="button"
              onClick={fetchLeaderboard}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              <ArrowPathIcon className="h-4 w-4" />
              Try again
            </button>
          </div>
        ) : ranked.length === 0 ? (
          <div className="py-10 text-center">
            <HandThumbUpIcon className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-900">No props given yet</p>
            <p className="mt-1 text-sm text-gray-500">
              Be the first to give props to a colleague.
            </p>
          </div>
        ) : (
          <>
            <ol className="mt-4 space-y-2">
              {ranked.map((person) => (
                <li
                  key={person.id}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50 p-3"
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      person.rank === 1
                        ? "bg-amber-100 text-amber-800"
                        : person.rank === 2
                          ? "bg-gray-200 text-gray-700"
                          : person.rank === 3
                            ? "bg-orange-100 text-orange-800"
                            : "text-gray-400"
                    }`}
                  >
                    {person.rank}
                  </span>
                  <Avatar person={person} className="h-10 w-10" textClassName="text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {fullName(person)}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {[person.position, person.department].filter(Boolean).join(" · ") ||
                        "Team member"}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-sm font-semibold text-brand-700 ring-1 ring-brand-100">
                    <HandThumbUpIcon className="h-3.5 w-3.5" />
                    {person.high_five_count}
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-center text-xs text-gray-400">
              You can give each colleague props once. Ties are broken by tenure.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
};

const EmployeeDirectory = () => {
  const { user } = useAuth();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [departments, setDepartments] = useState([]);
  const [sortBy, setSortBy] = useState("name");
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [filterUpcomingBirthdays, setFilterUpcomingBirthdays] = useState(false);
  const [filterUpcomingAnniversaries, setFilterUpcomingAnniversaries] = useState(false);
  const [upcomingBirthdays, setUpcomingBirthdays] = useState([]);
  const [upcomingAnniversaries, setUpcomingAnniversaries] = useState([]);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const secretClicks = useRef(0);
  const secretTimer = useRef(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await api.get("/employees/directory");
      const list = response.data || [];
      setEmployees(list);
      setUpcomingBirthdays(getUpcomingBirthdays(list));
      setUpcomingAnniversaries(getUpcomingAnniversaries(list));
    } catch (error) {
      console.error("Error fetching employees:", error);
      setLoadError("Could not load the team directory. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchDepartments = useCallback(async () => {
    try {
      const response = await api.get("/employees/departments");
      const depts = response.data || [];
      if (depts.length > 0 && typeof depts[0] === "object") {
        setDepartments(depts.map((d) => d.name).filter(Boolean));
      } else {
        setDepartments(depts);
      }
    } catch (error) {
      console.error("Error fetching departments:", error);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
    fetchDepartments();
  }, [fetchEmployees, fetchDepartments]);

  useEffect(() => () => clearTimeout(secretTimer.current), []);

  const birthdayById = new Map(upcomingBirthdays.map((item) => [item.id, item]));
  const anniversaryById = new Map(upcomingAnniversaries.map((item) => [item.id, item]));

  const getSortedEmployees = () => {
    const term = searchTerm.trim().toLowerCase();
    const filtered = employees.filter((emp) => {
      const matchesSearch =
        !term ||
        `${emp.first_name || ""} ${emp.last_name || ""}`.toLowerCase().includes(term) ||
        emp.employee_code?.toLowerCase().includes(term) ||
        emp.position?.toLowerCase().includes(term);
      const matchesDept =
        departmentFilter === "" || emp.department === departmentFilter;
      const matchesBirthday =
        !filterUpcomingBirthdays || birthdayById.has(emp.id);
      const matchesAnniversary =
        !filterUpcomingAnniversaries || anniversaryById.has(emp.id);
      return matchesSearch && matchesDept && matchesBirthday && matchesAnniversary;
    });

    switch (sortBy) {
      case "department":
        return [...filtered].sort((a, b) =>
          (a.department || "").localeCompare(b.department || ""),
        );
      case "years":
        return [...filtered].sort((a, b) => {
          const aMonths = (a.years_at_company || 0) * 12 + (a.months_at_company || 0);
          const bMonths = (b.years_at_company || 0) * 12 + (b.months_at_company || 0);
          return bMonths - aMonths;
        });
      case "name":
      default:
        return [...filtered].sort((a, b) => fullName(a).localeCompare(fullName(b)));
    }
  };

  const filteredEmployees = getSortedEmployees();
  const selectedIndex = selectedEmployee
    ? filteredEmployees.findIndex((e) => e.id === selectedEmployee.id)
    : -1;
  const canBrowse = selectedIndex !== -1 && filteredEmployees.length > 1;

  const browseCard = useCallback(
    (delta) => {
      if (!canBrowse) return;
      const count = filteredEmployees.length;
      setPhotoOpen(false);
      setSelectedEmployee(filteredEmployees[(selectedIndex + delta + count) % count]);
    },
    [canBrowse, filteredEmployees, selectedIndex],
  );

  useEffect(() => {
    if (!selectedEmployee) return undefined;
    const onKey = (e) => {
      if (photoOpen) return;
      if (e.key === "ArrowLeft") browseCard(-1);
      else if (e.key === "ArrowRight") browseCard(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedEmployee, photoOpen, browseCard]);

  const openEmployee = (person) => {
    setSelectedEmployee(employees.find((emp) => emp.id === person.id) || person);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setDepartmentFilter("");
    setFilterUpcomingBirthdays(false);
    setFilterUpcomingAnniversaries(false);
  };

  const showBirthdayMatches = () => {
    setFilterUpcomingBirthdays(true);
    setFilterUpcomingAnniversaries(false);
  };

  const showAnniversaryMatches = () => {
    setFilterUpcomingAnniversaries(true);
    setFilterUpcomingBirthdays(false);
  };

  const handleSecretClick = () => {
    secretClicks.current += 1;
    clearTimeout(secretTimer.current);
    if (secretClicks.current >= 5) {
      secretClicks.current = 0;
      setShowLeaderboard(true);
      return;
    }
    secretTimer.current = setTimeout(() => {
      secretClicks.current = 0;
    }, 1500);
  };

  const hasCelebrations = upcomingBirthdays.length > 0 || upcomingAnniversaries.length > 0;
  const hasActiveFilters = Boolean(
    searchTerm || departmentFilter || filterUpcomingBirthdays || filterUpcomingAnniversaries,
  );
  const selectedBirthday = selectedEmployee ? birthdayById.get(selectedEmployee.id) : null;
  const selectedAnniversary = selectedEmployee
    ? anniversaryById.get(selectedEmployee.id)
    : null;

  const celebrationChip = (person, meta, metaClass) => (
    <button
      key={`${person.id}-${meta}`}
      type="button"
      onClick={() => openEmployee(person)}
      className="flex min-w-0 items-center gap-2 rounded-full border border-gray-200 bg-white py-1 pl-1 pr-3 text-left transition hover:border-brand-200 hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
    >
      <Avatar person={person} className="h-7 w-7" textClassName="text-[10px]" />
      <span className="max-w-[9rem] truncate text-xs font-medium text-gray-800">
        {fullName(person)}
      </span>
      <span className={`shrink-0 text-xs ${metaClass}`}>{meta}</span>
    </button>
  );

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSecretClick}
            tabIndex={-1}
            aria-hidden="true"
            className="rounded-lg p-1.5 text-brand-600"
          >
            <UserGroupIcon className="h-6 w-6" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Meet the Team</h1>
            <p className="mt-0.5 text-sm text-gray-500">Get to know your colleagues.</p>
          </div>
        </div>
        {!loading && !loadError && (
          <p className="text-sm text-gray-500">
            {employees.length} {employees.length === 1 ? "person" : "people"}
            {departments.length > 0 &&
              ` · ${departments.length} ${departments.length === 1 ? "department" : "departments"}`}
          </p>
        )}
      </div>

      {/* Compact celebrations */}
      {hasCelebrations && (
        <section className="rounded-2xl border border-gray-200 bg-white p-4">
          <div className="flex items-center gap-2">
            <SparklesIcon className="h-4 w-4 text-brand-600" />
            <h2 className="text-sm font-semibold text-gray-900">Celebrations</h2>
            <span className="text-xs text-gray-400">Next 30 days</span>
          </div>

          <div className="mt-3 space-y-3">
            {upcomingBirthdays.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <CakeIcon className="h-4 w-4 text-pink-500" />
                  Birthdays
                </span>
                {upcomingBirthdays.slice(0, 3).map((person) =>
                  celebrationChip(
                    person,
                    person.daysUntil === 0
                      ? "Today"
                      : `In ${person.daysUntil} day${person.daysUntil === 1 ? "" : "s"}`,
                    person.daysUntil === 0 ? "font-medium text-pink-600" : "text-gray-500",
                  ),
                )}
                {!filterUpcomingBirthdays && upcomingBirthdays.length > 3 && (
                  <button
                    type="button"
                    onClick={showBirthdayMatches}
                    className="rounded-full px-2 py-1 text-xs font-medium text-pink-600 hover:bg-pink-50 hover:text-pink-700"
                  >
                    +{upcomingBirthdays.length - 3} more
                  </button>
                )}
              </div>
            )}

            {upcomingAnniversaries.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  <SparklesIcon className="h-4 w-4 text-brand-600" />
                  Anniversaries
                </span>
                {upcomingAnniversaries.slice(0, 3).map((person) =>
                  celebrationChip(
                    person,
                    `${person.yearsAtAnniversary} year${person.yearsAtAnniversary === 1 ? "" : "s"} · ${
                      person.daysUntil === 0
                        ? "Today"
                        : `In ${person.daysUntil} day${person.daysUntil === 1 ? "" : "s"}`
                    }`,
                    person.daysUntil === 0 ? "font-medium text-brand-700" : "text-gray-500",
                  ),
                )}
                {!filterUpcomingAnniversaries && upcomingAnniversaries.length > 3 && (
                  <button
                    type="button"
                    onClick={showAnniversaryMatches}
                    className="rounded-full px-2 py-1 text-xs font-medium text-brand-700 hover:bg-brand-50"
                  >
                    +{upcomingAnniversaries.length - 3} more
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Filters & sorting */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, role or employee ID..."
            aria-label="Search employees"
            className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-10 pr-9 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <XMarkIcon className="h-4 w-4" />
            </button>
          )}
        </div>
        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          aria-label="Filter by department"
          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 sm:w-auto"
        >
          <option value="">All Departments</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort employees"
          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 sm:w-auto"
        >
          <option value="name">Sort by Name</option>
          <option value="department">Sort by Department</option>
          <option value="years">Sort by Experience</option>
        </select>
      </div>

      {/* Active filters */}
      {(filterUpcomingBirthdays || filterUpcomingAnniversaries) && (
        <div className="flex flex-wrap items-center gap-2">
          {filterUpcomingBirthdays && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-pink-50 px-3 py-1 text-xs font-medium text-pink-700">
              Upcoming birthdays
              <button
                type="button"
                onClick={() => setFilterUpcomingBirthdays(false)}
                aria-label="Clear upcoming birthdays filter"
                className="rounded-full p-0.5 hover:bg-pink-100"
              >
                <XMarkIcon className="h-3.5 w-3.5" />
              </button>
            </span>
          )}
          {filterUpcomingAnniversaries && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
              Upcoming work anniversaries
              <button
                type="button"
                onClick={() => setFilterUpcomingAnniversaries(false)}
                aria-label="Clear upcoming anniversaries filter"
                className="rounded-full p-0.5 hover:bg-brand-100"
              >
                <XMarkIcon className="h-3.5 w-3.5" />
              </button>
            </span>
          )}
        </div>
      )}

      {loadError && employees.length > 0 && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={fetchEmployees}
            className="font-medium text-red-700 underline hover:text-red-900"
          >
            Retry
          </button>
        </div>
      )}

      {/* Employee grid */}
      {loading && employees.length === 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-2xl border border-gray-200 bg-white p-4"
            >
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 rounded-full bg-gray-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-gray-100" />
                  <div className="h-3 w-1/2 rounded bg-gray-100" />
                  <div className="h-3 w-2/3 rounded bg-gray-100" />
                </div>
              </div>
              <div className="mt-4 h-5 w-24 rounded-full bg-gray-100" />
            </div>
          ))}
        </div>
      ) : loadError && employees.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <p className="text-sm text-gray-600">{loadError}</p>
          <button
            type="button"
            onClick={fetchEmployees}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
          >
            <ArrowPathIcon className="h-4 w-4" />
            Try again
          </button>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <UserGroupIcon className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-3 text-sm font-medium text-gray-900">No employees found</p>
          <p className="mt-1 text-sm text-gray-500">
            {hasActiveFilters
              ? "Try a different search or clear the filters."
              : "There are no employees in the directory yet."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 rounded-xl border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredEmployees.map((emp) => {
            const birthday = birthdayById.get(emp.id);
            const anniversary = anniversaryById.get(emp.id);
            return (
              <button
                key={emp.id}
                type="button"
                onClick={() => openEmployee(emp)}
                className="group flex h-full w-full flex-col rounded-2xl border border-gray-200 bg-white p-4 text-left transition hover:border-brand-200 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
              >
                <div className="flex items-start gap-3">
                  <Avatar
                    person={emp}
                    className="h-14 w-14 ring-2 ring-brand-100"
                    textClassName="text-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-sm font-semibold text-gray-900 transition group-hover:text-brand-700">
                      {fullName(emp)}
                    </h3>
                    <p className="mt-0.5 truncate text-sm text-gray-500">
                      {emp.position || "Team Member"}
                    </p>
                    {emp.department && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                        <BuildingOfficeIcon className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                        <span className="truncate">{emp.department}</span>
                      </p>
                    )}
                  </div>
                </div>

                {(emp.hire_date || birthday || anniversary) && (
                  <div className="mt-4 space-y-2 border-t border-gray-100 pt-3">
                    {emp.hire_date && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <TenureBadge employee={emp} />
                        <span className="text-xs text-gray-500">{emp.tenure}</span>
                      </div>
                    )}
                    {birthday && (
                      <p className="flex items-center gap-1 text-xs text-pink-600">
                        <CakeIcon className="h-3.5 w-3.5 shrink-0" />
                        Birthday {birthday.daysUntil === 0 ? "today" : `in ${birthday.daysUntil} day${birthday.daysUntil === 1 ? "" : "s"}`}
                      </p>
                    )}
                    {anniversary && (
                      <p className="flex items-center gap-1 text-xs text-brand-700">
                        <SparklesIcon className="h-3.5 w-3.5 shrink-0" />
                        {anniversary.yearsAtAnniversary} year
                        {anniversary.yearsAtAnniversary === 1 ? "" : "s"} work anniversary{" "}
                        {anniversary.daysUntil === 0
                          ? "today"
                          : `in ${anniversary.daysUntil} day${anniversary.daysUntil === 1 ? "" : "s"}`}
                      </p>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Employee detail modal */}
      <Modal
        isOpen={Boolean(selectedEmployee)}
        onClose={() => setSelectedEmployee(null)}
        title={selectedEmployee ? fullName(selectedEmployee) : "Employee"}
        size="md"
        closeOnEsc={!photoOpen}
        closeOnBackdrop={!photoOpen}
        footer={
          canBrowse ? (
            <div className="flex w-full items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => browseCard(-1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                <ChevronLeftIcon className="h-4 w-4" />
                Previous
              </button>
              <button
                type="button"
                onClick={() => browseCard(1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                Next
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          ) : undefined
        }
      >
        {selectedEmployee && (
          <div className="space-y-5 p-6">
            <div className="flex flex-col items-center text-center">
              {selectedEmployee.avatar_url ? (
                <button
                  type="button"
                  onClick={() => setPhotoOpen(true)}
                  title="View photo"
                  aria-label={`View ${fullName(selectedEmployee)}'s photo`}
                  className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
                >
                  <Avatar
                    person={selectedEmployee}
                    className="h-28 w-28"
                    textClassName="text-3xl"
                  />
                </button>
              ) : (
                <Avatar
                  person={selectedEmployee}
                  className="h-28 w-28"
                  textClassName="text-3xl"
                />
              )}

              <p className="mt-3 text-sm text-gray-600">
                {[selectedEmployee.position, selectedEmployee.department]
                  .filter(Boolean)
                  .join(" · ") || "Team member"}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {selectedEmployee.id === user?.id ? (
                  <span
                    aria-label={`${selectedEmployee.high_five_count || 0} props`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-700"
                  >
                    <HandThumbUpIcon className="h-4 w-4" />
                    {selectedEmployee.high_five_count || 0}
                  </span>
                ) : (
                  <PropsButton
                    key={selectedEmployee.id}
                    employeeId={selectedEmployee.id}
                    employeeName={selectedEmployee.first_name}
                    count={selectedEmployee.high_five_count || 0}
                    onPropsSuccess={(newCount) => {
                      setSelectedEmployee((prev) =>
                        prev ? { ...prev, high_five_count: newCount } : prev,
                      );
                      setEmployees((prev) =>
                        prev.map((emp) =>
                          emp.id === selectedEmployee.id
                            ? { ...emp, high_five_count: newCount }
                            : emp,
                        ),
                      );
                    }}
                  />
                )}
              </div>
            </div>

            {selectedEmployee.about_me && (
              <div className="rounded-xl bg-gray-50 p-4">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                  About me
                </p>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                  {selectedEmployee.about_me}
                </p>
              </div>
            )}

            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm text-gray-500">Time with the company</span>
                <div className="flex flex-col items-end gap-1">
                  <span className="text-sm font-medium text-gray-900">
                    {selectedEmployee.tenure || "Less than 1 month"}
                  </span>
                  <TenureBadge employee={selectedEmployee} />
                </div>
              </div>
              {selectedEmployee.date_of_birth && (
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-sm text-gray-500">Birthday</span>
                  <span className="text-sm font-medium text-gray-900">
                    {formatBirthday(selectedEmployee.date_of_birth)}
                  </span>
                </div>
              )}
            </div>

            {selectedBirthday && (
              <p className="flex items-center gap-2 rounded-xl bg-pink-50 px-3 py-2 text-sm text-pink-700">
                <CakeIcon className="h-4 w-4 shrink-0" />
                {selectedBirthday.daysUntil === 0
                  ? "Birthday today"
                  : `Birthday in ${selectedBirthday.daysUntil} day${selectedBirthday.daysUntil === 1 ? "" : "s"}`}
              </p>
            )}
            {selectedAnniversary && (
              <p className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-700">
                <SparklesIcon className="h-4 w-4 shrink-0" />
                {selectedAnniversary.yearsAtAnniversary} year
                {selectedAnniversary.yearsAtAnniversary === 1 ? "" : "s"} work anniversary{" "}
                {selectedAnniversary.daysUntil === 0
                  ? "today"
                  : `in ${selectedAnniversary.daysUntil} day${selectedAnniversary.daysUntil === 1 ? "" : "s"}`}
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Full-size photo */}
      <Modal
        isOpen={Boolean(selectedEmployee && photoOpen && selectedEmployee.avatar_url)}
        onClose={() => setPhotoOpen(false)}
        title={selectedEmployee ? `${fullName(selectedEmployee)} photo` : "Photo"}
        size="2xl"
      >
        {selectedEmployee?.avatar_url && (
          <div className="flex items-center justify-center bg-gray-50 p-4">
            <img
              src={selectedEmployee.avatar_url}
              alt={fullName(selectedEmployee)}
              className="max-h-[70vh] w-full rounded-lg object-contain"
            />
          </div>
        )}
      </Modal>

      {/* Props leaderboard is an easter egg: click the header icon 5 times. */}
      <LeaderboardModal isOpen={showLeaderboard} onClose={() => setShowLeaderboard(false)} />
    </div>
  );
};

export default EmployeeDirectory;
