import React, { useState, useEffect, Component } from 'react';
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
import LoginScreen from './components/LoginScreen';
import { Shield, RotateCcw, AlertTriangle } from 'lucide-react';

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
  const { currentUser, resetAllData, isSimulationActive, toggleSimulation } = useApp();
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isDelegationOpen, setIsDelegationOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [messengerPreloadRisk, setMessengerPreloadRisk] = useState(null);

  useEffect(() => {
    setIsMobileNavOpen(false);
  }, [currentTab]);

  const navigateToReport = () => setCurrentTab('report');
  const navigateToRegister = () => setCurrentTab('register');
  const navigateToMessagesWithRisk = (riskId) => {
    setMessengerPreloadRisk(riskId);
    setCurrentTab('messages');
  };

  return (
    <div className="flex h-dvh bg-[#F4F7F5] overflow-hidden">
      
      {/* Sleek Dark Obsidian / Green Sidebar */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenDelegation={() => setIsDelegationOpen(true)}
        isMobileOpen={isMobileNavOpen}
        onCloseMobile={() => setIsMobileNavOpen(false)}
      />
      {isMobileNavOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setIsMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 md:hidden"
        />
      )}

      {/* Main Content Dashboard Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-dvh overflow-y-auto">
        
        {/* Top Header Bar */}
        <Header
          currentTab={currentTab}
          setCurrentTab={setCurrentTab}
          onOpenAuth={() => setIsAuthOpen(true)}
          onOpenDelegation={() => setIsDelegationOpen(true)}
          onToggleMobileNav={() => setIsMobileNavOpen((open) => !open)}
        />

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
        <div className="flex-1 min-w-0 p-3 sm:p-5 md:p-6 space-y-5">
          {currentTab === 'dashboard' && (
            <PublicDashboardView
              onNavigateToReport={navigateToReport}
              onNavigateToRegister={navigateToRegister}
            />
          )}

          {currentTab === 'register' && (
            <CentralRegisterView onDiscussRisk={navigateToMessagesWithRisk} />
          )}

          {currentTab === 'report' && (
            <RiskReportForm
              onComplete={() => setCurrentTab('my-reports')}
            />
          )}

          {currentTab === 'my-reports' && (
            <MyReportsView
              onNavigateToReport={navigateToReport}
            />
          )}

          {currentTab === 'review-queue' && (
            <ReviewQueueView />
          )}

          {currentTab === 'mitigation' && (
            <MitigationTrackerView />
          )}

          {currentTab === 'fraud' && (
            <FraudRegisterView />
          )}

          {currentTab === 'messages' && (
            <MessengerView defaultRiskRef={messengerPreloadRisk} />
          )}

          {currentTab === 'profile' && (
            <ProfileView />
          )}
        </div>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200 py-3 sm:py-4 px-3 sm:px-8 text-[10px] sm:text-xs text-gray-500 flex flex-col sm:flex-row items-center justify-between gap-3 mt-auto">
          <div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span className="font-semibold text-gray-700">Eagle Eye ERRMS v1.0</span>
            <span>•</span>
            <span>Internal Use Only</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
            <span>Whistleblower Identity Anonymity Enforced</span>
            <span>•</span>
            <button
              onClick={resetAllData}
              className="text-gray-400 hover:text-emerald-700 transition flex items-center space-x-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Data</span>
            </button>
          </div>
        </footer>

      </div>

      {/* Auth and Delegation Modals */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />

      <DelegationModal
        isOpen={isDelegationOpen}
        onClose={() => setIsDelegationOpen(false)}
      />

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
