import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';

const STATUS_META = {
  safe_to_approve: {
    label: 'Safe to Approve',
    bg: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    dot: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  needs_review: {
    label: 'Needs Review',
    bg: 'bg-amber-50 text-amber-800 ring-amber-600/20',
    dot: 'bg-amber-500',
    Icon: AlertTriangle,
  },
  blocked: {
    label: 'Blocked',
    bg: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    dot: 'bg-rose-500',
    Icon: ShieldAlert,
  },
};

export default function TriageBadge({ status, size = 'md' }) {
  const meta = STATUS_META[status] || STATUS_META.needs_review;
  const Icon = meta.Icon;
  const sizeClass =
    size === 'sm' ? 'px-2 py-0.5 text-xs gap-1' : 'px-2.5 py-1 text-xs font-semibold gap-1.5';

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full font-medium ring-1 ring-inset ${meta.bg} ${sizeClass}`}
    >
      <Icon className={size === 'sm' ? 'w-3.5 h-3.5' : 'w-3.5 h-3.5'} />
      <span>{meta.label}</span>
    </span>
  );
}
