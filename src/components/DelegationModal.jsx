import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  KeyRound,
  X,
  Check,
  AlertCircle,
  Search,
  ArrowUpDown,
  ShieldCheck,
  Eye,
  EyeOff,
  Copy,
  Lock,
  Unlock
} from 'lucide-react';
import { STAFF_TYPES } from '../data/mockData';

export default function DelegationModal({ isOpen, onClose }) {
  const {
    currentUser,
    users,
    delegatePermission,
    companyCode,
    companyCodeMeta,
    verifyCompanyCodeWithFirebase,
    updateCompanyCode,
    isAdminPanelAccount,
  } = useApp();

  const [activeTab, setActiveTab] = useState('delegation'); // 'delegation' | 'security'
  const [searchStaff, setSearchStaff] = useState('');
  const [sortOrder, setSortOrder] = useState('az');

  // Company Code state
  const [showCurrentCode, setShowCurrentCode] = useState(false);
  const [newCompanyCode, setNewCompanyCode] = useState('');
  const [isUpdatingCode, setIsUpdatingCode] = useState(false);
  const [codeMessage, setCodeMessage] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [isCodeUnlocked, setIsCodeUnlocked] = useState(false);
  const [unlockCode, setUnlockCode] = useState('');
  const [isUnlockingCode, setIsUnlockingCode] = useState(false);

  const isAdminUser =
    Boolean(isAdminPanelAccount) ||
    String(currentUser?.email || '').trim().toLowerCase() === 'admin@gmail.com';

  useEffect(() => {
    if (!isOpen || activeTab !== 'security' || !isAdminUser) {
      if (activeTab === 'security' && !isAdminUser) {
        setActiveTab('delegation');
      }
      setIsCodeUnlocked(false);
      setUnlockCode('');
      setNewCompanyCode('');
      setShowCurrentCode(false);
      setCodeMessage(null);
    }
  }, [isOpen, activeTab, isAdminUser]);

  if (!isOpen || !currentUser?.canManagePermissions) return null;

  const isAuditorHead = currentUser?.role === STAFF_TYPES.AUDITOR_HEAD;
  const isComplianceHead = currentUser?.role === STAFF_TYPES.COMPLIANCE_HEAD;
  const canManageSecurity = isAdminUser;

  const isAuditOrComplianceRole = (role = '') => {
    return role === STAFF_TYPES.AUDITOR || role === STAFF_TYPES.COMPLIANCE_OFFICER;
  };

  const delegatableUsers = users
    .filter((u) => {
      if (!u) return false;
      const isSelf =
        (u.id && currentUser?.id && u.id === currentUser.id) ||
        (u.firebaseUid && currentUser?.firebaseUid && u.firebaseUid === currentUser.firebaseUid) ||
        (u.email && currentUser?.email && u.email.toLowerCase() === currentUser.email.toLowerCase());
      if (isSelf) return false;

      if (!isAuditOrComplianceRole(u.role)) return false;

      const eligible = isAuditorHead
        ? u.role === STAFF_TYPES.AUDITOR
        : isComplianceHead
        ? isAuditOrComplianceRole(u.role)
        : false;
      if (!eligible) return false;

      if (searchStaff.trim()) {
        const q = searchStaff.toLowerCase();
        return (
          (u.name || '').toLowerCase().includes(q) ||
          (u.role || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.department || '').toLowerCase().includes(q) ||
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

  const handleCopyCode = async () => {
    if (!isCodeUnlocked || !companyCode) return;
    try {
      await navigator.clipboard.writeText(companyCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleUnlockCompanyCode = async (e) => {
    e.preventDefault();
    setCodeMessage(null);
    setIsUnlockingCode(true);
    try {
      const result = await verifyCompanyCodeWithFirebase(unlockCode);
      if (result?.valid) {
        setIsCodeUnlocked(true);
        setUnlockCode('');
        return;
      }
      setCodeMessage({
        type: 'error',
        text: result?.error || 'Unable to unlock Company Code management.',
      });
    } finally {
      setIsUnlockingCode(false);
    }
  };

  const handleUpdateCompanyCode = async (e) => {
    e.preventDefault();
    setCodeMessage(null);
    setIsUpdatingCode(true);
    try {
      const res = await updateCompanyCode(newCompanyCode);
      if (res?.success) {
        setCodeMessage({
          type: 'success',
          text: 'Company Login Code updated. Unlock again with the new code to continue managing it.',
        });
        setNewCompanyCode('');
        setIsCodeUnlocked(false);
        setShowCurrentCode(false);
      } else {
        setCodeMessage({ type: 'error', text: res?.error || 'Failed to update Company Code.' });
      }
    } finally {
      setIsUpdatingCode(false);
    }
  };

  const handleClose = () => {
    setIsCodeUnlocked(false);
    setUnlockCode('');
    setNewCompanyCode('');
    setShowCurrentCode(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-xl max-h-[90dvh] flex flex-col overflow-hidden text-xs">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-start justify-between gap-2 shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              {activeTab === 'security' ? 'Company Access Security' : 'Publishing Delegation'}
            </h3>
            <p className="text-slate-500 text-[11px] mt-0.5">
              {activeTab === 'security'
                ? 'Manage the organization Company Login Code required for staff sign-in and registration'
                : isAuditorHead
                ? 'Delegate risk review and publishing rights to an Auditor'
                : isComplianceHead
                ? 'Delegate risk review and publishing rights to Compliance or Audit staff'
                : 'Manage oversight permissions'}
            </p>
          </div>
          <button onClick={handleClose} className="text-slate-400 hover:text-slate-600 p-1 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 2-Tab Switcher for Heads */}
        {canManageSecurity && (
          <div className="px-4 sm:px-6 pt-2.5 pb-2 bg-slate-50/70 border-b border-slate-100 shrink-0">
            <div className="grid grid-cols-2 gap-1 bg-slate-200/70 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('delegation')}
                className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition flex items-center justify-center space-x-1.5 ${
                  activeTab === 'delegation'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Publishing Delegation</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('security')}
                className={`py-1.5 px-2 rounded-md text-[11px] font-semibold transition flex items-center justify-center space-x-1.5 ${
                  activeTab === 'security'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
                <span>Company Code</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'delegation' || !canManageSecurity ? (
          <>
            {/* Search & A-Z / Z-A Toolbar */}
            <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center space-x-2 shrink-0">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Find officer by name, role, staff ID or branch..."
                  value={searchStaff}
                  onChange={(e) => setSearchStaff(e.target.value)}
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

            {/* Content list */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-3 flex-1">
              {delegatableUsers.length === 0 ? (
                <div className="p-6 sm:p-8 text-center text-slate-400 bg-slate-50 rounded-lg border border-slate-200">
                  No eligible Auditor or Compliance staff available for delegation.
                </div>
              ) : (
                delegatableUsers.map((officer) => (
                  <div
                    key={officer.firebaseUid || officer.id || officer.email}
                    className="p-3.5 rounded-lg border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-bold text-slate-900">{officer.name}</p>
                        {officer.firebaseUid && (
                          <span className="text-[10px] bg-slate-100 text-slate-600 font-medium px-1.5 py-0.5 rounded">
                            Registered Account
                          </span>
                        )}
                        {officer.canReviewAndPublish && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.5 rounded">
                            Authorized Publisher
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {officer.role} • {officer.department || 'Operations'} • {officer.branch}
                      </p>
                      {officer.delegatedBy && (
                        <p className="text-[10px] text-slate-400 mt-1">
                          Authorized by: {officer.delegatedBy}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0">
                      {officer.canReviewAndPublish ? (
                        <button
                          onClick={() => delegatePermission(officer.id, false)}
                          className="w-full sm:w-auto px-3 py-2 sm:py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition"
                        >
                          Revoke
                        </button>
                      ) : (
                        <button
                          onClick={() => delegatePermission(officer.id, true)}
                          className="w-full sm:w-auto px-3 py-2 sm:py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md transition"
                        >
                          Grant Authority
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        ) : (
          /* Company Access Code Management Tab */
          <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
            {/* Active Company Code Box */}
            <div className="p-4 rounded-xl bg-slate-900 text-white space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Active Company Login Code
                </span>
                <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded">
                  Access Control
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-800/80 border border-slate-700/80 rounded-lg px-3 py-2.5">
                <span className="font-mono text-sm font-bold tracking-widest text-white break-all">
                  {companyCode ? (showCurrentCode ? companyCode : '••••••••••••') : 'Loading active code...'}
                </span>
                <div className="flex items-center space-x-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowCurrentCode((prev) => !prev)}
                    disabled={!isCodeUnlocked}
                    className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded text-[11px] font-semibold flex items-center space-x-1 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {showCurrentCode ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    <span>{showCurrentCode ? 'Hide' : 'Reveal'}</span>
                  </button>
                  {companyCode && (
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      disabled={!isCodeUnlocked}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[11px] font-semibold flex items-center space-x-1 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {copiedCode ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
              </div>

              {companyCodeMeta?.updatedBy && (
                <p className="text-[10px] text-slate-400">
                  Last updated by <strong className="text-slate-200">{companyCodeMeta.updatedBy}</strong>
                  {companyCodeMeta.updatedAt
                    ? ` on ${new Date(companyCodeMeta.updatedAt).toLocaleDateString()}`
                    : ''}
                </p>
              )}
            </div>

            {/* Warning Notice */}
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-[11px] flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Updating the Company Login Code immediately applies to{' '}
                <strong>all future staff sign-ins and new user registrations</strong>. Share the updated code securely with authorized personnel.
              </span>
            </div>

            {codeMessage && (
              <div
                className={`p-3 rounded-lg border text-[11px] flex items-start space-x-2 ${
                  codeMessage.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{codeMessage.text}</span>
              </div>
            )}

            {/* Rotate Company Code Form */}
            {isCodeUnlocked ? (
              <form onSubmit={handleUpdateCompanyCode} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="space-y-1">
                  <label className="block text-slate-700 font-semibold text-[11px]">
                    Rotate Company Code
                  </label>
                  <input
                    type="text"
                    value={newCompanyCode}
                    onChange={(e) => setNewCompanyCode(e.target.value.toUpperCase())}
                    placeholder="e.g. 2020"
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono uppercase tracking-wider text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                    required
                  />
                  <p className="text-[10px] text-slate-400">
                    Minimum 4 characters. Letters, numbers, hyphens (-), and underscores (_) only.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isUpdatingCode || newCompanyCode.trim().length < 4}
                  className="w-full sm:w-auto px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs transition disabled:opacity-50"
                >
                  {isUpdatingCode ? 'Saving...' : 'Update Company Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleUnlockCompanyCode} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex items-center space-x-2 text-slate-800">
                  <Lock className="w-4 h-4 text-emerald-700" />
                  <label htmlFor="company-code-unlock" className="font-semibold text-[11px]">
                    Unlock Company Code management
                  </label>
                </div>
                <input
                  id="company-code-unlock"
                  type="password"
                  value={unlockCode}
                  onChange={(e) => setUnlockCode(e.target.value.toUpperCase())}
                  placeholder="Enter the current Company Login Code"
                  autoComplete="current-password"
                  spellCheck={false}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-mono uppercase tracking-wider text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  required
                />
                <button
                  type="submit"
                  disabled={isUnlockingCode || !unlockCode.trim()}
                  className="w-full sm:w-auto px-4 py-2 bg-slate-900 hover:bg-black text-white font-semibold rounded-lg text-xs transition disabled:opacity-50 inline-flex items-center justify-center space-x-1.5"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>{isUnlockingCode ? 'Verifying...' : 'Unlock to Change Code'}</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50 flex justify-end shrink-0">
          <button
            onClick={handleClose}
            className="w-full sm:w-auto px-4 py-2 sm:py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white sm:bg-transparent border sm:border-0 border-slate-200 rounded-lg"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
