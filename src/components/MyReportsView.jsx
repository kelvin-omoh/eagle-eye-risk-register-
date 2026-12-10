import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  FileText, 
  Edit3, 
  Lock, 
  Eye, 
  PlusCircle, 
  CheckCircle2, 
  Clock,
  ShieldCheck,
  AlertTriangle,
  Search,
  Filter,
  Building2,
  Calendar,
  X,
  DollarSign,
  User,
  LayoutGrid,
  List,
  Info,
  ChevronRight,
  ArrowRight,
  Layers
} from 'lucide-react';
import { RISK_CATEGORIES } from '../data/mockData';
import RiskReportForm from './RiskReportForm';
import TimeFilterControls from './TimeFilterControls';
import { 
  extractTimeFilterOptions, 
  getISOWeekInfo, 
  getMonthKey, 
  getYear, 
  formatFriendlyDate 
} from '../utils/dateUtils';

export default function MyReportsView({ onNavigateToReport }) {
  const { currentUser, risks } = useApp();
  const [editingRisk, setEditingRisk] = useState(null);
  const [viewingDetailRisk, setViewingDetailRisk] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'pending' | 'published'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'

  // Time & Sort State
  const [timeMode, setTimeMode] = useState('all'); // 'all' | 'week' | 'month' | 'date' | 'year'
  const [selectedWeek, setSelectedWeek] = useState('all');
  const [selectedMonth, setSelectedMonth] = useState('all');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedYear, setSelectedYear] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc'); // 'date-desc' | 'date-asc' | 'score-desc' | 'score-asc' | 'title-asc'
  const [groupBy, setGroupBy] = useState('none'); // 'none' | 'week' | 'month' | 'year' | 'date'

  // Filter risks submitted by the logged-in user
  const myRisks = useMemo(() => {
    if (!currentUser) return [];
    return risks.filter((r) => r.reportedBy?.id === currentUser.id);
  }, [risks, currentUser]);

  // Derived metrics
  const pendingCount = useMemo(() => myRisks.filter((r) => r.status === 'pending_review').length, [myRisks]);
  const publishedCount = useMemo(() => myRisks.filter((r) => r.status === 'published').length, [myRisks]);
  
  // Calculate total exposure reported if available
  const totalExposureSum = useMemo(() => {
    let sum = 0;
    myRisks.forEach((r) => {
      if (r.estimatedFinancialExposure) {
        const clean = r.estimatedFinancialExposure.replace(/[^0-9]/g, '');
        if (clean) sum += parseInt(clean, 10);
      }
    });
    return sum > 0 ? `₦${sum.toLocaleString()}` : 'None recorded';
  }, [myRisks]);

  // Extract available time filtering options from user's risks
  const timeFilterOptions = useMemo(() => {
    return extractTimeFilterOptions(myRisks);
  }, [myRisks]);

  // Reset time filters handler
  const handleResetTimeFilters = () => {
    setTimeMode('all');
    setSelectedWeek('all');
    setSelectedMonth('all');
    setSelectedDate('');
    setSelectedYear('all');
  };

  // Filtered and Sorted reports
  const filteredAndSortedReports = useMemo(() => {
    // 1. Filter
    const filtered = myRisks.filter((risk) => {
      // Tab filter
      if (activeTab === 'pending' && risk.status !== 'pending_review') return false;
      if (activeTab === 'published' && risk.status !== 'published') return false;

      // Category filter
      if (selectedCategory !== 'all' && risk.category !== selectedCategory && risk.categoryId !== selectedCategory) {
        return false;
      }

      // Time Horizon filter
      if (timeMode === 'week' && selectedWeek !== 'all') {
        const wInfo = getISOWeekInfo(risk.dateIdentified);
        if (wInfo.key !== selectedWeek) return false;
      } else if (timeMode === 'month' && selectedMonth !== 'all') {
        const mInfo = getMonthKey(risk.dateIdentified);
        if (mInfo.key !== selectedMonth) return false;
      } else if (timeMode === 'date' && selectedDate) {
        if (risk.dateIdentified !== selectedDate) return false;
      } else if (timeMode === 'year' && selectedYear !== 'all') {
        const y = getYear(risk.dateIdentified);
        if (String(y) !== String(selectedYear)) return false;
      }

      // Search term
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchTitle = risk.title?.toLowerCase().includes(term);
        const matchId = risk.id?.toLowerCase().includes(term);
        const matchDesc = risk.description?.toLowerCase().includes(term);
        const matchCat = risk.category?.toLowerCase().includes(term);
        if (!matchTitle && !matchId && !matchDesc && !matchCat) return false;
      }

      return true;
    });

    // 2. Sort
    filtered.sort((a, b) => {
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

    return filtered;
  }, [
    myRisks, 
    activeTab, 
    selectedCategory, 
    searchTerm, 
    timeMode, 
    selectedWeek, 
    selectedMonth, 
    selectedDate, 
    selectedYear, 
    sortBy
  ]);

  // Grouped reports breakdown if groupBy is active
  const groupedSections = useMemo(() => {
    if (groupBy === 'none') {
      return [{ groupKey: 'all', groupLabel: '', items: filteredAndSortedReports }];
    }

    const groupsMap = new Map();

    filteredAndSortedReports.forEach((risk) => {
      let key = 'Other';
      let label = 'Other';

      if (groupBy === 'week') {
        const wInfo = getISOWeekInfo(risk.dateIdentified);
        key = wInfo.key;
        label = wInfo.label;
      } else if (groupBy === 'month') {
        const mInfo = getMonthKey(risk.dateIdentified);
        key = mInfo.key;
        label = mInfo.label;
      } else if (groupBy === 'year') {
        const y = getYear(risk.dateIdentified);
        key = String(y || 'Unknown');
        label = `Year ${y || 'Unknown'}`;
      } else if (groupBy === 'date') {
        key = risk.dateIdentified || 'Unknown';
        label = formatFriendlyDate(risk.dateIdentified);
      }

      if (!groupsMap.has(key)) {
        groupsMap.set(key, { groupKey: key, groupLabel: label, items: [] });
      }
      groupsMap.get(key).items.push(risk);
    });

    return Array.from(groupsMap.values());
  }, [filteredAndSortedReports, groupBy]);

  // If in edit mode, render RiskReportForm
  if (editingRisk) {
    return (
      <div className="space-y-4 max-w-5xl mx-auto pb-12">
        <div className="bg-white px-5 py-3 rounded-xl border border-slate-200/90 shadow-sm flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs">
            <button
              onClick={() => setEditingRisk(null)}
              className="text-slate-500 hover:text-slate-900 font-semibold transition flex items-center space-x-1"
            >
              <span>My Reports</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-mono font-bold text-slate-900">{editingRisk.id}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-emerald-700 font-medium">Edit Draft (Pending Review)</span>
          </div>

          <button
            onClick={() => setEditingRisk(null)}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition"
          >
            Cancel & Return
          </button>
        </div>

        <RiskReportForm editRisk={editingRisk} onComplete={() => setEditingRisk(null)} />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center">
        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
          <User className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800">Authentication Required</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          Please select or authenticate a staff profile to access your personal incident and risk reports repository.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-4 max-w-7xl mx-auto pb-12">

      {/* 1. Header & Quick Action */}
      <div className="bg-white p-3.5 sm:p-5 rounded-xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base font-bold text-slate-900 tracking-tight">Staff Incident & Risk Log</h1>
            <span className="font-mono text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/60 px-2 py-0.5 rounded">
              {myRisks.length} Logged
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-1.5">
            <span>Author:</span>
            <strong className="text-slate-700">{currentUser.name}</strong>
            <span className="text-slate-300">•</span>
            <span>{currentUser.role}</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500">{currentUser.branch || 'Head Office'}</span>
          </p>
        </div>

        <div className="flex items-center space-x-2.5 w-full sm:w-auto md:self-auto">
          <button
            onClick={onNavigateToReport}
            className="w-full sm:w-auto justify-center bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm transition inline-flex items-center space-x-1.5"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Submit Risk Report (Form 4.4)</span>
          </button>
        </div>
      </div>

      {/* 2. Executive KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
        
        {/* Total Authored */}
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Authored</span>
            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5">
            <span className="text-xl sm:text-2xl font-black text-slate-900">{myRisks.length}</span>
            <span className="text-[11px] text-slate-500">records</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Logged by your staff ID</p>
        </div>

        {/* Pending Review (Locked / View-Only) */}
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-amber-200/80 shadow-sm bg-gradient-to-b from-amber-50/20 to-transparent">
          <div className="flex items-center justify-between text-amber-600">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-amber-800">Pending Review</span>
            <Clock className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-black text-amber-900">{pendingCount}</span>
            <span className="text-[10px] font-semibold text-amber-800 bg-amber-100/80 px-1.5 py-0.5 rounded flex items-center space-x-0.5">
              <Lock className="w-2.5 h-2.5" />
              <span>View Only</span>
            </span>
          </div>
          <p className="text-[10px] text-amber-700/80 mt-1">Audit & Compliance Calibration Only</p>
        </div>

        {/* Published & Locked */}
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-emerald-200/80 shadow-sm bg-gradient-to-b from-emerald-50/20 to-transparent">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-emerald-800">Published & Locked</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-black text-emerald-950">{publishedCount}</span>
            <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100/70 px-1.5 py-0.5 rounded flex items-center space-x-0.5">
              <Lock className="w-2.5 h-2.5" />
              <span>Immutable</span>
            </span>
          </div>
          <p className="text-[10px] text-emerald-700/80 mt-1">Verified on Central Register</p>
        </div>

        {/* Financial Exposure Sum */}
        <div className="bg-white p-3 sm:p-4 rounded-xl border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-500">Reported Exposure</span>
            <DollarSign className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <div className="mt-2">
            <span className="text-base sm:text-lg font-black text-slate-900 truncate block">
              {totalExposureSum}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Identified potential risk exposure</p>
        </div>

      </div>

      {/* 3. Whistleblower Anonymity & Protection Banner (Section 4.5) */}
      <div className="bg-slate-900 text-white p-3.5 sm:p-4 rounded-xl shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start space-x-3">
          <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg shrink-0 mt-0.5 border border-emerald-500/30">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-xs font-bold text-white tracking-wide uppercase">
                Section 4.5 Whistleblower Protection Guarantee
              </h3>
              <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold px-2 py-0.5 rounded border border-emerald-500/40">
                Active Policy
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1 leading-relaxed max-w-3xl">
              Your identity is visible to you in this personal log so you can track management resolutions. 
              However, upon evaluation and publishing by the Review Team, your name and staff ID are 
              <strong className="text-white font-semibold"> strictly anonymized as "Anonymous Staff Member"</strong> across the general organization register.
            </p>
          </div>
        </div>

        <div className="text-left md:text-right shrink-0 border-t md:border-0 border-slate-800 pt-2 md:pt-0">
          <span className="text-[11px] text-slate-400 block">Editing Governance:</span>
          <span className="text-[11px] font-semibold text-emerald-400">
            Locked Upon Submission • Audit & Compliance Review Only
          </span>
        </div>
      </div>

      {/* 4. Time Sorting & Period Filtering Bar (Per Week, Per Month, Per Date, Per Year) */}
      <TimeFilterControls
        timeMode={timeMode}
        setTimeMode={setTimeMode}
        selectedWeek={selectedWeek}
        setSelectedWeek={setSelectedWeek}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        sortBy={sortBy}
        setSortBy={setSortBy}
        groupBy={groupBy}
        setGroupBy={setGroupBy}
        filterOptions={timeFilterOptions}
        onResetTimeFilters={handleResetTimeFilters}
      />

      {/* 5. Filter Toolbar & Search Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Status Tabs */}
          <div className="flex items-center space-x-1 bg-slate-100/80 p-1 rounded-lg w-full sm:w-auto overflow-x-auto">
            <button
              onClick={() => setActiveTab('all')}
              className={`shrink-0 whitespace-nowrap text-xs font-semibold px-3 py-1.5 rounded-md transition ${
                activeTab === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Reports ({myRisks.length})
            </button>

            <button
              onClick={() => setActiveTab('pending')}
              className={`shrink-0 whitespace-nowrap text-xs font-semibold px-3 py-1.5 rounded-md transition flex items-center space-x-1.5 ${
                activeTab === 'pending'
                  ? 'bg-white text-amber-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>Pending Review ({pendingCount})</span>
            </button>

            <button
              onClick={() => setActiveTab('published')}
              className={`shrink-0 whitespace-nowrap text-xs font-semibold px-3 py-1.5 rounded-md transition flex items-center space-x-1.5 ${
                activeTab === 'published'
                  ? 'bg-white text-emerald-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Published & Locked ({publishedCount})</span>
            </button>
          </div>

          {/* View Mode Toggle (Desktop/Tablet) */}
          <div className="hidden md:flex items-center space-x-1 self-end md:self-auto">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg border text-xs font-medium transition ${
                viewMode === 'table'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              title="Compact Table Grid"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg border text-xs font-medium transition ${
                viewMode === 'cards'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              title="Detailed Cards Feed"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Category Filter Row */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
          <div className="relative flex-1 w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by title, Ref ID, description, or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-8 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500 focus:bg-white transition"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full sm:w-56 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-medium"
            >
              <option value="all">All 10 Risk Categories</option>
              {RISK_CATEGORIES.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 6. Reports Container: Empty State or Grouped Sections */}
      {myRisks.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/90 p-12 text-center shadow-sm">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">No Reports Logged Under This Account</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
            You are logged in as <strong className="text-slate-700">{currentUser.name}</strong> ({currentUser.role}). 
            Any operational risks, control deficiencies, or fraud vulnerabilities you identify in your branch can be logged here.
          </p>
          <div className="mt-5 flex items-center justify-center space-x-3">
            <button
              onClick={onNavigateToReport}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm transition inline-flex items-center space-x-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Submit First Risk Report</span>
            </button>
          </div>
        </div>
      ) : filteredAndSortedReports.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/90 p-10 text-center shadow-sm">
          <Filter className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <h3 className="text-xs font-bold text-slate-800">No matching reports found</h3>
          <p className="text-[11px] text-slate-500 mt-1">
            No submissions matched your search query or time filter criteria.
          </p>
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('all');
              setActiveTab('all');
              handleResetTimeFilters();
            }}
            className="mt-3 text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline"
          >
            Clear All Filters & Reset Time
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedSections.map((group) => (
            <div key={group.groupKey} className="space-y-2">
              
              {/* Group Header (if grouped) */}
              {group.groupLabel && (
                <div className="flex items-center space-x-2 px-1 pt-2">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  <h3 className="text-xs font-bold text-slate-800 tracking-tight">
                    {group.groupLabel}
                  </h3>
                  <span className="font-mono text-[10px] font-semibold bg-slate-200/70 text-slate-700 px-1.5 py-0.2 rounded">
                    {group.items.length} {group.items.length === 1 ? 'report' : 'reports'}
                  </span>
                </div>
              )}

              {viewMode === 'table' && (
                /* High-Density Senior UI Table Grid (Desktop/Tablet only) */
                <div className="hidden md:block bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50/80 border-b border-slate-200/90 text-slate-500 text-[11px] font-bold uppercase tracking-wider">
                          <th className="py-2.5 px-4 w-32">Ref ID</th>
                          <th className="py-2.5 px-4 min-w-[280px]">Risk Title & Narrative</th>
                          <th className="py-2.5 px-4 w-40">Category</th>
                          <th className="py-2.5 px-4 w-28 text-center">Severity</th>
                          <th className="py-2.5 px-4 w-32">Exposure</th>
                          <th className="py-2.5 px-4 w-40 text-center">Workflow Status</th>
                          <th className="py-2.5 px-4 w-32 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {group.items.map((risk) => {
                          const isPublished = risk.status === 'published';
                          const level = risk.riskLevel || 'Medium';

                          return (
                            <tr 
                              key={risk.id}
                              className="hover:bg-slate-50/60 transition-colors group"
                            >
                              {/* Ref ID */}
                              <td className="py-3 px-4 align-top font-mono font-bold text-slate-900 text-[11px]">
                                <span className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200/60">
                                  {risk.id}
                                </span>
                                <div className="text-[10px] text-slate-400 font-sans mt-1">
                                  {risk.dateIdentified}
                                </div>
                              </td>

                              {/* Title & Description */}
                              <td className="py-3 px-4 align-top">
                                <button
                                  onClick={() => setViewingDetailRisk(risk)}
                                  className="font-bold text-slate-900 hover:text-emerald-700 transition text-left text-xs line-clamp-1 block group-hover:underline"
                                >
                                  {risk.title}
                                </button>
                                <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                                  {risk.description}
                                </p>
                              </td>

                              {/* Category */}
                              <td className="py-3 px-4 align-top">
                                <span className="text-[11px] font-medium text-slate-700 block leading-tight">
                                  {risk.category}
                                </span>
                                <span className="text-[10px] text-slate-400 mt-0.5 block">
                                  {risk.reportedBy?.branch || 'Branch'}
                                </span>
                              </td>

                              {/* Severity Pill */}
                              <td className="py-3 px-4 align-top text-center">
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                                    level === 'Critical'
                                      ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                      : level === 'High'
                                      ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                      : level === 'Medium'
                                      ? 'bg-amber-50 text-amber-800 border border-amber-100'
                                      : 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                                  }`}
                                >
                                  {level} ({risk.riskScore || '—'})
                                </span>
                              </td>

                              {/* Exposure */}
                              <td className="py-3 px-4 align-top font-mono text-[11px] font-semibold text-slate-700">
                                {risk.estimatedFinancialExposure || '—'}
                              </td>

                              {/* Workflow Status */}
                              <td className="py-3 px-4 align-top text-center">
                                {isPublished ? (
                                  <div className="inline-flex flex-col items-center">
                                    <span className="inline-flex items-center space-x-1 text-emerald-800 font-semibold bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded text-[10px]">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                      <span>Published</span>
                                    </span>
                                    <span className="text-[9px] text-slate-400 mt-0.5 flex items-center space-x-0.5">
                                      <Lock className="w-2.5 h-2.5" />
                                      <span>Anonymous on Register</span>
                                    </span>
                                  </div>
                                ) : (
                                  <div className="inline-flex flex-col items-center">
                                    <span className="inline-flex items-center space-x-1 text-amber-800 font-semibold bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded text-[10px]">
                                      <Clock className="w-3 h-3 text-amber-600" />
                                      <span>Pending Review</span>
                                    </span>
                                    <span className="text-[9px] text-slate-500 mt-0.5 flex items-center space-x-0.5">
                                      <Lock className="w-2.5 h-2.5 text-slate-400" />
                                      <span>Locked (View Only)</span>
                                    </span>
                                  </div>
                                )}
                              </td>

                              {/* Actions */}
                              <td className="py-3 px-4 align-top text-right">
                                <div className="flex items-center justify-end space-x-1.5">
                                  {isPublished ? (
                                    <span
                                      title="Report is published to the Central Register and locked"
                                      className="inline-flex items-center space-x-1 text-[10px] text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-200 cursor-not-allowed"
                                    >
                                      <Lock className="w-3 h-3 text-slate-400" />
                                      <span>Published</span>
                                    </span>
                                  ) : currentUser?.canReviewAndPublish ? (
                                    <button
                                      onClick={() => setEditingRisk(risk)}
                                      className="bg-slate-900 hover:bg-black text-white text-[10px] font-semibold px-2.5 py-1 rounded-md transition inline-flex items-center space-x-1 shadow-xs"
                                    >
                                      <Edit3 className="w-3 h-3 text-emerald-400" />
                                      <span>Edit</span>
                                    </button>
                                  ) : (
                                    <span
                                      title="Once submitted, reporters cannot edit this risk. Only Auditors and Compliance can calibrate."
                                      className="inline-flex items-center space-x-1 text-[10px] text-slate-400 bg-slate-50 px-2 py-1 rounded border border-slate-200 cursor-not-allowed"
                                    >
                                      <Lock className="w-3 h-3 text-slate-400" />
                                      <span>Locked</span>
                                    </span>
                                  )}

                                  <button
                                    onClick={() => setViewingDetailRisk(risk)}
                                    className="text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-1 rounded-md transition text-[11px] font-medium flex items-center space-x-1"
                                    title="Inspect Details"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                    <span>View</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="p-3 bg-slate-50 border-t border-slate-200 text-slate-500 text-[11px] flex items-center justify-between">
                    <span>
                      Showing {group.items.length} records 
                      {sortBy === 'date-desc' && ' • Sorted by Date (Newest)'}
                      {sortBy === 'date-asc' && ' • Sorted by Date (Oldest)'}
                      {sortBy === 'score-desc' && ' • Sorted by Score (Highest)'}
                      {sortBy === 'score-asc' && ' • Sorted by Score (Lowest)'}
                    </span>
                    <span className="text-slate-400">Eagle Eye ERRMS • Section 4.4 Reporting Framework</span>
                  </div>
                </div>
              )}

              {/* Detailed Cards Feed (Always visible on mobile, and on desktop when cards mode active) */}
              <div className={`${viewMode === 'cards' ? 'grid' : 'grid md:hidden'} grid-cols-1 md:grid-cols-2 gap-3.5`}>
                  {group.items.map((risk) => {
                    const isPublished = risk.status === 'published';
                    const level = risk.riskLevel || 'Medium';

                    return (
                      <div
                        key={risk.id}
                        className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-sm hover:border-slate-300 transition flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center space-x-2">
                              <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded text-[11px] border border-slate-200/60">
                                {risk.id}
                              </span>
                              <span className="text-slate-500 text-[11px]">{risk.category}</span>
                            </div>

                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                                level === 'Critical'
                                  ? 'bg-rose-100 text-rose-800'
                                  : level === 'High'
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-emerald-50 text-emerald-800'
                              }`}
                            >
                              {level} ({risk.riskScore || '—'})
                            </span>
                          </div>

                          <h3 className="text-xs font-bold text-slate-900 mt-2.5 line-clamp-1">
                            {risk.title}
                          </h3>
                          <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                            {risk.description}
                          </p>

                          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <div className="flex items-center space-x-1.5 text-slate-500">
                              <Calendar className="w-3.5 h-3.5 text-slate-400" />
                              <span>{risk.dateIdentified}</span>
                            </div>

                            {risk.estimatedFinancialExposure && (
                              <span className="font-mono font-semibold text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-100 text-[10px]">
                                Exp: {risk.estimatedFinancialExposure}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                          {isPublished ? (
                            <span className="inline-flex items-center space-x-1 text-emerald-800 font-semibold bg-emerald-50 px-2 py-0.5 rounded text-[10px]">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Published & Anonymized</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center space-x-1 text-amber-800 font-semibold bg-amber-50 px-2 py-0.5 rounded text-[10px]">
                              <Clock className="w-3 h-3 text-amber-600" />
                              <span>Pending Review (Locked / View Only)</span>
                            </span>
                          )}

                          <div className="flex items-center space-x-2">
                            {isPublished ? (
                              <span className="inline-flex items-center space-x-1 text-[11px] text-slate-400">
                                <Lock className="w-3 h-3 text-slate-400" />
                                <span>Locked</span>
                              </span>
                            ) : currentUser?.canReviewAndPublish ? (
                              <button
                                onClick={() => setEditingRisk(risk)}
                                className="bg-slate-900 hover:bg-black text-white text-[11px] font-semibold px-2.5 py-1 rounded-md transition inline-flex items-center space-x-1"
                              >
                                <Edit3 className="w-3 h-3 text-emerald-400" />
                                <span>Edit</span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center space-x-1 text-[11px] text-slate-400">
                                <Lock className="w-3 h-3 text-slate-400" />
                                <span>Locked</span>
                              </span>
                            )}

                            <button
                              onClick={() => setViewingDetailRisk(risk)}
                              className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-2 py-1 rounded hover:bg-slate-100 transition"
                            >
                              Details
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>

            </div>
          ))}
        </div>
      )}

      {/* 7. High-Fidelity Inspector Modal */}
      {viewingDetailRisk && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90dvh] overflow-hidden flex flex-col">
            
            {/* Modal Header */}
            <div className="px-4 sm:px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/60">
                  {viewingDetailRisk.id}
                </span>
                <span className="text-slate-400 text-xs">•</span>
                <span className="text-xs text-slate-300 font-medium truncate">{viewingDetailRisk.category}</span>
              </div>
              <button
                onClick={() => setViewingDetailRisk(null)}
                className="text-slate-400 hover:text-white p-1 rounded transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
              
              {/* Title & Status Strip */}
              <div>
                <h2 className="text-sm font-bold text-slate-900 leading-snug">
                  {viewingDetailRisk.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {viewingDetailRisk.status === 'published' ? (
                    <span className="inline-flex items-center space-x-1.5 text-emerald-800 font-semibold bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Published to Central Register • Submitter Anonymized</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center space-x-1.5 text-amber-800 font-semibold bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Pending Audit Assessment • Locked (View Only for Submitter)</span>
                    </span>
                  )}

                  <span className="text-slate-400 text-[11px] font-mono">
                    Identified: {viewingDetailRisk.dateIdentified}
                  </span>
                </div>
              </div>

              {/* 5x5 Matrix Evaluation Grid */}
              <div className="bg-slate-50 p-3 sm:p-3.5 rounded-lg border border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 text-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Likelihood (1-5)</span>
                  <span className="text-sm font-black text-slate-800 mt-0.5 block">
                    {viewingDetailRisk.likelihood || 2} / 5
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Impact (1-5)</span>
                  <span className="text-sm font-black text-slate-800 mt-0.5 block">
                    {viewingDetailRisk.impact || 2} / 5
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Calculated Severity</span>
                  <span className="text-sm font-black text-slate-900 mt-0.5 block">
                    {viewingDetailRisk.riskLevel || 'Medium'} ({viewingDetailRisk.riskScore || 4})
                  </span>
                </div>
              </div>

              {/* Narrative Breakdown */}
              <div className="space-y-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Risk Description / Identified Hazard
                  </span>
                  <p className="text-slate-800 font-medium leading-relaxed mt-1 bg-white p-3 rounded-lg border border-slate-200/60">
                    {viewingDetailRisk.description}
                  </p>
                </div>

                {viewingDetailRisk.circumstances && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Circumstances & Root Cause
                    </span>
                    <p className="text-slate-700 leading-relaxed mt-1 bg-slate-50/70 p-2.5 rounded-lg border border-slate-200/60">
                      {viewingDetailRisk.circumstances}
                    </p>
                  </div>
                )}

                {viewingDetailRisk.potentialConsequences && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Potential Operational / Financial Consequences
                    </span>
                    <p className="text-slate-700 leading-relaxed mt-1 bg-slate-50/70 p-2.5 rounded-lg border border-slate-200/60">
                      {viewingDetailRisk.potentialConsequences}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Estimated Financial Exposure
                    </span>
                    <p className="font-mono font-bold text-slate-800 mt-1">
                      {viewingDetailRisk.estimatedFinancialExposure || 'None specified'}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Operational Responsibility
                    </span>
                    <p className="font-semibold text-slate-800 mt-1">
                      {(() => {
                        const isReviewTeam = currentUser?.canReviewAndPublish || 
                          currentUser?.role === 'Auditor Head' || 
                          currentUser?.role === 'Compliance Head';
                        const isAssignedToMe = currentUser?.name && 
                          viewingDetailRisk.assignedOwner && 
                          viewingDetailRisk.assignedOwner.toLowerCase().includes(currentUser.name.toLowerCase());

                        if (isAssignedToMe) return 'Assigned to You (Action Required)';
                        if (isReviewTeam) return viewingDetailRisk.assignedOwner;
                        return `${viewingDetailRisk.reportedBy?.branch || 'Branch Management'} (${viewingDetailRisk.reportedBy?.department || 'Operational Unit'})`;
                      })()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Audit Trail Log */}
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider mb-1.5">
                  Chronological Audit Trail (Section 5.2)
                </span>
                <div className="space-y-1.5 border-l-2 border-emerald-500/40 pl-3 py-1">
                  {viewingDetailRisk.auditLogs && viewingDetailRisk.auditLogs.length > 0 ? (
                    viewingDetailRisk.auditLogs.map((log, i) => (
                      <div key={i} className="text-[11px] text-slate-600">
                        <span className="font-mono text-slate-400 font-semibold text-[10px] mr-1.5">
                          {log.timestamp}
                        </span>
                        <span className="font-medium text-slate-800">{log.user}:</span>{' '}
                        <span>{log.action}</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11px] text-slate-500">
                      <span className="font-mono text-slate-400 font-semibold text-[10px] mr-1.5">
                        {viewingDetailRisk.dateIdentified}
                      </span>
                      <span>Initial risk report logged into system.</span>
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Modal Footer Actions */}
            <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
              <div>
                {viewingDetailRisk.status === 'published' ? (
                  <span className="text-[11px] text-slate-500 flex items-center space-x-1">
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Locked: Published audit record (Read-only)</span>
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-600 flex items-center space-x-1">
                    <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Locked upon submission: Only Audit & Compliance can edit/calibrate.</span>
                  </span>
                )}
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center gap-2">
                {currentUser?.canReviewAndPublish && (
                  <button
                    onClick={() => {
                      const target = viewingDetailRisk;
                      setViewingDetailRisk(null);
                      setEditingRisk(target);
                    }}
                    className="w-full sm:w-auto justify-center bg-slate-900 hover:bg-black text-white text-xs font-semibold px-3.5 py-2 sm:py-1.5 rounded-lg transition inline-flex items-center space-x-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Edit Report (Review Team)</span>
                  </button>
                )}

                <button
                  onClick={() => setViewingDetailRisk(null)}
                  className="w-full sm:w-auto px-3.5 py-2 sm:py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition"
                >
                  Close
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
