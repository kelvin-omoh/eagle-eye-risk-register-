import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Search, 
  Lock, 
  Eye, 
  Download, 
  ShieldCheck, 
  Filter, 
  ChevronLeft, 
  ChevronRight, 
  Building2, 
  Calendar,
  X,
  FileSpreadsheet,
  AlertTriangle,
  Flame,
  CheckCircle2,
  Clock,
  RotateCcw,
  MessageSquare,
  Edit3
} from 'lucide-react';
import { RISK_CATEGORIES } from '../data/mockData';
import TimeFilterControls from './TimeFilterControls';
import RiskReportForm from './RiskReportForm';
import { 
  extractTimeFilterOptions, 
  getISOWeekInfo, 
  getMonthKey, 
  getYear, 
  formatFriendlyDate 
} from '../utils/dateUtils';

export default function CentralRegisterView({ onDiscussRisk }) {
  const { currentUser, risks } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [selectedLevel, setSelectedLevel] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [viewRisk, setViewRisk] = useState(null);
  const [editingRisk, setEditingRisk] = useState(null);

  // Time Horizon & Sorting States
  const [timeMode, setTimeMode] = useState('all'); // 'all' | 'week' | 'month' | 'date' | 'year'
  const [selectedWeek, setSelectedWeek] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc'); // 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc' | 'title-asc'

  // In the Central Register, only PUBLISHED risks are shown to the general public / organization
  const publishedRisks = useMemo(() => {
    return risks.filter((r) => r.status === 'published');
  }, [risks]);

  // Unique branches extracted from data
  const availableBranches = useMemo(() => {
    const set = new Set();
    publishedRisks.forEach((r) => {
      if (r.reportedBy?.branch) set.add(r.reportedBy.branch);
    });
    return Array.from(set).sort();
  }, [publishedRisks]);

  // Extract available time filtering options across all published risks
  const timeFilterOptions = useMemo(() => {
    return extractTimeFilterOptions(publishedRisks);
  }, [publishedRisks]);

  // Counts by severity
  const criticalCount = publishedRisks.filter((r) => r.riskLevel === 'Critical').length;
  const highCount = publishedRisks.filter((r) => r.riskLevel === 'High').length;
  const mediumCount = publishedRisks.filter((r) => r.riskLevel === 'Medium').length;
  const lowCount = publishedRisks.filter((r) => r.riskLevel === 'Low').length;

  const handleResetTimeFilters = () => {
    setTimeMode('all');
    setSelectedWeek('all');
    setSelectedMonth('all');
    setSelectedDate('');
    setSelectedYear('all');
    setCurrentPage(1);
  };

  // Filtered & Sorted dataset
  const filtered = useMemo(() => {
    const result = publishedRisks.filter((risk) => {
      // 1. Text search
      const matchSearch =
        risk.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        risk.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        risk.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (risk.assignedOwner && risk.assignedOwner.toLowerCase().includes(searchTerm.toLowerCase()));

      // 2. Facet filters
      const matchCat = selectedCategory === 'all' || risk.category === selectedCategory;
      const matchLevel = selectedLevel === 'all' || risk.riskLevel.toLowerCase() === selectedLevel.toLowerCase();
      const matchBranch = selectedBranch === 'all' || risk.reportedBy?.branch === selectedBranch;

      // 3. Time Horizon filter (Week, Month, Date, Year)
      let matchTime = true;
      if (timeMode === 'week' && selectedWeek !== 'all') {
        const wInfo = getISOWeekInfo(risk.dateIdentified);
        matchTime = wInfo.key === selectedWeek;
      } else if (timeMode === 'month' && selectedMonth !== 'all') {
        const mInfo = getMonthKey(risk.dateIdentified);
        matchTime = mInfo.key === selectedMonth;
      } else if (timeMode === 'date' && selectedDate) {
        matchTime = risk.dateIdentified === selectedDate;
      } else if (timeMode === 'year' && selectedYear !== 'all') {
        const y = getYear(risk.dateIdentified);
        matchTime = String(y) === String(selectedYear);
      }

      return matchSearch && matchCat && matchLevel && matchBranch && matchTime;
    });

    // 4. Sort
    result.sort((a, b) => {
      if (sortBy === 'date-desc') {
        return (b.dateIdentified || '').localeCompare(a.dateIdentified || '');
      }
      if (sortBy === 'date-asc') {
        return (a.dateIdentified || '').localeCompare(b.dateIdentified || '');
      }
      if (sortBy === 'score-desc') {
        return (b.riskScore || 0) - (a.riskScore || 0);
      }
      if (sortBy === 'score-asc') {
        return (a.riskScore || 0) - (b.riskScore || 0);
      }
      if (sortBy === 'title-asc') {
        return (a.title || '').localeCompare(b.title || '');
      }
      return 0;
    });

    return result;
  }, [
    publishedRisks, 
    searchTerm, 
    selectedCategory, 
    selectedLevel, 
    selectedBranch,
    timeMode,
    selectedWeek,
    selectedMonth,
    selectedDate,
    selectedYear,
    sortBy
  ]);

  // Pagination calculation
  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const validPage = Math.min(currentPage, totalPages);
  const startIndex = (validPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filtered.length);
  const currentRecords = filtered.slice(startIndex, endIndex);

  const handleExportCSV = () => {
    const headers = ['Ref ID', 'Title', 'Category', 'Severity', 'Score', 'Branch', 'Exposure', 'Owner', 'Date'];
    const rows = filtered.map((r) => [
      r.id,
      `"${r.title.replace(/"/g, '""')}"`,
      `"${r.category}"`,
      r.riskLevel,
      r.riskScore,
      `"${r.reportedBy?.branch || ''}"`,
      `"${r.estimatedFinancialExposure || ''}"`,
      `"${r.assignedOwner || ''}"`,
      r.dateIdentified,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `EagleEye_RiskRegister_${timeMode}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // If authorized reviewer/publisher is editing a risk from the Central Register
  if (editingRisk && currentUser?.canReviewAndPublish) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
        <button
          onClick={() => setEditingRisk(null)}
          className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center space-x-1"
        >
          <span>← Back to Central Risk Register</span>
        </button>
        <RiskReportForm editRisk={editingRisk} onComplete={() => setEditingRisk(null)} />
      </div>
    );
  }

  return (
    <div className="w-full space-y-4 max-w-7xl">
      
      {/* 1. Header & Summary Strip */}
      <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-sm font-bold text-slate-900 tracking-tight">Enterprise Central Risk Register</h1>
            <span className="font-mono text-xs font-semibold bg-slate-100 text-slate-800 px-2 py-0.5 rounded">
              {publishedRisks.length} Published
            </span>
            {filtered.length !== publishedRisks.length && (
              <span className="font-mono text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/60 px-2 py-0.5 rounded">
                {filtered.length} Filtered
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Verified organization-wide repository of evaluated risks • Submissions displayed anonymously (Section 4.5)
          </p>
        </div>

        {/* Export Action */}
        <div className="flex items-center space-x-2 w-full sm:w-auto md:self-auto">
          <button
            onClick={handleExportCSV}
            className="w-full sm:w-auto px-3 py-2 sm:py-1.5 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-lg transition flex items-center justify-center space-x-1.5 shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV ({filtered.length})</span>
          </button>
        </div>
      </div>

      {/* 2. Interactive Severity Filter Pills Bar */}
      <div className="flex overflow-x-auto sm:flex-wrap items-center gap-1.5 sm:gap-2 pb-1 sm:pb-0 text-xs">
        {[
          { id: 'all', label: 'All Records', count: publishedRisks.length, style: 'border-slate-300' },
          { id: 'critical', label: 'Critical Priority', count: criticalCount, style: 'text-red-700 bg-red-50 border-red-200' },
          { id: 'high', label: 'High Severity', count: highCount, style: 'text-amber-800 bg-amber-50 border-amber-200' },
          { id: 'medium', label: 'Medium', count: mediumCount, style: 'text-yellow-800 bg-yellow-50 border-yellow-200' },
          { id: 'low', label: 'Low', count: lowCount, style: 'text-emerald-800 bg-emerald-50 border-emerald-200' },
        ].map((pill) => {
          const isActive = selectedLevel === pill.id;

          return (
            <button
              key={pill.id}
              onClick={() => {
                setSelectedLevel(pill.id);
                setCurrentPage(1);
              }}
              className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs font-semibold transition flex items-center space-x-1.5 ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white hover:bg-slate-50 text-slate-600 ' + pill.style
              }`}
            >
              <span>{pill.label}</span>
              <span className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                isActive ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-600'
              }`}>
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. Comprehensive Time Horizon & Sorting Bar (Week, Month, Date, Year) */}
      <TimeFilterControls
        timeMode={timeMode}
        setTimeMode={(mode) => {
          setTimeMode(mode);
          setCurrentPage(1);
        }}
        selectedWeek={selectedWeek}
        setSelectedWeek={(w) => {
          setSelectedWeek(w);
          setCurrentPage(1);
        }}
        selectedMonth={selectedMonth}
        setSelectedMonth={(m) => {
          setSelectedMonth(m);
          setCurrentPage(1);
        }}
        selectedDate={selectedDate}
        setSelectedDate={(d) => {
          setSelectedDate(d);
          setCurrentPage(1);
        }}
        selectedYear={selectedYear}
        setSelectedYear={(y) => {
          setSelectedYear(y);
          setCurrentPage(1);
        }}
        sortBy={sortBy}
        setSortBy={(s) => {
          setSortBy(s);
          setCurrentPage(1);
        }}
        filterOptions={timeFilterOptions}
        onResetTimeFilters={handleResetTimeFilters}
      />

      {/* 4. Search & Filter Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row gap-2.5 items-stretch md:items-center justify-between text-xs">
        
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by title, ref ID (e.g. ERRMS-2026-001), description, or owner..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-slate-400 bg-slate-50 focus:bg-white"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-2">
          
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full sm:w-auto py-1.5 px-2.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium text-xs focus:outline-none"
          >
            <option value="all">All Categories</option>
            {RISK_CATEGORIES.map((c) => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>

          {/* Branch Filter */}
          <select
            value={selectedBranch}
            onChange={(e) => {
              setSelectedBranch(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full sm:w-auto py-1.5 px-2.5 border border-slate-200 rounded-lg bg-white text-slate-700 font-medium text-xs focus:outline-none"
          >
            <option value="all">All Branches</option>
            {availableBranches.map((b, i) => (
              <option key={i} value={b}>{b}</option>
            ))}
          </select>

          {/* Reset Filters */}
          {(searchTerm || selectedCategory !== 'all' || selectedBranch !== 'all' || selectedLevel !== 'all' || timeMode !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
                setSelectedBranch('all');
                setSelectedLevel('all');
                handleResetTimeFilters();
                setCurrentPage(1);
              }}
              className="text-rose-600 hover:text-rose-800 text-xs px-2 py-1 font-semibold underline flex items-center space-x-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset All</span>
            </button>
          )}

        </div>
      </div>

      {/* 5. Enterprise Register: Mobile Card List (< md) + Desktop Table (md+) */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden text-xs">
        {/* Mobile Stacked Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {currentRecords.length === 0 ? (
            <div className="px-4 py-10 text-center text-slate-400">
              No matching published risk records found for the selected time horizon or filter criteria.
            </div>
          ) : (
            currentRecords.map((risk) => {
              const severityBadge = {
                Critical: 'bg-red-50 text-red-700 border-red-200',
                High: 'bg-amber-50 text-amber-800 border-amber-200',
                Medium: 'bg-yellow-50 text-yellow-800 border-yellow-200',
                Low: 'bg-emerald-50 text-emerald-800 border-emerald-200',
              }[risk.riskLevel] || 'bg-slate-100 text-slate-700';

              const isReviewTeam = currentUser?.canReviewAndPublish ||
                currentUser?.role === 'Auditor Head' ||
                currentUser?.role === 'Compliance Head';
              const isAssignedToCurrentUser =
                currentUser?.name &&
                risk.assignedOwner &&
                risk.assignedOwner.toLowerCase().includes(currentUser.name.toLowerCase());

              return (
                <div
                  key={risk.id}
                  onClick={() => setViewRisk(risk)}
                  className="p-3.5 space-y-2.5 active:bg-slate-50 transition cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200/60">
                      {risk.id}
                    </span>
                    <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-bold ${severityBadge}`}>
                      {risk.riskLevel} ({risk.riskScore})
                    </span>
                  </div>

                  <div>
                    <h3 className="font-bold text-slate-900 text-xs line-clamp-2 leading-snug">{risk.title}</h3>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                      <span className="bg-slate-100 text-slate-700 font-medium px-2 py-0.5 rounded">
                        {risk.category}
                      </span>
                      <span>•</span>
                      <span>{risk.reportedBy?.branch || 'Head Office'}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Exposure</span>
                      <span className="font-mono font-bold text-slate-800">
                        {risk.estimatedFinancialExposure || 'N/A'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block">Date</span>
                      <span className="font-mono text-slate-600">{risk.dateIdentified}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      {isAssignedToCurrentUser ? (
                        <span className="inline-flex items-center space-x-1 bg-amber-50 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-md font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                          <span>Assigned to You</span>
                        </span>
                      ) : isReviewTeam ? (
                        <span className="text-slate-600 font-semibold">
                          Owner: {risk.assignedOwner?.split(' (')[0] || 'Unassigned'}
                        </span>
                      ) : (
                        <span className="text-slate-600 font-medium">
                          {risk.reportedBy?.department || 'Operational Unit'}
                        </span>
                      )}

                      {isReviewTeam && risk.reportedBy?.name ? (
                        <span className="inline-flex items-center space-x-1 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-semibold">
                          <span>{risk.reportedBy.name}</span>
                          <span className="text-[9px] font-mono">• Audit Access</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1 text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 font-medium">
                          <Lock className="w-2.5 h-2.5 text-emerald-600" />
                          <span>Anonymous Staff</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center space-x-2 ml-auto">
                      {currentUser?.canReviewAndPublish && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingRisk(risk);
                          }}
                          className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded inline-flex items-center space-x-1"
                        >
                          <Edit3 className="w-3 h-3 text-emerald-600" />
                          <span>Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setViewRisk(risk);
                        }}
                        className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded inline-flex items-center space-x-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
              <tr>
                <th className="px-4 py-2.5 w-28">Ref ID</th>
                <th className="px-4 py-2.5">Risk Particulars & Location</th>
                <th className="px-4 py-2.5 w-44">Category</th>
                <th className="px-4 py-2.5 w-32">Exposure</th>
                <th className="px-4 py-2.5 w-28">Severity</th>
                <th className="px-4 py-2.5 w-44">Operational Ownership</th>
                <th className="px-4 py-2.5 w-32">Submitter</th>
                <th className="px-4 py-2.5 text-right w-20">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentRecords.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                    No matching published risk records found for the selected time horizon or filter criteria.
                  </td>
                </tr>
              ) : (
                currentRecords.map((risk) => {
                  const severityBadge = {
                    Critical: 'bg-red-50 text-red-700 border-red-200',
                    High: 'bg-amber-50 text-amber-800 border-amber-200',
                    Medium: 'bg-yellow-50 text-yellow-800 border-yellow-200',
                    Low: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                  }[risk.riskLevel] || 'bg-slate-100 text-slate-700';

                  return (
                    <tr 
                      key={risk.id}
                      onClick={() => setViewRisk(risk)}
                      className="hover:bg-slate-50/80 transition cursor-pointer group"
                    >
                      {/* Ref ID */}
                      <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {risk.id}
                      </td>

                      {/* Title & Branch */}
                      <td className="px-4 py-3 max-w-sm">
                        <p className="font-bold text-slate-900 truncate group-hover:text-emerald-800 transition">
                          {risk.title}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {risk.reportedBy?.branch} • {risk.dateIdentified}
                        </p>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="bg-slate-100 text-slate-700 font-medium px-2 py-0.5 rounded text-[11px]">
                          {risk.category}
                        </span>
                      </td>

                      {/* Financial Exposure */}
                      <td className="px-4 py-3 whitespace-nowrap font-mono font-semibold text-slate-800">
                        {risk.estimatedFinancialExposure || 'N/A'}
                      </td>

                      {/* Severity */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-bold ${severityBadge}`}>
                          {risk.riskLevel} ({risk.riskScore})
                        </span>
                      </td>

                      {/* Operational Ownership & Confidential Assignment */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {(() => {
                          const isReviewTeam = currentUser?.canReviewAndPublish || 
                            currentUser?.role === 'Auditor Head' || 
                            currentUser?.role === 'Compliance Head';
                          
                          const isAssignedToCurrentUser = 
                            currentUser?.name && 
                            risk.assignedOwner && 
                            risk.assignedOwner.toLowerCase().includes(currentUser.name.toLowerCase());

                          if (isAssignedToCurrentUser) {
                            return (
                              <span className="inline-flex items-center space-x-1.5 bg-amber-50 text-amber-900 border border-amber-300 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-xs">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                <span>Assigned to You</span>
                              </span>
                            );
                          }

                          if (isReviewTeam) {
                            return (
                              <div className="text-[11px]">
                                <span className="font-semibold text-slate-800 block">
                                  {risk.assignedOwner?.split(' (')[0] || 'Unassigned'}
                                </span>
                                <span className="text-[10px] text-slate-400 block">
                                  {risk.reportedBy?.branch}
                                </span>
                              </div>
                            );
                          }

                          // General Staff & Transparent Public View:
                          // Shows Branch & Department Operational Ownership, keeping individual identity confidential
                          return (
                            <div className="text-[11px]">
                              <span className="font-medium text-slate-700 block">
                                {risk.reportedBy?.branch || 'Branch Management'}
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                {risk.reportedBy?.department || 'Operational Unit'}
                              </span>
                            </div>
                          );
                        })()}
                      </td>

                      {/* Submitter (Visible to Reviewers/Auditors/Compliance, Anonymous to all general staff) */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {(() => {
                          const isReviewTeam = currentUser?.canReviewAndPublish || 
                            currentUser?.role === 'Auditor Head' || 
                            currentUser?.role === 'Compliance Head';

                          if (isReviewTeam && risk.reportedBy?.name) {
                            return (
                              <div className="text-[11px]" title="Audit Access: Original submitter identity visible to Reviewers & Compliance">
                                <span className="font-semibold text-slate-800 block truncate max-w-[130px]">
                                  {risk.reportedBy.name}
                                </span>
                                <span className="text-[9px] text-emerald-700 font-mono font-medium flex items-center space-x-0.5">
                                  <span>{risk.reportedBy.staffId || 'Staff'}</span>
                                  <span className="text-slate-300">•</span>
                                  <span>Audit Access</span>
                                </span>
                              </div>
                            );
                          }

                          return (
                            <span 
                              title="Section 4.5 Whistleblower Protection: Submitter identity is masked anonymously to all general staff"
                              className="inline-flex items-center space-x-1 text-slate-600 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 text-[10px] font-medium"
                            >
                              <Lock className="w-2.5 h-2.5 text-emerald-600" />
                              <span>Anonymous Staff</span>
                            </span>
                          );
                        })()}
                      </td>

                      {/* Action */}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-2.5">
                          {currentUser?.canReviewAndPublish && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingRisk(risk);
                              }}
                              className="text-xs font-semibold text-slate-700 hover:text-slate-900 inline-flex items-center space-x-1 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded transition"
                              title="Edit Risk Report"
                            >
                              <Edit3 className="w-3 h-3 text-emerald-600" />
                              <span>Edit</span>
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setViewRisk(risk);
                            }}
                            className="text-xs font-semibold text-emerald-700 hover:text-emerald-900 group-hover:underline inline-flex items-center space-x-0.5"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 6. Pagination Bar */}
        <div className="px-3.5 sm:px-4 py-3 border-t border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 text-xs text-slate-500">
          
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1">
            <span>Showing <strong>{filtered.length > 0 ? startIndex + 1 : 0}</strong>–<strong>{endIndex}</strong> of <strong>{filtered.length}</strong> records</span>
            <span className="text-slate-300">|</span>
            <span>Per page:</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="border border-slate-200 rounded px-1.5 py-0.5 bg-white text-slate-700 font-medium focus:outline-none"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="p-1 rounded border border-slate-200 hover:bg-white text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 py-0.5 font-mono text-xs text-slate-700 font-semibold">
              Page {validPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="p-1 rounded border border-slate-200 hover:bg-white text-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>

      </div>

      {/* 7. Detailed Risk Inspector Modal */}
      {viewRisk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90dvh] overflow-y-auto">
            
            {/* Modal Header */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 flex items-start justify-between gap-2 sticky top-0 bg-white z-10">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-slate-500">{viewRisk.id}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-xs font-semibold text-slate-600">{viewRisk.category}</span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-0.5">{viewRisk.title}</h3>
              </div>
              <button
                onClick={() => setViewRisk(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 sm:p-6 space-y-4 text-xs">
              
              {/* Top Key Metrics Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 p-3 rounded-lg border border-slate-200/80 text-center">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Severity</span>
                  <span className="font-bold text-slate-900 text-sm mt-0.5 block">{viewRisk.riskLevel} ({viewRisk.riskScore})</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Financial Exposure</span>
                  <span className="font-bold text-red-600 text-sm mt-0.5 block truncate">{viewRisk.estimatedFinancialExposure || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Branch Location</span>
                  <span className="font-semibold text-slate-800 text-xs mt-0.5 block truncate">{viewRisk.reportedBy?.branch}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-semibold block">Submitter Identity</span>
                  {(() => {
                    const isReviewTeam = currentUser?.canReviewAndPublish || 
                      currentUser?.role === 'Auditor Head' || 
                      currentUser?.role === 'Compliance Head';

                    if (isReviewTeam && viewRisk.reportedBy?.name) {
                      return (
                        <div className="mt-0.5">
                          <span className="font-bold text-slate-900 text-xs block truncate">
                            {viewRisk.reportedBy.name}
                          </span>
                          <span className="text-[10px] text-emerald-700 font-mono font-semibold block">
                            ID: {viewRisk.reportedBy.staffId} • {viewRisk.reportedBy.designation || 'Staff'}
                          </span>
                          <span className="text-[9px] text-slate-400 block italic">
                            (Review Team Access)
                          </span>
                        </div>
                      );
                    }

                    return (
                      <div className="mt-0.5">
                        <span className="font-semibold text-emerald-800 text-xs flex items-center justify-center space-x-1">
                          <Lock className="w-3 h-3 text-emerald-600" />
                          <span>Anonymous Staff</span>
                        </span>
                        <span className="text-[9px] text-slate-400 block">
                          Section 4.5 Protected
                        </span>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Narrative */}
              <div>
                <h4 className="font-bold text-slate-800 mb-1">Risk Narrative & Description:</h4>
                <p className="text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                  {viewRisk.description}
                </p>
              </div>

              {/* Circumstances & Potential Consequences */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <h4 className="font-bold text-slate-800 mb-1">Underlying Circumstances:</h4>
                  <p className="text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                    {viewRisk.circumstances || 'Reported under routine peak operations.'}
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-1">Potential Consequences:</h4>
                  <p className="text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                    {viewRisk.potentialConsequences || 'Material financial or control exposure.'}
                  </p>
                </div>
              </div>

              {/* Mitigation Directive & Owner */}
              <div className="bg-emerald-50/50 border border-emerald-200/80 rounded-lg p-3.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-emerald-950">Assigned Mitigation Action (Chapter 7):</h4>
                  <span className="font-semibold text-emerald-800 bg-white border border-emerald-200 px-2 py-0.5 rounded text-[10px]">
                    {viewRisk.mitigationPlan?.status || 'In Progress'}
                  </span>
                </div>
                <p className="text-slate-700">
                  {viewRisk.mitigationPlan?.action || viewRisk.recommendedPreventiveMeasures || 'Remedial mitigation plan pending formulation.'}
                </p>
                <div className="pt-1 text-[11px] text-slate-500 border-t border-emerald-200/60 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <span>
                    Operational Responsibility:{' '}
                    <strong className="text-slate-800">
                      {(() => {
                        const isReviewTeam = currentUser?.canReviewAndPublish || 
                          currentUser?.role === 'Auditor Head' || 
                          currentUser?.role === 'Compliance Head';
                        const isAssignedToCurrentUser = 
                          currentUser?.name && 
                          viewRisk.assignedOwner && 
                          viewRisk.assignedOwner.toLowerCase().includes(currentUser.name.toLowerCase());
                        
                        if (isAssignedToCurrentUser) return 'Assigned to You (Action Required)';
                        if (isReviewTeam) return `Assigned: ${viewRisk.assignedOwner}`;
                        return `${viewRisk.reportedBy?.branch || 'Branch Management'} Unit`;
                      })()}
                    </strong>
                  </span>
                  <span>Target Date: <strong>{viewRisk.mitigationPlan?.targetDate || '2026-12-20'}</strong></span>
                </div>
              </div>

              {/* Audit Trail */}
              <div>
                <h4 className="font-bold text-slate-800 mb-1.5">System Audit Trail (Chapter 12):</h4>
                <div className="space-y-1 border-l-2 border-slate-200 pl-3">
                  {viewRisk.auditLogs?.map((log, i) => (
                    <div key={i} className="text-[11px] text-slate-600">
                      <span className="font-mono text-slate-400">{log.timestamp}</span> — {log.action}
                    </div>
                  ))}
                </div>
              </div>

            </div>

            {/* Modal Footer */}
            <div className="px-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                {onDiscussRisk && (
                  <button
                    type="button"
                    onClick={() => {
                      const targetId = viewRisk.id;
                      setViewRisk(null);
                      onDiscussRisk(targetId);
                    }}
                    className="w-full sm:w-auto px-3 py-2 sm:py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 rounded-lg font-semibold text-xs transition flex items-center justify-center space-x-1.5 shadow-2xs"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Discuss Risk in Messenger</span>
                  </button>
                )}

                {currentUser?.canReviewAndPublish && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewRisk;
                      setViewRisk(null);
                      setEditingRisk(target);
                    }}
                    className="w-full sm:w-auto px-3 py-2 sm:py-1.5 bg-slate-900 hover:bg-black text-white rounded-lg font-semibold text-xs transition flex items-center justify-center space-x-1.5 shadow-2xs"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Edit Risk</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setViewRisk(null)}
                className="w-full sm:w-auto px-4 py-2 sm:py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold text-xs sm:ml-auto"
              >
                Close Inspector
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
