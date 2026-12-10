import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Shield, Check, Lock, ChevronRight, X, Search, Sparkles, ArrowUpDown } from 'lucide-react';
import { STAFF_TYPES } from '../data/mockData';

export default function AuthModal({ isOpen, onClose }) {
  const { users, currentUser, loginUser, isSimulationActive, toggleSimulation } = useApp();
  const [filterRole, setFilterRole] = useState('all');
  const [searchUser, setSearchUser] = useState('');
  const [sortOrder, setSortOrder] = useState('az'); // 'az' | 'za'

  if (!isOpen) return null;

  const handleSelectUser = (userId) => {
    loginUser(userId);
    onClose();
  };

  const filteredUsers = users
    .filter((u) => {
      const q = searchUser.toLowerCase();
      const matchesSearch =
        (u.name || '').toLowerCase().includes(q) ||
        (u.role || '').toLowerCase().includes(q) ||
        (u.branch || '').toLowerCase().includes(q) ||
        (u.staffId || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (filterRole === 'all') return true;
      if (filterRole === 'leadership') return u.role.includes('Head');
      if (filterRole === 'auditors') return u.role.includes('Auditor');
      if (filterRole === 'management') return u.role.includes('Manager');
      if (filterRole === 'specialized') return u.role.includes('Enforcement') || u.role.includes('HR');
      if (filterRole === 'staff') return u.role.includes('Staff');
      return true;
    })
    .sort((a, b) => {
      const nameA = (a.name || '').trim();
      const nameB = (b.name || '').trim();
      return sortOrder === 'za'
        ? nameB.localeCompare(nameA, undefined, { sensitivity: 'base' })
        : nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden text-xs">
        
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">Switch User Account</h3>
              <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                {users.length} Total Users Available
              </span>
            </div>
            <p className="text-slate-500 text-[11px] mt-0.5">
              Select any staff profile to test roles, workflows, and review permissions
            </p>
          </div>
          {currentUser && (
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 shrink-0">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Search & Filter Toolbar */}
        <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-100 space-y-2">
          <div className="flex items-center space-x-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Find staff by name, email, role, staff ID or branch..."
                value={searchUser}
                onChange={(e) => setSearchUser(e.target.value)}
                className="w-full text-xs pl-8 pr-3 py-2 sm:py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'az' ? 'za' : 'az'))}
              className="shrink-0 px-2.5 py-2 sm:py-1.5 border border-slate-200 rounded-lg bg-white hover:border-emerald-500 text-slate-700 font-semibold flex items-center space-x-1 transition"
              title="Toggle A–Z / Z–A sorting"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-emerald-600" />
              <span>{sortOrder === 'az' ? 'A–Z' : 'Z–A'}</span>
            </button>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pt-0.5">
            {[
              { id: 'all', label: `All (${users.length})` },
              { id: 'leadership', label: 'Heads' },
              { id: 'auditors', label: 'Auditors' },
              { id: 'management', label: 'Branch / Area / Regional Managers' },
              { id: 'specialized', label: 'Enforcement & HR' },
              { id: 'staff', label: 'Branch Staff' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setFilterRole(cat.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition ${
                  filterRole === cat.id
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'text-slate-600 hover:bg-slate-200 bg-white border border-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* User List */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-2 flex-1">
          {filteredUsers.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              No staff members match your search criteria.
            </div>
          ) : (
            filteredUsers.map((user) => {
              const isCurrent = currentUser?.id === user.id;

              return (
                <div
                  key={user.id}
                  onClick={() => handleSelectUser(user.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition flex items-center justify-between ${
                    isCurrent
                      ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-400'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200">
                      {user.avatar}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <p className="font-bold text-slate-900 truncate">{user.name}</p>
                        {currentUser?.canReviewAndPublish && user.canReviewAndPublish && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.2 rounded">
                            Reviewer
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-slate-400">
                          {user.staffId}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {user.role} • {user.branch}
                      </p>
                    </div>
                  </div>

                  <div className="text-slate-400 shrink-0">
                    {isCurrent ? (
                      <span className="text-emerald-700 font-bold text-xs">Active</span>
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer with Simulation Quick Switch */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <button
            onClick={() => toggleSimulation()}
            className="flex items-center space-x-1.5 text-xs font-semibold text-emerald-800 hover:text-emerald-950 text-left"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{isSimulationActive ? 'Disable Simulation (Return to 10 users)' : 'Enable Simulation (Load 52 users & 500 risks)'}</span>
          </button>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 sm:py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 border sm:border-0 border-slate-200 rounded-lg bg-white sm:bg-transparent"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
