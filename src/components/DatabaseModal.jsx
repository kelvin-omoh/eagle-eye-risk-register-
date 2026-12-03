import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { db } from '../services/db';
import { 
  Database, 
  HardDrive, 
  Download, 
  Upload, 
  RotateCcw, 
  CheckCircle2, 
  X, 
  Table, 
  Layers, 
  FileCode,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

export default function DatabaseModal({ isOpen, onClose }) {
  const { 
    risks, 
    users, 
    fraudRecords, 
    messages = [],
    isSimulationActive, 
    toggleSimulation, 
    resetAllData,
    showToast 
  } = useApp();

  const [importStatus, setImportStatus] = useState(null);

  if (!isOpen) return null;

  const stats = db.getStats();

  // Export full JSON database backup
  const handleExportDatabase = () => {
    const jsonString = db.exportBackupJSON();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EagleEye_ERRMS_Database_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Database dump successfully downloaded!', 'success');
  };

  // Import JSON database backup
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        const result = db.importBackupJSON(content);
        if (result.success) {
          showToast(`Database restored successfully! (${result.count} risks loaded)`, 'success');
          setImportStatus('Database restored successfully! Refreshing view...');
          setTimeout(() => {
            window.location.reload();
          }, 800);
        } else {
          setImportStatus(`Restore error: ${result.error}`);
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in select-none">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-hidden flex flex-col text-xs text-slate-700">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/30 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center space-x-2">
                <span>Local Storage Database Engine</span>
                <span className="text-[10px] font-mono bg-emerald-950 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-800">
                  Active
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Client-Side Enterprise Persistence • Zero Network Dependency
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          
          {/* Status Alert Banner */}
          <div className="p-3.5 bg-emerald-50 rounded-xl border border-emerald-200/80 flex items-start space-x-3 text-[11px] text-emerald-900 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-bold text-emerald-950 block">Database Mode: Local Storage Active</strong>
              All submitted risk reports, 5×5 calibrations, assigned mitigation plans, fraud dossiers, and session identities are continuously persisted inside your browser’s HTML5 Local Storage. Data persists across reloads and tab closures.
            </div>
          </div>

          {/* Table Metrics Grid */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Database Table Schemas & Row Counts
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
              
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Table: risks</span>
                <span className="text-lg font-bold font-mono text-slate-900 mt-0.5 block">{risks.length}</span>
                <span className="text-[9px] text-slate-500">records</span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Table: users</span>
                <span className="text-lg font-bold font-mono text-slate-900 mt-0.5 block">{users.length}</span>
                <span className="text-[9px] text-slate-500">personnel</span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Table: fraud</span>
                <span className="text-lg font-bold font-mono text-slate-900 mt-0.5 block">{fraudRecords.length}</span>
                <span className="text-[9px] text-slate-500">dossiers</span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Table: messages</span>
                <span className="text-lg font-bold font-mono text-emerald-800 mt-0.5 block">{messages.length}</span>
                <span className="text-[9px] text-slate-500">comms</span>
              </div>

              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">Storage Size</span>
                <span className="text-sm font-bold font-mono text-slate-900 mt-0.5 block">{stats.storageSizeKB}</span>
                <span className="text-[9px] text-emerald-700 font-medium">UTF-16</span>
              </div>

            </div>
          </div>

          {/* Database Operations */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Backup, Restore & Seed Management
            </span>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              
              {/* Export JSON Dump */}
              <button
                onClick={handleExportDatabase}
                className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition text-left flex items-start space-x-3 group shadow-xs"
              >
                <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-emerald-50 group-hover:text-emerald-700 transition">
                  <Download className="w-4 h-4 text-slate-600 group-hover:text-emerald-700" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs">Export Database Dump (JSON)</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Download an offline JSON backup of all tables, risks, and users.
                  </p>
                </div>
              </button>

              {/* Import JSON Dump */}
              <label className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl transition text-left flex items-start space-x-3 group cursor-pointer shadow-xs">
                <div className="p-2 bg-slate-100 rounded-lg group-hover:bg-blue-50 group-hover:text-blue-700 transition">
                  <Upload className="w-4 h-4 text-slate-600 group-hover:text-blue-700" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs">Restore from JSON File</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Select a previously exported JSON backup to restore tables.
                  </p>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </label>

            </div>

            {importStatus && (
              <div className="p-2.5 bg-blue-50 border border-blue-200 text-blue-900 rounded-lg text-[11px]">
                {importStatus}
              </div>
            )}
          </div>

          {/* Database Reset Action */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
            <div>
              <h4 className="font-bold text-slate-800 text-xs">Revert to Baseline Seed</h4>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Clears custom edits and restores the baseline 10 staff roles and 12 statutory manual risks.
              </p>
            </div>
            <button
              onClick={() => {
                resetAllData();
                onClose();
              }}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 px-3 py-1.5 rounded-lg transition shrink-0 ml-3 flex items-center space-x-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Data</span>
            </button>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-slate-500 font-mono">
            Key: eagle_eye_db_*
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-900 hover:bg-black text-white font-semibold text-xs rounded-lg transition"
          >
            Close Console
          </button>
        </div>

      </div>
    </div>
  );
}
