import { ChatBubbleLeftIcon } from "@heroicons/react/24/outline";

const MAX_SHOWN = 4;

const TONES = {
  birthday: {
    label: "Happy Birthday",
    emoji: "🎂",
    wash: "from-pink-50 via-white to-amber-50/60",
    border: "border-pink-100",
    text: "text-pink-600",
    ring: "ring-pink-200",
    button: "bg-pink-500 text-white hover:bg-pink-600",
  },
  anniversary: {
    label: "Work Anniversary",
    emoji: "⭐",
    wash: "from-sky-50 via-white to-violet-50/60",
    border: "border-sky-100",
    text: "text-sky-600",
    ring: "ring-sky-200",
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

export const PersonAvatar = ({ person, className = "h-12 w-12", ring = "", badge = "", small = false }) => (
  <div className="relative flex-shrink-0">
    <div
      className={`relative overflow-hidden rounded-full bg-gray-100 ring-2 ring-offset-2 ring-offset-white ${ring} ${className}`}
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
    {badge && (
      <span className={`absolute -bottom-1 -right-1 flex items-center justify-center rounded-full bg-white shadow ring-1 ring-gray-100 ${small ? "h-4 w-4 text-[9px]" : "h-6 w-6 text-sm"}`}>
        {badge}
      </span>
    )}
  </div>
);

const Confetti = ({ compact = false }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 220 120"
    className={`pointer-events-none absolute right-0 top-0 hidden w-auto opacity-70 sm:block ${compact ? "h-20" : "h-full"}`}
  >
    <g>
      <circle cx="30" cy="22" r="4" fill="#f472b6" />
      <circle cx="96" cy="14" r="3" fill="#fbbf24" />
      <circle cx="150" cy="30" r="5" fill="#a78bfa" />
      <circle cx="198" cy="16" r="3.5" fill="#38bdf8" />
      <circle cx="120" cy="92" r="3" fill="#f472b6" />
      <circle cx="184" cy="100" r="4.5" fill="#fbbf24" />
      <rect x="60" y="40" width="10" height="4" rx="2" fill="#38bdf8" transform="rotate(-30 65 42)" />
      <rect x="168" y="58" width="12" height="4" rx="2" fill="#f472b6" transform="rotate(25 174 60)" />
      <rect x="20" y="86" width="10" height="4" rx="2" fill="#a78bfa" transform="rotate(40 25 88)" />
      <rect x="92" y="62" width="9" height="4" rx="2" fill="#fbbf24" transform="rotate(-50 96 64)" />
      <path d="M206 64l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="#fbbf24" />
      <path d="M52 100l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" fill="#f472b6" />
    </g>
  </svg>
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
  const shell = `relative overflow-hidden rounded-2xl border bg-gradient-to-r p-4 shadow-sm sm:p-5 ${tone.wash} ${tone.border}`;

  const WishButton = ({ person }) => (
    <button
      onClick={() => onWish(person)}
      className={`relative z-10 inline-flex flex-shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium shadow-sm transition-colors sm:text-sm ${tone.button}`}
    >
      <ChatBubbleLeftIcon className="h-4 w-4" />
      Send wishes
    </button>
  );

  // One person: roomy single row
  if (people.length === 1) {
    const p = people[0];
    const badge = kind === "anniversary" && p.celebration_emoji ? p.celebration_emoji : tone.emoji;
    return (
      <div className={shell}>
        <Confetti />
        <div className="relative flex flex-wrap items-center gap-4 sm:gap-5">
          <PersonAvatar
            person={p}
            ring={tone.ring}
            badge={badge}
            className="h-14 w-14 sm:h-16 sm:w-16"
          />
          <div className="min-w-0 flex-1">
            <p className={`truncate text-xs font-semibold uppercase tracking-wide ${tone.text}`}>
              {tone.label} 🎉
            </p>
            <p className="mt-0.5 truncate text-lg font-semibold text-gray-900 sm:text-xl">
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
    <div className={shell}>
      <Confetti compact />
      <div className="relative flex items-center justify-between">
        <p className={`truncate text-xs font-semibold uppercase tracking-wide ${tone.text}`}>
          {tone.label} 🎉
        </p>
        <p className="relative z-10 text-xs text-gray-400">{people.length} people</p>
      </div>
      <ul className="relative mt-3 divide-y divide-gray-100/80">
        {shown.map((p) => (
          <li key={p.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
            <PersonAvatar
              person={p}
              ring={tone.ring}
              badge={kind === "anniversary" && p.celebration_emoji ? p.celebration_emoji : tone.emoji}
              small
              className="h-10 w-10"
            />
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
      {extra > 0 && <p className="relative mt-2 text-xs text-gray-400">+{extra} more</p>}
    </div>
  );
};

export default CelebrationBanner;
