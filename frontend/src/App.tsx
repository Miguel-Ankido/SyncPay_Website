import { Suspense, lazy, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ApkDownloadModal } from './components/ApkDownloadModal';
import { AuthModal } from './components/AuthModal';
import { Features } from './components/Features';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { HowItWorks } from './components/HowItWorks';
import { Navbar } from './components/Navbar';
import { PricingSection } from './components/PricingSection';
import { WaitlistModal } from './components/WaitlistModal';
import { useAuth } from './context/authContextDef';
import { FinanceProvider } from './context/FinanceContext';
import { useSubscription } from './context/subscriptionContextDef';
import {
  FALLBACK_APK_URL,
  RELEASES_PAGE_URL,
  fetchLatestApkRelease,
  type ApkReleaseInfo,
} from './lib/apkRelease';

const DashboardWorkspace = lazy(() =>
  import('./components/dashboard/DashboardWorkspace').then((m) => ({
    default: m.DashboardWorkspace,
  })),
);

export function App() {
  const { user, isLoading: authLoading, isPasswordRecovery, cancelPasswordRecovery } = useAuth();
  const { effectivePlan } = useSubscription();

  const [preferLanding, setPreferLanding] = useState(false);
  const [initialAdminRoute] = useState(() => window.location.pathname === '/admin');
  const [isWaitlistOpen, setIsWaitlistOpen] = useState(false);
  const [authModalState, setAuthModalState] = useState<{
    open: boolean;
    mode: 'LOGIN' | 'REGISTER';
    instanceKey: number;
  }>({ open: false, mode: 'LOGIN', instanceKey: 0 });
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);

  const [releaseInfo, setReleaseInfo] = useState<ApkReleaseInfo>({
    version: 'v1.0.0',
    apkUrl: FALLBACK_APK_URL,
    releasePageUrl: RELEASES_PAGE_URL,
    sizeBytes: 77908533,
    sizeFormatted: '74,3 MB',
    downloadCount: 0,
    publishedAt: null,
  });

  useEffect(() => {
    let active = true;
    fetchLatestApkRelease().then((info) => {
      if (active) setReleaseInfo(info);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenAuth = (mode: 'LOGIN' | 'REGISTER' = 'LOGIN') => {
    setAuthModalState((prev) => ({
      open: true,
      mode,
      instanceKey: prev.instanceKey + 1,
    }));
  };

  const handleApkDownloadStarted = () => {
    window.setTimeout(() => {
      setIsDownloadModalOpen(true);
    }, 550);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#0c0714] flex flex-col items-center justify-center gap-4 text-slate-200">
        <div className="w-16 h-16 rounded-2xl bg-[#250d30] border border-brandPurple/50 p-2 shadow-purple-glow">
          <img src="/logo.png" alt="SyncPay" className="w-full h-full object-contain rounded-xl" />
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Loader2 className="w-4 h-4 text-neon animate-spin" />
          <span>Iniciando SyncPay...</span>
        </div>
      </div>
    );
  }

  const showDashboard = Boolean(user) && !preferLanding && !isPasswordRecovery;
  const isAuthModalVisible = authModalState.open || isPasswordRecovery;

  return (
    <>
      {showDashboard ? (
        <FinanceProvider>
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#0c0714] flex flex-col items-center justify-center gap-3 text-slate-200">
                <Loader2 className="w-7 h-7 text-neon animate-spin" />
                <span className="text-sm font-semibold">Carregando Painel Financeiro...</span>
              </div>
            }
          >
            <DashboardWorkspace
              initialTab={initialAdminRoute ? 'admin' : 'overview'}
              onGoToLanding={() => {
                if (window.location.pathname === '/admin') {
                  window.history.replaceState(null, '', '/');
                }
                setPreferLanding(true);
              }}
              onApkDownloadStarted={handleApkDownloadStarted}
              releaseInfo={releaseInfo}
            />
          </Suspense>
        </FinanceProvider>
      ) : (
        <div className="min-h-screen bg-[#0c0714] text-slate-100 flex flex-col font-sans selection:bg-neon selection:text-slate-950">
          <Navbar
            onOpenWaitlist={() => setIsWaitlistOpen(true)}
            onOpenAuth={handleOpenAuth}
            onOpenDashboard={() => setPreferLanding(false)}
            onApkDownloadStarted={handleApkDownloadStarted}
            releaseInfo={releaseInfo}
            user={user}
          />

          <main className="flex-grow">
            <Hero
              onOpenWaitlist={() => setIsWaitlistOpen(true)}
              onOpenAuth={handleOpenAuth}
              onOpenDashboard={() => setPreferLanding(false)}
              onApkDownloadStarted={handleApkDownloadStarted}
              onOpenDownloadHelp={() => setIsDownloadModalOpen(true)}
              releaseInfo={releaseInfo}
              user={user}
            />

            <HowItWorks />
            <Features />
            <PricingSection
              currentPlan={user ? effectivePlan : null}
              isAuthenticated={Boolean(user)}
              onStartFree={() => handleOpenAuth('REGISTER')}
            />
          </main>

          <Footer />
        </div>
      )}

      <WaitlistModal
        isOpen={isWaitlistOpen}
        onClose={() => setIsWaitlistOpen(false)}
      />

      {isAuthModalVisible && (
        <AuthModal
          key={isPasswordRecovery ? 'recovery-active' : authModalState.instanceKey}
          initialMode={isPasswordRecovery ? 'RESET' : authModalState.mode}
          initialResetStep={
            isPasswordRecovery ? 'NEW_PASSWORD' : 'REQUEST_EMAIL'
          }
          onClose={() => {
            void cancelPasswordRecovery();
            setAuthModalState((prev) => ({ ...prev, open: false }));
          }}
          onAuthenticated={() => setPreferLanding(false)}
        />
      )}

      <ApkDownloadModal
        isOpen={isDownloadModalOpen}
        onClose={() => setIsDownloadModalOpen(false)}
        releaseInfo={releaseInfo}
      />
    </>
  );
}

export default App;
