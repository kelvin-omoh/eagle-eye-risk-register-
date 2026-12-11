import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ShieldAlert, 
  CheckCircle2, 
  Sliders, 
  Send, 
  Lock, 
  Clock, 
  AlertCircle,
  UserCheck,
  Building2,
  Calendar,
  DollarSign,
  ShieldCheck,
  Eye,
  Edit3
} from 'lucide-react';
import { 
  LIKELIHOOD_LEVELS, 
  IMPACT_LEVELS, 
  calculateRiskLevel, 
  STAFF_TYPES 
} from '../data/mockData';
import { canReviewRisks } from '../utils/accessControl';
import RiskReportForm from './RiskReportForm';

export default function ReviewQueueView() {
  const { currentUser, risks, publishRisk, firebaseStatus, firebaseError } = useApp();
  const [selectedRisk, setSelectedRisk] = useState(null);
  const [editingRisk, setEditingRisk] = useState(null);

  const [likelihood, setLikelihood] = useState(3);
  const [impact, setImpact] = useState(3);
  const [assignedOwner, setAssignedOwner] = useState('');
  const [ownerRole, setOwnerRole] = useState(STAFF_TYPES.BRANCH_MANAGER);
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [escalationPath, setEscalationPath] = useState('');

  if (!canReviewRisks(currentUser)) {
    return (
      <div className="py-16 text-center text-slate-500 text-xs max-w-md mx-auto">
        <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mx-auto mb-3">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-900">Restricted Oversight Area</h3>
        <p className="mt-1 text-slate-500">
          Only the Auditor Head, Compliance Head, or authorized delegated officers can access the review and publishing queue.
        </p>
      </div>
    );
  }

  const pendingRisks = risks.filter((r) => r.status === 'pending_review' || r.status === 'under_review');

  // If currently editing a risk report from the Review Queue
  if (editingRisk) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
        <button
          onClick={() => setEditingRisk(null)}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center space-x-1"
        >
          <span>← Back to Review & Publishing Queue</span>
        </button>
        <RiskReportForm editRisk={editingRisk} onComplete={() => setEditingRisk(null)} />
      </div>
    );
  }

  const openReviewModal = (risk) => {
    setSelectedRisk(risk);
    setLikelihood(risk.likelihood || 3);
    setImpact(risk.impact || 3);
    setAssignedOwner(risk.assignedOwner !== 'Pending Review Assignment' ? risk.assignedOwner : 'Emeka Obi (Branch Manager)');
    setOwnerRole(risk.ownerRole || STAFF_TYPES.BRANCH_MANAGER);
    setEscalationPath(risk.escalationPath || 'Area / Divisional Head + Compliance');
    setReviewerNotes('');
  };

  const calculated = calculateRiskLevel(likelihood, impact);

  const handlePublish = () => {
    if (!selectedRisk) return;

    publishRisk(selectedRisk.id, {
      likelihood,
      impact,
      assignedOwner,
      ownerRole,
      escalationPath,
      reviewerNotes: reviewerNotes.trim() || 'Verified and calibrated by Review Team.',
    });

    setSelectedRisk(null);
  };

  return (
    <div className="space-y-4 max-w-6xl mx-auto pb-12">
      
      {/* 1. Header & Oversight Status */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-base font-bold text-slate-900 tracking-tight">Review & Publishing Queue</h1>
            <span className="font-mono text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 px-2 py-0.5 rounded">
              {pendingRisks.length} Pending
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Active Reviewer: <strong className="text-slate-800">{currentUser.name}</strong> • {currentUser.role}
          </p>
        </div>

        <div className="text-left md:text-right text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
          <span className="font-semibold text-emerald-800 block flex items-center md:justify-end space-x-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Submitter De-anonymization Authorized</span>
          </span>
          <span className="text-[10px] text-slate-400">
            Submitter names are visible to you for calibration, then masked upon publishing
          </span>
        </div>
      </div>

      {/* 2. Whistleblower Anonymization Rule Notice */}
      <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 shadow-sm flex items-start space-x-3 text-xs">
        <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg shrink-0 mt-0.5 border border-emerald-500/30">
          <UserCheck className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-white tracking-wide text-xs">
            Review Protocol & Whistleblower Masking Workflow (Section 4.5 & 5.1)
          </h3>
          <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
            In this queue, you see the <strong className="text-white">actual staff member who identified and reported the risk</strong> so you can cross-examine physical registers, inspect branch controls, or calibrate the 5×5 score. 
            Once you click <strong>"Publish Risk"</strong>, the report is instantly published to the organization-wide Central Register visible to all staff, but the original submitter’s identity is <strong className="text-emerald-400">permanently sealed as "Anonymous Staff Member"</strong>.
          </p>
        </div>
      </div>

      {/* 3. Pending Queue Feed */}
      {pendingRisks.length === 0 && (firebaseStatus === 'error' || firebaseStatus === 'unconfigured') ? (
        <div className="bg-rose-50 rounded-xl border border-rose-200 p-8 text-center">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-rose-900">Unable to Verify Review Queue</h3>
          <p className="text-xs text-rose-800 mt-1 max-w-md mx-auto">
            Live Firebase synchronization is unavailable, so pending staff reports may not be visible.
            {firebaseError ? ` ${firebaseError}` : ' Check the connection and Firebase permissions, then reload.'}
          </p>
        </div>
      ) : pendingRisks.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/90 p-12 text-center shadow-sm">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800">Queue is Clear</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            All employee incident submissions have been assessed, calibrated, and published to the central register.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {pendingRisks.map((risk) => (
            <div
              key={risk.id}
              className="bg-white rounded-xl border border-slate-200/90 p-3.5 sm:p-5 hover:border-slate-300 transition shadow-sm space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                
                {/* Left Narrative */}
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200/60">
                      {risk.id}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-600 font-medium">{risk.category}</span>
                    <span className="text-slate-400">•</span>
                    <span className="text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded font-semibold text-[10px] flex items-center space-x-1">
                      <Clock className="w-3 h-3 text-amber-600" />
                      <span>Pending Audit Assessment</span>
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{risk.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{risk.description}</p>

                  {/* Submitter Identification Card (Visible to Review Team) */}
                  <div className="p-3 bg-emerald-50/40 border border-emerald-200/80 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                        {risk.reportedBy?.name ? risk.reportedBy.name.split(' ').map(n => n[0]).join('') : 'ST'}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] uppercase font-bold text-emerald-800">Submitter:</span>
                          <strong className="text-slate-900 font-bold">{risk.reportedBy?.name || 'Staff Member'}</strong>
                          <span className="font-mono text-[10px] text-slate-500 font-semibold bg-white px-1.5 py-0.2 rounded border border-slate-200">
                            ID: {risk.reportedBy?.staffId || 'N/A'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {risk.reportedBy?.designation} • {risk.reportedBy?.department} ({risk.reportedBy?.branch})
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right text-[11px] font-mono font-semibold text-slate-700 pt-1.5 sm:pt-0 border-t sm:border-0 border-emerald-200/60">
                      <span>Est. Exposure: </span>
                      <strong className="text-slate-900">{risk.estimatedFinancialExposure || 'N/A'}</strong>
                    </div>
                  </div>

                </div>

                {/* Right Action */}
                <div className="shrink-0 w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-2 sm:self-center">
                  <button
                    onClick={() => setEditingRisk(risk)}
                    className="w-full sm:w-auto justify-center bg-slate-900 hover:bg-black text-white text-xs font-semibold px-3 py-2 rounded-lg transition inline-flex items-center space-x-1.5 shadow-sm"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => openReviewModal(risk)}
                    className="w-full sm:w-auto justify-center bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-lg transition inline-flex items-center space-x-1.5 shadow-sm"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Review & Publish</span>
                  </button>
                </div>

              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. Detailed Review & Publish Modal */}
      {selectedRisk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90dvh] overflow-y-auto">
            
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-900 text-white flex items-center justify-between gap-2 sticky top-0 z-10">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                  {selectedRisk.id}
                </span>
                <span className="text-slate-400 hidden sm:inline">•</span>
                <h3 className="text-xs sm:text-sm font-bold text-white truncate">Audit Review & Risk Calibration</h3>
              </div>
              <button
                onClick={() => setSelectedRisk(null)}
                className="text-slate-400 hover:text-white p-1 rounded transition shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="p-4 sm:p-6 space-y-4 text-xs">
              
              {/* Submitter Intelligence Dossier */}
              <div className="bg-emerald-50/60 p-3.5 rounded-lg border border-emerald-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-900 flex items-center space-x-1">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Original Submitter Dossier (Confidential to Oversight Team)</span>
                  </span>
                  <span className="text-[10px] font-semibold text-emerald-800 bg-white px-2 py-0.5 rounded border border-emerald-200">
                    Form 4.4 Verified
                  </span>
                </div>
                
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Staff Name:</span>
                    <strong className="text-slate-900 block font-bold">{selectedRisk.reportedBy?.name}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Staff ID:</span>
                    <strong className="text-slate-900 block font-mono font-semibold">{selectedRisk.reportedBy?.staffId}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Role:</span>
                    <span className="text-slate-700 block">{selectedRisk.reportedBy?.designation}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Branch Location:</span>
                    <span className="text-slate-700 block">{selectedRisk.reportedBy?.branch}</span>
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-1.5">
                <h4 className="font-bold text-slate-900 text-xs">{selectedRisk.title}</h4>
                <p className="text-slate-600 leading-relaxed text-[11px]">{selectedRisk.description}</p>
                {selectedRisk.circumstances && (
                  <p className="text-slate-500 pt-1 text-[11px]">
                    <strong>Circumstances:</strong> {selectedRisk.circumstances}
                  </p>
                )}
              </div>

              {/* 5x5 Calibration */}
              <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-white">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800 block">5×5 Severity Score Calibration</span>
                    <span className="text-[10px] text-slate-400">Section 5.3: Likelihood × Impact Matrix</span>
                  </div>
                  <span className={`px-2.5 py-1 rounded font-bold text-xs ${
                    calculated.level === 'Critical' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                    calculated.level === 'High' ? 'bg-amber-100 text-amber-900 border border-amber-200' :
                    'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  }`}>
                    {calculated.level} (Score {calculated.score})
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-1">
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1 text-[11px]">
                      Likelihood: {likelihood} ({LIKELIHOOD_LEVELS[likelihood - 1]?.name})
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={likelihood}
                      onChange={(e) => setLikelihood(parseInt(e.target.value))}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-semibold mb-1 text-[11px]">
                      Impact: {impact} ({IMPACT_LEVELS[impact - 1]?.name})
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      value={impact}
                      onChange={(e) => setImpact(parseInt(e.target.value))}
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Assign Owner & Escalation */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assign Operational Owner (Confidential):</label>
                  <select
                    value={assignedOwner}
                    onChange={(e) => setAssignedOwner(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs font-medium"
                  >
                    <option value="Emeka Obi (Branch Manager)">Emeka Obi (Branch Manager)</option>
                    <option value="Zainab Bello (Area Manager)">Zainab Bello (Area Manager)</option>
                    <option value="Tunde Bakare (Regional Manager)">Tunde Bakare (Regional Manager)</option>
                    <option value="Victor Musa (Enforcement Team)">Victor Musa (Enforcement Team)</option>
                    <option value="Grace Danjuma (HR Team)">Grace Danjuma (HR Team)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Escalation Path (Chapter 6):</label>
                  <select
                    value={escalationPath}
                    onChange={(e) => setEscalationPath(e.target.value)}
                    className="w-full p-2 border border-slate-200 rounded-lg bg-white text-xs font-medium"
                  >
                    <option value="Unit / Branch Supervisor -> Departmental Head">Branch / Unit Supervisor</option>
                    <option value="Area / Divisional Head + Compliance">Area Head + Compliance</option>
                    <option value="Senior Management + Compliance">Senior Management</option>
                    <option value="Executive / Board Risk Committee">Board Risk Committee</option>
                  </select>
                </div>
              </div>

              {/* Notice */}
              <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-amber-900 space-y-1">
                <span className="font-bold block flex items-center space-x-1">
                  <Lock className="w-3.5 h-3.5 text-amber-700" />
                  <span>Section 4.5 Whistleblower Masking Guarantee</span>
                </span>
                <p className="text-[11px] leading-relaxed">
                  Upon publishing, this report will immediately appear on the organization-wide Central Risk Register for all staff to view. 
                  However, <strong>{selectedRisk.reportedBy?.name}</strong>’s personal identity will be <strong>permanently masked as "Anonymous Staff"</strong> for all company staff. Author editing will be permanently locked.
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2">
                <button
                  onClick={() => setSelectedRisk(null)}
                  className="w-full sm:w-auto px-4 py-2 text-slate-600 hover:text-slate-900 font-semibold border sm:border-0 border-slate-200 rounded-lg"
                >
                  Cancel
                </button>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const target = selectedRisk;
                      setSelectedRisk(null);
                      setEditingRisk(target);
                    }}
                    className="w-full sm:w-auto justify-center bg-slate-900 hover:bg-black text-white px-4 py-2 rounded-lg font-semibold transition flex items-center space-x-1.5 shadow-sm"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Edit Full Report</span>
                  </button>

                  <button
                    onClick={handlePublish}
                    className="w-full sm:w-auto justify-center bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 rounded-lg font-semibold transition flex items-center space-x-1.5 shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Publish Risk to Register</span>
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
