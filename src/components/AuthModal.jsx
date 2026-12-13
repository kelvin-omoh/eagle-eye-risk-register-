import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Shield, Check, Lock, ChevronRight, X, Search, Sparkles, ArrowUpDown } from 'lucide-react';
import { STAFF_TYPES } from '../data/mockData';

export default function AuthModal({ isOpen, onClose }) {
  const { users, currentUser, loginWithCredentials, companyCode, isSimulationActive, toggleSimulation } = useApp();
  const [filterRole, setFilterRole] = useState('all');
  const [searchUser, setSearchUser] = useState('');
  const [sortOrder, setSortOrder] = useState('az'); // 'az' | 'za'
  const [pendingUser, setPendingUser] = useState(null);
  const [password, setPassword] = useState('');
  const [switchError, setSwitchError] = useState('');
  const [isSwitching, setIsSwitching] = useState(false);

  if (!isOpen) return null;

  const resetSwitchState = () => {
    setPendingUser(null);
    setPassword('');
    setSwitchError('');
    setIsSwitching(false);
  };

  const handleClose = () => {
    resetSwitchState();
    onClose();
  };

  // Switching accounts is a real sign-in: the target account's password is always required.
  const handleSelectUser = (user) => {
    if (user.id === currentUser?.id) {
      handleClose();
      return;
    }
    setPendingUser(user);
    setPassword('');
    setSwitchError('');
  };

  const handleConfirmSwitch = async (e) => {
    e.preventDefault();
    if (!pendingUser || isSwitching) return;
    if (!companyCode) {
      setSwitchError('Company Code is still loading. Please try again in a moment.');
      return;
    }
    setIsSwitching(true);
    setSwitchError('');
    try {
      const res = await loginWithCredentials(
        pendingUser.email || pendingUser.staffId,
        password,
        companyCode
      );
      if (res?.success) {
        handleClose();
        return;
      }
      setSwitchError(res?.error || 'Could not switch accounts. Please check the password.');
    } finally {
      setIsSwitching(false);
    }
  };

  // With a live Firebase session, only real password-protected accounts can be switched to.
  const switchableUsers = currentUser?.firebaseUid ? users.filter((u) => u.firebaseUid) : users;

  const filteredUsers = switchableUsers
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
                {switchableUsers.length} Total Users Available
              </span>
            </div>
            <p className="text-slate-500 text-[11px] mt-0.5">
              Select a staff account, then confirm with that account's password to switch
            </p>
          </div>
          {currentUser && (
            <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 p-1 shrink-0">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {pendingUser ? (
          <form onSubmit={handleConfirmSwitch} className="p-4 sm:p-6 space-y-3 flex-1 overflow-y-auto">
            <div className="flex items-center space-x-3 p-3 rounded-lg border border-slate-200 bg-slate-50">
              <div className="w-8 h-8 rounded-full bg-white text-slate-700 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200">
                {pendingUser.avatar}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-slate-900 truncate">{pendingUser.name}</p>
                <p className="text-[11px] text-slate-500 truncate">
                  {pendingUser.role} • {pendingUser.branch}
                </p>
              </div>
            </div>

            <label className="block">
              <span className="flex items-center space-x-1 text-[11px] font-semibold text-slate-700 mb-1">
                <Lock className="w-3 h-3" />
                <span>Enter this account's password to switch</span>
              </span>
              <input
                type="password"
                autoFocus
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </label>

            {switchError && (
              <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {switchError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={resetSwitchState}
                className="px-4 py-2 sm:py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg bg-white"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isSwitching || !password}
                className="px-4 py-2 sm:py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg disabled:opacity-50"
              >
                {isSwitching ? 'Verifying...' : 'Switch account'}
              </button>
            </div>
          </form>
        ) : (
          <>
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
                  onClick={() => handleSelectUser(user)}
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
          </>
        )}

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
            onClick={handleClose}
            className="w-full sm:w-auto px-4 py-2 sm:py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 border sm:border-0 border-slate-200 rounded-lg bg-white sm:bg-transparent"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
