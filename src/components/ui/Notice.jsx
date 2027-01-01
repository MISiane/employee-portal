import { InformationCircleIcon, ExclamationTriangleIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { cn } from './cn';

// A message above the content it explains.   <Notice tone="warn">Two others are on leave.</Notice>
const TONES = {
  info: { box: 'bg-blue-50 text-blue-900 border-blue-200', icon: InformationCircleIcon },
  warn: { box: 'bg-amber-50 text-amber-900 border-amber-200', icon: ExclamationTriangleIcon },
  ok: { box: 'bg-green-50 text-green-900 border-green-200', icon: CheckCircleIcon },
  bad: { box: 'bg-red-50 text-red-900 border-red-200', icon: XCircleIcon },
};

const Notice = ({ tone = 'info', title, className, children }) => {
  const t = TONES[tone] || TONES.info;
  const Icon = t.icon;
  return (
    <div role={tone === 'bad' ? 'alert' : 'status'} className={cn('flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm', t.box, className)}>
      <Icon className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
};

export default Notice;
