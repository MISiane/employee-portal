import { useEffect, useState } from "react";
import { ArrowPathIcon } from "@heroicons/react/24/outline";

const ago = (date, now) => {
  const s = Math.max(0, Math.floor((now - date.getTime()) / 1000));
  if (s < 45) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
};

// Small "Updated 2 min ago ⟳" control for the top of a dashboard.
const RefreshButton = ({ onClick, refreshing, lastUpdated, className = "" }) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className={`flex items-center justify-end gap-2 text-xs text-gray-400 ${className}`}>
      {lastUpdated && <span>Updated {ago(lastUpdated, now)}</span>}
      <button
        onClick={onClick}
        disabled={refreshing}
        title="Refresh"
        aria-label="Refresh dashboard"
        className="rounded-full p-1.5 text-gray-500 transition hover:bg-[#f5e6f7] hover:text-[#800080] disabled:opacity-60"
      >
        <ArrowPathIcon className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
      </button>
    </div>
  );
};

export default RefreshButton;
