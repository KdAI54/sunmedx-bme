import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  BotMessageSquare,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileCheck2,
  Gauge,
  HeartPulse,
  Layers,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import { BrandMark, MedicalCrossIcon } from './BrandMark.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import { getInitials } from '../lib/cmms.ts';
import { Link, useRouter } from '../lib/router.tsx';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', short: 'Home', icon: Gauge },
  { to: '/assets', label: 'Asset master', short: 'Assets', icon: Layers },
  { to: '/work-orders', label: 'Work orders', short: 'Orders', icon: Wrench },
  { to: '/ppm', label: 'PPM programme', short: 'PPM', icon: ClipboardList },
  { to: '/calibration', label: 'Calibration', short: 'Cal', icon: Activity },
  { to: '/safety', label: 'Safety tests', short: 'Safety', icon: ShieldCheck },
  { to: '/compliance', label: 'Compliance', short: 'NABH', icon: FileCheck2 },
  { to: '/reports', label: 'Reports', short: 'Reports', icon: BarChart3 },
  { to: '/insights', label: 'Fleet insight', short: 'Insight', icon: Sparkles },
  { to: '/proposals', label: 'Proposals', short: 'Review', icon: ClipboardCheck },
  { to: '/assistant', label: 'AI assistant', short: 'Assist', icon: BotMessageSquare },
  { to: '/import', label: 'Registry import', short: 'Import', icon: Upload },
  { to: '/billing', label: 'Billing', short: 'Plan', icon: CreditCard },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { pathname, navigate } = useRouter();
  const { session, subscription, signOut } = useCmms();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isRouteActive = (to: string) => pathname === to || pathname.startsWith(`${to}/`);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/assets?q=${encodeURIComponent(q)}` : '/assets');
  };

  const subBadgeText =
    subscription.effectiveStatus === 'active'
      ? `${subscription.planId} active`
      : subscription.effectiveStatus === 'trialing'
        ? `Trial · ${subscription.daysRemaining}d left`
        : 'Subscription expired';

  const subBadgeStyle =
    subscription.effectiveStatus === 'active'
      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
      : subscription.effectiveStatus === 'trialing'
        ? 'border-sky-200 bg-sky-50 text-[#0369A1]'
        : 'border-red-200 bg-red-50 text-red-700';

  return (
    <div className="min-h-screen bg-[#F4F9F9] font-body text-[#0F172A]">
      {/* Desktop Surgical-Teal Clinical Left Rail */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-16 flex-col border-r border-teal-950/30 bg-[#082F3A] lg:flex">
        <Link
          to="/"
          aria-label="SunMedX home"
          className="flex h-14 items-center justify-center border-b border-white/10"
        >
          <MedicalCrossIcon className="h-7 w-7" />
        </Link>

        <nav
          className="scroll-thin flex flex-1 flex-col items-center gap-1 overflow-y-auto py-3"
          aria-label="Workspace modules"
        >
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                title={item.label}
                aria-label={item.label}
                className={`group relative flex h-10 w-10 items-center justify-center rounded-sm transition-colors ${
                  active
                    ? 'bg-[#0D9488] text-white shadow-sm'
                    : 'text-teal-200/65 hover:bg-white/10 hover:text-white'
                }`}
              >
                <item.icon className="h-[18px] w-[18px]" strokeWidth={1.7} />
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 py-3 text-center">
          <div className="font-mono text-[8.5px] uppercase leading-tight tracking-[0.08em] text-teal-200/70">
            NABH
            <br />
            HCO
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="lg:pl-16">
        <header className="sticky top-0 z-30 border-b border-[#D8E6E7] bg-white/95 backdrop-blur">
          <div className="flex h-14 items-center justify-between gap-4 px-4 lg:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <div className="lg:hidden">
                <BrandMark to="/dashboard" />
              </div>
              <div className="hidden items-center gap-2.5 lg:flex min-w-0">
                <HeartPulse className="h-4 w-4 shrink-0 text-[#0D9488]" />
                <span className="font-heading text-[14px] font-semibold text-[#0F172A] truncate">
                  {session?.hospital_name || 'SunMedX Multispecialty Hospital'}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#526B6E] whitespace-nowrap shrink-0">
                  · Biomedical Engineering
                </span>
              </div>
            </div>

            <form
              onSubmit={handleSearch}
              className="hidden w-full max-w-sm items-center md:flex"
            >
              <div className="relative w-full">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search asset tag, device, department"
                  className="h-9 w-full rounded-sm border border-[#D8E6E7] bg-[#F4F9F9] pl-8 pr-3 font-mono text-[12px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F766E] focus:bg-white focus:outline-none"
                />
              </div>
            </form>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                to="/billing"
                className={`hidden rounded-sm border px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.05em] sm:inline-flex whitespace-nowrap ${subBadgeStyle}`}
              >
                {subBadgeText}
              </Link>
              <div className="hidden items-center gap-2.5 sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-[#0F766E] font-mono text-[11px] font-semibold text-white">
                  {getInitials(session?.full_name)}
                </span>
                <div className="leading-tight">
                  <div className="max-w-[150px] truncate text-[12.5px] font-medium text-[#0F172A]">
                    {session?.full_name || 'Biomedical Engineer'}
                  </div>
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-slate-500">
                    {session?.role === 'admin' ? 'Chief Biomedical Officer' : 'Biomedical engineer'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  navigate('/login');
                }}
                aria-label="Sign out"
                title="Sign out"
                className="flex h-9 w-9 items-center justify-center rounded-sm border border-[#E2E8F0] text-slate-500 transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-5 lg:px-7 lg:pb-10">
          {!subscription.canWrite && pathname !== '/billing' && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-800">
              <span>
                Your workspace subscription has expired. Existing records remain readable, and new writes resume once you activate a plan.
              </span>
              <Link
                to="/billing"
                className="rounded-sm bg-red-700 px-3 py-1 text-[12px] font-medium text-white hover:bg-red-800"
              >
                Activate subscription
              </Link>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E2E8F0] bg-white lg:hidden"
        aria-label="Mobile workspace navigation"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.slice(0, 4).map((item) => {
            const active = isRouteActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex min-h-[54px] flex-col items-center justify-center gap-1 py-1.5 ${
                  active ? 'text-[#0369A1]' : 'text-slate-500'
                }`}
              >
                <item.icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
                <span className="font-mono text-[9px] uppercase tracking-[0.04em]">
                  {item.short}
                </span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="flex min-h-[54px] flex-col items-center justify-center gap-1 py-1.5 text-slate-500"
          >
            <Menu className="h-[18px] w-[18px]" strokeWidth={1.8} />
            <span className="font-mono text-[9px] uppercase tracking-[0.04em]">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/60 lg:hidden">
          <div className="rounded-t-lg border-t border-[#E2E8F0] bg-white p-5">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <span className="font-heading text-[15px] font-semibold">Workspace</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-sm text-slate-500"
                aria-label="Close workspace menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-[#E2E8F0] bg-[#E2E8F0]">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 bg-white px-3 py-3 text-[13px] font-medium text-[#0F172A]"
                >
                  <item.icon className="h-4 w-4 text-[#0369A1]" strokeWidth={1.7} />
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
