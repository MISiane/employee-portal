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

// Full-screen gacha-style reveal. A suspenseful buildup (pulsing orb + sparkles),
// a burst of light, then the employee's summary card pops in. Reduced motion skips
// the buildup and shows the card immediately.
const EmployeeReveal = ({ employee, onAgain, onClose }) => {
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState(reducedMotion ? "reveal" : "loading");
  const closeRef = useRef(null);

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

  const showReveal = phase === "reveal";
  const propsCount = employee?.high_five_count || 0;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Surprise for ${fullName(employee)}`}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-brand-900/95 p-4 backdrop-blur-sm"
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close reveal"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <XMarkIcon className="h-5 w-5" />
      </button>

      {!showReveal && (
        <div className="relative flex flex-col items-center" aria-hidden="true">
          <div className="relative flex h-40 w-40 items-center justify-center">
            <div className="animate-orb-pulse h-32 w-32 rounded-full bg-gradient-to-br from-brand-500 to-brand-900" />
            <div className="animate-orbit absolute inset-0">
              <StarIcon className="absolute left-1/2 top-0 h-6 w-6 -translate-x-1/2 -translate-y-1/2 text-amber-300" />
              <SparklesIcon className="absolute bottom-1 right-0 h-6 w-6 text-brand-200" />
              <SparklesIcon className="absolute bottom-1 left-0 h-4 w-4 text-brand-300" />
            </div>
          </div>
          <p className="mt-6 text-sm font-medium tracking-wide text-white/85">
            Preparing your surprise…
          </p>
        </div>
      )}

      {showReveal && (
        <>
          <div
            className="animate-burst pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.75),transparent_60%)]"
            aria-hidden="true"
          />
          <div
            className="animate-card-pop relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl"
            role="document"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
              You got a surprise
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

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={onAgain}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
              >
                <ArrowPathIcon className="h-4 w-4" />
                Surprise me again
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
