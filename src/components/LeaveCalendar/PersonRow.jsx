import { PersonAvatar } from '../Dashboard/CelebrationBanner';
import { spanLabel } from './dates';
import { chipClass, personOf } from './Chip';

// One person who is off: photo, name, department, dates, and (when the viewer may see
// them) the leave type and a "Pending" tag.
const PersonRow = ({ entry, showDepartment = true }) => (
  <li className="flex items-center gap-3 py-2">
    <PersonAvatar person={personOf(entry)} className="h-9 w-9" />
    <div className="min-w-0 flex-1">
      <p className="truncate text-sm font-medium text-gray-900">{entry.name}</p>
      <p className="truncate text-xs text-gray-500">
        {[showDepartment ? entry.department : null, entry.leave_type, spanLabel(entry.start_date, entry.end_date)]
          .filter(Boolean)
          .join(' · ')}
      </p>
    </div>
    {entry.status === 'pending' && (
      <span className={`flex-shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${chipClass('pending')}`}>
        Pending
      </span>
    )}
  </li>
);

export default PersonRow;
