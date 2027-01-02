import { useEffect, useRef, useState } from "react";
import {
  XMarkIcon,
  SparklesIcon,
  StarIcon,
  HandThumbUpIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import EmployeeAvatar from "../Common/EmployeeAvatar";
import TenureBadge from "./TenureBadge";

const fullName = (person) =>
  `${person?.first_name || ""} ${person?.last_name || ""}`.trim() || "Team member";

const firstName = (person) =>
  (person?.first_name || "").trim() || (fullName(person).split(" ")[0]) || "This colleague";

// Timezone-safe date parsing (ISO string expected, same as the page).
const parseDate = (value) => {
  if (!value) return null;
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  const d = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

// Birthday fact (only within 3 months): "is having a birthday in N days" / "is having a birthday today" / null.
const birthdayFact = (employee) => {
  const birth = parseDate(employee?.date_of_birth);
  if (!birth) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let next = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
  if (next < today) next = new Date(today.getFullYear() + 1, birth.getMonth(), birth.getDate());
  const days = Math.round((next - today) / 86400000);
  if (days > 90) return null; // only surface birthdays within 3 months
  if (days === 0) return "is having a birthday today";
  return `is having a birthday in ${days} day${days === 1 ? "" : "s"}`;
};

// Tenure fact: "was hired this month" / "is in their {ordinal} month" / "is a {years}-year member" / "has been with Le Monet Hotel since {year}" / null.
const ordinalWord = (n) => {
  const words = {
    1: "first", 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth",
    7: "seventh", 8: "eighth", 9: "ninth", 10: "tenth", 11: "eleventh", 12: "twelfth",
  };
  return words[n] || `${n}th`;
};

const tenureFact = (employee) => {
  const years = employee?.years_at_company;
  const months = employee?.months_at_company;
  const hireDate = parseDate(employee?.hire_date);
  if (!hireDate || years === undefined || years === null) return null;
  if (years >= 3) {
    return `has been with Le Monet Hotel since ${hireDate.getFullYear()}`;
  }
  if (years >= 1) {
    return `is a ${years}-year member`;
  }
  const monthIndex = (months || 0) + 1;
  if (monthIndex <= 1) return "was hired this month";
  const department = employee?.department;
  return department
    ? `is in their ${ordinalWord(monthIndex)} month at ${department} department`
    : `is in their ${ordinalWord(monthIndex)} month`;
};

// Trivia rank fact: "is ranked #N all time" / "#N this month" / "#N this week" (top 10) / null.
// All three leaderboards are used; all time outranks month, month outranks week.
const triviaFact = (triviaRanks, employeeId) => {
  if (!triviaRanks || !employeeId) return null;
  const all = triviaRanks.all?.get(employeeId);
  const month = triviaRanks.month?.get(employeeId);
  const week = triviaRanks.week?.get(employeeId);
  if (all && all <= 10) return `is ranked #${all} all time`;
  if (month && month <= 10) return `is ranked #${month} this month`;
  if (week && week <= 10) return `is ranked #${week} this week`;
  return null;
};

const buildFacts = (employee, triviaRanks) => {
  const facts = [];
  const birthday = birthdayFact(employee);
  if (birthday) facts.push(birthday);
  const tenure = tenureFact(employee);
  if (tenure) facts.push(tenure);
  const rank = triviaFact(triviaRanks, employee?.id);
  if (rank) facts.push(rank);
  return facts;
};

// Reduced-motion support: skips the buildup/burst entirely and shows the reveal.
const useReducedMotion = () => {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    setReduced(mq.matches);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
};

// JS-driven animation (the Web Animations API) rather than CSS animations, so the
// motion plays even when the browser disables CSS animations. Safe no-op if the
// API is unavailable.
const animateIfSupported = (el, frames, options) => {
  try {
    return el?.animate?.(frames, options) || null;
  } catch {
    return null;
  }
};

const EmployeeReveal = ({ employee, triviaRanks = null, onAgain, onClose }) => {
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState(reducedMotion ? "reveal" : "loading");
  const [fact] = useState(() => {
    const facts = buildFacts(employee, triviaRanks);
    return facts.length ? facts[Math.floor(Math.random() * facts.length)] : null;
  });
  const closeRef = useRef(null);
  const orbRef = useRef(null);
  const orbitRef = useRef(null);
  const burstRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) {
      setPhase("reveal");
      return;
    }
    const timer = setTimeout(() => setPhase("reveal"), 1300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Focus the close button on mount so it's reachable and announced.
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  // Esc closes.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Buildup phase: pulse the orb + rotate the sparkles.
  useEffect(() => {
    if (reducedMotion || phase !== "loading") return undefined;
    const pulse = animateIfSupported(
      orbRef.current,
      [
        { transform: "scale(1)", boxShadow: "0 0 40px 10px rgba(128,0,128,.35)" },
        { transform: "scale(1.15)", boxShadow: "0 0 70px 22px rgba(128,0,128,.55)" },
        { transform: "scale(1)", boxShadow: "0 0 40px 10px rgba(128,0,128,.35)" },
      ],
      { duration: 1400, iterations: Infinity, easing: "ease-in-out" },
    );
    const orbit = animateIfSupported(
      orbitRef.current,
      [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }],
      { duration: 5000, iterations: Infinity, easing: "linear" },
    );
    return () => {
      pulse?.cancel();
      orbit?.cancel();
    };
  }, [phase, reducedMotion]);

  // Reveal phase: light flare + card pop.
  useEffect(() => {
    if (reducedMotion || phase !== "reveal") return undefined;
    const burst = animateIfSupported(
      burstRef.current,
      [
        { opacity: 0.9, transform: "scale(0.35)" },
        { opacity: 0, transform: "scale(2.6)" },
      ],
      { duration: 550, easing: "ease-out", fill: "forwards" },
    );
    const pop = animateIfSupported(
      cardRef.current,
      [
        { opacity: 0, transform: "scale(0.72) translateY(16px)" },
        { opacity: 1, transform: "scale(1) translateY(0)" },
      ],
      { duration: 500, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", fill: "both" },
    );
    return () => {
      burst?.cancel();
      pop?.cancel();
    };
  }, [phase, reducedMotion]);

  const showReveal = phase === "reveal";
  const propsCount = employee?.high_five_count || 0;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Random colleague: ${fullName(employee)}`}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-brand-900/95 p-4 backdrop-blur-sm"
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <XMarkIcon className="h-5 w-5" />
      </button>

      {!showReveal && (
        <div className="relative flex flex-col items-center" aria-hidden="true">
          <div className="relative flex h-40 w-40 items-center justify-center">
            <div
              ref={orbRef}
              className="h-32 w-32 rounded-full bg-gradient-to-br from-brand-500 to-brand-900"
              style={{ boxShadow: "0 0 40px 10px rgba(128,0,128,.35)" }}
            />
            <div ref={orbitRef} className="absolute inset-0">
              <StarIcon className="absolute left-1/2 top-0 h-6 w-6 -translate-x-1/2 -translate-y-1/2 text-amber-300" />
              <SparklesIcon className="absolute bottom-1 right-0 h-6 w-6 text-brand-200" />
              <SparklesIcon className="absolute bottom-1 left-0 h-4 w-4 text-brand-300" />
            </div>
          </div>
          <p className="mt-6 text-sm font-medium tracking-wide text-white/85">Preparing…</p>
        </div>
      )}

      {showReveal && (
        <>
          <div
            ref={burstRef}
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.75),transparent_60%)]"
            aria-hidden="true"
          />
          <div ref={cardRef} className="relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
              Your random colleague
            </p>

            <div className="mt-4 flex justify-center">
              <EmployeeAvatar person={employee} className="h-28 w-28" alt={fullName(employee)} />
            </div>

            <h3 className="mt-3 text-2xl font-bold text-gray-900">{fullName(employee)}</h3>
            <p className="mt-1 text-sm text-gray-500">
              {[employee?.position, employee?.department].filter(Boolean).join(" · ") || "Team member"}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <TenureBadge employee={employee} />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700">
                <HandThumbUpIcon className="h-4 w-4" />
                {propsCount}
              </span>
            </div>

            {fact && (
              <div className="mt-4 rounded-xl bg-gray-50 px-3 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brand-600">Fun fact</p>
                <p className="mt-1 text-sm italic text-gray-600">
                  &ldquo;Do you know that {firstName(employee)} {fact}?&rdquo;
                </p>
              </div>
            )}

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={onAgain}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
              >
                <ArrowPathIcon className="h-4 w-4" />
                Reveal a different one
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
              >
                Close
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default EmployeeReveal;
