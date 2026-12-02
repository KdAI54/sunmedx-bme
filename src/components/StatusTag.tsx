import { TONE_CLASSES, statusTone } from '../lib/cmms.ts';

export function StatusTag({ value }: { value?: string | null }) {
  const label = value || '—';
  const tone = statusTone(label);
  return (
    <span
      className={`inline-flex items-center rounded-sm px-2 py-0.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.04em] whitespace-nowrap shrink-0 ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}
