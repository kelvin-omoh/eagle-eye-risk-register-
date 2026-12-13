import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { CheckSquare, Edit3, Lock, ShieldCheck } from 'lucide-react';
import { canAccessMitigationTracker } from '../utils/accessControl';

export default function MitigationTrackerView() {
  const { currentUser, risks, updateMitigationPlan } = useApp();
  const [selectedRisk, setSelectedRisk] = useState(null);
  const [actionText, setActionText] = useState('');
  const [responsiblePerson, setResponsiblePerson] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [status, setStatus] = useState('In Progress');
  const isAuthorized = canAccessMitigationTracker(currentUser, risks);

  const isReviewTeam = Boolean(
    currentUser?.canReviewAndPublish ||
      currentUser?.role === 'Auditor Head' ||
      currentUser?.role === 'Compliance Head'
  );

  if (!isAuthorized) {
    return (
      <div className="py-16 text-center text-slate-500 text-xs max-w-md mx-auto">
        <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mx-auto mb-3">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-900">Restricted Mitigation Area</h3>
        <p className="mt-1 text-slate-500">
          Only authorized reviewers and operational staff assigned mitigation actions can access this tracker.
        </p>
      </div>
    );
  }

  // Review Team sees all published risks with an assigned owner;
  // Operational Owners see published risks assigned to them (matching by ID or name).
  const risksWithMitigation = risks.filter((r) => {
    if (!r.assignedOwner || r.status !== 'published') return false;
    if (isReviewTeam) return true;
    const userIds = [currentUser?.firebaseUid, currentUser?.uid, currentUser?.id].filter(Boolean).map(String);
    if (r.assignedOwnerId && userIds.includes(String(r.assignedOwnerId))) return true;
    return Boolean(
      currentUser?.name && r.assignedOwner.toLowerCase().includes(currentUser.name.toLowerCase())
    );
  });

  const openEditModal = (risk) => {
    setSelectedRisk(risk);
    setActionText(risk.mitigationPlan?.action || risk.recommendedPreventiveMeasures || '');
    setResponsiblePerson(risk.mitigationPlan?.responsiblePerson || risk.assignedOwner || '');
    setTargetDate(risk.mitigationPlan?.targetDate || '2026-12-15');
    setStatus(risk.mitigationPlan?.status || 'In Progress');
  };

  const handleSave = () => {
    if (!selectedRisk) return;
    updateMitigationPlan(selectedRisk.id, {
      action: actionText,
      responsiblePerson,
      targetDate,
      status,
    });
    setSelectedRisk(null);
  };

  return (
    <div className="space-y-5 max-w-5xl">
      
      {/* Header */}
      <div>
        <h2 className="text-base font-bold text-slate-900">Mitigation Tracker</h2>
        <p className="text-xs text-slate-500">
          Chapter Seven & Eight • Track corrective and preventive actions assigned to Branch and Area Managers
        </p>
      </div>

      {/* Grid */}
      {risksWithMitigation.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-xs text-slate-500">
          <CheckSquare className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-800">No Mitigation Actions Assigned</p>
          <p className="mt-1">
            Only assigned operational owners and the Audit/Compliance Review Team can view and update mitigation plans.
          </p>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {risksWithMitigation.map((risk) => {
          const plan = risk.mitigationPlan;
          const isCompleted = plan?.status === 'Completed';

          return (
            <div
              key={risk.id}
              className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200 shadow-sm space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                    {risk.id}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                    isCompleted ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {plan?.status || 'Planning'}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 truncate">{risk.title}</h3>
                <p className="text-slate-600 line-clamp-2 leading-relaxed">{risk.description}</p>

                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-1">
                  <span className="text-[10px] uppercase font-semibold text-slate-400 block">Mitigation Plan</span>
                  <p className="font-medium text-slate-800">
                    {plan?.action || risk.recommendedPreventiveMeasures || 'Action directive in progress.'}
                  </p>
                  <div className="text-[11px] text-slate-500 pt-1.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-1">
                    <div>
                      <span>Domain: <strong className="text-slate-700">{risk.category}</strong></span>
                      {(() => {
                        const isReviewTeam = currentUser?.canReviewAndPublish || 
                          currentUser?.role === 'Auditor Head' || 
                          currentUser?.role === 'Compliance Head';
                        const isAssignedToCurrentUser = currentUser?.name && 
                          risk.assignedOwner && 
                          risk.assignedOwner.toLowerCase().includes(currentUser.name.toLowerCase());

                        if (isAssignedToCurrentUser) {
                          return (
                            <span className="ml-2 font-bold text-amber-900 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded text-[10px]">
                              ★ Assigned to You
                            </span>
                          );
                        }
                        if (isReviewTeam) {
                          return (
                            <span className="ml-2 text-[10px] text-slate-500 font-medium">
                              (Assignee: {risk.assignedOwner?.split(' (')[0]})
                            </span>
                          );
                        }
                        return null;
                      })()}
                    </div>
                    <span>Target: <strong>{plan?.targetDate || 'TBD'}</strong></span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-100 text-xs">
                <span className="text-slate-500 font-medium">
                  Severity: <strong className="text-slate-800">{risk.riskLevel} ({risk.riskScore})</strong>
                </span>

                <button
                  onClick={() => openEditModal(risk)}
                  className="text-xs font-semibold text-slate-800 hover:text-black bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition"
                >
                  Update
                </button>
              </div>
            </div>
          );
        })}
      </div>
      )}

      {/* Edit Modal */}
      {selectedRisk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-md max-h-[90dvh] overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
            <div className="flex justify-between items-start gap-2 border-b border-slate-100 pb-3">
              <div className="min-w-0">
                <span className="font-mono text-slate-400 text-xs">{selectedRisk.id}</span>
                <h3 className="text-base font-bold text-slate-900">Update Action Progress</h3>
              </div>
              <button onClick={() => setSelectedRisk(null)} className="text-slate-400 hover:text-slate-600 p-1">✕</button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mitigation Directive:</label>
                <textarea
                  rows={3}
                  value={actionText}
                  onChange={(e) => setActionText(e.target.value)}
                  className="w-full p-2.5 border border-slate-200 rounded-lg bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Date:</label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status:</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white font-medium"
                  >
                    <option value="In Progress">In Progress</option>
                    <option value="Awaiting Evidence">Awaiting Evidence</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                onClick={() => setSelectedRisk(null)}
                className="w-full sm:w-auto px-3.5 py-2 sm:py-1.5 text-slate-600 hover:text-slate-900 font-semibold border sm:border-0 border-slate-200 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 sm:py-1.5 rounded-lg font-semibold"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
