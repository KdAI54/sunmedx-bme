import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { WorkspaceShell } from './components/WorkspaceShell.tsx';
import { CmmsProvider, useCmms } from './context/CmmsContext.tsx';
import { RouterProvider, useRouter } from './lib/router.tsx';
import { AssetDetailPage } from './pages/AssetDetailPage.tsx';
import { AssetsPage } from './pages/AssetsPage.tsx';
import { AssistantPage } from './pages/AssistantPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { BillingPage } from './pages/BillingPage.tsx';
import { BlogArticlePage, BlogIndexPage } from './pages/BlogPage.tsx';
import { CalibrationPage } from './pages/CalibrationPage.tsx';
import { CompliancePage } from './pages/CompliancePage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { ImportPage } from './pages/ImportPage.tsx';
import { InsightsPage } from './pages/InsightsPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { LegalPage } from './pages/LegalPages.tsx';
import { PpmPage } from './pages/PpmPage.tsx';
import { PricingPage } from './pages/PricingPage.tsx';
import { ProposalsPage } from './pages/ProposalsPage.tsx';
import { ReportsPage } from './pages/ReportsPage.tsx';
import { SafetyPage } from './pages/SafetyPage.tsx';
import { WorkOrdersPage } from './pages/WorkOrdersPage.tsx';

function ProtectedWorkspace({ children }: { children: React.ReactNode }) {
  const { authReady, loading, session } = useCmms();
  const { navigate } = useRouter();

  useEffect(() => {
    if (authReady && !session) {
      navigate('/login');
    }
  }, [authReady, session, navigate]);

  if (!authReady || (session && loading)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] font-body text-[#0F172A]">
        <div className="flex items-center gap-2.5 rounded-sm border border-[#E2E8F0] bg-white px-5 py-3 text-[13.5px] text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin text-[#0369A1]" />
          <span>Connecting to hospital workspace…</span>
        </div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  return <WorkspaceShell>{children}</WorkspaceShell>;
}

function AppRoutes() {
  const { pathname } = useRouter();

  if (pathname === '/') return <LandingPage />;
  if (pathname === '/pricing') return <PricingPage />;
  if (pathname === '/privacy') return <LegalPage doc="privacy" />;
  if (pathname === '/terms') return <LegalPage doc="terms" />;
  if (pathname === '/refund-policy') return <LegalPage doc="refund" />;
  if (pathname === '/blog') return <BlogIndexPage />;
  if (pathname.startsWith('/blog/')) {
    return <BlogArticlePage slug={pathname.slice('/blog/'.length)} />;
  }
  if (pathname === '/login') return <AuthPage mode="login" />;
  if (pathname === '/register') return <AuthPage mode="register" />;

  let workspaceView = <DashboardPage />;
  if (pathname === '/dashboard') {
    workspaceView = <DashboardPage />;
  } else if (pathname === '/assets') {
    workspaceView = <AssetsPage />;
  } else if (pathname.startsWith('/assets/')) {
    workspaceView = <AssetDetailPage assetId={pathname.slice('/assets/'.length)} />;
  } else if (pathname === '/work-orders') {
    workspaceView = <WorkOrdersPage />;
  } else if (pathname === '/ppm') {
    workspaceView = <PpmPage />;
  } else if (pathname === '/calibration') {
    workspaceView = <CalibrationPage />;
  } else if (pathname === '/safety') {
    workspaceView = <SafetyPage />;
  } else if (pathname === '/compliance') {
    workspaceView = <CompliancePage />;
  } else if (pathname === '/reports') {
    workspaceView = <ReportsPage />;
  } else if (pathname === '/insights') {
    workspaceView = <InsightsPage />;
  } else if (pathname === '/proposals') {
    workspaceView = <ProposalsPage />;
  } else if (pathname === '/assistant') {
    workspaceView = <AssistantPage />;
  } else if (pathname === '/import') {
    workspaceView = <ImportPage />;
  } else if (pathname === '/billing') {
    workspaceView = <BillingPage />;
  }

  return <ProtectedWorkspace>{workspaceView}</ProtectedWorkspace>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <RouterProvider>
        <CmmsProvider>
          <AppRoutes />
        </CmmsProvider>
      </RouterProvider>
    </ErrorBoundary>
  );
}
