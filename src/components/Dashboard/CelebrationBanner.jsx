import { ChatBubbleLeftIcon } from "@heroicons/react/24/outline";

const MAX_SHOWN = 4;

const TONES = {
  birthday: {
    label: "Birthday today",
    text: "text-pink-600",
    dot: "bg-pink-500",
    ring: "ring-pink-100",
    button: "text-pink-600 hover:bg-pink-50 border-pink-200",
  },
  anniversary: {
    label: "Work anniversary today",
    text: "text-sky-600",
    dot: "bg-sky-500",
    ring: "ring-sky-100",
    button: "",
  },
};

const initials = (p) =>
  `${(p.first_name || "").charAt(0)}${(p.last_name || "").charAt(0)}`.toUpperCase() || "?";

const fullName = (p) => `${p.first_name || ""} ${p.last_name || ""}`.trim();

const subline = (p, kind) => {
  if (kind === "anniversary" && p.anniversary_text) {
    return `${p.anniversary_text} with us`;
  }
  return [p.position, p.department].filter(Boolean).join(" · ");
};

export const PersonAvatar = ({ person, className = "h-12 w-12", ring = "" }) => (
  <div
    className={`relative flex-shrink-0 overflow-hidden rounded-full bg-gray-100 ring-2 ${ring} ${className}`}
  >
    <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-gray-500">
      {initials(person)}
    </span>
    {person.avatar_url && (
      <img
        src={person.avatar_url}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    )}
  </div>
);

/**
 * Minimal banner for today's birthdays / work anniversaries.
 * kind: "birthday" | "anniversary"; people: celebrants array;
 * onWish(person): optional (birthday only) opens the wishes modal.
 */
const CelebrationBanner = ({ kind, people, onWish }) => {
  if (!people || people.length === 0) return null;
  const tone = TONES[kind];
  const shown = people.slice(0, MAX_SHOWN);
  const extra = people.length - shown.length;
  const canWish = kind === "birthday" && typeof onWish === "function";

  const Header = (
    <div className="flex items-center gap-2">
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      <p className={`text-xs font-semibold uppercase tracking-wide ${tone.text}`}>
        {tone.label}
      </p>
    </div>
  );

  const WishButton = ({ person }) => (
    <button
      onClick={() => onWish(person)}
      className={`inline-flex flex-shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${tone.button}`}
    >
      <ChatBubbleLeftIcon className="h-4 w-4" />
      Send wishes
    </button>
  );

  // One person: roomy single row
  if (people.length === 1) {
    const p = people[0];
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <PersonAvatar person={p} ring={tone.ring} className="h-12 w-12 sm:h-14 sm:w-14" />
          <div className="min-w-0 flex-1">
            {Header}
            <p className="mt-0.5 truncate text-base font-semibold text-gray-900 sm:text-lg">
              {fullName(p)}
            </p>
            {subline(p, kind) && (
              <p className="truncate text-xs text-gray-500 sm:text-sm">{subline(p, kind)}</p>
            )}
          </div>
          {canWish && <WishButton person={p} />}
        </div>
      </div>
    );
  }

  // Several people: compact list
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-center justify-between">
        {Header}
        <p className="text-xs text-gray-400">{people.length} people</p>
      </div>
      <ul className="mt-3 divide-y divide-gray-100">
        {shown.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <PersonAvatar person={p} ring={tone.ring} className="h-10 w-10" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-900">{fullName(p)}</p>
              {subline(p, kind) && (
                <p className="truncate text-xs text-gray-500">{subline(p, kind)}</p>
              )}
            </div>
            {canWish && <WishButton person={p} />}
          </li>
        ))}
      </ul>
      {extra > 0 && <p className="mt-2 text-xs text-gray-400">+{extra} more</p>}
    </div>
  );
};

export default CelebrationBanner;
