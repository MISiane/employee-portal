import { useState } from "react";
import Avatar from "boring-avatars";

// Portal brand palette (tailwind.config.js brand shades, deep -> light).
// Feed the whole portal one cohesive colour family so avatars read as a set.
const PORTAL_PALETTE = ["#5c005c", "#800080", "#660066", "#a22ca2", "#e6cce6"];

// Deterministic seed: stable per employee, never changes, and stays in the browser
// (boring-avatars hashes locally, so no personal data is sent anywhere).
const seedFor = (person) => {
  const id = person?.id ?? person?.user_id;
  if (id !== undefined && id !== null && id !== "") return `employee-${id}`;
  const name = [person?.first_name, person?.last_name].filter(Boolean).join(" ").trim();
  return name || "employee";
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
          <Avatar name={seedFor(person)} variant="beam" colors={PORTAL_PALETTE} size={80} />
        </div>
      )}
    </div>
  );
};

export default EmployeeAvatar;
