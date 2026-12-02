import {
  Activity,
  ArrowRight,
  BarChart3,
  ClipboardList,
  HeartPulse,
  Layers,
  ShieldCheck,
  Stethoscope,
  Wrench,
} from 'lucide-react';
import { BrandMark } from '../components/BrandMark.tsx';
import { Link } from '../lib/router.tsx';

const HERO_ICU_IMG = '/src/assets/images/hero_icu_biomedical_1796187820991.jpg';
const STERILE_OT_IMG = '/src/assets/images/sterile_ot_suite_1796187821576.jpg';
const NICU_LAB_IMG = '/src/assets/images/nabl_diagnostics_lab_1796187822313.jpg';

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#D8E6E7] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-8 px-5 lg:px-8">
        <BrandMark to="/" />

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          <Link
            to="/#environments"
            className="text-[14px] font-medium text-slate-600 hover:text-[#0F766E] whitespace-nowrap shrink-0"
          >
            Clinical Units
          </Link>
          <Link
            to="/#capabilities"
            className="text-[14px] font-medium text-slate-600 hover:text-[#0F766E] whitespace-nowrap shrink-0"
          >
            Platform
          </Link>
          <Link
            to="/#standards"
            className="text-[14px] font-medium text-slate-600 hover:text-[#0F766E] whitespace-nowrap shrink-0"
          >
            Compliance
          </Link>
          <Link
            to="/pricing"
            className="text-[14px] font-medium text-slate-600 hover:text-[#0F766E] whitespace-nowrap shrink-0"
          >
            Pricing
          </Link>
          <Link
            to="/blog"
            className="text-[14px] font-medium text-slate-600 hover:text-[#0F766E] whitespace-nowrap shrink-0"
          >
            Blog
          </Link>
        </nav>

        <div className="flex items-center shrink-0">
          <Link
            to="/dashboard"
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0F766E] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0"
          >
            Open workspace
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-[#D8E6E7] bg-white">
      <div className="mx-auto flex max-w-[1320px] flex-col gap-5 px-5 py-8 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex flex-col gap-1.5">
          <BrandMark to="/" subtitle />
          <p className="font-mono text-[10.5px] uppercase tracking-[0.05em] text-slate-500">
            NABH HCO 5th &amp; 6th Edition · NABL · IS/IEC 60601-1 · INR &amp; USD Settlement
          </p>
        </div>

        <nav
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium text-slate-600"
          aria-label="Legal and policies"
        >
          <Link to="/pricing" className="hover:text-[#0F766E]">
            Pricing
          </Link>
          <Link to="/privacy" className="hover:text-[#0F766E]">
            Privacy Policy
          </Link>
          <Link to="/terms" className="hover:text-[#0F766E]">
            Terms &amp; Conditions
          </Link>
          <Link to="/refund-policy" className="hover:text-[#0F766E]">
            Refund Policy
          </Link>
        </nav>
      </div>
    </footer>
  );
}

const CLINICAL_ENVIRONMENTS = [
  {
    ward: 'Intensive Care & Critical Care',
    devices: 'Ventilators · Multiparameter Monitors · Defibrillators',
    note: 'Life-support priority alerts track breakdown downtime in minutes and enforce pre-return IS/IEC 60601-1 electrical verification.',
    image: HERO_ICU_IMG,
    alt: 'Modern hospital intensive care suite with ventilator and patient vital signs monitor',
    accentColor: 'text-[#0F766E]',
  },
  {
    ward: 'Operating Theatres & Surgical Suites',
    devices: 'Anaesthesia Workstations · Electrosurgical Units · OT Pendants',
    note: 'Synchronized PPM windows avoid theatre downtime while logging enclosure leakage and gas pressure safety sign-offs.',
    image: STERILE_OT_IMG,
    alt: 'Clean hospital operating theatre with surgical LED lights and anaesthesia workstation',
    accentColor: 'text-[#0369A1]',
  },
  {
    ward: 'NICU, Dialysis & Infusion Wards',
    devices: 'Infant Incubators · Syringe Pumps · Haemodialysis Systems',
    note: 'Traceable NABL calibration certificates, sticker numbers, and overdue escalation by clinical wing keep neonatal and renal gear safe.',
    image: NICU_LAB_IMG,
    alt: 'Hospital NICU incubator bay with syringe infusion pumps and valid calibration stickers',
    accentColor: 'text-[#059669]',
  },
];

const CAPABILITIES = [
  {
    n: '01',
    icon: Layers,
    accent: 'text-[#0284C7]',
    chipBg: 'bg-sky-50 border-sky-200 text-[#0369A1]',
    topBar: 'bg-[#0284C7]',
    title: 'Asset register & history cards',
    body: 'Every device on one record: CDSCO registration, IEC standard, criticality class, AMC or CMC cover, and its full service timeline.',
  },
  {
    n: '02',
    icon: Wrench,
    accent: 'text-[#D97706]',
    chipBg: 'bg-amber-50 border-amber-200 text-amber-700',
    topBar: 'bg-[#F59E0B]',
    title: 'Breakdown logging & MTBF',
    body: 'Log a fault from any ward in under a minute. Downtime, root cause, spares and the verification test roll up into fleet MTBF automatically.',
  },
  {
    n: '03',
    icon: ClipboardList,
    accent: 'text-[#0D9488]',
    chipBg: 'bg-teal-50 border-teal-200 text-teal-700',
    topBar: 'bg-[#0D9488]',
    title: 'Preventive maintenance',
    body: 'Frequency-based PPM schedules with electrical leakage checks, biomedical engineer sign-off and overdue escalation by department.',
  },
  {
    n: '04',
    icon: Activity,
    accent: 'text-[#4F46E5]',
    chipBg: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    topBar: 'bg-[#4F46E5]',
    title: 'NABL calibration',
    body: 'Traceable calibration certificates, sticker validity and agency references — flagged the moment a due date lapses.',
  },
  {
    n: '05',
    icon: ShieldCheck,
    accent: 'text-[#059669]',
    chipBg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    topBar: 'bg-[#10B981]',
    title: 'IS/IEC 60601-1 safety',
    body: 'Earth resistance and patient leakage measured against 60601-1 acceptance limits, with automatic clinical quarantine on failure.',
  },
  {
    n: '06',
    icon: BarChart3,
    accent: 'text-[#DC2626]',
    chipBg: 'bg-rose-50 border-rose-200 text-rose-700',
    topBar: 'bg-[#E11D48]',
    title: 'NABH evidence & reporting',
    body: 'Incident reporting with RCA closure, compliance coverage and department-level reporting mapped to HCO 5th and 6th edition.',
  },
];

const STANDARDS = [
  {
    code: 'NABH HCO',
    edition: '5th & 6th Edition',
    accentColor: 'text-teal-300',
    tickColor: 'bg-teal-400',
    lines: [
      'Equipment management programme',
      'Preventive maintenance & calibration',
      'Medical equipment incident reporting',
    ],
  },
  {
    code: 'NABL',
    edition: 'Traceability',
    accentColor: 'text-sky-300',
    tickColor: 'bg-sky-400',
    lines: [
      'Certificate & agency reference',
      'Sticker number and validity',
      'Due-date escalation',
    ],
  },
  {
    code: 'IS/IEC 60601-1',
    edition: 'Electrical safety',
    accentColor: 'text-emerald-300',
    tickColor: 'bg-emerald-400',
    lines: [
      'Earth resistance limits',
      'Enclosure & patient leakage',
      'Quarantine on failure',
    ],
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white font-body text-[#0F172A]">
      <PublicHeader />

      {/* Clinical Healthcare Hero */}
      <section className="relative overflow-hidden border-b border-[#D8E6E7] bg-gradient-to-b from-[#EFF8F8] via-[#F6FBFA] to-white">
        <div className="absolute inset-0 telemetry-grid opacity-70" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1320px] items-stretch gap-10 px-5 py-12 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-16">
          <div className="flex flex-col justify-between lg:col-span-6 lg:py-3">
            <div>
              <div className="flex items-center gap-2.5 text-[12px] font-medium text-[#0F766E]">
                <HeartPulse className="h-4 w-4 text-[#0D9488]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.06em]">
                  Hospital Clinical Engineering · NABH HCO 5th &amp; 6th Ed.
                </span>
              </div>
              <h1
                className="mt-5 max-w-[18ch] font-heading text-[36px] font-bold leading-[1.1] tracking-[-0.025em] text-[#0F172A] lg:text-[44px]"
                style={{ textWrap: 'balance' }}
              >
                Safer medical equipment across every ward, ICU, and surgical suite.
              </h1>
              <p className="mt-5 max-w-[54ch] text-[15.5px] leading-[1.6] text-slate-600">
                SunMedX gives biomedical engineers and hospital quality teams one clinical register —
                linking every asset history card, breakdown response, preventive schedule, NABL
                calibration, and IS/IEC 60601-1 electrical safety test to patient care uptime.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/dashboard"
                  className="inline-flex h-11 items-center gap-2 rounded-sm bg-[#0F766E] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0"
                >
                  Open clinical workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex h-11 items-center rounded-sm border border-[#BBD4D6] bg-white px-5 text-[14px] font-medium text-[#0F172A] transition-colors hover:bg-[#F4F9F9] whitespace-nowrap shrink-0"
                >
                  Hospital sign in
                </Link>
              </div>
            </div>

            <dl className="mt-10 grid max-w-xl grid-cols-3 gap-px overflow-hidden rounded-sm border border-[#D8E6E7] bg-[#D8E6E7]">
              <div className="border-t-2 border-[#0D9488] bg-white px-4 py-3">
                <dt className="label-micro">Critical care</dt>
                <dd className="mt-1 font-heading text-[15px] font-semibold text-[#0F172A]">
                  Life-support SLA
                </dd>
              </div>
              <div className="border-t-2 border-[#0284C7] bg-white px-4 py-3">
                <dt className="label-micro">Patient safety</dt>
                <dd className="mt-1 font-heading text-[15px] font-semibold text-[#0F172A]">
                  IS/IEC 60601-1
                </dd>
              </div>
              <div className="border-t-2 border-[#10B981] bg-white px-4 py-3">
                <dt className="label-micro">Audit trail</dt>
                <dd className="mt-1 font-heading text-[15px] font-semibold text-[#0F172A]">
                  NABL &amp; NABH
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col justify-between lg:col-span-6">
            <div className="relative flex flex-1 flex-col overflow-hidden rounded-sm border border-[#BBD4D6] bg-[#082F3A] shadow-[0_24px_60px_-32px_rgba(8,47,58,0.45)]">
              <div className="telemetry-accent-bar h-[3px] w-full shrink-0" aria-hidden="true" />

              {/* Authentic ICU Clinical Environment Frame */}
              <div className="relative h-56 w-full shrink-0 overflow-hidden bg-gradient-to-br from-[#062E37] via-[#0B4652] to-[#082F3A] sm:h-64">
                <Stethoscope
                  className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 text-teal-200/20"
                  aria-hidden="true"
                />
                <img
                  src={HERO_ICU_IMG}
                  alt="Modern hospital intensive care suite featuring mechanical ventilator and patient telemetry monitor"
                  referrerPolicy="no-referrer"
                  className="relative h-full w-full object-cover object-center"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#082F3A] via-[#082F3A]/45 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-5 pb-3.5">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-teal-200">
                      ICU Bay 04 · Critical Care Fleet
                    </div>
                    <h2 className="mt-0.5 font-heading text-[18px] font-semibold text-white">
                      ICU Ventilator · Savina 300
                    </h2>
                  </div>
                  <div className="text-right font-mono text-[10.5px] uppercase tracking-[0.06em] text-emerald-300">
                    SMX-VENT-0417 · Active
                  </div>
                </div>
              </div>

              {/* Clinical Telemetry & History Card Details */}
              <div className="relative flex-1 p-5">
                <div className="grid grid-cols-3 gap-px overflow-hidden rounded-sm bg-white/10">
                  <div className="bg-[#062630] px-3 py-2.5">
                    <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-teal-200/75">
                      Availability
                    </div>
                    <div className="kpi-value mt-1 text-[19px] font-bold leading-none text-emerald-400">
                      99.2%
                    </div>
                  </div>
                  <div className="bg-[#062630] px-3 py-2.5">
                    <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-teal-200/75">
                      Fleet MTBF
                    </div>
                    <div className="kpi-value mt-1 text-[19px] font-bold leading-none text-sky-300">
                      1,284h
                    </div>
                  </div>
                  <div className="bg-[#062630] px-3 py-2.5">
                    <div className="font-mono text-[9px] uppercase tracking-[0.1em] text-teal-200/75">
                      PM rate
                    </div>
                    <div className="kpi-value mt-1 text-[19px] font-bold leading-none text-teal-300">
                      96%
                    </div>
                  </div>
                </div>

                {/* Live Cardiac / Safety Waveform Strip */}
                <div className="mt-3 rounded-sm border border-white/10 bg-[#051E26] px-3 py-2">
                  <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.08em] text-teal-200/70">
                    <span>90-day clinical availability &amp; earth-leakage trace</span>
                    <span className="text-emerald-300">Leakage 42 &mu;A (&le; 100 &mu;A limit)</span>
                  </div>
                  <svg
                    viewBox="0 0 280 34"
                    className="mt-1.5 h-8 w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <line x1="0" y1="10" x2="280" y2="10" stroke="rgba(45,212,191,0.12)" strokeDasharray="2 3" />
                    <line x1="0" y1="24" x2="280" y2="24" stroke="rgba(45,212,191,0.12)" strokeDasharray="2 3" />
                    <polyline
                      fill="none"
                      stroke="#34D399"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points="0,12 24,11 48,11 72,9 96,12 104,4 112,20 120,10 148,10 176,9 204,9 232,10 256,8 280,8"
                    />
                    <polyline
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points="0,26 40,25 80,26 120,23 160,25 200,24 240,25 280,24"
                    />
                  </svg>
                </div>

                <ul className="mt-3.5 divide-y divide-white/10 border-t border-white/10 text-[12px]">
                  <li className="flex items-center justify-between gap-3 py-2">
                    <span className="text-teal-100/75">Preventive maintenance</span>
                    <span className="font-mono text-[11px] text-emerald-300">
                      12 Nov 2026 · On schedule
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-3 py-2">
                    <span className="text-teal-100/75">NABL calibration due</span>
                    <span className="font-mono text-[11px] text-sky-300">
                      04 Jan 2027 · Cert Valid
                    </span>
                  </li>
                  <li className="flex items-center justify-between gap-3 py-2">
                    <span className="text-teal-100/75">Electrical safety sign-off</span>
                    <span className="font-mono text-[11px] text-teal-300">
                      IS/IEC 60601-1 · Pass
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clinical Environments Showcase */}
      <section id="environments" className="border-b border-[#D8E6E7] bg-white">
        <div className="mx-auto max-w-[1320px] px-5 py-16 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <span className="label-micro text-[#0F766E]">Clinical environments</span>
              <h2
                className="mt-3 max-w-[26ch] font-heading text-[28px] font-bold leading-[1.2] tracking-[-0.02em]"
                style={{ textWrap: 'balance' }}
              >
                Designed for high-acuity wards, theatres, and diagnostic labs.
              </h2>
            </div>
            <p className="text-[14.5px] leading-[1.6] text-slate-600 lg:col-span-5">
              Every clinical wing carries different equipment risk profiles. SunMedX organizes your
              fleet around life-support priority, sterile OT windows, and neonatal calibration safety.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {CLINICAL_ENVIRONMENTS.map((env) => (
              <article
                key={env.ward}
                className="flex flex-col overflow-hidden rounded-sm border border-[#D8E6E7] bg-white"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-[#0B4652] to-[#062E37]">
                  <HeartPulse
                    className="pointer-events-none absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 text-teal-200/25"
                    aria-hidden="true"
                  />
                  <img
                    src={env.image}
                    alt={env.alt}
                    referrerPolicy="no-referrer"
                    className="relative h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className={`font-mono text-[10.5px] uppercase tracking-[0.05em] ${env.accentColor}`}>
                    {env.devices}
                  </div>
                  <h3 className="mt-2 font-heading text-[17px] font-semibold text-[#0F172A]">
                    {env.ward}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-[1.55] text-slate-600">{env.note}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Six Clinical Registers */}
      <section id="capabilities" className="border-b border-[#D8E6E7] bg-[#F4F9F9]">
        <div className="mx-auto max-w-[1320px] px-5 py-16 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <span className="label-micro text-[#0F766E]">The workspace</span>
              <h2
                className="mt-3 max-w-[26ch] font-heading text-[28px] font-bold leading-[1.2] tracking-[-0.02em]"
                style={{ textWrap: 'balance' }}
              >
                Six registers that keep a hospital fleet audit-ready.
              </h2>
            </div>
            <p className="text-[14px] leading-[1.6] text-slate-600 lg:col-span-5">
              Built around the sequence healthcare assessors follow: identify the device, prove the
              maintenance, prove the calibration, verify electrical safety, close incidents, and
              present evidence.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-sm border border-[#D8E6E7] bg-[#D8E6E7] sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => (
              <div key={cap.n} className="group relative bg-white p-6 transition-colors hover:bg-[#F9FCFC]">
                <div className={`absolute inset-x-0 top-0 h-[2px] ${cap.topBar} opacity-80 group-hover:opacity-100`} />
                <div className="flex items-center justify-between">
                  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-sm border ${cap.chipBg}`}>
                    <cap.icon className={`h-4 w-4 ${cap.accent}`} strokeWidth={1.75} />
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.05em] text-slate-400">
                    {cap.n}
                  </span>
                </div>
                <h3 className="mt-4 font-heading text-[15.5px] font-semibold text-[#0F172A]">
                  {cap.title}
                </h3>
                <p className="mt-2 text-[13px] leading-[1.55] text-slate-600">{cap.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Healthcare Standards Band */}
      <section id="standards" className="relative overflow-hidden bg-[#082F3A]">
        <div className="absolute inset-0 telemetry-grid-dark" aria-hidden="true" />
        <div className="relative mx-auto max-w-[1320px] px-5 py-16 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-teal-300">
                Hospital accreditation
              </span>
              <h2
                className="mt-3 font-heading text-[28px] font-bold leading-[1.2] tracking-[-0.02em] text-white"
                style={{ textWrap: 'balance' }}
              >
                Written to clinical clause, not around it.
              </h2>
              <p className="mt-3 max-w-[38ch] text-[14px] leading-[1.6] text-teal-100/75">
                Each biomedical record captures the fields an assessor asks for, so evidence is
                produced naturally during routine clinical engineering work.
              </p>
            </div>
            <div className="grid gap-px overflow-hidden rounded-sm border border-white/15 bg-white/15 sm:grid-cols-3 lg:col-span-8">
              {STANDARDS.map((std) => (
                <div key={std.code} className="bg-[#082F3A] p-5">
                  <div className="font-heading text-[15.5px] font-semibold text-white">
                    {std.code}
                  </div>
                  <div className={`mt-0.5 font-mono text-[10px] uppercase tracking-[0.1em] ${std.accentColor}`}>
                    {std.edition}
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {std.lines.map((line) => (
                      <li
                        key={line}
                        className="flex gap-2 text-[12.5px] leading-[1.45] text-teal-50/85"
                      >
                        <span className={`mt-[7px] h-px w-2.5 shrink-0 ${std.tickColor}`} />
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Healthcare Callout */}
      <section className="border-t border-[#D8E6E7] bg-[#F4F9F9]">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-14 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <div className="max-w-xl">
            <div className="mb-3 flex items-center gap-2 text-[#0F766E]">
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              <span className="label-micro">Patient safety by construction</span>
            </div>
            <h2 className="font-heading text-[28px] font-bold leading-[1.2] tracking-[-0.02em]">
              Start with your clinical fleet. Evidence assembles itself.
            </h2>
            <p className="mt-3 text-[14px] leading-[1.45] text-slate-600">
              Register medical devices once, then let preventive maintenance, NABL calibration, and
              electrical safety testing build the history card hospital assessors ask for.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex h-11 items-center gap-2 rounded-sm bg-[#0F766E] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0"
            >
              Open clinical workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex h-11 items-center rounded-sm border border-[#BBD4D6] bg-white px-5 text-[14px] font-medium text-[#0F172A] transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Hospital sign in
            </Link>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
