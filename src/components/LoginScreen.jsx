import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Shield, 
  Lock, 
  Mail, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  KeyRound, 
  Search,
  X,
  ShieldCheck,
  BarChart3,
  MessageSquare,
  Users
} from 'lucide-react';

export default function LoginScreen() {
  const { users, loginWithCredentials, registerUser, isSimulationActive, toggleSimulation } = useApp();

  const [authMode, setAuthMode] = useState('signin');
  const [identifier, setIdentifier] = useState('marcus.vance@eagleeye.org');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [registration, setRegistration] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Staff / Operations Officer',
    department: 'Branch Operations',
    branch: 'Head Office, Victoria Island',
  });
  const [showAllUsersModal, setShowAllUsersModal] = useState(false);
  const [searchDirectory, setSearchDirectory] = useState('');
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Quick demo personas (clean, no sensitive delegation/reviewer tags exposed)
  const quickProfiles = [
    {
      id: 'user-001',
      name: 'Dr. Marcus Vance',
      email: 'marcus.vance@eagleeye.org',
      role: 'Auditor Head',
      staffId: 'EE-AUD-001',
    },
    {
      id: 'user-002',
      name: 'Patricia Alabi',
      email: 'patricia.alabi@eagleeye.org',
      role: 'Compliance Head',
      staffId: 'EE-CMP-001',
    },
    {
      id: 'user-004',
      name: 'Folake Ade',
      email: 'folake.ade@eagleeye.org',
      role: 'Compliance Officer',
      staffId: 'EE-CMP-008',
    },
    {
      id: 'user-010',
      name: 'Samuel Okafor',
      email: 'samuel.okafor@eagleeye.org',
      role: 'Operations Officer',
      staffId: 'EE-OPS-504',
    },
  ];

  const handleQuickSelect = (profile) => {
    setIdentifier(profile.email);
    setPassword('password123');
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (authMode === 'signup') {
      if (!registration.name.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registration.email.trim())) {
        setErrorMsg('Please enter a valid corporate email address.');
        return;
      }
      if (registration.password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
      if (registration.password !== registration.confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }

      setIsLoading(true);
      try {
        const res = await registerUser(registration);
        if (!res.success) {
          setErrorMsg(res.error || 'Account registration failed.');
        }
      } catch (error) {
        console.error('Account registration failed:', error);
        setErrorMsg(error instanceof Error ? error.message : 'Account registration failed.');
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (!identifier.trim()) {
      setErrorMsg('Please enter your work email, username, or Staff ID.');
      return;
    }

    if (!password.trim() || password.length < 3) {
      setErrorMsg('Please enter your password (at least 3 characters).');
      return;
    }

    setIsLoading(true);
    try {
      const res = await loginWithCredentials(identifier, password);
      if (!res.success) {
        setErrorMsg(res.error || 'Authentication failed. Please verify your credentials.');
      }
    } catch (error) {
      console.error('Sign in failed:', error);
      setErrorMsg(error instanceof Error ? error.message : 'Authentication failed. Please verify your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredDirectory = users.filter((u) => {
    const term = searchDirectory.toLowerCase();
    return (
      u.name.toLowerCase().includes(term) ||
      u.role.toLowerCase().includes(term) ||
      u.email.toLowerCase().includes(term) ||
      u.staffId.toLowerCase().includes(term) ||
      (u.branch && u.branch.toLowerCase().includes(term))
    );
  });

  return (
    <div className="min-h-screen flex bg-white text-slate-900 select-none">
      
      {/* ============================================================== */}
      {/* LEFT PANEL: OBSIDIAN ENTERPRISE BRAND & GOVERNANCE SHOWCASE    */}
      {/* ============================================================== */}
      <aside className="hidden lg:flex lg:w-[46%] bg-[#090D16] text-slate-200 flex-col justify-between p-10 relative overflow-hidden border-r border-slate-800/80">
        
        {/* Subtle ambient emerald & slate glows */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-900/15 rounded-full blur-3xl pointer-events-none"></div>

        {/* Brand Header */}
        <div className="relative z-10 flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-950/50">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-sm tracking-widest text-white block leading-none">EAGLE EYE</span>
            <span className="text-[11px] text-slate-400 font-medium mt-1 block">
              Enterprise Risk Register & Management System
            </span>
          </div>
        </div>

        {/* Center Hero Copy & Pillars */}
        <div className="relative z-10 space-y-8 my-auto py-8 max-w-md">
          <div className="space-y-3">
            <span className="inline-flex items-center space-x-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>ERRMS v1.0 • Internal Governance Portal</span>
            </span>
            <h1 className="text-3xl font-extrabold text-white tracking-tight leading-tight">
              Precision Risk Oversight & Protected Reporting.
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              Centralized enterprise risk identification, 5×5 severity calibration, mitigation tracking, and secure cross-branch collaboration.
            </p>
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex items-start space-x-3.5">
              <div className="w-8 h-8 rounded-lg bg-slate-800/90 border border-slate-700/70 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white">Section 4.5 Whistleblower Protection</h3>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  Published risk disclosures are permanently anonymized across the Central Register to safeguard reporting staff.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3.5">
              <div className="w-8 h-8 rounded-lg bg-slate-800/90 border border-slate-700/70 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white">5×5 Likelihood & Impact Calibration</h3>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  Standardized severity scoring, financial exposure tracking, and auditable mitigation workflows.
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3.5">
              <div className="w-8 h-8 rounded-lg bg-slate-800/90 border border-slate-700/70 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white">Organization-Wide Staff Messenger</h3>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  Connect directly with colleagues across all 12 commercial branches and reference risk records in real time.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Left Footer with tiny unobtrusive demo toggle */}
        <div className="relative z-10 pt-6 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
          <span>Authorized Personnel Only • Internal Use</span>
          <button
            type="button"
            onClick={() => toggleSimulation(!isSimulationActive)}
            className="text-[10px] text-slate-500 hover:text-slate-300 transition flex items-center space-x-1.5"
            title="Toggle 500-Risk Enterprise Demo Dataset"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isSimulationActive ? 'bg-emerald-500' : 'bg-slate-700'}`}></span>
            <span>{isSimulationActive ? '500-Demo On' : '500-Demo'}</span>
          </button>
        </div>

      </aside>

      {/* ============================================================== */}
      {/* RIGHT PANEL: CLEAN SIGN-IN WORKSPACE                           */}
      {/* ============================================================== */}
      <main className="flex-1 flex flex-col justify-between bg-[#F8FAFC] p-6 sm:p-10">
        
        {/* Mobile Top Brand Header */}
        <div className="flex lg:hidden items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-xs tracking-wider text-slate-900 block">EAGLE EYE</span>
              <span className="text-[10px] text-slate-500 block">ERRMS v1.0</span>
            </div>
          </div>
        </div>

        {/* Centered Auth Container */}
        <div className="w-full max-w-[400px] mx-auto my-auto py-6 space-y-6">
          
          <div className="space-y-1.5">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {authMode === 'signin' ? 'Sign in to your account' : 'Create your staff account'}
            </h2>
            <p className="text-xs text-slate-500">
              {authMode === 'signin'
                ? 'Enter your corporate email, username, or Staff ID to access Eagle Eye.'
                : 'Register as staff and receive an Eagle Eye Staff ID.'}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 bg-slate-100 border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => { setAuthMode('signin'); setErrorMsg(''); }}
              className={`py-2 rounded-lg text-xs font-semibold transition ${authMode === 'signin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode('signup'); setErrorMsg(''); }}
              className={`py-2 rounded-lg text-xs font-semibold transition ${authMode === 'signup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 text-xs">
            
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] flex items-start space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {authMode === 'signup' ? (
              <>
                <div className="space-y-1.5">
                  <label className="block text-slate-700 font-semibold text-[11px]">Full Name</label>
                  <input
                    type="text"
                    value={registration.name}
                    onChange={(e) => setRegistration((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter your full name"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-slate-700 font-semibold text-[11px]">Corporate Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={registration.email}
                      onChange={(e) => setRegistration((prev) => ({ ...prev, email: e.target.value }))}
                      placeholder="name@eagleeye.org"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-slate-700 font-semibold text-[11px]">Password</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={registration.password}
                      onChange={(e) => setRegistration((prev) => ({ ...prev, password: e.target.value }))}
                      placeholder="Minimum 6 characters"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15"
                      minLength={6}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-slate-700 font-semibold text-[11px]">Confirm Password</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={registration.confirmPassword}
                      onChange={(e) => setRegistration((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                      placeholder="Re-enter password"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15"
                      minLength={6}
                      required
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? 'Hide passwords' : 'Show passwords'}
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block text-slate-700 font-semibold text-[11px]">Department</label>
                    <input
                      type="text"
                      value={registration.department}
                      onChange={(e) => setRegistration((prev) => ({ ...prev, department: e.target.value }))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-slate-700 font-semibold text-[11px]">Branch</label>
                    <input
                      type="text"
                      value={registration.branch}
                      onChange={(e) => setRegistration((prev) => ({ ...prev, branch: e.target.value }))}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
            {/* Identifier Input */}
            <div className="space-y-1.5">
              <label className="block text-slate-700 font-semibold text-[11px]">
                Work Email, Username, or Staff ID
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="marcus.vance@eagleeye.org or EE-AUD-001"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition font-medium"
                  required
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-slate-700 font-semibold text-[11px]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowHelpModal(true)}
                  className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 transition"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-9 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition font-medium"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center space-x-2 text-[11px] text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 w-3.5 h-3.5"
                />
                <span>Remember this device</span>
              </label>
              <span className="text-[10px] text-slate-400 font-mono">Demo: password123</span>
            </div>
              </>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {isLoading ? (
                <span>{authMode === 'signin' ? 'Authenticating...' : 'Creating account...'}</span>
              ) : (
                <>
                  <span>{authMode === 'signin' ? 'Sign In' : 'Create Account'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

          </form>

          {/* Subtle Quick Demo Switcher */}
          {authMode === 'signin' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-500 font-semibold">Quick Demo Accounts</span>
              <button
                type="button"
                onClick={() => setShowAllUsersModal(true)}
                className="text-emerald-700 hover:text-emerald-800 font-semibold flex items-center space-x-1"
              >
                <Users className="w-3 h-3" />
                <span>Browse Directory ({users.length})</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {quickProfiles.map((p) => {
                const isSelected = identifier.toLowerCase() === p.email.toLowerCase();
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleQuickSelect(p)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      isSelected
                        ? 'bg-emerald-50 border-emerald-500 text-slate-900 shadow-2xs'
                        : 'bg-white border-slate-200/90 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span className="font-bold text-[11px] block truncate">{p.name}</span>
                    <span className="text-[10px] text-slate-500 block truncate mt-0.5">{p.role}</span>
                  </button>
                );
              })}
            </div>
          </div>
          )}

        </div>

        {/* Right Footer */}
        <div className="text-center text-[11px] text-slate-400">
          <span>Eagle Eye ERRMS v1.0 • Statutory Risk Governance Framework</span>
        </div>

      </main>

      {/* ============================================================== */}
      {/* DIRECTORY MODAL                                                */}
      {/* ============================================================== */}
      {showAllUsersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden text-xs">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">Staff Directory ({users.length} Personnel)</h3>
                <p className="text-slate-400 text-[11px] mt-0.5">Select an account to pre-fill credentials</p>
              </div>
              <button onClick={() => setShowAllUsersModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 border-b border-slate-200">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, role, staff ID, or branch..."
                  value={searchDirectory}
                  onChange={(e) => setSearchDirectory(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="p-3 overflow-y-auto space-y-1.5 flex-1">
              {filteredDirectory.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setIdentifier(u.email);
                    setPassword('password123');
                    setShowAllUsersModal(false);
                  }}
                  className="w-full text-left flex items-center justify-between hover:bg-slate-50 p-2.5 rounded-xl border border-transparent hover:border-slate-200 transition"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center space-x-2">
                      <strong className="text-slate-900 text-xs truncate">{u.name}</strong>
                      <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                        {u.staffId}
                      </span>
                    </div>
                    <p className="text-slate-500 text-[11px] mt-0.5 truncate">{u.role} • {u.branch}</p>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-1 rounded-lg shrink-0">
                    Select
                  </span>
                </button>
              ))}
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-right">
              <button
                onClick={() => setShowAllUsersModal(false)}
                className="px-4 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* FORGOT PASSWORD HELP DIALOG                                    */}
      {/* ============================================================== */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-sm p-5 text-xs space-y-3">
            <div className="flex items-center space-x-2 text-slate-900">
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <KeyRound className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm">IT Credentials Helpdesk</h3>
            </div>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              Eagle Eye ERRMS is an internal enterprise system. Password resets are handled by the{' '}
              <strong>Internal Audit & IT Security Team</strong> in accordance with Section 12.2.
            </p>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] space-y-1">
              <div>Email: <strong className="text-emerald-700 font-mono">security@eagleeye.org</strong></div>
              <div>Internal Extension: <strong className="text-slate-900 font-mono">x4092</strong></div>
              <div className="text-slate-500 text-[10px] pt-1 border-t border-slate-200 mt-1">
                Demo Mode: Any password with 3+ characters is accepted.
              </div>
            </div>
            <div className="text-right pt-1">
              <button
                onClick={() => setShowHelpModal(false)}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-xs transition"
              >
                Got It
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
