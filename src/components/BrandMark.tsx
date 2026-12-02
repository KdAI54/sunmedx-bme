import { Link } from '../lib/router.tsx';

export function MedicalCrossIcon({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient id="smx-med-grad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0D9488" />
          <stop offset="100%" stopColor="#0369A1" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="28" height="28" rx="6" fill="url(#smx-med-grad)" />
      {/* Subtle clinical cross behind ECG waveform */}
      <path
        d="M16 7.5V24.5M7.5 16H24.5"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Sharp cardiac ECG trace */}
      <path
        d="M5.5 16.5H10.5L12.7 11.5L15.6 21.5L18.4 13.8L20.3 16.5H26.5"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandMark({
  to = '/',
  compact = false,
  subtitle = false,
}: {
  to?: string;
  compact?: boolean;
  subtitle?: boolean;
}) {
  return (
    <Link to={to} className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <MedicalCrossIcon className="h-7 w-7 shrink-0 transition-transform duration-200 group-hover:scale-[1.03]" />
      <span className="leading-none">
        <span className="block font-heading text-[17.5px] font-bold tracking-[-0.02em] text-[#0F172A]">
          Sun<span className="text-[#0D9488]">MedX</span>
        </span>
        {subtitle && !compact && (
          <span className="mt-1 block font-mono text-[9px] uppercase tracking-[0.16em] text-slate-500">
            Hospital Biomedical CMMS
          </span>
        )}
      </span>
    </Link>
  );
}
