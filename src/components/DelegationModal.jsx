import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { KeyRound, X, Check, AlertCircle, Search, ArrowUpDown } from 'lucide-react';
import { STAFF_TYPES } from '../data/mockData';

export default function DelegationModal({ isOpen, onClose }) {
  const { currentUser, users, delegatePermission } = useApp();
  const [searchStaff, setSearchStaff] = useState('');
  const [sortOrder, setSortOrder] = useState('az');

  if (!isOpen) return null;

  const isAuditorHead = currentUser?.role === STAFF_TYPES.AUDITOR_HEAD;
  const isComplianceHead = currentUser?.role === STAFF_TYPES.COMPLIANCE_HEAD;

  const delegatableUsers = users
    .filter((u) => {
      if (u.id === currentUser?.id) return false;
      if (u.role === STAFF_TYPES.AUDITOR_HEAD || u.role === STAFF_TYPES.COMPLIANCE_HEAD) return false;

      const eligible = isAuditorHead
        ? u.role === STAFF_TYPES.AUDITOR
        : isComplianceHead
        ? u.role === STAFF_TYPES.COMPLIANCE_OFFICER || u.role === STAFF_TYPES.AUDITOR
        : false;
      if (!eligible) return false;

      if (searchStaff.trim()) {
        const q = searchStaff.toLowerCase();
        return (
          (u.name || '').toLowerCase().includes(q) ||
          (u.role || '').toLowerCase().includes(q) ||
          (u.branch || '').toLowerCase().includes(q) ||
          (u.staffId || '').toLowerCase().includes(q)
        );
      }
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden text-xs">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Publishing Delegation</h3>
            <p className="text-slate-500 text-[11px]">
              {isAuditorHead && 'Delegate risk review and publishing rights to an Auditor'}
              {isComplianceHead && 'Delegate risk review and publishing rights to Compliance or Audit staff'}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & A-Z / Z-A Toolbar */}
        <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2" />
            <input
              type="text"
              placeholder="Find officer by name, role, staff ID or branch..."
              value={searchStaff}
              onChange={(e) => setSearchStaff(e.target.value)}
              className="w-full text-xs pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setSortOrder((prev) => (prev === 'az' ? 'za' : 'az'))}
            className="shrink-0 px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white hover:border-emerald-500 text-slate-700 font-semibold flex items-center space-x-1 transition"
            title="Toggle A–Z / Z–A sorting"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-emerald-600" />
            <span>{sortOrder === 'az' ? 'A–Z' : 'Z–A'}</span>
          </button>
        </div>

        {/* Content list */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {delegatableUsers.length === 0 ? (
            <div className="p-8 text-center text-slate-400 bg-slate-50 rounded-lg border border-slate-200">
              No eligible officers available in your department for delegation.
            </div>
          ) : (
            delegatableUsers.map((officer) => (
              <div
                key={officer.id}
                className="p-3.5 rounded-lg border border-slate-200 bg-white flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <p className="font-bold text-slate-900">{officer.name}</p>
                    {officer.canReviewAndPublish && (
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.2 rounded">
                        Authorized Publisher
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{officer.role} • {officer.branch}</p>
                  {officer.delegatedBy && (
                    <p className="text-[10px] text-slate-400 mt-1">Authorized by: {officer.delegatedBy}</p>
                  )}
                </div>

                <div>
                  {officer.canReviewAndPublish ? (
                    <button
                      onClick={() => delegatePermission(officer.id, false)}
                      className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition"
                    >
                      Revoke
                    </button>
                  ) : (
                    <button
                      onClick={() => delegatePermission(officer.id, true)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition"
                    >
                      Grant Authority
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
