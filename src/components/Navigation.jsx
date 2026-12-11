import React from 'react';
import { useApp } from '../context/AppContext';
import { canReviewRisks } from '../utils/accessControl';
import { 
  LayoutDashboard, 
  BookOpen, 
  PlusCircle, 
  FileText, 
  ShieldAlert, 
  CheckSquare, 
  Users, 
  AlertOctagon 
} from 'lucide-react';

export default function Navigation({ currentTab, setCurrentTab }) {
  const { currentUser, risks, fraudRecords } = useApp();

  const pendingReviewCount = risks.filter((r) => r.status === 'pending_review' || r.status === 'under_review').length;
  const myReportsCount = currentUser ? risks.filter((r) => r.reportedBy?.id === currentUser.id).length : 0;
  const publishedCount = risks.filter((r) => r.status === 'published').length;

  const tabs = [
    {
      id: 'dashboard',
      label: 'Executive Dashboard',
      icon: LayoutDashboard,
      public: true,
      badge: null,
    },
    {
      id: 'register',
      label: 'Central Risk Register',
      icon: BookOpen,
      public: true,
      badge: publishedCount,
      badgeColor: 'bg-emerald-100 text-emerald-800',
    },
    {
      id: 'report',
      label: 'Report a Risk',
      icon: PlusCircle,
      public: true,
      highlight: true,
    },
    {
      id: 'my-reports',
      label: 'My Submitted Reports',
      icon: FileText,
      public: true,
      badge: myReportsCount,
      badgeColor: 'bg-gray-100 text-gray-800',
    },
    {
      id: 'review-queue',
      label: 'Review & Publish Queue',
      icon: ShieldAlert,
      reviewerOnly: true,
      badge: pendingReviewCount,
      badgeColor: 'bg-amber-100 text-amber-900 font-bold border border-amber-300',
    },
    {
      id: 'mitigation',
      label: 'Mitigation Tracker',
      icon: CheckSquare,
      public: true,
    },
    {
      id: 'fraud',
      label: 'Fraud & Incidents',
      icon: AlertOctagon,
      public: true,
      badge: fraudRecords.length,
      badgeColor: 'bg-red-100 text-red-800',
    },
    {
      id: 'delegation',
      label: 'Staff Delegation',
      icon: Users,
      adminOnly: true,
    },
  ];

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-16 z-30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex space-x-1 overflow-x-auto py-2 scrollbar-none">
          {tabs.map((tab) => {
            // Check reviewer only tab visibility
            if (tab.reviewerOnly && !canReviewRisks(currentUser)) {
              return null;
            }
            // Check admin / delegation only tab
            if (tab.adminOnly && !currentUser?.canManagePermissions) {
              return null;
            }

            const Icon = tab.icon;
            const isActive = currentTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setCurrentTab(tab.id)}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-brand-dark text-white shadow-sm'
                    : tab.highlight
                    ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : tab.highlight ? 'text-emerald-600' : 'text-gray-500'}`} />
                <span>{tab.label}</span>
                {tab.badge !== null && tab.badge > 0 && (
                  <span
                    className={`ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] ${
                      isActive ? 'bg-emerald-500 text-white' : tab.badgeColor || 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
