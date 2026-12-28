import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { spanLabel } from '../LeaveCalendar/dates';

const people = (n) => `${n} ${n === 1 ? 'other' : 'others'}`;

// "2 others in Housekeeping are already off on these dates" for a request that is
// waiting for a decision. It only informs the approver; nothing is blocked.
// `detailed` also lists who and when (used inside the request dialogs).
const ClashNotice = ({ clashes, department, detailed = false, className = '' }) => {
  if (!clashes || !clashes.total) return null;
  const where = department ? ` in ${department}` : '';
  const a = clashes.approved_count ?? clashes.approved.length;
  const p = clashes.pending_count ?? clashes.pending.length;

  const parts = [];
  if (a) parts.push(`${people(a)}${where} ${a === 1 ? 'is' : 'are'} already off on these dates`);
  if (p) parts.push(a ? `${p} more ${p === 1 ? 'is' : 'are'} also waiting for approval` : `${people(p)}${where} ${p === 1 ? 'has' : 'have'} also asked for these dates`);
  const text = parts.join('; ');

  return (
    <div
      role="note"
      className={`rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 ${className}`}
    >
      <p className="flex items-start gap-1.5 font-medium">
        <ExclamationTriangleIcon className="mt-0.5 h-4 w-4 flex-shrink-0" />
        <span>{text}.</span>
      </p>
      {detailed && (
        <ul className="mt-1.5 space-y-0.5 pl-5">
          {[...clashes.approved.map((c) => ({ ...c, tag: '' })), ...clashes.pending.map((c) => ({ ...c, tag: ' (waiting for approval)' }))].map((c) => (
            <li key={`${c.user_id}-${c.start_date}`}>
              {c.name}, {spanLabel(c.start_date, c.end_date)}
              {c.tag}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ClashNotice;
