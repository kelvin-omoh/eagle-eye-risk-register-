import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Search, Eye, Lock } from 'lucide-react';

export default function FraudRegisterView() {
  const { fraudRecords } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRecord, setSelectedRecord] = useState(null);

  const filtered = fraudRecords.filter(
    (f) =>
      f.natureOfAllegation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.branch.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-5 max-w-5xl">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Fraud & Incident Register</h2>
          <p className="text-xs text-slate-500">
            Chapter Nine • Restricted to Enforcement, Internal Audit, and Compliance
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search incident by case ID or branch..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="text-xs pl-8 pr-3 py-2 sm:py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white w-full"
          />
        </div>
      </div>

      {/* Mobile Card List (< md) & Desktop Table (md+) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden text-xs">
        {/* Mobile Stacked Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-slate-400">No matching fraud or incident records found.</div>
          ) : (
            filtered.map((record) => (
              <div
                key={record.id}
                onClick={() => setSelectedRecord(record)}
                className="p-3.5 space-y-2.5 active:bg-slate-50 transition cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-mono font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                    {record.id}
                  </span>
                  <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium">
                    {record.status}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 text-xs leading-snug">{record.natureOfAllegation}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {record.branch} • {record.dateReported}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100 text-center">
                  <div>
                    <span className="text-[9px] uppercase text-slate-400 block">Est. Loss</span>
                    <span className="font-bold text-slate-900 truncate block">{record.estimatedFinancialExposure}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase text-slate-400 block">Recovered</span>
                    <span className="font-bold text-emerald-700 truncate block">{record.amountRecovered}</span>
                  </div>
                  <div className="flex items-center justify-center">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedRecord(record);
                      }}
                      className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 underline"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[900px] text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-semibold tracking-wider">
            <tr>
              <th className="px-5 py-3">Case ID</th>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Allegation</th>
              <th className="px-5 py-3">Branch</th>
              <th className="px-5 py-3">Estimated Loss</th>
              <th className="px-5 py-3">Recovered</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((record) => (
              <tr key={record.id} className="hover:bg-slate-50 transition">
                <td className="px-5 py-3.5 font-mono font-semibold text-slate-900 whitespace-nowrap">
                  {record.id}
                </td>
                <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                  {record.dateReported}
                </td>
                <td className="px-5 py-3.5 font-medium text-slate-900 max-w-xs truncate">
                  {record.natureOfAllegation}
                </td>
                <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                  {record.branch}
                </td>
                <td className="px-5 py-3.5 font-bold text-slate-900 whitespace-nowrap">
                  {record.estimatedFinancialExposure}
                </td>
                <td className="px-5 py-3.5 text-emerald-700 font-semibold whitespace-nowrap">
                  {record.amountRecovered}
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium">
                    {record.status}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right whitespace-nowrap">
                  <button
                    onClick={() => setSelectedRecord(record)}
                    className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 hover:underline"
                  >
                    Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>

      {/* Case Details Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-slate-400 text-xs">{selectedRecord.id}</span>
                <h3 className="text-base font-bold text-slate-900">{selectedRecord.natureOfAllegation}</h3>
              </div>
              <button onClick={() => setSelectedRecord(null)} className="text-slate-400 hover:text-slate-600">✕</button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-100 text-left sm:text-center">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block">Exposure</span>
                  <span className="font-bold text-slate-900">{selectedRecord.estimatedFinancialExposure}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block">Recovered</span>
                  <span className="font-bold text-emerald-700">{selectedRecord.amountRecovered}</span>
                </div>
                <div>
                  <span className="text-slate-400 text-[10px] uppercase block">Outstanding</span>
                  <span className="font-bold text-slate-900">{selectedRecord.outstandingExposure}</span>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 mb-0.5">Findings</h4>
                <p className="text-slate-600 leading-relaxed">{selectedRecord.findings}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 mb-0.5">Disciplinary Action</h4>
                <p className="text-slate-600 leading-relaxed">{selectedRecord.disciplinaryAction}</p>
              </div>

              <div>
                <h4 className="font-semibold text-slate-800 mb-0.5">Recommendations</h4>
                <p className="text-slate-600 leading-relaxed">{selectedRecord.recommendations}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
