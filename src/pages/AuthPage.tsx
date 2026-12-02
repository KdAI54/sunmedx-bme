import React, { useEffect, useState } from 'react';
import { HeartPulse, Loader2, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../components/BrandMark.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import { Link, useRouter } from '../lib/router.tsx';

const CLINICAL_PORTAL_IMG = '/src/assets/images/sterile_ot_suite_1796187821576.jpg';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { session, authReady, signInWithGoogle } = useCmms();
  const { navigate } = useRouter();
  const [hospital, setHospital] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authReady && session) {
      navigate('/dashboard');
    }
  }, [authReady, session, navigate]);

  const handleGoogleSignIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle(hospital.trim() || undefined);
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setError(msg.replace('Firebase: ', ''));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F9F9] font-body text-[#0F172A]">
      <header className="border-b border-[#D8E6E7] bg-white px-5 py-4 lg:px-8">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between">
          <BrandMark to="/" />
          <Link
            to="/pricing"
            className="text-[13.5px] font-medium text-slate-600 hover:text-[#0F766E] whitespace-nowrap shrink-0"
          >
            Plans &amp; pricing
          </Link>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1200px] flex-1 items-center gap-8 px-5 py-10 lg:grid-cols-12 lg:px-8">
        {/* Clinical Healthcare Atmosphere Column */}
        <section className="relative hidden overflow-hidden rounded-sm border border-[#BBD4D6] bg-[#082F3A] lg:col-span-7 lg:flex lg:min-h-[540px] lg:flex-col lg:justify-end">
          <HeartPulse
            className="pointer-events-none absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 text-teal-200/20"
            aria-hidden="true"
          />
          <img
            src={CLINICAL_PORTAL_IMG}
            alt="Hospital surgical care suite and anaesthetic workstation"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#062630] via-[#082F3A]/75 to-[#082F3A]/25"
            aria-hidden="true"
          />
          <div className="relative p-8">
            <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-teal-300">
              <HeartPulse className="h-3.5 w-3.5" />
              Hospital Biomedical Command
            </div>
            <h2
              className="mt-3 max-w-[24ch] font-heading text-[28px] font-bold leading-[1.18] tracking-[-0.02em] text-white"
              style={{ textWrap: 'balance' }}
            >
              Every ventilator, infusion pump, and monitor accounted for.
            </h2>
            <p className="mt-3 max-w-[52ch] text-[14px] leading-[1.6] text-teal-100/85">
              Sign in to manage clinical equipment uptime, NABL calibration validity, preventive
              maintenance schedules, and NABH HCO compliance registers across your hospital wings.
            </p>
            <div className="mt-6 border-t border-white/15 pt-4 font-mono text-[11px] uppercase tracking-[0.06em] text-teal-200/80">
              ICU · NICU · Operating Theatre · Dialysis · CSSD · Radiology
            </div>
          </div>
        </section>

        {/* Sign-in / Workspace Setup Card */}
        <section className="mx-auto w-full max-w-md rounded-sm border border-[#D8E6E7] bg-white p-7 lg:col-span-5">
          <div className="h-[3px] -mx-7 -mt-7 mb-6 telemetry-accent-bar" aria-hidden="true" />
          <div className="label-micro text-[#0F766E]">
            {mode === 'register' ? '14-day Professional trial' : 'Clinical CMMS portal'}
          </div>
          <h1 className="mt-2 font-heading text-[25px] font-bold tracking-[-0.02em]">
            {mode === 'register' ? 'Create hospital workspace' : 'Hospital sign in'}
          </h1>
          <p className="mt-1.5 text-[13.5px] leading-[1.55] text-slate-600">
            Use your Google account to access your hospital biomedical register, work orders, and
            patient safety compliance records.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleGoogleSignIn} className="mt-6 space-y-4">
            {mode === 'register' && (
              <label className="block">
                <span className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.05em] text-slate-500">
                  Hospital / clinical facility name (optional)
                </span>
                <input
                  type="text"
                  value={hospital}
                  onChange={(e) => setHospital(e.target.value)}
                  placeholder="SunMedX Multispecialty Hospital"
                  className="h-10 w-full rounded-sm border border-[#D8E6E7] px-3 text-[14px] focus:border-[#0F766E] focus:outline-none"
                />
              </label>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-sm bg-[#0F766E] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#115E59] disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg className="h-4 w-4 rounded-full bg-white p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                  />
                </svg>
              )}
              {busy ? 'Signing in…' : 'Continue with Google'}
            </button>
          </form>

          <div className="mt-5 flex items-center gap-2 border-t border-[#D8E6E7] pt-4 text-[12px] text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F766E]" />
            <span>Protected by Firebase Authentication &amp; hospital tenant isolation</span>
          </div>

          <p className="mt-4 text-center text-[12.5px] text-slate-500">
            {mode === 'login' ? (
              <>
                New hospital?{' '}
                <Link to="/register" className="font-medium text-[#0F766E] hover:underline">
                  Start 14-day trial
                </Link>
              </>
            ) : (
              <>
                Already registered?{' '}
                <Link to="/login" className="font-medium text-[#0F766E] hover:underline">
                  Sign in
                </Link>
              </>
            )}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-[#D8E6E7] pt-4 text-[11.5px] text-slate-500">
            <Link to="/privacy" className="hover:text-[#0F766E] hover:underline">
              Privacy
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/terms" className="hover:text-[#0F766E] hover:underline">
              Terms
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/refund-policy" className="hover:text-[#0F766E] hover:underline">
              Refund Policy
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
