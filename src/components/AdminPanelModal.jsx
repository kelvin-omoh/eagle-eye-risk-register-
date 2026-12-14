import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ShieldAlert,
  X,
  UserPlus,
  Trash2,
  Mail,
  Fingerprint,
  CheckCircle2,
  AlertCircle,
  Users,
} from 'lucide-react';

export default function AdminPanelModal({ isOpen, onClose, isAdminPanelAccount = false }) {
  const {
    currentUser,
    users = [],
    headAllowlist = { emails: [], uids: [], updatedBy: null, updatedAt: null },
    addHeadAllowlistEntry,
    removeHeadAllowlistEntry,
  } = useApp();

  const [entryInput, setEntryInput] = useState('');
  const [statusMessage, setStatusMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [removingKey, setRemovingKey] = useState(null);

  if (!isOpen || !isAdminPanelAccount || !currentUser) return null;

  const allowedEmails = Array.isArray(headAllowlist.emails) ? headAllowlist.emails : [];
  const allowedUids = Array.isArray(headAllowlist.uids) ? headAllowlist.uids : [];

  const handleAddEntry = async (e) => {
    e.preventDefault();
    if (!entryInput.trim() || !addHeadAllowlistEntry) return;
    setStatusMessage(null);
    setIsSubmitting(true);
    try {
      const res = await addHeadAllowlistEntry(entryInput);
      if (res?.success) {
        setEntryInput('');
        setStatusMessage({
          type: 'success',
          text:
            res.kind === 'email'
              ? `Added ${res.value} to settings/headAllowlist emails.`
              : `Added UID ${res.value} to settings/headAllowlist uids.`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: res?.error || 'Could not add entry to allowlist.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveEntry = async (kind, value) => {
    if (!removeHeadAllowlistEntry) return;
    setStatusMessage(null);
    const key = `${kind}:${value}`;
    setRemovingKey(key);
    try {
      const res = await removeHeadAllowlistEntry(kind, value);
      if (res?.success) {
        setStatusMessage({
          type: 'success',
          text: `Removed ${value} from ${kind === 'email' ? 'emails' : 'uids'}.`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: res?.error || 'Could not remove entry from allowlist.',
        });
      }
    } finally {
      setRemovingKey(null);
    }
  };

  const handleQuickAllowStaff = async (staffEmail) => {
    if (!staffEmail || !addHeadAllowlistEntry) return;
    setStatusMessage(null);
    setIsSubmitting(true);
    try {
      const res = await addHeadAllowlistEntry(staffEmail);
      if (res?.success) {
        setStatusMessage({
          type: 'success',
          text: `Added ${res.value} to settings/headAllowlist emails.`,
        });
      } else {
        setStatusMessage({
          type: 'error',
          text: res?.error || 'Could not add staff email.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const headCandidates = users.filter((u) => {
    const roleStr = String(u?.role || '');
    return roleStr === 'Auditor Head' || roleStr === 'Compliance Head';
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90dvh] flex flex-col overflow-hidden text-xs text-slate-700">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 text-white flex items-start justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-start space-x-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-white">Executive Head Allowlist Admin</h3>
                <span className="text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-400/30 px-1.5 py-0.5 rounded">
                  admin@gamil.com
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Manage pre-approved head emails and UIDs in <span className="font-mono text-slate-300">settings/headAllowlist</span> directly from the app.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded transition shrink-0"
            aria-label="Close Admin Panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {statusMessage && (
            <div
              className={`p-3 rounded-xl border text-[11px] flex items-start space-x-2 ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* Add Email or UID Form */}
          <form onSubmit={handleAddEntry} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <label htmlFor="head-allowlist-input" className="block font-bold text-slate-800 text-xs">
              Approve Head Email or Firebase UID
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="head-allowlist-input"
                type="text"
                value={entryInput}
                onChange={(e) => setEntryInput(e.target.value)}
                placeholder="e.g. gb@gmail.com or Firebase Auth UID"
                className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                required
              />
              <button
                type="submit"
                disabled={isSubmitting || !entryInput.trim()}
                className="shrink-0 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-xs transition disabled:opacity-50 inline-flex items-center justify-center space-x-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Saving...' : 'Add to Allowlist'}</span>
              </button>
            </div>
            <p className="text-[10px] text-slate-500">
              Addresses containing <span className="font-mono">@</span> are stored lowercase in <span className="font-mono">emails</span>; other values are stored as exact Firebase <span className="font-mono">uids</span>.
            </p>
          </form>

          {/* Quick Approve Registered Head Accounts */}
          {headCandidates.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <Users className="w-3.5 h-3.5" />
                <span>Registered Head Role Profiles</span>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white overflow-hidden">
                {headCandidates.map((member) => {
                  const normEmail = String(member.email || '').trim().toLowerCase();
                  const uidVal = String(member.firebaseUid || member.uid || '').trim();
                  const isListed =
                    (normEmail && allowedEmails.includes(normEmail)) ||
                    (uidVal && allowedUids.includes(uidVal));
                  return (
                    <div
                      key={member.id || normEmail || uidVal}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{member.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {member.role} • {normEmail || 'No email'}
                        </p>
                      </div>
                      {isListed ? (
                        <span className="shrink-0 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded-md">
                          Allowlisted
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!normEmail || isSubmitting}
                          onClick={() => handleQuickAllowStaff(normEmail)}
                          className="shrink-0 px-2.5 py-1 text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md transition disabled:opacity-40"
                        >
                          Approve Email
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Current Allowlisted Emails & UIDs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                  <Mail className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Approved Emails</span>
                </span>
                <span className="font-mono text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-600">
                  {allowedEmails.length}
                </span>
              </div>
              {allowedEmails.length === 0 ? (
                <p className="text-[11px] text-slate-400 py-2">No approved emails yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {allowedEmails.map((email) => (
                    <li
                      key={email}
                      className="flex items-center justify-between gap-2 bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5"
                    >
                      <span className="font-mono text-[11px] text-slate-800 truncate">{email}</span>
                      <button
                        type="button"
                        disabled={removingKey === `email:${email}`}
                        onClick={() => handleRemoveEntry('email', email)}
                        className="text-slate-400 hover:text-rose-600 p-0.5 rounded transition shrink-0"
                        title={`Remove ${email}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                  <Fingerprint className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Approved UIDs</span>
                </span>
                <span className="font-mono text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-600">
                  {allowedUids.length}
                </span>
              </div>
              {allowedUids.length === 0 ? (
                <p className="text-[11px] text-slate-400 py-2">No approved UIDs yet.</p>
              ) : (
                <ul className="space-y-1.5">
                  {allowedUids.map((uid) => (
                    <li
                      key={uid}
                      className="flex items-center justify-between gap-2 bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5"
                    >
                      <span className="font-mono text-[11px] text-slate-800 truncate">{uid}</span>
                      <button
                        type="button"
                        disabled={removingKey === `uid:${uid}`}
                        onClick={() => handleRemoveEntry('uid', uid)}
                        className="text-slate-400 hover:text-rose-600 p-0.5 rounded transition shrink-0"
                        title={`Remove ${uid}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {headAllowlist.updatedBy && (
            <p className="text-[10px] text-slate-400">
              Last updated by <strong className="text-slate-600">{headAllowlist.updatedBy}</strong>
              {headAllowlist.updatedAt ? ` on ${new Date(headAllowlist.updatedAt).toLocaleString()}` : ''}.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 hover:bg-black text-white font-semibold text-xs rounded-lg transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
