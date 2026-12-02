import { ArrowLeft, CreditCard, FileText, Globe2, IndianRupee, Lock, RefreshCw } from 'lucide-react';
import { Link } from '../lib/router.tsx';
import { PublicFooter, PublicHeader } from './LandingPage.tsx';

export type LegalDocKind = 'privacy' | 'terms' | 'refund';

const DOC_TABS: Array<{ id: LegalDocKind; to: string; label: string }> = [
  { id: 'privacy', to: '/privacy', label: 'Privacy Policy' },
  { id: 'terms', to: '/terms', label: 'Terms & Conditions' },
  { id: 'refund', to: '/refund-policy', label: 'Refund Policy' },
];

export function LegalPage({ doc }: { doc: LegalDocKind }) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] font-body text-[#0F172A]">
      <PublicHeader />

      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-[1040px] px-5 py-10 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-[#0369A1]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to SunMedX
          </Link>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="label-micro text-[#0369A1]">
                Governance &amp; Payment Compliance · India &amp; International
              </div>
              <h1 className="mt-2 font-heading text-[32px] font-bold tracking-[-0.025em] text-[#0F172A]">
                {doc === 'privacy'
                  ? 'Privacy Policy'
                  : doc === 'terms'
                    ? 'Terms & Conditions'
                    : 'Refund & Cancellation Policy'}
              </h1>
              <p className="mt-1.5 text-[13.5px] text-slate-500">
                Effective 1 December 2026 · Applicable to INR (India) and USD (International) workspaces
              </p>
            </div>

            <nav className="inline-flex rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-1 shrink-0">
              {DOC_TABS.map((tab) => (
                <Link
                  key={tab.id}
                  to={tab.to}
                  className={`rounded-sm px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.04em] transition-colors whitespace-nowrap ${
                    doc === tab.id
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1040px] px-5 py-10 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-sm border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center gap-2 text-[#0369A1]">
                <IndianRupee className="h-4 w-4" />
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.05em]">
                  Indian Payment Rails (INR)
                </span>
              </div>
              <p className="mt-2 text-[13px] leading-[1.6] text-slate-600">
                Processed via Razorpay &amp; Stripe India supporting UPI, RuPay, NetBanking, and domestic
                cards. GST tax invoices (18% GST · SAC 998314) are generated for Indian hospital GSTINs.
              </p>
            </div>

            <div className="rounded-sm border border-[#E2E8F0] bg-white p-5">
              <div className="flex items-center gap-2 text-[#0D9488]">
                <Globe2 className="h-4 w-4" />
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.05em]">
                  International Rails (USD)
                </span>
              </div>
              <p className="mt-2 text-[13px] leading-[1.6] text-slate-600">
                Processed via Stripe International supporting global Visa, Mastercard, American Express,
                and institutional bank rails in USD under export-of-services guidelines.
              </p>
            </div>

            <div className="rounded-sm border border-[#E2E8F0] bg-[#0F172A] p-5 text-white">
              <div className="flex items-center gap-2 text-[#38BDF8]">
                <Lock className="h-4 w-4" />
                <span className="font-mono text-[10.5px] uppercase tracking-[0.05em]">
                  PCI-DSS &amp; Grievance Desk
                </span>
              </div>
              <p className="mt-2 text-[12.5px] leading-[1.6] text-slate-300">
                SunMedX never stores raw card numbers, CVV codes, or UPI credentials. Questions on data
                protection, GST invoices, or billing disputes:
              </p>
              <div className="mt-3 space-y-1 font-mono text-[11.5px] text-sky-300">
                <div>privacy@sunmedx.org</div>
                <div>billing@sunmedx.org</div>
              </div>
            </div>
          </aside>

          <article className="rounded-sm border border-[#E2E8F0] bg-white p-6 sm:p-8 lg:col-span-8">
            {doc === 'privacy' && <PrivacyContent />}
            {doc === 'terms' && <TermsContent />}
            {doc === 'refund' && <RefundContent />}
          </article>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

function PrivacyContent() {
  return (
    <div className="space-y-6 text-[14.5px] leading-[1.7] text-slate-700">
      <section>
        <h2 className="flex items-center gap-2 font-heading text-[18px] font-bold text-[#0F172A]">
          <Lock className="h-4 w-4 text-[#0369A1]" />
          1. Scope &amp; Regulatory Alignment
        </h2>
        <p className="mt-2">
          SunMedX Biomedical (“SunMedX”, “we”, “our”) operates a hospital biomedical engineering CMMS
          built for medical device asset management, NABH HCO 5th/6th Edition compliance, NABL calibration
          traceability, and IS/IEC 60601-1 electrical safety logging. We handle personal and institutional
          data in accordance with India’s Digital Personal Data Protection Act, 2023 (DPDP Act), the
          Information Technology Rules, 2011 (SPDI Rules), and international standards including GDPR
          principles for non-Indian hospital clients.
        </p>
      </section>

      <section>
        <h2 className="font-heading text-[18px] font-bold text-[#0F172A]">
          2. Data We Collect &amp; Process
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            <strong>Account &amp; Workspace Identity:</strong> Name, institutional email address, role,
            and hospital facility name authenticated via Google OAuth through Firebase Authentication.
          </li>
          <li>
            <strong>Clinical Engineering Register Data:</strong> Medical device metadata, serial numbers,
            CDSCO registration numbers, breakdown work orders, PPM schedules, NABL certificate references,
            and electrical safety analyzer measurements. Workspaces should not enter identifiable patient
            health records (PHI) into free-text maintenance notes.
          </li>
          <li>
            <strong>Indian &amp; International Payment Metadata:</strong> Transaction IDs, order IDs,
            gateway identifiers (Razorpay or Stripe), billing currency (INR or USD), GSTIN/tax ID (where
            supplied), and HMAC-verified payment receipt signatures. Card details, CVV, bank logins, and
            UPI PINs are collected exclusively on PCI-DSS Level 1 certified Razorpay or Stripe hosted
            surfaces and never touch SunMedX servers.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-heading text-[18px] font-bold text-[#0F172A]">
          3. Tenant Isolation, AI Processing &amp; Cross-Border Transfers
        </h2>
        <p className="mt-2">
          Every hospital workspace is cryptographically scoped in Cloud Firestore using verified user
          ownership checks (`ownerUid`), preventing cross-hospital reads or writes. When an engineer on
          a Professional or Enterprise plan invokes Fleet Briefing, Proposals, or the AI Assistant, only
          operational equipment metrics and non-patient technical summaries are transmitted to Gemini API
          endpoints over TLS 1.3; data is not used to train public models. International payment and
          cloud telemetry processing complies with standard contractual safeguards.
        </p>
      </section>

      <section>
        <h2 className="font-heading text-[18px] font-bold text-[#0F172A]">
          4. Retention, Your Rights &amp; Grievance Officer
        </h2>
        <p className="mt-2">
          Active compliance records are retained while your hospital workspace remains open and may be
          exported via CSV/print at any time. Financial payment receipts and GST billing logs are retained
          for up to 8 years as required under Indian tax law and international accounting regulations. You
          may request access, correction, export, or workspace deletion by contacting our Data Protection
          &amp; Grievance Officer at <span className="font-mono text-[#0369A1]">privacy@sunmedx.org</span>.
        </p>
      </section>
    </div>
  );
}

function TermsContent() {
  return (
    <div className="space-y-6 text-[14.5px] leading-[1.7] text-slate-700">
      <section>
        <h2 className="flex items-center gap-2 font-heading text-[18px] font-bold text-[#0F172A]">
          <FileText className="h-4 w-4 text-[#0369A1]" />
          1. Agreement &amp; Authorized Clinical Use
        </h2>
        <p className="mt-2">
          By creating a SunMedX Biomedical workspace or completing a paid checkout, you agree on behalf
          of your hospital or healthcare institution to these Terms &amp; Conditions. SunMedX provides a
          record-keeping and clinical-engineering workflow platform. Verification of equipment safety,
          quarantine release, patient-safety sign-offs, and NABH/NABL audit submissions remain the sole
          responsibility of qualified biomedical engineers and hospital leadership.
        </p>
      </section>

      <section>
        <h2 className="font-heading text-[18px] font-bold text-[#0F172A]">
          2. Subscriptions, 14-Day Trial &amp; Plan Quotas
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            New workspaces begin with a 14-day Professional trial (no card required upfront). Upon trial
            expiry, existing records remain readable, and creating or modifying registers resumes once an
            Essential, Professional, or Enterprise plan is activated.
          </li>
          <li>
            <strong>Essential</strong> supports up to 100 registered devices and 3 seats;{' '}
            <strong>Professional</strong> supports up to 500 devices with AI Assistant, Proposals, CSV
            exports, and Bulk Import; <strong>Enterprise</strong> provides multi-site unlimited capacity
            via institutional agreement.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-heading text-[18px] font-bold text-[#0F172A]">
          3. Indian (INR) &amp; International (USD) Payment Terms
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            <strong>Indian Domestic Billing (INR):</strong> Hospitals billed in Indian Rupees pay via
            Razorpay (UPI, NetBanking, RuPay, domestic cards) or Stripe India. Listed INR prices are
            subject to applicable 18% Goods &amp; Services Tax (GST, SAC 998314) unless explicitly noted
            on the tax invoice.
          </li>
          <li>
            <strong>International Billing (USD):</strong> Non-Indian hospitals and medical groups are
            billed in US Dollars via Stripe International (Visa, Mastercard, Amex, international bank
            rails). International invoices are structured under India export-of-services LUT rules; local
            VAT, withholding taxes, or card-issuer foreign-exchange conversion charges (if paying from a
            non-USD account) are borne by the subscribing entity.
          </li>
          <li>
            All checkout amounts and plan entitlements are validated server-side against signed gateway
            confirmations before activating your workspace subscription.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-heading text-[18px] font-bold text-[#0F172A]">
          4. Acceptable Use, Availability &amp; Liability
        </h2>
        <p className="mt-2">
          Customers may not attempt to bypass tenant isolation, reverse-engineer payment signature checks,
          or overload API endpoints. To the fullest extent permitted by applicable law in India and
          international jurisdictions, SunMedX’s aggregate liability under these Terms is capped at the
          subscription fees paid by your facility in the preceding twelve (12) months. Disputes for Indian
          contracts are subject to courts in Bengaluru, Karnataka; international enterprise agreements may
          specify institutional arbitration.
        </p>
      </section>
    </div>
  );
}

function RefundContent() {
  return (
    <div className="space-y-6 text-[14.5px] leading-[1.7] text-slate-700">
      <section>
        <h2 className="flex items-center gap-2 font-heading text-[18px] font-bold text-[#0F172A]">
          <RefreshCw className="h-4 w-4 text-[#0D9488]" />
          1. 14-Day Free Trial Before Any Charge
        </h2>
        <p className="mt-2">
          Every hospital receives a full 14-day Professional evaluation before making a payment. Because
          your team can evaluate asset cards, work orders, PPM schedules, NABL logs, and 60601-1 tests
          during the free trial, we encourage completing evaluation before subscribing.
        </p>
      </section>

      <section>
        <h2 className="flex items-center gap-2 font-heading text-[18px] font-bold text-[#0F172A]">
          <CreditCard className="h-4 w-4 text-[#0369A1]" />
          2. Indian Payment Refunds (INR · Razorpay &amp; Stripe India)
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            <strong>Initial 7-Day Onboarding Guarantee:</strong> First-time Monthly or Annual INR
            subscriptions are eligible for a 100% refund within 7 calendar days of payment if fewer than
            25 custom equipment records have been added and technical onboarding support cannot resolve a
            documented platform defect.
          </li>
          <li>
            <strong>Failed / Duplicate Captures (RBI Turnaround):</strong> If an amount is debited from
            UPI, NetBanking, or an Indian card during a failed or duplicate checkout attempt, the
            unsettled/duplicate capture is automatically reversed to the original funding source within{' '}
            <strong>5–7 business days</strong> in accordance with Reserve Bank of India (RBI) turnaround
            norms.
          </li>
          <li>
            <strong>GST Credit Notes:</strong> For approved refunds on INR tax invoices, SunMedX issues a
            matching GST Credit Note referencing the original invoice number.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-heading text-[18px] font-bold text-[#0F172A]">
          3. International Payment Refunds (USD · Stripe International)
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5">
          <li>
            <strong>7-Day Initial Window:</strong> International organizations paying in USD may request
            a full refund within 7 calendar days of their initial paid activation under the same 25-asset
            evaluation threshold.
          </li>
          <li>
            <strong>Settlement Timeline &amp; FX Variance:</strong> Approved USD refunds are submitted to
            Stripe immediately and typically appear on international Visa, Mastercard, or Amex statements
            within <strong>5–10 business days</strong>, depending on your issuing bank. Any minor variance
            caused by daily foreign-exchange rates or cross-border bank fees applied by the cardholder’s
            bank is outside SunMedX’s control.
          </li>
          <li>
            <strong>Cancellations After 7 Days:</strong> You may cancel renewal at any time prior to the
            next billing cycle; workspace access continues through the end of the active paid period with
            no partial-month refunds for mid-cycle cancellations.
          </li>
        </ul>
      </section>

      <section>
        <h2 className="font-heading text-[18px] font-bold text-[#0F172A]">
          4. How to Request a Refund or Resolve a Billing Issue
        </h2>
        <p className="mt-2">
          Before initiating a card-network dispute or chargeback, email{' '}
          <span className="font-mono text-[#0369A1]">billing@sunmedx.org</span> with your workspace
          email, Gateway Receipt ID (shown in Billing &amp; Plan), and transaction date. Verified requests
          are reviewed within 2 business days.
        </p>
      </section>
    </div>
  );
}
