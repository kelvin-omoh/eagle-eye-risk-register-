// Comprehensive Date & Time Utility for ERRMS Risk Sorting and Filtering

export function parseDateSafe(dateStr) {
  if (!dateStr) return null;
  // Support YYYY-MM-DD or ISO strings
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? null : parsed;
}

export function formatFriendlyDate(dateStr) {
  const d = parseDateSafe(dateStr);
  if (!d) return dateStr || '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getYear(dateStr) {
  const d = parseDateSafe(dateStr);
  return d ? d.getFullYear() : null;
}

export function getMonthKey(dateStr) {
  const d = parseDateSafe(dateStr);
  if (!d) return 'Unknown Month';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const monthName = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  return { key: `${year}-${month}`, label: monthName, year, month: d.getMonth() + 1 };
}

// Calculate ISO 8601 week number & start/end dates
export function getISOWeekInfo(dateStr) {
  const d = parseDateSafe(dateStr);
  if (!d) return { key: 'unknown', label: 'Unknown Week' };

  // Copy date so don't modify original
  const date = new Date(d.getTime());
  date.setHours(0, 0, 0, 0);
  // Thursday in current week decides the year.
  date.setDate(date.getDate() + 3 - ((date.getDay() + 6) % 7));
  // January 4 is always in week 1.
  const week1 = new Date(date.getFullYear(), 0, 4);
  // Adjust to Thursday in week 1 and count number of weeks from date to week1.
  const weekNumber = 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  const year = date.getFullYear();

  // Calculate Monday of this week
  const curr = parseDateSafe(dateStr);
  const day = curr.getDay();
  const diffToMonday = curr.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(curr.setDate(diffToMonday));
  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);

  const startFmt = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endFmt = sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return {
    key: `${year}-W${String(weekNumber).padStart(2, '0')}`,
    weekNumber,
    year,
    label: `Week ${weekNumber} (${startFmt} – ${endFmt})`,
  };
}

// Extract unique filter options from a dataset of risks
export function extractTimeFilterOptions(risks) {
  const yearsSet = new Set();
  const monthsMap = new Map();
  const weeksMap = new Map();
  const datesSet = new Set();

  risks.forEach((r) => {
    if (!r.dateIdentified) return;
    
    // Year
    const y = getYear(r.dateIdentified);
    if (y) yearsSet.add(y);

    // Month
    const mInfo = getMonthKey(r.dateIdentified);
    if (mInfo.key) monthsMap.set(mInfo.key, mInfo.label);

    // Week
    const wInfo = getISOWeekInfo(r.dateIdentified);
    if (wInfo.key) weeksMap.set(wInfo.key, wInfo.label);

    // Date
    datesSet.add(r.dateIdentified);
  });

  return {
    years: Array.from(yearsSet).sort((a, b) => b - a),
    months: Array.from(monthsMap.entries()).map(([key, label]) => ({ key, label })).sort((a, b) => b.key.localeCompare(a.key)),
    weeks: Array.from(weeksMap.entries()).map(([key, label]) => ({ key, label })).sort((a, b) => b.key.localeCompare(a.key)),
    dates: Array.from(datesSet).sort((a, b) => b.localeCompare(a)),
  };
}
