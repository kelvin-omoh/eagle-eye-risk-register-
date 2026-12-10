import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ArrowRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  Flame,
  AlertTriangle,
  Layers,
  ShieldCheck,
  ChevronRight,
  Sliders,
  HelpCircle,
  Eye,
  Building2,
  DollarSign
} from 'lucide-react';
import { INITIAL_KRIS, RISK_CATEGORIES } from '../data/mockData';

export default function PublicDashboardView({ onNavigateToReport, onNavigateToRegister }) {
  const { currentUser, risks, isSimulationActive, toggleSimulation } = useApp();
  const [activeViewMode, setActiveViewMode] = useState('executive'); // 'executive' | 'matrix'
  const [selectedTier, setSelectedTier] = useState(null); // null = auto-select highest non-zero tier
  const [previewRisk, setPreviewRisk] = useState(null);

  const publishedRisks = risks.filter((r) => r.status === 'published');
  const pendingRisks = risks.filter((r) => r.status === 'pending_review' || r.status === 'under_review');
  const criticalRisks = publishedRisks.filter((r) => r.riskLevel === 'Critical');
  const highRisks = publishedRisks.filter((r) => r.riskLevel === 'High');
  const mediumRisks = publishedRisks.filter((r) => r.riskLevel === 'Medium');
  const lowRisks = publishedRisks.filter((r) => r.riskLevel === 'Low');

  // Auto-select the highest-count tier above 0 (ties favor higher severity); fall back to 'Critical' if all are 0
  const tierCounts = [
    { id: 'Critical', count: criticalRisks.length },
    { id: 'High', count: highRisks.length },
    { id: 'Medium', count: mediumRisks.length },
    { id: 'Low', count: lowRisks.length },
  ];
  const maxTierCount = Math.max(...tierCounts.map((t) => t.count));
  const autoTier =
    maxTierCount > 0
      ? tierCounts.find((t) => t.count === maxTierCount)?.id || 'Critical'
      : 'Critical';
  const effectiveTier = selectedTier || autoTier;

  const totalPublished = publishedRisks.length || 1;
  const criticalPct = Math.round((criticalRisks.length / totalPublished) * 100);
  const highPct = Math.round((highRisks.length / totalPublished) * 100);
  const mediumPct = Math.round((mediumRisks.length / totalPublished) * 100);
  const lowPct = Math.max(0, 100 - (criticalPct + highPct + mediumPct));

  // Filtered risks for the live threat feed
  const activeFeedRisks = effectiveTier === 'all'
    ? publishedRisks
    : publishedRisks.filter((r) => r.riskLevel === effectiveTier);

  // 5x5 Heatmap data mapping
  const heatmap = {};
  for (let l = 1; l <= 5; l++) {
    heatmap[l] = {};
    for (let i = 1; i <= 5; i++) {
      heatmap[l][i] = [];
    }
  }
  publishedRisks.forEach((risk) => {
    const l = risk.likelihood || 1;
    const i = risk.impact || 1;
    if (heatmap[l] && heatmap[l][i]) {
      heatmap[l][i].push(risk);
    }
  });

  return (
    <div className="w-full space-y-5 max-w-6xl">
      
      {/* 1. Single Cohesive Executive KPI Strip (Bloomberg / Stripe Style) */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm divide-y sm:divide-y-0 sm:divide-x divide-slate-100 grid grid-cols-2 sm:grid-cols-4">
        
        <div className="p-3 sm:p-4 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 uppercase tracking-wider">Total Active Risks</span>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-xl sm:text-2xl font-bold text-slate-900 font-mono">{publishedRisks.length}</span>
            <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium">({pendingRisks.length} pending)</span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-emerald-700 font-medium mt-1">Live enterprise surveillance</p>
        </div>

        <div className="p-3 sm:p-4 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-medium text-red-600 uppercase tracking-wider flex items-center space-x-1">
            <Flame className="w-3 h-3 text-red-500 shrink-0" />
            <span>Critical Priority</span>
          </span>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-xl sm:text-2xl font-bold text-red-600 font-mono">{criticalRisks.length}</span>
            <span className="text-[10px] sm:text-[11px] text-red-700/80 font-medium">({criticalPct}%)</span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-1">Board escalation required</p>
        </div>

        <div className="p-3 sm:p-4 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-medium text-amber-700 uppercase tracking-wider flex items-center space-x-1">
            <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />
            <span>High Severity</span>
          </span>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-xl sm:text-2xl font-bold text-amber-600 font-mono">{highRisks.length}</span>
            <span className="text-[10px] sm:text-[11px] text-amber-700/80 font-medium">({highPct}%)</span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-1">Management attention (3 days)</p>
        </div>

        <div className="p-3 sm:p-4 flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-medium text-slate-500 uppercase tracking-wider">Medium & Low</span>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-xl sm:text-2xl font-bold text-slate-800 font-mono">{mediumRisks.length + lowRisks.length}</span>
            <span className="text-[10px] sm:text-[11px] text-slate-500 font-medium">({mediumPct + lowPct}%)</span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-1">Under planned branch action</p>
        </div>

      </div>

      {/* 2. Main Split Intelligence Workspace: Severity Distribution + Live Action Queue */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
        
        {/* Workspace Toolbar Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xs font-bold text-slate-900 tracking-tight">
              Enterprise Risk Exposure & Incident Response
            </h2>
          </div>

          {/* Toggle View Mode */}
          <div className="grid grid-cols-2 w-full sm:w-auto items-center bg-slate-100 p-0.5 rounded-lg text-xs">
            <button
              onClick={() => setActiveViewMode('executive')}
              className={`px-2 py-1.5 sm:px-2.5 sm:py-1 rounded-md font-semibold text-[10px] sm:text-[11px] transition ${
                activeViewMode === 'executive'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Action Center (Executive)
            </button>
            <button
              onClick={() => setActiveViewMode('matrix')}
              className={`px-2 py-1.5 sm:px-2.5 sm:py-1 rounded-md font-semibold text-[10px] sm:text-[11px] transition ${
                activeViewMode === 'matrix'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              5×5 Matrix (Auditor)
            </button>
          </div>
        </div>

        {/* Action Center Split View */}
        {activeViewMode === 'executive' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            
            {/* Left Column (5 Cols): Severity Tiers Selector */}
            <div className="lg:col-span-5 p-3.5 sm:p-5 space-y-4">
              
              {/* Stacked Proportional Severity Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-700">Portfolio Breakdown:</span>
                  <span className="font-mono">{publishedRisks.length} Records</span>
                </div>
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                  <div style={{ width: `${criticalPct}%` }} className="bg-red-500 h-full" title={`Critical: ${criticalRisks.length}`} />
                  <div style={{ width: `${highPct}%` }} className="bg-amber-500 h-full" title={`High: ${highRisks.length}`} />
                  <div style={{ width: `${mediumPct}%` }} className="bg-yellow-400 h-full" title={`Medium: ${mediumRisks.length}`} />
                  <div style={{ width: `${lowPct}%` }} className="bg-emerald-500 h-full" title={`Low: ${lowRisks.length}`} />
                </div>
              </div>

              {/* 4 Interactive Priority Selector Cards */}
              <div className="space-y-2 pt-1">
                {[
                  {
                    id: 'Critical',
                    name: 'Critical Severity',
                    count: criticalRisks.length,
                    pct: criticalPct,
                    action: 'Immediate Board Escalation',
                    color: 'red',
                    activeStyle: 'border-red-500 bg-red-50/50 ring-1 ring-red-400',
                    badge: 'bg-red-100 text-red-700',
                  },
                  {
                    id: 'High',
                    name: 'High Severity',
                    count: highRisks.length,
                    pct: highPct,
                    action: 'Senior Management (3 Days)',
                    color: 'amber',
                    activeStyle: 'border-amber-500 bg-amber-50/50 ring-1 ring-amber-400',
                    badge: 'bg-amber-100 text-amber-800',
                  },
                  {
                    id: 'Medium',
                    name: 'Medium Severity',
                    count: mediumRisks.length,
                    pct: mediumPct,
                    action: 'Branch Action Plan (14 Days)',
                    color: 'yellow',
                    activeStyle: 'border-yellow-500 bg-yellow-50/50 ring-1 ring-yellow-400',
                    badge: 'bg-yellow-100 text-yellow-800',
                  },
                  {
                    id: 'Low',
                    name: 'Low Severity',
                    count: lowRisks.length,
                    pct: lowPct,
                    action: 'Routine Branch Supervision',
                    color: 'emerald',
                    activeStyle: 'border-emerald-500 bg-emerald-50/50 ring-1 ring-emerald-400',
                    badge: 'bg-emerald-100 text-emerald-800',
                  },
                ].map((tier) => {
                  const isSelected = effectiveTier === tier.id;

                  return (
                    <div
                      key={tier.id}
                      onClick={() => setSelectedTier(tier.id)}
                      className={`p-3 rounded-lg border cursor-pointer transition text-xs flex items-center justify-between ${
                        isSelected
                          ? tier.activeStyle
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className={`w-2 h-2 rounded-full ${
                            tier.color === 'red' ? 'bg-red-500' :
                            tier.color === 'amber' ? 'bg-amber-500' :
                            tier.color === 'yellow' ? 'bg-yellow-400' : 'bg-emerald-500'
                          }`}></span>
                          <span className="font-bold text-slate-900">{tier.name}</span>
                          <span className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-semibold ${tier.badge}`}>
                            {tier.pct}%
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 pl-4">{tier.action}</p>
                      </div>

                      <div className="text-right pl-2">
                        <span className="text-base font-bold font-mono text-slate-900">{tier.count}</span>
                        <ChevronRight className={`w-4 h-4 ml-auto mt-0.5 transition ${isSelected ? 'text-slate-900' : 'text-slate-300'}`} />
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>

            {/* Right Column (7 Cols): Live Action Feed for Selected Tier */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              
              {/* Feed Header */}
              <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-slate-100 bg-slate-50/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-800">
                  {effectiveTier} Priority Action Queue ({activeFeedRisks.length} Total)
                </span>
                <button
                  onClick={onNavigateToRegister}
                  className="text-emerald-700 hover:underline font-semibold text-[11px]"
                >
                  View in Full Register →
                </button>
              </div>

              {/* Scrollable Feed List with max-height to prevent page stretching */}
              <div className="divide-y divide-slate-100 overflow-y-auto max-h-[380px] p-2 space-y-1.5 scrollbar-thin flex-1">
                {activeFeedRisks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-14 px-6 text-center">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mb-2.5">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <h4 className="text-xs font-bold text-slate-800">
                      No Risks Associated
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1 max-w-xs leading-relaxed">
                      There is no risk associated with this particular severity tier or incident response queue.
                    </p>
                  </div>
                ) : (
                  activeFeedRisks.slice(0, 20).map((risk) => (
                    <div
                      key={risk.id}
                      onClick={() => setPreviewRisk(risk)}
                      className="p-3 bg-white hover:bg-slate-50 rounded-lg border border-transparent hover:border-slate-200 transition cursor-pointer text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-400">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="font-mono font-bold text-slate-900">{risk.id}</span>
                          <span>•</span>
                          <span className="font-semibold text-slate-600 truncate">{risk.category}</span>
                        </div>
                        <span className="font-mono font-bold text-slate-900 shrink-0">{risk.estimatedFinancialExposure}</span>
                      </div>

                      <h4 className="font-bold text-slate-900 mt-1 line-clamp-2 sm:line-clamp-1">{risk.title}</h4>
                      <p className="text-slate-500 text-[11px] line-clamp-2 sm:line-clamp-1 mt-0.5">{risk.description}</p>

                      <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[10px] text-slate-400 pt-1 border-t border-slate-50">
                        <span>Branch: <strong className="text-slate-700">{risk.reportedBy?.branch}</strong></span>
                        <span>
                          Ownership:{' '}
                          <strong className="text-slate-700">
                            {(() => {
                              const isReviewTeam = currentUser?.canReviewAndPublish || 
                                currentUser?.role === 'Auditor Head' || 
                                currentUser?.role === 'Compliance Head';
                              const isAssignedToMe = currentUser?.name && 
                                risk.assignedOwner && 
                                risk.assignedOwner.toLowerCase().includes(currentUser.name.toLowerCase());

                              if (isAssignedToMe) return 'Assigned to You';
                              if (isReviewTeam) return risk.assignedOwner?.split(' (')[0];
                              return `${risk.reportedBy?.department || 'Operations'} Unit`;
                            })()}
                          </strong>
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Feed Footer */}
              <div className="px-3.5 sm:px-5 py-2.5 border-t border-slate-100 bg-slate-50/60 text-[11px] text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-center sm:text-left">
                <span>
                  {activeFeedRisks.length === 0
                    ? `No verified incidents under ${effectiveTier} status`
                    : `Showing top ${Math.min(20, activeFeedRisks.length)} verified incidents under ${effectiveTier} status`}
                </span>
                <span className="font-semibold text-slate-700">Submissions masked anonymously</span>
              </div>

            </div>

          </div>
        ) : (
          /* Technical 5x5 Grid for Compliance / Auditors */
          <div className="p-3.5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pb-2">
              <span>Auditor Matrix: Likelihood (1–5) × Impact (1–5)</span>
              <span className="font-mono">Total Cells: 25</span>
            </div>

            <div className="overflow-x-auto pb-1">
              <div className="flex min-w-[290px]">
                <div className="w-6 sm:w-8 flex items-center justify-center shrink-0">
                  <span className="transform -rotate-90 text-[9px] sm:text-[10px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                    Likelihood ↑
                  </span>
                </div>

                <div className="flex-1 space-y-1.5">
                  {[5, 4, 3, 2, 1].map((l) => (
                    <div key={l} className="flex items-center space-x-1.5 sm:space-x-2">
                      <span className="w-3 text-xs text-slate-400 text-right">{l}</span>
                      <div className="grid grid-cols-5 gap-1 sm:gap-1.5 flex-1">
                        {[1, 2, 3, 4, 5].map((i) => {
                          const score = l * i;
                          const cellRisks = heatmap[l][i];
                          const count = cellRisks.length;

                          let cellStyle = 'bg-slate-50 text-slate-500 border-slate-200';
                          if (score >= 17) {
                            cellStyle = 'bg-red-50 text-red-700 border-red-200 font-semibold';
                          } else if (score >= 10) {
                            cellStyle = 'bg-amber-50 text-amber-700 border-amber-200 font-semibold';
                          } else if (score >= 5) {
                            cellStyle = 'bg-yellow-50 text-yellow-800 border-yellow-200';
                          } else {
                            cellStyle = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                          }

                          return (
                            <div
                              key={i}
                              title={`L: ${l}, I: ${i} (Score: ${score}) — ${count} risk(s)`}
                              className={`h-10 sm:h-11 rounded-lg border text-center flex flex-col items-center justify-center transition-colors ${cellStyle} ${
                                count > 0 ? 'ring-1 ring-slate-900 font-bold' : ''
                              }`}
                            >
                              <span className="text-[10px] opacity-60 leading-none">{score}</span>
                              {count > 0 && (
                                <span className="text-xs font-bold text-slate-900 mt-0.5">
                                  {count}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}

                  <div className="flex items-center space-x-1.5 sm:space-x-2 pt-2">
                    <span className="w-3"></span>
                    <div className="grid grid-cols-5 gap-1 sm:gap-1.5 flex-1 text-center text-[9px] sm:text-[10px] text-slate-400">
                      <span><span className="sm:hidden">1</span><span className="hidden sm:inline">1: Insignificant</span></span>
                      <span><span className="sm:hidden">2</span><span className="hidden sm:inline">2: Minor</span></span>
                      <span><span className="sm:hidden">3</span><span className="hidden sm:inline">3: Moderate</span></span>
                      <span><span className="sm:hidden">4</span><span className="hidden sm:inline">4: Major</span></span>
                      <span><span className="sm:hidden">5</span><span className="hidden sm:inline">5: Severe</span></span>
                    </div>
                  </div>

                  <div className="text-center pt-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                      Impact (1–5) →
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* 3. Operations & Surveillance Row: KRIs and Category Meters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* KRIs (6 Cols) */}
        <div className="lg:col-span-6 bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-900">Key Risk Indicators (KRIs)</h3>
              <p className="text-[11px] text-slate-400">Early warning threshold surveillance</p>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Ch. 10</span>
          </div>

          <div className="space-y-2.5">
            {INITIAL_KRIS.slice(0, 5).map((kri, index) => {
              const isBreached = kri.status === 'breached';

              return (
                <div key={index} className="flex items-center justify-between py-1 text-xs border-b border-slate-50 last:border-0">
                  <div className="pr-2">
                    <p className="font-semibold text-slate-800 leading-tight">{kri.indicator}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{kri.area} • Target: {kri.threshold}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={`inline-block font-mono text-xs px-2 py-0.5 rounded font-bold ${
                      isBreached ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {kri.current}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 10 Categories Meter (6 Cols) */}
        <div className="lg:col-span-6 bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200/90 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div>
              <h3 className="text-xs font-bold text-slate-900">Distribution by Statutory Category</h3>
              <p className="text-[11px] text-slate-400">Volume across 10 statutory risk domains</p>
            </div>
            <span className="text-[10px] font-mono text-slate-400">Ch. 3</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {RISK_CATEGORIES.slice(0, 8).map((cat) => {
              const count = publishedRisks.filter((r) => r.category === cat.name).length;
              return (
                <div key={cat.id} className="p-2 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                  <div className="min-w-0 pr-2">
                    <span className="text-[9px] font-mono text-slate-400 uppercase">{cat.code}</span>
                    <p className="font-semibold text-slate-800 truncate leading-tight">{cat.name}</p>
                  </div>
                  <span className="text-xs font-bold font-mono text-slate-900">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* Quick Preview Modal for Feed Items */}
      {previewRisk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[90dvh] overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
            <div className="flex justify-between items-start gap-2 border-b border-slate-100 pb-3 sticky top-0 bg-white">
              <div className="min-w-0">
                <span className="font-mono text-xs text-slate-400">{previewRisk.id}</span>
                <h3 className="text-sm sm:text-base font-bold text-slate-900">{previewRisk.title}</h3>
              </div>
              <button onClick={() => setPreviewRisk(null)} className="text-slate-400 hover:text-slate-600 p-1 shrink-0">✕</button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-100 text-left sm:text-center">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block">Severity</span>
                  <span className="font-bold text-slate-900">{previewRisk.riskLevel}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block">Exposure</span>
                  <span className="font-bold text-red-600 truncate block">{previewRisk.estimatedFinancialExposure}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block">Operational Unit</span>
                  <span className="font-bold text-slate-900 truncate block">
                    {(() => {
                      const isReviewTeam =
                        currentUser?.canReviewAndPublish ||
                        currentUser?.role === 'Auditor Head' ||
                        currentUser?.role === 'Compliance Head';
                      const isAssignedToMe =
                        currentUser?.name &&
                        previewRisk.assignedOwner &&
                        previewRisk.assignedOwner.toLowerCase().includes(currentUser.name.toLowerCase());

                      if (isAssignedToMe) return 'Assigned to You';
                      if (isReviewTeam) return previewRisk.assignedOwner;
                      return `${previewRisk.reportedBy?.branch || 'Branch Management'} Unit`;
                    })()}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 mb-0.5">Description</h4>
                <p className="text-slate-600 leading-relaxed">{previewRisk.description}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 mb-0.5">Circumstances</h4>
                <p className="text-slate-600 leading-relaxed">{previewRisk.circumstances || 'N/A'}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setPreviewRisk(null)}
                className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
