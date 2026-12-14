import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  useApp,
  isMessageUnreadForUser,
  getUserNotificationCutoffMs,
  getUserIdentifierSet,
} from '../context/AppContext';
import { canReviewRisks } from '../utils/accessControl';
import { 
  KeyRound, 
  ArrowRightLeft, 
  CheckCircle2, 
  AlertCircle, 
  Search, 
  Bell, 
  ChevronDown, 
  LogOut,
  MessageSquare,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Check,
  User,
  Menu,
  X
} from 'lucide-react';

export default function Header({
  currentTab = 'dashboard',
  setCurrentTab,
  onOpenAuth,
  onOpenDelegation,
  isAdminPanelAccount = false,
  onOpenAdminPanel,
  onToggleMobileNav,
}) {
  const { 
    currentUser, 
    risks = [], 
    messages = [],
    markConversationAsRead,
    dismissNotifications,
    markUserNotificationRead,
    toast, 
    logout, 
    unreadMessagesCount = 0 
  } = useApp();

  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  // Close notification menu whenever active user switches so no stale open menu carries over
  useEffect(() => {
    setNotifOpen(false);
    setUserDropdownOpen(false);
  }, [currentUser?.id]);

  // Close dropdowns when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
        setUserDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const safeTab = currentTab || 'dashboard';
  const myIds = useMemo(() => getUserIdentifierSet(currentUser), [currentUser]);
  const dismissedIds = useMemo(
    () => (Array.isArray(currentUser?.dismissedNotifs) ? currentUser.dismissedNotifs : []),
    [currentUser?.dismissedNotifs]
  );

  // 1. Personal notifications strictly stored on this user's own account
  const personalNotifications = useMemo(() => {
    if (!currentUser || !Array.isArray(currentUser.notifications)) return [];
    return currentUser.notifications.filter((n) => !n.read).slice(0, 8);
  }, [currentUser]);

  // 2. Unread messages strictly addressed to this user (DMs to them or channel posts after they joined)
  const unreadMessageItems = useMemo(() => {
    if (!currentUser) return [];
    return messages
      .filter((m) => isMessageUnreadForUser(m, currentUser))
      .slice(-5)
      .reverse();
  }, [messages, currentUser]);

  // 3. Pending review items strictly for authorized Reviewers (excluding their own submissions & already-notified items)
  const unseenPendingRisks = useMemo(() => {
    if (!canReviewRisks(currentUser)) return [];
    const notifiedRiskIds = new Set(personalNotifications.map((n) => n.riskId).filter(Boolean));
    return (risks || []).filter((r) => {
      if (r.status !== 'pending_review' && r.status !== 'under_review') return false;
      if (r.reportedBy?.id && myIds.includes(String(r.reportedBy.id))) return false;
      if (dismissedIds.includes(`pending_${r.id}`)) return false;
      if (notifiedRiskIds.has(r.id)) return false;
      return true;
    });
  }, [risks, currentUser, personalNotifications, myIds, dismissedIds]);

  // 4. Newly published risks that occurred AFTER this user joined (never old pre-seeded global records)
  const recentPublishedRisks = useMemo(() => {
    if (!currentUser) return [];
    const cutoffMs = getUserNotificationCutoffMs(currentUser);
    const notifiedRiskIds = new Set(personalNotifications.map((n) => n.riskId).filter(Boolean));
    return (risks || [])
      .filter((r) => {
        if (r.status !== 'published') return false;
        if (dismissedIds.includes(r.id)) return false;
        if (notifiedRiskIds.has(r.id)) return false;
        if (r.reportedBy?.id && myIds.includes(String(r.reportedBy.id))) return false;
        const pubMs = r.publishedAt ? new Date(r.publishedAt).getTime() : 0;
        if (!pubMs || pubMs < cutoffMs) return false;
        if (currentUser.name && String(r.publishedBy || '').includes(currentUser.name)) return false;
        return true;
      })
      .slice(0, 4);
  }, [risks, currentUser, personalNotifications, dismissedIds]);

  const totalNotifCount =
    personalNotifications.length +
    unreadMessageItems.length +
    recentPublishedRisks.length +
    (unseenPendingRisks.length > 0 ? 1 : 0);

  const handleMarkAllRead = () => {
    unreadMessageItems.forEach((m) => {
      markConversationAsRead(m.channelId || m.senderId);
    });
    const newlyDismissed = [
      ...recentPublishedRisks.map((r) => r.id),
      ...unseenPendingRisks.map((r) => `pending_${r.id}`),
    ];
    if (dismissNotifications) {
      dismissNotifications(newlyDismissed, true);
    }
  };

  const tabMetadata = {
    dashboard: {
      section: 'Overview',
      title: 'Executive Dashboard',
    },
    register: {
      section: 'Records',
      title: 'Central Risk Register',
    },
    report: {
      section: 'Disclosures',
      title: 'Submit Risk Report',
    },
    'my-reports': {
      section: 'Disclosures',
      title: 'My Submitted Reports',
    },
    'review-queue': {
      section: 'Oversight',
      title: 'Review & Publish Queue',
    },
    mitigation: {
      section: 'Operations',
      title: 'Mitigation Tracker',
    },
    fraud: {
      section: 'Enforcement',
      title: 'Fraud & Incidents',
    },
    messages: {
      section: 'Collaboration',
      title: 'Staff Messenger & Internal Comms',
    },
    profile: {
      section: 'Account',
      title: 'My Staff Profile',
    },
  };

  const meta = tabMetadata[safeTab] || {
    section: 'Workspace',
    title: 'Executive Dashboard',
  };

  return (
    <>
      <header className="h-14 min-h-14 bg-white border-b border-slate-200/90 sticky top-0 z-30 px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-2">
        
        {/* Left: Breadcrumbs & Clean Title */}
        <div className="flex min-w-0 items-center space-x-2">
          <button
            type="button"
            onClick={onToggleMobileNav}
            aria-label="Open navigation menu"
            className="lg:hidden shrink-0 p-2 -ml-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="hidden sm:inline text-[11px] font-medium text-slate-400">{meta.section}</span>
          <span className="hidden sm:inline text-slate-300">/</span>
          <h1 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight truncate">
            {meta.title}
          </h1>
        </div>

        {/* Right Utility Bar */}
        <div className="flex shrink-0 items-center space-x-1 sm:space-x-2.5">
          
          {/* Quick Search */}
          <div className="relative hidden md:block">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Quick search risks... (⌘K)"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              className="w-40 lg:w-52 text-xs pl-8 pr-3 py-1 bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-slate-400 focus:bg-white text-slate-700 placeholder-slate-400 transition"
            />
          </div>

          {/* Delegation Action (For Heads) */}
          {currentUser?.canManagePermissions && (
            <button
              onClick={onOpenDelegation}
              className="text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 px-2.5 py-1 rounded-md transition flex items-center space-x-1"
              title="Assign review and publishing permissions"
            >
              <KeyRound className="w-3 h-3 text-emerald-700" />
              <span className="hidden sm:inline">Delegation</span>
            </button>
          )}

          {/* Unified Interactive Notifications Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((prev) => !prev);
                setUserDropdownOpen(false);
              }}
              title="Notifications (Published Risks & Messages)"
              className={`p-1.5 rounded-lg transition relative flex items-center ${
                notifOpen
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
              }`}
            >
              <Bell className="w-4 h-4" />
              {totalNotifCount > 0 && (
                <span className=" -top-0.5 -right-0.5 absolute min-w-[16px] h-4 px-1 rounded-full bg-emerald-600 text-white text-[9px] font-bold font-mono flex items-center justify-center ring-2 ring-white">
                  {totalNotifCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <>
                {/* Mobile Dimmed Backdrop */}
                <div
                  onClick={() => setNotifOpen(false)}
                  className="sm:hidden fixed inset-0 bg-slate-950/40 backdrop-blur-[1px] z-40"
                />

                <div className="fixed inset-x-3 top-16 max-h-[calc(100dvh-9.5rem)] flex flex-col sm:block sm:inset-auto sm:absolute sm:right-0 sm:top-auto sm:mt-2 sm:w-96 sm:max-h-none bg-white rounded-2xl shadow-2xl border border-slate-200 z-50 overflow-hidden text-xs animate-in fade-in">
                  {/* Notification Header */}
                  <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
                    <div className="flex items-center space-x-2">
                      <Bell className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="font-bold text-xs">Notifications</span>
                      {totalNotifCount > 0 && (
                        <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-mono text-[10px] px-1.5 py-0.2 rounded-full">
                          {totalNotifCount} New
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-2.5">
                      {totalNotifCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-[10px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center space-x-1"
                        >
                          <Check className="w-3 h-3" />
                          <span>Mark all read</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        aria-label="Close notifications"
                        className="sm:hidden text-slate-400 hover:text-white p-1 -mr-1 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Notification Feed */}
                  <div className="flex-1 overflow-y-auto sm:max-h-96 divide-y divide-slate-100">
                  
                  {/* 0. Personal User-Targeted Notifications */}
                  {personalNotifications.map((notif) => (
                    <button
                      key={notif.id}
                      onClick={() => {
                        if (markUserNotificationRead) markUserNotificationRead(notif.id);
                        setNotifOpen(false);
                        if (setCurrentTab && notif.targetTab) setCurrentTab(notif.targetTab);
                      }}
                      className="w-full text-left p-3.5 hover:bg-emerald-50/40 transition flex items-start space-x-3"
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200/70 flex items-center justify-center shrink-0 mt-0.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 truncate">{notif.title}</span>
                          {notif.timestamp && (
                            <span className="text-[9px] text-slate-400 shrink-0">
                              {new Date(notif.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{notif.body}</p>
                      </div>
                    </button>
                  ))}

                  {/* 1. Review Queue Alert (strictly for authorized reviewers) */}
                  {canReviewRisks(currentUser) && unseenPendingRisks.length > 0 && (
                    <button
                      onClick={() => {
                        if (dismissNotifications) {
                          dismissNotifications(unseenPendingRisks.map((r) => `pending_${r.id}`));
                        }
                        setNotifOpen(false);
                        setCurrentTab && setCurrentTab('review-queue');
                      }}
                      className="w-full text-left p-3.5 hover:bg-amber-50/50 transition flex items-start space-x-3 bg-amber-50/30"
                    >
                      <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">Pending Audit Review</span>
                          <span className="text-[10px] font-mono font-bold text-amber-700 bg-amber-100 px-1.5 py-0.2 rounded">
                            {unseenPendingRisks.length} Pending
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Submitted risk reports awaiting calibration and publication.
                        </p>
                      </div>
                    </button>
                  )}

                  {/* 2. Unread Messages */}
                  {unreadMessageItems.map((msg) => (
                    <button
                      key={msg.id}
                      onClick={() => {
                        markConversationAsRead(msg.channelId || msg.senderId);
                        setNotifOpen(false);
                        setCurrentTab && setCurrentTab('messages');
                      }}
                      className="w-full text-left p-3.5 hover:bg-emerald-50/40 transition flex items-start space-x-3"
                    >
                      <div className="w-7 h-7 rounded-full bg-slate-900 text-emerald-400 font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                        {msg.senderAvatar || msg.senderName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 truncate flex items-center space-x-1">
                            <span>{msg.senderName}</span>
                            <span className="text-[9px] font-semibold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded">
                              Message
                            </span>
                          </span>
                          <span className="text-[9px] text-slate-400 shrink-0 ml-1">
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 truncate mt-0.5">{msg.content}</p>
                        <span className="text-[10px] text-emerald-700 font-medium mt-0.5 block">
                          {msg.channelId ? `In #${msg.channelId.replace('channel-', '')}` : 'Direct Message • Click to reply'}
                        </span>
                      </div>
                    </button>
                  ))}

                  {/* 3. Newly Published Risks */}
                  {recentPublishedRisks.map((risk) => (
                    <button
                      key={risk.id}
                      onClick={() => {
                        if (dismissNotifications) dismissNotifications([risk.id]);
                        setNotifOpen(false);
                        setCurrentTab && setCurrentTab('register');
                      }}
                      className="w-full text-left p-3.5 hover:bg-slate-50 transition flex items-start space-x-3"
                    >
                      <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center shrink-0 mt-0.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-[10px] text-slate-800 bg-slate-100 px-1.5 py-0.2 rounded">
                            {risk.id}
                          </span>
                          <span className="text-[9px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded">
                            Published Risk
                          </span>
                        </div>
                        <p className="font-semibold text-slate-800 text-[11px] truncate mt-1">
                          {risk.title}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {risk.category} • Severity: {risk.riskLevel || 'Medium'}
                        </p>
                      </div>
                    </button>
                  ))}

                  {totalNotifCount === 0 && (
                    <div className="p-8 text-center text-slate-400">
                      <Bell className="w-6 h-6 mx-auto mb-1.5 text-slate-300" />
                      <p className="text-xs font-semibold text-slate-600">All Caught Up</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        No unread messages or new published risks.
                      </p>
                    </div>
                  )}

                </div>

                {/* Footer */}
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] shrink-0">
                  <button
                    onClick={() => {
                      setNotifOpen(false);
                      setCurrentTab && setCurrentTab('messages');
                    }}
                    className="font-semibold text-emerald-700 hover:text-emerald-800 flex items-center space-x-1"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>Open Messenger</span>
                  </button>
                  <button
                    onClick={() => {
                      setNotifOpen(false);
                      setCurrentTab && setCurrentTab('register');
                    }}
                    className="font-semibold text-slate-600 hover:text-slate-900"
                  >
                    View Central Register →
                  </button>
                </div>
              </div>
              </>
            )}
          </div>

          <div className="hidden sm:block h-4 w-px bg-slate-200"></div>

          {/* User Account Capsule */}
          {currentUser ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setUserDropdownOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center space-x-2 py-1 px-1.5 rounded-md hover:bg-slate-50 border border-transparent hover:border-slate-200 transition text-left"
              >
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white font-bold text-[10px] flex items-center justify-center shrink-0 overflow-hidden">
                  {currentUser.profileImage ? (
                    <img src={currentUser.profileImage} alt={currentUser.name} className="w-full h-full object-cover" />
                  ) : (
                    currentUser.avatar || 'EE'
                  )}
                </div>
                <span className="text-xs font-semibold text-slate-800 hidden sm:inline max-w-[100px] truncate">
                  {currentUser.name.split(' ')[0]}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] bg-white rounded-xl shadow-xl border border-slate-200 py-1 z-50 text-xs animate-in fade-in">
                  <div className="px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/50">
                    <p className="font-bold text-slate-900">{currentUser.name}</p>
                    <p className="text-emerald-700 font-semibold text-[11px] mt-0.5">{currentUser.role}</p>
                    <p className="text-slate-400 text-[10px] mt-0.5 font-mono">{currentUser.staffId} • {currentUser.branch}</p>
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        setCurrentTab && setCurrentTab('profile');
                      }}
                      className="w-full text-left px-3.5 py-1.5 text-slate-700 hover:bg-slate-50 font-medium flex items-center space-x-2"
                    >
                      <User className="w-3.5 h-3.5 text-emerald-600" />
                      <span>My Profile & Photo</span>
                    </button>

                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        onOpenAuth();
                      }}
                      className="w-full text-left px-3.5 py-1.5 text-slate-700 hover:bg-slate-50 font-medium flex items-center space-x-2"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 text-slate-400" />
                      <span>Switch User / Role</span>
                    </button>

                    {currentUser.canManagePermissions && (
                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onOpenDelegation();
                        }}
                        className="w-full text-left px-3.5 py-1.5 text-slate-700 hover:bg-slate-50 font-medium flex items-center space-x-2"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Manage Delegations</span>
                      </button>
                    )}

                    {isAdminPanelAccount && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onOpenAdminPanel && onOpenAdminPanel();
                        }}
                        className="w-full text-left px-3.5 py-1.5 text-amber-800 hover:bg-amber-50 font-medium flex items-center space-x-2"
                      >
                        <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                        <span>Admin Panel</span>
                      </button>
                    )}
                  </div>

                  <div className="border-t border-slate-100 pt-1">
                    <button
                      onClick={() => {
                        setUserDropdownOpen(false);
                        logout();
                      }}
                      className="w-full text-left px-3.5 py-1.5 text-red-600 hover:bg-red-50 font-medium flex items-center space-x-2"
                    >
                      <LogOut className="w-3.5 h-3.5 text-red-500" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="bg-emerald-600 text-white px-3 py-1 rounded-md text-xs font-semibold"
            >
              Sign In
            </button>
          )}

        </div>
      </header>

      {/* Floating Toast */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 z-50 sm:max-w-sm animate-in slide-in-from-bottom-5">
          <div
            className={`flex items-start space-x-2.5 p-3 rounded-lg border text-xs font-medium shadow-lg ${
              toast.type === 'error'
                ? 'bg-white text-slate-800 border-red-200'
                : 'bg-slate-900 text-white border-slate-800'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            )}
            <p className="leading-snug">{toast.message}</p>
          </div>
        </div>
      )}
    </>
  );
}
