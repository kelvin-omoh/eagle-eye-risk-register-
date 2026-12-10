import React from 'react';
import { 
  Calendar, 
  Clock, 
  ArrowUpDown, 
  SlidersHorizontal, 
  RotateCcw,
  Layers,
  ChevronDown
} from 'lucide-react';

export default function TimeFilterControls({
  timeMode = 'all',
  setTimeMode,
  selectedWeek,
  setSelectedWeek,
  selectedMonth,
  setSelectedMonth,
  selectedDate,
  setSelectedDate,
  selectedYear,
  setSelectedYear,
  sortBy = 'date-desc',
  setSortBy,
  groupBy = 'none',
  setGroupBy,
  filterOptions = { years: [], months: [], weeks: [], dates: [] },
  onResetTimeFilters,
}) {
  const isTimeFiltered = timeMode !== 'all';

  return (
    <div className="bg-white p-3 rounded-xl border border-slate-200/90 shadow-xs space-y-2.5">
      
      {/* Top Row: Time Horizon Tabs & Sort Dropdown */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        
        {/* Time Mode Pills */}
        <div className="flex overflow-x-auto sm:flex-wrap items-center gap-1.5 pb-1 sm:pb-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 flex items-center space-x-1 shrink-0">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Time Horizon:</span>
          </span>

          {[
            { id: 'all', label: 'All Time' },
            { id: 'week', label: 'Per Week' },
            { id: 'month', label: 'Per Month' },
            { id: 'date', label: 'Per Date' },
            { id: 'year', label: 'Per Year' },
          ].map((mode) => {
            const isActive = timeMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => setTimeMode(mode.id)}
                className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg transition ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200/80 text-slate-600'
                }`}
              >
                {mode.label}
              </button>
            );
          })}

          {isTimeFiltered && onResetTimeFilters && (
            <button
              onClick={onResetTimeFilters}
              className="shrink-0 text-[11px] font-semibold text-rose-600 hover:text-rose-800 ml-1 px-2 py-0.5 rounded hover:bg-rose-50 transition inline-flex items-center space-x-1"
              title="Reset Time Filters to All Time"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Sort & Group Controls */}
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          
          {/* Sort By Dropdown */}
          <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 sm:py-1 text-xs flex-1 sm:flex-none min-w-0">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="text-slate-400 font-medium text-[11px] hidden sm:inline">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full min-w-0 truncate bg-transparent text-slate-800 font-semibold focus:outline-none cursor-pointer text-xs"
            >
              <option value="date-desc">Date (Newest First)</option>
              <option value="date-asc">Date (Oldest First)</option>
              <option value="score-desc">Severity / Score (High to Low)</option>
              <option value="score-asc">Severity / Score (Low to High)</option>
              <option value="title-asc">Risk Title (A to Z)</option>
            </select>
          </div>

          {/* Group By (if provided) */}
          {setGroupBy && (
            <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 sm:py-1 text-xs flex-1 sm:flex-none min-w-0">
              <Layers className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-400 font-medium text-[11px] hidden sm:inline">Group:</span>
              <select
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value)}
                className="w-full min-w-0 truncate bg-transparent text-slate-800 font-semibold focus:outline-none cursor-pointer text-xs"
              >
                <option value="none">No Grouping</option>
                <option value="week">Group by Week</option>
                <option value="month">Group by Month</option>
                <option value="year">Group by Year</option>
                <option value="date">Group by Date</option>
              </select>
            </div>
          )}

        </div>

      </div>

      {/* Bottom Row: Contextual Secondary Selector based on chosen Time Horizon */}
      {timeMode !== 'all' && (
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-3 text-xs bg-slate-50/70 p-2.5 rounded-lg border">
          
          {/* Week Selector */}
          {timeMode === 'week' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700 text-xs">Select Week:</span>
              <select
                value={selectedWeek}
                onChange={(e) => setSelectedWeek(e.target.value)}
                className="w-full sm:w-auto max-w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5 sm:py-1 text-xs font-medium text-slate-800 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="all">All Weeks</option>
                {filterOptions.weeks.map((w) => (
                  <option key={w.key} value={w.key}>
                    {w.label}
                  </option>
                ))}
              </select>
              {filterOptions.weeks.length > 0 && selectedWeek !== filterOptions.weeks[0]?.key && (
                <button
                  onClick={() => setSelectedWeek(filterOptions.weeks[0]?.key)}
                  className="text-[11px] text-emerald-700 hover:text-emerald-800 font-semibold underline"
                >
                  Jump to Latest Week
                </button>
              )}
            </div>
          )}

          {/* Month Selector */}
          {timeMode === 'month' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700 text-xs">Select Month:</span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full sm:w-auto max-w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5 sm:py-1 text-xs font-medium text-slate-800 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="all">All Months</option>
                {filterOptions.months.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </select>
              {filterOptions.months.length > 0 && selectedMonth !== filterOptions.months[0]?.key && (
                <button
                  onClick={() => setSelectedMonth(filterOptions.months[0]?.key)}
                  className="text-[11px] text-emerald-700 hover:text-emerald-800 font-semibold underline"
                >
                  Jump to Latest Month
                </button>
              )}
            </div>
          )}

          {/* Exact Date Selector */}
          {timeMode === 'date' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700 text-xs">Specific Incident Date:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full sm:w-auto max-w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5 sm:py-1 text-xs font-medium text-slate-800 focus:ring-1 focus:ring-emerald-500"
              />
              <span className="text-slate-400 text-xs">or choose from logged dates:</span>
              <select
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full sm:w-auto max-w-full sm:max-w-[200px] bg-white border border-slate-200 rounded-md px-2.5 py-1.5 sm:py-1 text-xs font-medium text-slate-800 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="">Choose Logged Date...</option>
                {filterOptions.dates.slice(0, 30).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              {selectedDate && (
                <button
                  onClick={() => setSelectedDate('')}
                  className="text-[11px] text-slate-500 hover:text-slate-800 underline"
                >
                  Clear Date
                </button>
              )}
            </div>
          )}

          {/* Year Selector */}
          {timeMode === 'year' && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700 text-xs">Select Year:</span>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="w-full sm:w-auto max-w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5 sm:py-1 text-xs font-medium text-slate-800 focus:ring-1 focus:ring-emerald-500"
              >
                <option value="all">All Available Years</option>
                {filterOptions.years.map((y) => (
                  <option key={y} value={y}>
                    Year {y}
                  </option>
                ))}
              </select>
            </div>
          )}

        </div>
      )}

    </div>
  );
}
