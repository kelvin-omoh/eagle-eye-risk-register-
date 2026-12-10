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
  const { currentUser, resetAllData, isSimulationActive, toggleSimulation, unreadMessagesCount = 0, firebaseStatus, firebaseError } = useApp();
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
    <div className="flex h-dvh bg-[#F4F7F5] overflow-x-hidden overflow-y-hidden">
      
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
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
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

        {/* Firebase Connection / Configuration Warning Banner */}
        {(firebaseStatus === 'unconfigured' || firebaseStatus === 'error') && (
          <div className="bg-amber-50 border-b border-amber-200 px-3 sm:px-6 py-2 flex items-center justify-between gap-3 text-[11px] text-amber-900">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span>
                <strong>Firebase Not Syncing:</strong>{' '}
                {firebaseStatus === 'unconfigured'
                  ? 'Add your VITE_FIREBASE_* keys to .env.local to connect Cloud Firestore. Currently using local browser cache.'
                  : firebaseError || 'Cloud Firestore access error. Check your Firestore security rules.'}
              </span>
            </div>
          </div>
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

      {/* Mobile Bottom Navigation Bar */}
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
