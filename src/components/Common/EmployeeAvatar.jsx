import { useState } from "react";
import Avatar from "boring-avatars";

// Portal brand palette (tailwind.config.js brand shades, deep -> light).
// Feed the whole portal one cohesive colour family so avatars read as a set.
export const PORTAL_PALETTE = ["#5c005c", "#800080", "#660066", "#a22ca2", "#e6cce6"];

// The portal creator's one-off palette: the brand purple plus a gold accent.
// The beam variant paints exactly two colours (a background + a wrapper shape),
// so a two-colour palette is what guarantees gold on every creator avatar while
// the purple keeps it uniform with everyone else. Ordered purple-first so the
// default seed lands on a purple background with gold as the accent shape.
// Nobody else ever sees these colours — it stays reserved.
export const CREATOR_USER_ID = 2;
const CREATOR_PALETTE = ["#800080", "#d4af37"];

// Resolve a person's real user id. Most screens carry it as `id`, but the
// dashboard "on leave" rows carry the leave-request id in `id` and the real
// user id in `user_id`, so prefer `user_id` when it is present.
const personUserId = (person) => {
  const raw = person?.user_id ?? person?.id;
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isNaN(n) ? null : n;
};

const isCreator = (person) => personUserId(person) === CREATOR_USER_ID;

// Seed resolution: an employee-chosen shuffle token wins, otherwise a stable
// per-employee default. Everything stays in the browser (boring-avatars hashes
// locally, so no personal data is sent anywhere).
export const seedFor = (person) => {
  if (person?.avatar_seed) return person.avatar_seed;
  const id = personUserId(person);
  if (id !== null) return `employee-${id}`;
  const name = [person?.first_name, person?.last_name].filter(Boolean).join(" ").trim();
  return name || "employee";
};

// Random, non-personal token for a shuffle. Matches the server's [A-Za-z0-9_-] rule.
export const randomAvatarSeed = () => {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = new Uint8Array(9);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
  }
  return Math.random().toString(36).slice(2, 11);
};

// Avatar fallback chain:
//   1. uploaded photo (avatar_url)
//   2. deterministic boring-avatars "beam" avatar (local SVG, always renders)
export const EmployeeAvatar = ({ person, className = "h-10 w-10", alt, roundedClassName = "rounded-full" }) => {
  const [photoError, setPhotoError] = useState(false);
  const showPhoto = Boolean(person?.avatar_url) && !photoError;
  const label =
    alt ??
    (person?.first_name || person?.last_name
      ? `${person?.first_name ?? ""} ${person?.last_name ?? ""}`.trim()
      : person?.name || "Team member");

  return (
    <div className={`relative shrink-0 overflow-hidden ${roundedClassName} ${className}`}>
      {showPhoto ? (
        <img
          src={person.avatar_url}
          alt={label}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setPhotoError(true)}
        />
      ) : (
        <div className="h-full w-full [&>svg]:h-full [&>svg]:w-full" aria-hidden="true">
          <Avatar
            name={seedFor(person)}
            variant="beam"
            colors={isCreator(person) ? CREATOR_PALETTE : PORTAL_PALETTE}
            size={80}
          />
        </div>
      )}
    </div>
  );
};

export default EmployeeAvatar;
