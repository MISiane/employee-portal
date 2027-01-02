import { useState } from "react";
import { buildJonnaAvatarUrl, defaultJonnaAvatarUrl } from "../../utils/jonnaAvatar";

// Avatar fallback chain used everywhere:
//   1. uploaded photo (avatar_url)
//   2. Jonna default / customized avatar (built from employee id + saved config)
//   3. initials badge if DiceBear fails to load
export const EmployeeAvatar = ({
  person,
  className = "h-10 w-10",
  textClassName = "text-sm",
  alt,
  roundedClassName = "rounded-full",
}) => {
  // photoError: uploaded photo failed to load, fall back to Jonna.
  // jonnaError: DiceBear failed, fall back to initials.
  const [photoError, setPhotoError] = useState(false);
  const [jonnaError, setJonnaError] = useState(false);

  const hasPhoto = Boolean(person?.avatar_url);
  const jonnaUrl = person
    ? person.avatar_config
      ? buildJonnaAvatarUrl(person, person.avatar_config)
      : defaultJonnaAvatarUrl(person)
    : null;

  const label =
    alt ??
    (person?.first_name || person?.last_name
      ? `${person?.first_name ?? ""} ${person?.last_name ?? ""}`.trim()
      : person?.name || "Team member");

  const showPhoto = hasPhoto && !photoError;
  const showJonna = !showPhoto && jonnaUrl && !jonnaError;
  const showInitials = !showPhoto && !showJonna;

  return (
    <div className={`relative shrink-0 overflow-hidden ${roundedClassName} ${className}`}>
      {showPhoto && (
        <img
          src={person.avatar_url}
          alt={label}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setPhotoError(true)}
        />
      )}
      {showJonna && (
        <img
          src={jonnaUrl}
          alt={label}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setJonnaError(true)}
        />
      )}
      {showInitials && (
        <span
          className={`absolute inset-0 flex items-center justify-center font-semibold text-brand-700 ${textClassName}`}
          aria-hidden="true"
        >
          {(() => {
            const first = person?.first_name ?? "";
            const last = person?.last_name ?? "";
            if (first || last) return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase() || "?";
            const name = String(person?.name ?? "").trim().split(/\s+/).filter(Boolean);
            return name.length
              ? `${name[0].charAt(0)}${name[name.length - 1]?.charAt(0) ?? ""}`.toUpperCase()
              : "?";
          })()}
        </span>
      )}
    </div>
  );
};

export default EmployeeAvatar;
