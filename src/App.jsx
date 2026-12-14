import React, { useState, useEffect, useRef, Component } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import PublicDashboardView from './components/PublicDashboardView';
import CentralRegisterView from './components/CentralRegisterView';
import RiskReportForm from './components/RiskReportForm';
import MyReportsView from './components/MyReportsView';
import ReviewQueueView from './components/ReviewQueueView';
import MitigationTrackerView from './components/MitigationTrackerView';
import FraudRegisterView from './components/FraudRegisterView';
import MessengerView from './components/MessengerView';
import ProfileView from './components/ProfileView';
import AuthModal from './components/AuthModal';
import DelegationModal from './components/DelegationModal';
import AdminPanelModal from './components/AdminPanelModal';
import LoginScreen from './components/LoginScreen';
import { canAccessWorkspaceTab } from './utils/accessControl';
import { 
  Shield, 
  RotateCcw, 
  AlertTriangle, 
  LayoutDashboard, 
  BookOpen, 
  PlusCircle, 
  MessageSquare, 
  User 
} from 'lucide-react';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('App Error caught by ErrorBoundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
          <div className="bg-white p-8 rounded-2xl border border-slate-200 max-w-md shadow-xl space-y-4">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Application Error Encountered</h2>
            <p className="text-xs text-slate-500">
              {this.state.error?.message || 'A runtime error occurred in the component tree.'}
            </p>
            <button
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-lg text-xs font-semibold shadow-sm transition"
            >
              Reset Cache & Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function DashboardLayout() {
  const {
    currentUser,
    risks,
    resetAllData,
    isSimulationActive,
    toggleSimulation,
    unreadMessagesCount = 0,
    verifyHeadAccessWithCompanyCode,
  } = useApp();
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isDelegationOpen, setIsDelegationOpen] = useState(false);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [messengerPreloadRisk, setMessengerPreloadRisk] = useState(null);
  const [headVerifyCode, setHeadVerifyCode] = useState('');
  const [isVerifyingHead, setIsVerifyingHead] = useState(false);
  const mainScrollRef = useRef(null);
  const safeCurrentTab = canAccessWorkspaceTab(currentTab, currentUser, risks)
    ? currentTab
    : 'dashboard';
  const isAdminPanelAccount =
    String(currentUser?.email || '').trim().toLowerCase() === 'admin@gmail.com';
  const isUnverifiedHead =
    (currentUser?.role === 'Auditor Head' || currentUser?.role === 'Compliance Head') &&
    !currentUser?.canManagePermissions;

  useEffect(() => {
    if (safeCurrentTab !== currentTab) {
      setCurrentTab(safeCurrentTab);
    }
    setIsMobileNavOpen(false);
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    window.scrollTo(0, 0);
  }, [currentTab, safeCurrentTab]);

  const navigateToReport = () => setCurrentTab('report');
  const navigateToRegister = () => setCurrentTab('register');
  const navigateToMessagesWithRisk = (riskId) => {
    setMessengerPreloadRisk(riskId);
    setCurrentTab('messages');
  };

  const handleVerifyHead = async (e) => {
    e.preventDefault();
    if (!verifyHeadAccessWithCompanyCode) return;
    setIsVerifyingHead(true);
    try {
      const res = await verifyHeadAccessWithCompanyCode(headVerifyCode);
      if (res?.success) {
        setHeadVerifyCode('');
      }
    } finally {
      setIsVerifyingHead(false);
    }
  };

  return (
    <div className="flex h-dvh bg-[#F4F7F5] overflow-x-hidden overflow-y-hidden">
      
      {/* Sleek Dark Obsidian / Green Sidebar */}
      <Sidebar
        currentTab={safeCurrentTab}
        setCurrentTab={setCurrentTab}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenDelegation={() => setIsDelegationOpen(true)}
        isAdminPanelAccount={isAdminPanelAccount}
        onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
        isMobileOpen={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
      />
      {isMobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setIsMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
        />
      )}

      {/* Main Content Dashboard Area */}
      <div ref={mainScrollRef} className="flex-1 flex flex-col min-w-0 min-h-0 h-dvh overflow-y-auto">
        
        {/* Top Header Bar */}
        <Header
          currentTab={safeCurrentTab}
          setCurrentTab={setCurrentTab}
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenDelegation={() => setIsDelegationOpen(true)}
          isAdminPanelAccount={isAdminPanelAccount}
          onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
          onToggleMobileNav={() => setIsMobileNavOpen((open) => !open)}
        />

        {/* Company Code Verification Prompt for Unverified Head Accounts */}
        {isUnverifiedHead && (
          <form
            id="head-verify"
            onSubmit={handleVerifyHead}
            className="sticky top-14 z-20 bg-amber-50 border-b border-amber-200 px-3 sm:px-6 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
          >
            <span className="text-amber-900 font-medium leading-snug">
              <strong>Head verification required:</strong>
              <span className="hidden sm:inline"> Enter your Company Code to unlock {currentUser.role} oversight &amp; delegation permissions.</span>
              <span className="sm:hidden"> Enter your Company Code to unlock.</span>
            </span>
            <div className="flex items-center gap-2 sm:shrink-0">
              <input
                type="password"
                value={headVerifyCode}
                onChange={(e) => setHeadVerifyCode(e.target.value)}
                placeholder="Company Code"
                className="flex-1 min-w-0 sm:flex-none px-2.5 py-1.5 rounded-md border border-amber-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-600"
                required
              />
              <button
                type="submit"
                disabled={isVerifyingHead}
                className="shrink-0 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-50"
              >
                {isVerifyingHead ? 'Verifying...' : 'Verify & Unlock'}
              </button>
            </div>
          </form>
        )}

        {/* Enterprise Simulation Active Banner (Compact) */}
        {isSimulationActive && (
          <div className="bg-slate-900 text-slate-200 px-3 sm:px-6 py-2 flex items-center justify-between gap-3 text-xs border-b border-slate-800">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
              <span className="font-medium text-slate-300">
                <strong>Simulation Active:</strong> 52 users across 12 branches • 500 risk reports loaded.
              </span>
            </div>
            <button
              onClick={() => toggleSimulation(false)}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline shrink-0 ml-4"
            >
              Reset to Baseline
            </button>
          </div>
        )}

        {/* Tab Specific Content */}
        <div className="flex-1 min-w-0 p-2.5 sm:p-5 md:p-6 pb-20 md:pb-6 space-y-4 sm:space-y-5">
          {safeCurrentTab === 'dashboard' && (
            <PublicDashboardView
              onNavigateToReport={navigateToReport}
              onNavigateToRegister={navigateToRegister}
            />
          )}

          {safeCurrentTab === 'register' && (
            <CentralRegisterView onDiscussRisk={navigateToMessagesWithRisk} />
          )}

          {safeCurrentTab === 'report' && (
            <RiskReportForm
              onComplete={() => setCurrentTab('my-reports')}
            />
          )}

          {safeCurrentTab === 'my-reports' && (
            <MyReportsView
              onNavigateToReport={navigateToReport}
            />
          )}

          {safeCurrentTab === 'review-queue' && (
            <ReviewQueueView />
          )}

          {safeCurrentTab === 'mitigation' && (
            <MitigationTrackerView />
          )}

          {safeCurrentTab === 'fraud' && (
            <FraudRegisterView />
          )}

          {safeCurrentTab === 'messages' && (
            <MessengerView defaultRiskRef={messengerPreloadRisk} />
          )}

          {safeCurrentTab === 'profile' && (
            <ProfileView />
          )}
        </div>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200 py-3 sm:py-4 px-3 sm:px-8 text-[10px] sm:text-xs text-gray-500 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 mt-auto">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span className="font-semibold text-gray-700">Eagle Eye ERRMS v1.0</span>
            <span>•</span>
            <span>Internal Use Only</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
            <span>Whistleblower Identity Anonymity Enforced</span>
            <span>•</span>
            {currentUser?.canManagePermissions && (
              <button
                onClick={resetAllData}
                className="text-gray-400 hover:text-emerald-700 transition flex items-center space-x-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Data</span>
              </button>
            )}
          </div>
        </footer>

      </div>

      {/* Auth and Delegation Modals */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      <DelegationModal
        isOpen={isDelegationOpen && Boolean(currentUser?.canManagePermissions)}
        onClose={() => setIsDelegationOpen(false)}
      />

      <AdminPanelModal
        isOpen={isAdminPanelOpen && isAdminPanelAccount}
        onClose={() => setIsAdminPanelOpen(false)}
        isAdminPanelAccount={isAdminPanelAccount}
      />

      {/* Mobile Bottom Navigation Bar */}
      {!(currentTab === 'messages') && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1 py-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around">
        <button
          type="button"
          onClick={() => setCurrentTab('dashboard')}
          className={`flex-1 min-w-0 flex flex-col items-center justify-center px-1 py-1 rounded-xl text-[10px] font-semibold transition ${
            currentTab === 'dashboard' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span className="truncate">Home</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('register')}
          className={`flex-1 min-w-0 flex flex-col items-center justify-center px-1 py-1 rounded-xl text-[10px] font-semibold transition ${
            currentTab === 'register' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <BookOpen className="w-4 h-4 mb-0.5" />
          <span className="truncate">Register</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('report')}
          className="flex-1 min-w-0 flex flex-col items-center justify-center px-1 py-1 -mt-4"
        >
          <div className="w-10 h-10 rounded-full bg-emerald-600 text-white shadow-md flex items-center justify-center ring-4 ring-white">
            <PlusCircle className="w-5 h-5" />
          </div>
          <span className="text-[10px] font-semibold text-emerald-700 mt-0.5 truncate">Report</span>
        </button>

        <button
          type="button"
          onClick={() => setCurrentTab('messages')}
          className={`relative flex-1 min-w-0 flex flex-col items-center justify-center px-1 py-1 rounded-xl text-[10px] font-semibold transition ${
            currentTab === 'messages' ? 'text-emerald-700' : 'text-slate-500'
          }`}
        >
          <MessageSquare className="w-4 h-4 mb-0.5" />
          {unreadMessagesCount > 0 && (
            <span className="absolute top-0.5 right-3.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white"></span>
          )}
          <span className="truncate">Chat</span>
        </button>

          <button
            type="button"
            onClick={() => setCurrentTab('profile')}
            className={`flex-1 min-w-0 flex flex-col items-center justify-center px-1 py-1 rounded-xl text-[10px] font-semibold transition ${
              currentTab === 'profile' ? 'text-emerald-700' : 'text-slate-500'
            }`}
          >
            <User className="w-4 h-4 mb-0.5" />
            <span className="truncate">Profile</span>
          </button>
        </nav>
      )}

    </div>
  );
}

function AppContent() {
  const { currentUser } = useApp();

  if (!currentUser) {
    return <LoginScreen />;
  }

  return <DashboardLayout />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
