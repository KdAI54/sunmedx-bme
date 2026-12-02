import React from 'react';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <div className="label-micro text-[#0369A1]">{eyebrow}</div>
        <h1 className="mt-1 font-heading text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-[#0F172A]">
          {title}
        </h1>
        <p className="mt-1 max-w-2xl text-[13.5px] leading-[1.5] text-slate-600">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] text-[#0369A1]">
        <Icon className="h-5 w-5" strokeWidth={1.6} />
      </div>
      <h3 className="mt-3 font-heading text-[15px] font-semibold text-[#0F172A]">{title}</h3>
      <p className="mt-1 max-w-sm text-[13px] leading-[1.5] text-slate-500">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
