// Grey placeholders shown while a dashboard loads, so the page keeps its shape.
import { CARD } from "./cardStyles";

export const SkeletonBar = ({ className = "h-3 w-full" }) => (
  <div className={`animate-pulse rounded-full bg-gray-200 ${className}`} />
);

// A card with a title bar and a few rows.
export const SkeletonCard = ({ rows = 3, className = "" }) => (
  <div className={`${CARD} ${className}`} aria-hidden="true">
    <SkeletonBar className="mb-5 h-4 w-1/3" />
    <div className="space-y-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="space-y-2">
          <SkeletonBar className={`h-3 ${i % 2 ? "w-2/3" : "w-5/6"}`} />
          <SkeletonBar className="h-2.5 w-1/2" />
        </div>
      ))}
    </div>
  </div>
);

// A row of small stat tiles.
export const SkeletonTiles = ({ count = 4 }) => (
  <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-hidden="true">
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className={`${CARD} !p-3 sm:!p-4`}>
        <SkeletonBar className="mb-3 h-2.5 w-1/2" />
        <SkeletonBar className="h-6 w-1/3" />
      </div>
    ))}
  </div>
);
