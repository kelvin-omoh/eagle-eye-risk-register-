import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { RISK_CATEGORIES, LIKELIHOOD_LEVELS, IMPACT_LEVELS, calculateRiskLevel } from '../data/mockData';
import { Send, Lock, Paperclip, AlertCircle, CheckCircle2, ShieldCheck, X } from 'lucide-react';

export default function RiskReportForm({ editRisk = null, onComplete }) {
  const { currentUser, submitNewRisk, updateRiskReport } = useApp();

  const isEditing = Boolean(editRisk);

  const [title, setTitle] = useState(editRisk ? editRisk.title : '');
  const [categoryId, setCategoryId] = useState(editRisk ? editRisk.categoryId : 'credit');
  const [dateIdentified, setDateIdentified] = useState(
    editRisk ? editRisk.dateIdentified : new Date().toISOString().split('T')[0]
  );
  const [description, setDescription] = useState(editRisk ? editRisk.description : '');
  const [circumstances, setCircumstances] = useState(editRisk ? editRisk.circumstances : '');
  const [potentialConsequences, setPotentialConsequences] = useState(editRisk ? editRisk.potentialConsequences : '');
  const formatNairaExposure = (rawValue) => {
    if (rawValue === null || rawValue === undefined) return '';
    const text = String(rawValue).trim();
    if (!text) return '';
    if (text.toUpperCase() === 'N/A') return '';
    const digitsOnly = text.replace(/[^0-9]/g, '');
    if (!digitsOnly) return '';
    const normalized = digitsOnly.replace(/^0+(?=\d)/, '');
    const formattedNumber = Number(normalized).toLocaleString('en-US');
    return `₦${formattedNumber}`;
  };

  const [estimatedFinancialExposure, setEstimatedFinancialExposure] = useState(
    editRisk ? formatNairaExposure(editRisk.estimatedFinancialExposure) : ''
  );
  const [immediateActionTaken, setImmediateActionTaken] = useState(editRisk ? editRisk.immediateActionTaken : '');
  const [recommendedPreventiveMeasures, setRecommendedPreventiveMeasures] = useState(
    editRisk ? editRisk.recommendedPreventiveMeasures : ''
  );
  const [likelihood, setLikelihood] = useState(editRisk ? editRisk.likelihood : 2);
  const [impact, setImpact] = useState(editRisk ? editRisk.impact : 2);
  const [evidenceFiles, setEvidenceFiles] = useState(editRisk?.evidence || []);
  const [simulatedFileName, setSimulatedFileName] = useState('');
  const [newRiskId] = useState(
    () => `ERRMS-${new Date().getFullYear()}-${globalThis.crypto.randomUUID().toUpperCase()}`
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Confirmation modal state
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const selectedCategory = RISK_CATEGORIES.find((c) => c.id === categoryId) || RISK_CATEGORIES[0];
  const calculatedRisk = calculateRiskLevel(likelihood, impact);
  const refId = editRisk ? editRisk.id : newRiskId;

  const handleInitialFormSubmit = (e) => {
    e.preventDefault();

    if (!title.trim() || !description.trim()) {
      alert('Please fill in both the risk title and description.');
      return;
    }

    // Trigger confirmation popup
    setShowConfirmModal(true);
  };

  const handleFinalConfirmedSubmit = async () => {
    const payload = {
      title,
      category: selectedCategory.name,
      categoryId: selectedCategory.id,
      dateIdentified,
      description,
      circumstances,
      potentialConsequences,
      estimatedFinancialExposure: formatNairaExposure(estimatedFinancialExposure) || 'N/A',
      immediateActionTaken,
      recommendedPreventiveMeasures,
      likelihood,
      impact,
      evidence: evidenceFiles,
    };

    if (isEditing) {
      const ok = updateRiskReport(editRisk.id, payload);
      setShowConfirmModal(false);
      if (ok && onComplete) onComplete();
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitNewRisk({ ...payload, id: refId });
      setShowConfirmModal(false);
      if (result?.success && onComplete) onComplete();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddFile = () => {
    if (!simulatedFileName.trim()) return;
    setEvidenceFiles([
      ...evidenceFiles,
      { name: simulatedFileName.trim(), size: '1.2 MB', date: new Date().toISOString().split('T')[0] },
    ]);
    setSimulatedFileName('');
  };

  return (
    <div className="max-w-3xl space-y-6">
      
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {isEditing ? `Edit Report (${editRisk.id})` : 'Risk Reporting Form'}
          </h2>
          <p className="text-xs text-slate-500">
            Eagle Eye Risk Register Management System • Section 4.4
          </p>
        </div>
        <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded">
          {refId}
        </span>
      </div>

      {/* Anonymity Banner */}
      <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 flex items-start space-x-2.5 text-xs text-slate-600">
        <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Two-Stage Confidentiality & Irrevocable Submission:</strong> Once you submit and confirm this report, it is transmitted directly to the <strong>Internal Audit & Compliance Review Team</strong>. <strong>You have no rights to edit submitted reports (view-only access)</strong>; only authorized Auditors and Compliance Officers can edit. Once published to the Central Register, your identity is <strong>100% masked as "Anonymous Staff"</strong>.
        </p>
      </div>

      <form onSubmit={handleInitialFormSubmit} className="bg-white p-3.5 sm:p-6 rounded-xl border border-slate-200 shadow-sm space-y-5 sm:space-y-6 text-xs">
        
        {/* Strict Anonymity Protection Strip */}
        <div className="p-3 bg-emerald-50/60 rounded-lg text-emerald-900 border border-emerald-200/80 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="font-semibold text-xs">
              Strict Anonymity Enforced — Your name, Staff ID, and branch are never shown on the dashboard or register.
            </span>
          </div>
        </div>

        {/* Category & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Risk Category:</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg bg-white"
            >
              {RISK_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>[{c.code}] {c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Date Identified:</label>
            <input
              type="date"
              value={dateIdentified}
              onChange={(e) => setDateIdentified(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-lg bg-white"
              required
            />
          </div>
        </div>

        {/* Title */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Risk Title / Summary: *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Discrepancy in vault cash balancing at evening cutoff"
            className="w-full p-2.5 border border-slate-200 rounded-lg bg-white font-medium focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            required
          />
        </div>

        {/* Narrative Description */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Risk Description: *</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what occurred, who was involved, or the procedural deficiency observed..."
            className="w-full p-2.5 border border-slate-200 rounded-lg bg-white focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            required
          />
        </div>

        {/* Circumstances & Consequences */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Circumstances Surrounding the Risk:</label>
            <textarea
              rows={2}
              value={circumstances}
              onChange={(e) => setCircumstances(e.target.value)}
              placeholder="Under what conditions or operational lapses did this emerge?"
              className="w-full p-2 border border-slate-200 rounded-lg bg-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Potential Consequences:</label>
            <textarea
              rows={2}
              value={potentialConsequences}
              onChange={(e) => setPotentialConsequences(e.target.value)}
              placeholder="Financial, reputational, or regulatory exposure..."
              className="w-full p-2 border border-slate-200 rounded-lg bg-white"
            />
          </div>
        </div>

        {/* Financial exposure */}
        <div>
          <label className="block font-semibold text-slate-700 mb-1">Estimated Financial Exposure (if any):</label>
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3 font-mono text-xs font-bold text-slate-700">
              ₦
            </span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9,]*"
              value={estimatedFinancialExposure.replace(/^₦\s*/, '')}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                if (!digitsOnly) {
                  setEstimatedFinancialExposure('');
                  return;
                }
                const normalized = digitsOnly.replace(/^0+(?=\d)/, '');
                setEstimatedFinancialExposure(`₦${Number(normalized).toLocaleString('en-US')}`);
              }}
              placeholder="e.g. 450,000"
              className="w-full pl-7 pr-3 py-2 border border-slate-200 rounded-lg bg-white font-mono text-slate-900 focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            />
          </div>
          {estimatedFinancialExposure && (
            <p className="mt-1 text-[11px] text-slate-500 font-mono">
              Recorded value: {estimatedFinancialExposure}
            </p>
          )}
        </div>

        {/* Actions Taken & Preventive Recommendations */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Immediate Action Taken:</label>
            <textarea
              rows={2}
              value={immediateActionTaken}
              onChange={(e) => setImmediateActionTaken(e.target.value)}
              placeholder="Containment or immediate notification..."
              className="w-full p-2 border border-slate-200 rounded-lg bg-white"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Recommended Preventive Measures:</label>
            <textarea
              rows={2}
              value={recommendedPreventiveMeasures}
              onChange={(e) => setRecommendedPreventiveMeasures(e.target.value)}
              placeholder="Long-term controls or process updates..."
              className="w-full p-2 border border-slate-200 rounded-lg bg-white"
            />
          </div>
        </div>

        {/* Severity estimation */}
        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700">Initial Severity Estimate</span>
            <span className="font-mono text-slate-800 font-bold bg-white px-2 py-0.5 rounded border border-slate-200">
              {calculatedRisk.level} ({calculatedRisk.score})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-slate-500 text-[11px] mb-1">Likelihood (1–5): {likelihood}</label>
              <input
                type="range"
                min="1"
                max="5"
                value={likelihood}
                onChange={(e) => setLikelihood(parseInt(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>
            <div>
              <label className="block text-slate-500 text-[11px] mb-1">Impact (1–5): {impact}</label>
              <input
                type="range"
                min="1"
                max="5"
                value={impact}
                onChange={(e) => setImpact(parseInt(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>
          </div>
        </div>

        {/* Supporting Evidence */}
        <div className="space-y-2">
          <label className="block font-semibold text-slate-700">Supporting Evidence (Optional):</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Attach file name (e.g. discrepancy_sheet.pdf)"
              value={simulatedFileName}
              onChange={(e) => setSimulatedFileName(e.target.value)}
              className="flex-1 p-2 border border-slate-200 rounded-lg bg-white text-xs"
            />
            <button
              type="button"
              onClick={handleAddFile}
              className="w-full sm:w-auto px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-semibold text-xs"
            >
              Attach
            </button>
          </div>

          {evidenceFiles.length > 0 && (
            <div className="space-y-1 pt-1">
              {evidenceFiles.map((f, i) => (
                <div key={i} className="flex items-center justify-between py-1 px-2.5 bg-slate-50 rounded border text-[11px]">
                  <span className="text-slate-700">{f.name}</span>
                  <button
                    type="button"
                    onClick={() => setEvidenceFiles(evidenceFiles.filter((_, idx) => idx !== i))}
                    className="text-red-500 hover:text-red-700 text-xs"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-slate-400 text-[11px]">Submits directly to Audit & Compliance queue</span>
          <button
            type="submit"
            className="w-full sm:w-auto justify-center bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-5 py-2.5 sm:py-2 rounded-lg transition inline-flex items-center space-x-1.5 shadow-sm"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isEditing ? 'Save Changes' : 'Submit Risk Report'}</span>
          </button>
        </div>

      </form>

      {/* Confirmation Popup Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md max-h-[90dvh] overflow-y-auto text-xs">
            
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 sticky top-0 z-10">
              <div className="flex items-center space-x-2 min-w-0">
                <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900">Confirm Risk Submission</h3>
                  <p className="text-[11px] text-slate-500 truncate">Reference: {refId}</p>
                </div>
              </div>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 space-y-4">
              <p className="text-slate-700 text-sm font-semibold">
                Are you sure you want to submit this risk report to the Review Team?
              </p>

              {/* Summary Card */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Risk Title</span>
                  <p className="font-bold text-slate-900 mt-0.5">{title}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-200">
                  <div>
                    <span className="text-slate-500">Category:</span>
                    <p className="font-semibold text-slate-800">{selectedCategory.name}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Estimated Exposure:</span>
                    <p className="font-semibold text-slate-800">{estimatedFinancialExposure || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Whistleblower Policy Assurance */}
              <div className="space-y-2 text-[11px] text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div className="flex items-start space-x-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Review Team Verification:</strong> Your identity is confidentially visible <em>only</em> to the Internal Audit & Compliance Heads for assessment.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Company-Wide Anonymity:</strong> Immediately upon publication, this risk becomes visible to all staff on the Central Register, but your name is <strong>100% masked as "Anonymous Staff"</strong>.
                  </span>
                </div>
                <div className="flex items-start space-x-2">
                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Irrevocable Submission (View-Only):</strong> Once confirmed and submitted, you have <strong>no rights to edit</strong> this report. You can only view it in <em>"My Reports"</em>. Only authorized Auditors and Compliance Officers have rights to edit or calibrate this risk.
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setShowConfirmModal(false)}
                className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg border sm:border-0 border-slate-200 hover:bg-slate-200 transition disabled:opacity-50"
              >
                Go Back & Review
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleFinalConfirmedSubmit}
                className="w-full sm:w-auto justify-center bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-lg transition shadow-sm flex items-center space-x-1.5 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Saving to shared register...' : 'Yes, Confirm & Submit'}</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
