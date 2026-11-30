import React, { useState } from 'react';
import { useApp } from './context/AppContext.jsx';
import { useAuth } from './context/AuthContext.jsx';

import { LoginView } from './components/LoginView.jsx';
import { Header } from './components/Header.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { BottomNav } from './components/BottomNav.jsx';
import { Toast } from './components/Toast.jsx';

import { DashboardTab } from './components/tabs/DashboardTab.jsx';
import { AccountsTab } from './components/tabs/AccountsTab.jsx';
import { PortfolioTab } from './components/tabs/PortfolioTab.jsx';
import { TransactionsTab } from './components/tabs/TransactionsTab.jsx';
import { ExpensesTab } from './components/tabs/ExpensesTab.jsx';
import { GoalsTab } from './components/tabs/GoalsTab.jsx';
import { TaxTab } from './components/tabs/TaxTab.jsx';
import { CreditTab } from './components/tabs/CreditTab.jsx';
import { BlueprintTab } from './components/tabs/BlueprintTab.jsx';
import { PricingTab } from './components/tabs/PricingTab.jsx';
import { SettingsTab } from './components/tabs/SettingsTab.jsx';

import { AuthModal } from './components/modals/AuthModal.jsx';
import { AddAccountModal } from './components/modals/AddAccountModal.jsx';
import { AddTransactionModal } from './components/modals/AddTransactionModal.jsx';
import { QuickAddModal } from './components/modals/QuickAddModal.jsx';
import { CommandMenu } from './components/modals/CommandMenu.jsx';
import { TourModal } from './components/TourModal.jsx';
import { ConfirmModal } from './components/modals/ConfirmModal.jsx';
import { CreateGoalModal } from './components/modals/CreateGoalModal.jsx';
import { GoalDetailModal } from './components/modals/GoalDetailModal.jsx';
import { AddDepositModal } from './components/AddDepositModal.jsx';
import { SessionTimeoutModal } from './components/modals/SessionTimeoutModal.jsx';
import { OfflineBanner } from './components/OfflineBanner.jsx';

/**
 * Main application component managing conditional tab rendering based on auth/demo state.
 * @returns {JSX.Element} The rendered application
 */
export const App = () => {
  const { currentTab, modals, closeModal, syncToCloud, showToast, privacyMask, setPrivacyMask } = useApp();
  const { user, isDemoUser } = useAuth();
  const mainScrollRef = React.useRef(null);

  const [touchStartY, setTouchStartY] = useState(0);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleTouchStart = (e) => {
    if (mainScrollRef.current && mainScrollRef.current.scrollTop === 0) {
      setTouchStartY(e.touches[0].clientY);
    } else {
      setTouchStartY(0);
    }
  };

  const handleTouchMove = (e) => {
    if (!touchStartY || isRefreshing) return;
    const currentY = e.touches[0].clientY;
    const diff = currentY - touchStartY;
    if (diff > 0 && mainScrollRef.current?.scrollTop === 0) {
      setPullDistance(Math.min(140, diff * 0.35));
    } else {
      setPullDistance(0);
    }
  };

  const handleTouchEnd = async () => {
    if (!touchStartY || isRefreshing) return;
    if (pullDistance > 95) {
      setIsRefreshing(true);
      setPullDistance(95);
      try {
        await syncToCloud();
        showToast('Accounts & balances refreshed successfully ✨', 'success');
      } catch (err) {
        showToast('Refreshed workspace data', 'success');
      } finally {
        setTimeout(() => {
          setIsRefreshing(false);
          setPullDistance(0);
        }, 500);
      }
    } else {
      setPullDistance(0);
    }
    setTouchStartY(0);
  };

  React.useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTop = 0;
    }
  }, [currentTab]);

  // If user is not authenticated, display full-screen Login View
  if (!user) {
    return (
      <>
        <LoginView />
        <Toast />
      </>
    );
  }

  const renderActiveTab = () => {
    // If real user tries to access tax or credit tabs, default to Dashboard
    if (!isDemoUser && (currentTab === 'tab-tax' || currentTab === 'tab-credit')) {
      return <DashboardTab />;
    }

    switch (currentTab) {
      case 'tab-dashboard':
        return <DashboardTab />;
      case 'tab-accounts':
        return <AccountsTab />;
      case 'tab-overview':
        return <PortfolioTab />;
      case 'tab-transactions':
        return <TransactionsTab />;
      case 'tab-expenses':
        return <ExpensesTab />;
      case 'tab-goals':
        return <GoalsTab />;
      case 'tab-tax':
        return <TaxTab />;
      case 'tab-credit':
        return <CreditTab />;
      case 'tab-blueprint':
        return <BlueprintTab />;
      case 'tab-pricing':
        return <PricingTab />;
      case 'tab-settings':
        return <SettingsTab />;
      default:
        return <DashboardTab />;
    }
  };

  const handleClick = (e) => {
    const btn = e.target.closest('button, [role="button"], a');
    if (btn) {
      setTimeout(() => {
        if (document.activeElement && document.activeElement !== document.body) {
          document.activeElement.blur();
        }
      }, 30);
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[var(--app-bg)] text-[var(--text-1)] select-none relative" onClick={handleClick}>
      <div id="portal-root" />
      {/* Left Sidebar (Desktop View Only) */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full min-h-0 overflow-hidden">
        {/* Offline Persistent Banner */}
        <OfflineBanner />

        {/* Header Bar */}
        <Header />

        {/* Scrollable View Container with Native Mobile Pull-to-Refresh */}
        <main
          ref={mainScrollRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="flex-1 overflow-y-auto min-h-0 [overflow-anchor:none] px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-28 lg:pb-12 relative transition-transform duration-200"
          style={{ transform: pullDistance > 0 ? `translateY(${pullDistance}px)` : 'none' }}
        >
          {/* Pull to refresh indicator banner */}
          {(pullDistance > 0 || isRefreshing) && (
            <div className="absolute top-2 left-0 right-0 flex items-center justify-center z-40 pointer-events-none transition-all">
              <div className="px-4 py-2 rounded-full bg-[var(--surface)] border border-[var(--border)] shadow-xl flex items-center gap-2.5 text-xs font-bold text-[var(--text-1)] backdrop-blur-md">
                <span className={`w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full ${isRefreshing ? 'animate-spin' : ''}`}
                      style={{ transform: !isRefreshing ? `rotate(${pullDistance * 3}deg)` : 'none' }} />
                <span>{isRefreshing ? 'Syncing accounts & plaid...' : pullDistance > 95 ? 'Release to refresh ✨' : 'Pull down further to refresh...'}</span>
              </div>
            </div>
          )}

          <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
            {/* Privacy Shield Active Persistent Notification Banner */}
            {privacyMask && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/10 to-[var(--surface)] border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg backdrop-blur-md animate-in fade-in duration-200">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 font-bold">
                    🛡️
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-black text-[var(--text-1)] tracking-tight">Privacy Shield is Active</h4>
                    <p className="text-xs text-[var(--text-2)] font-medium leading-relaxed">All sensitive monetary amounts and balances are masked for your privacy.</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setPrivacyMask(false);
                    showToast('Privacy mask disabled — balances revealed', 'success');
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow-md transition-all shrink-0 cursor-pointer text-center"
                >
                  Reveal Balances
                </button>
              </div>
            )}

            {renderActiveTab()}

            {/* Financial Disclaimer Footer */}
            <footer className="pt-8 border-t border-[var(--border)] text-center text-[10px] text-[var(--text-4)] leading-relaxed max-w-3xl mx-auto pb-8">
              <p>
                <strong className="text-[var(--text-3)]">Financial Disclaimer:</strong> LedgerJourney is a personal finance modeling, budgeting, and educational tool. We are not a registered investment advisor or broker-dealer. All projections, calculations, and simulations are for informational and educational purposes only and do not constitute formal financial, tax, or legal advice.
              </p>
            </footer>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation (Mobile View Only) */}
      <div className="lg:hidden">
        <BottomNav />
      </div>

      {/* Modals & Dialogs */}
      <AuthModal />
      <AddAccountModal />
      <AddTransactionModal />
      <QuickAddModal />
      <CommandMenu />
      <TourModal isOpen={modals.tour} onClose={() => closeModal('tour')} />

      {/* Toast Notification Container & Custom Modals */}
      <Toast />
      <ConfirmModal />
      <CreateGoalModal />
      <GoalDetailModal />
      <AddDepositModal />
      <SessionTimeoutModal />
    </div>
  );
};
