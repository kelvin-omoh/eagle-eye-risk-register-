import React from 'react';
import { useApp } from '../context/AppContext';
import { 
  LayoutDashboard, 
  BookOpen, 
  PlusCircle, 
  FileText, 
  ShieldAlert, 
  CheckSquare, 
  Users, 
  AlertOctagon,
  Shield,
  KeyRound,
  ArrowRightLeft,
  ChevronRight,
  LogOut,
  MessageSquare,
  User
} from 'lucide-react';
import { canAccessFraudRegister, canAccessMitigationTracker, canReviewRisks } from '../utils/accessControl';

export default function Sidebar({
  currentTab = 'dashboard',
  setCurrentTab,
  onOpenAuth,
  onOpenDelegation,
  isAdminPanelAccount = false,
  onOpenAdminPanel,
  isMobileOpen = false,
  onCloseMobile,
}) {
  const { currentUser, logout, risks, fraudRecords, isSimulationActive, toggleSimulation, unreadMessagesCount = 0 } = useApp();

  const pendingReviewCount = risks.filter((r) => r.status === 'pending_review' || r.status === 'under_review').length;
  const myReportsCount = currentUser ? risks.filter((r) => r.reportedBy?.id === currentUser.id).length : 0;
  const publishedCount = risks.filter((r) => r.status === 'published').length;

  const isReviewer = canReviewRisks(currentUser);
  const isHead = Boolean(currentUser?.canManagePermissions);
  const hasMitigationAccess = canAccessMitigationTracker(currentUser, risks);
  const hasFraudAccess = canAccessFraudRegister(currentUser);
  const isUnverifiedHead =
    (currentUser?.role === 'Auditor Head' || currentUser?.role === 'Compliance Head') &&
    !currentUser?.canManagePermissions;

  const navItemClass = (isActive) =>
    `w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all ${
      isActive
        ? 'bg-slate-800 text-white font-semibold shadow-sm border border-slate-700/60'
        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/80 font-medium'
    }`;

  return (
    <aside onClickCapture={onCloseMobile} className={`fixed inset-y-0 left-0 z-40 w-60 bg-[#0B0F17] text-slate-300 flex flex-col shrink-0 border-r border-slate-800/80 h-dvh select-none transition-transform duration-200 lg:sticky lg:top-0 lg:z-30 lg:translate-x-0 ${
      isMobileOpen ? 'translate-x-0' : '-translate-x-full'
    }`}>
      
      {/* Brand Header */}
      <div className="h-14 px-4 border-b border-slate-800/70 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-sm font-bold">
            <Shield className="w-3.5 h-3.5" />
          </div>
          <div className="leading-tight">
            <span className="font-bold text-xs tracking-wider text-white block">EAGLE EYE</span>
            <span className="text-[10px] text-slate-500 font-medium tracking-tight">Risk Enterprise</span>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span className="text-[9px] font-mono uppercase bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700/80">
            v1.0
          </span>
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="p-3 border-b border-slate-800/50">
        <button
          onClick={() => setCurrentTab('report')}
          className="w-full flex items-center justify-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white py-2 px-3 rounded-lg text-xs font-semibold transition shadow-sm"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Report Risk</span>
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5 scrollbar-thin">
        
        {/* Core Workspace */}
        <div className="space-y-0.5">
          <div className="px-3 pb-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
            Workspace
          </div>

          <button
            onClick={() => setCurrentTab('dashboard')}
            className={navItemClass(currentTab === 'dashboard')}
          >
            <div className="flex items-center space-x-2.5">
              <LayoutDashboard className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span>Executive Dashboard</span>
            </div>
          </button>

          <button
            onClick={() => setCurrentTab('register')}
            className={navItemClass(currentTab === 'register')}
          >
            <div className="flex items-center space-x-2.5">
              <BookOpen className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span>Central Register</span>
            </div>
            <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">
              {publishedCount}
            </span>
          </button>

          <button
            onClick={() => setCurrentTab('my-reports')}
            className={navItemClass(currentTab === 'my-reports')}
          >
            <div className="flex items-center space-x-2.5">
              <FileText className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span>My Reports</span>
            </div>
            {myReportsCount > 0 && (
              <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">
                {myReportsCount}
              </span>
            )}
          </button>

          {/* Staff Messenger */}
          <button
            onClick={() => setCurrentTab('messages')}
            className={navItemClass(currentTab === 'messages')}
          >
            <div className="flex items-center space-x-2.5">
              <MessageSquare className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
              <span>Staff Messenger</span>
            </div>
            {unreadMessagesCount > 0 ? (
              <span className="bg-emerald-500 text-white font-mono text-[9px] font-bold px-1.5 py-0.2 rounded-full shadow-xs">
                {unreadMessagesCount}
              </span>
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/70"></span>
            )}
          </button>

          {/* Staff Profile */}
          <button
            onClick={() => setCurrentTab('profile')}
            className={navItemClass(currentTab === 'profile')}
          >
            <div className="flex items-center space-x-2.5">
              <User className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span>Staff Profile</span>
            </div>
          </button>
        </div>

        {/* Locked hint for heads who haven't verified yet */}
        {isUnverifiedHead && (
          <div className="space-y-0.5">
            <div className="px-3 pb-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
              Oversight
            </div>
            <button
              onClick={() => {
                const el = document.getElementById('head-verify');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                el?.querySelector('input')?.focus();
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 font-medium transition"
            >
              <div className="flex items-center space-x-2.5">
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>Verify head access to unlock</span>
              </div>
            </button>
          </div>
        )}

        {/* Oversight Section */}
        {isReviewer && (
          <div className="space-y-0.5">
            <div className="px-3 pb-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
              Oversight
            </div>

            <button
              onClick={() => setCurrentTab('review-queue')}
              className={navItemClass(currentTab === 'review-queue')}
            >
              <div className="flex items-center space-x-2.5">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                <span>Review & Publish</span>
              </div>
              {pendingReviewCount > 0 && (
                <span className="bg-amber-500/20 text-amber-300 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border border-amber-500/30">
                  {pendingReviewCount}
                </span>
              )}
            </button>

            {isHead && (
              <button
                onClick={onOpenDelegation}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-100 hover:bg-slate-900/80 font-medium transition"
              >
                <div className="flex items-center space-x-2.5">
                  <Users className="w-3.5 h-3.5 shrink-0" />
                  <span>Delegation</span>
                </div>
                <span className="text-[9px] uppercase tracking-wider bg-slate-800 text-slate-400 px-1.5 py-0.2 rounded font-mono">
                  Head
                </span>
              </button>
            )}

            {isAdminPanelAccount && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-amber-300 hover:text-amber-200 hover:bg-amber-500/10 font-medium transition"
              >
                <div className="flex items-center space-x-2.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  <span>Admin Panel</span>
                </div>
                <span className="text-[9px] uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-400/30 px-1.5 py-0.2 rounded font-mono">
                  Admin
                </span>
              </button>
            )}
          </div>
        )}

        {/* Governance & Operations */}
        {(hasMitigationAccess || hasFraudAccess) && (
          <div className="space-y-0.5">
            <div className="px-3 pb-1 text-[9px] font-bold uppercase tracking-wider text-slate-500">
              Operations
            </div>

            {hasMitigationAccess && (
              <button
                onClick={() => setCurrentTab('mitigation')}
                className={navItemClass(currentTab === 'mitigation')}
              >
                <div className="flex items-center space-x-2.5">
                  <CheckSquare className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span>Mitigation Tracker</span>
                </div>
              </button>
            )}

            {hasFraudAccess && (
              <button
                onClick={() => setCurrentTab('fraud')}
                className={navItemClass(currentTab === 'fraud')}
              >
                <div className="flex items-center space-x-2.5">
                  <AlertOctagon className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span>Fraud Register</span>
                </div>
                <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">
                  {fraudRecords.length}
                </span>
              </button>
            )}
          </div>
        )}

      </div>

      {/* User Identity Footer */}
      <div className="p-2.5 border-t border-slate-800/70 bg-[#070A0F]">
        <div className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-800/40 transition">
          <button
            type="button"
            onClick={() => setCurrentTab('profile')}
            className="flex items-center space-x-2 min-w-0 text-left flex-1"
            title="Edit My Profile & Photo"
          >
            <div className="w-7 h-7 rounded-full bg-slate-800 text-emerald-400 border border-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0 overflow-hidden">
              {currentUser?.profileImage ? (
                <img src={currentUser.profileImage} alt={currentUser.name} className="w-full h-full object-cover" />
              ) : (
                currentUser?.avatar || 'EE'
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-white truncate leading-tight hover:text-emerald-300 transition">{currentUser?.name}</p>
              <p className="text-[10px] text-slate-400 truncate mt-0.5">{currentUser?.role}</p>
            </div>
          </button>
          <div className="flex items-center space-x-1">
            <button
              onClick={onOpenAuth}
              title="Switch User Role"
              className="p-1.5 text-slate-400 hover:text-white rounded-md transition"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={logout}
              title="Sign Out of ERRMS"
              className="p-1.5 text-slate-400 hover:text-rose-400 rounded-md transition"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Tiny unobtrusive 500-Risk Demo Toggle */}
      <div className="px-3 py-1 bg-[#05070B] border-t border-slate-800/40 flex items-center justify-between text-[9px] text-slate-600">
        <span>ERRMS v1.0</span>
        <button
          onClick={() => toggleSimulation()}
          className="hover:text-slate-400 transition flex items-center space-x-1"
          title="Toggle 500-Risk Enterprise Demo Dataset"
        >
          <span className={`w-1.5 h-1.5 rounded-full ${isSimulationActive ? 'bg-emerald-500' : 'bg-slate-700'}`}></span>
          <span>{isSimulationActive ? '500-Demo On' : '500-Demo'}</span>
        </button>
      </div>

    </aside>
  );
}
