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
  Users,
  UserPlus,
  User,
  Building2,
  Briefcase,
  ArrowUpDown
} from 'lucide-react';
import { STAFF_TYPES } from '../data/mockData';
import { BRANCHES } from '../data/simulationGenerator';

export default function LoginScreen() {
  const { users, loginWithCredentials, registerUser, isSimulationActive, toggleSimulation, firebaseStatus, firebaseError } = useApp();

  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'

  // Login states
  const [identifier, setIdentifier] = useState('marcus.vance@eagleeye.org');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Registration states
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRole, setRegRole] = useState(STAFF_TYPES.GENERAL_STAFF);
  const [regDepartment, setRegDepartment] = useState('Branch Operations');
  const [regBranch, setRegBranch] = useState(BRANCHES[0]?.branch || 'Head Office, Victoria Island');

  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showAllUsersModal, setShowAllUsersModal] = useState(false);
  const [searchDirectory, setSearchDirectory] = useState('');
  const [directorySort, setDirectorySort] = useState('az');
  const [showHelpModal, setShowHelpModal] = useState(false);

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
    setAuthMode('login');
    setIdentifier(profile.email);
    setPassword('password123');
    setErrorMsg('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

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
      if (!res?.success) {
        setErrorMsg(res?.error || 'Authentication failed. Please verify your credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!regName.trim() || !regEmail.trim()) {
      setErrorMsg('Please enter your full name and corporate email.');
      return;
    }

    if (regPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    const selectedBranchObj = BRANCHES.find((b) => b.branch === regBranch);

    setIsLoading(true);
    try {
      const res = await registerUser({
        name: regName,
        email: regEmail,
        password: regPassword,
        role: regRole,
        department: regDepartment,
        branch: regBranch,
        area: selectedBranchObj?.area || 'Commercial Hub',
      });
      if (!res?.success) {
        setErrorMsg(res?.error || 'Registration failed.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const filteredDirectory = users
    .filter((u) => {
      const term = searchDirectory.toLowerCase();
      return (
        u.name.toLowerCase().includes(term) ||
        u.role.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.staffId.toLowerCase().includes(term) ||
        (u.branch && u.branch.toLowerCase().includes(term))
      );
    })
    .sort((a, b) => {
      const nameA = (a.name || '').trim();
      const nameB = (b.name || '').trim();
      return directorySort === 'za'
        ? nameB.localeCompare(nameA, undefined, { sensitivity: 'base' })
        : nameA.localeCompare(nameB, undefined, { sensitivity: 'base' });
    });

  const registerableRoles = Object.values(STAFF_TYPES).filter(
    (r) => r !== STAFF_TYPES.AUDITOR_HEAD && r !== STAFF_TYPES.COMPLIANCE_HEAD
  );

  return (
    <div className="min-h-screen flex bg-white text-slate-900 select-none">
      
      {/* ============================================================== */}
      {/* LEFT PANEL: OBSIDIAN ENTERPRISE BRAND & GOVERNANCE SHOWCASE    */}
      {/* ============================================================== */}
      <aside className="hidden lg:flex lg:w-[46%] bg-[#090D16] text-slate-200 flex-col justify-between p-10 relative overflow-hidden border-r border-slate-800/80">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-900/15 rounded-full blur-3xl pointer-events-none"></div>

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
      {/* RIGHT PANEL: CLEAN SIGN-IN & REGISTRATION WORKSPACE            */}
      {/* ============================================================== */}
      <main className="flex-1 flex flex-col justify-between bg-[#F8FAFC] p-4 sm:p-8 lg:p-10 overflow-y-auto">
        
        {/* Mobile Brand Header */}
        <div className="flex lg:hidden items-center justify-between pb-4">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-xs tracking-wider text-slate-900 block leading-none">EAGLE EYE</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">ERRMS v1.0</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleSimulation(!isSimulationActive)}
            className="text-[10px] text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded-full flex items-center space-x-1.5"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isSimulationActive ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
            <span>{isSimulationActive ? '500-Demo On' : '500-Demo'}</span>
          </button>
        </div>

        {/* Centered Auth Container */}
        <div className="w-full max-w-[430px] mx-auto my-auto py-4 space-y-5">
          
          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 gap-1 bg-slate-200/70 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setErrorMsg('');
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center space-x-1.5 ${
                authMode === 'login'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setErrorMsg('');
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center space-x-1.5 ${
                authMode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register User</span>
            </button>
          </div>

          {authMode === 'login' ? (
            <>
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  Sign in to your account
                </h2>
                <p className="text-xs text-slate-500">
                  Enter your corporate email, username, or Staff ID to access Eagle Eye.
                </p>
              </div>

              <form onSubmit={handleLoginSubmit} className="bg-white p-5 sm:p-7 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 text-xs">
                {(firebaseStatus === 'unconfigured' || firebaseStatus === 'error') && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-[11px] flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Firestore Rules Blocking Sync:</strong>{' '}
                      {firebaseError || 'Publish the updated firestore.rules in Firebase Console to load all registered staff and risks.'}
                    </span>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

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

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {isLoading ? (
                    <span>Authenticating...</span>
                  ) : (
                    <>
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Quick Demo Switcher */}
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
            </>
          ) : (
            /* ============================================================ */
            /* REGISTER NEW USER FORM                                       */
            /* ============================================================ */
            <>
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  Create staff account
                </h2>
                <p className="text-xs text-slate-500">
                  Register a new employee profile to submit risks and collaborate across branches.
                </p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-3.5 text-xs">
                {(firebaseStatus === 'unconfigured' || firebaseStatus === 'error') && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-[11px] flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Firebase Configuration Required:</strong>{' '}
                      {firebaseStatus === 'unconfigured'
                        ? 'Your .env.local file is currently empty. Add your VITE_FIREBASE_* keys so new registrations save to Firebase.'
                        : firebaseError}
                    </span>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-slate-700 font-semibold text-[11px]">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g. Chidinma Okafor"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-slate-700 font-semibold text-[11px]">Corporate Email</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="chidinma.okafor@eagleeye.org"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">Designation / Role</label>
                    <div className="relative">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <select
                        value={regRole}
                        onChange={(e) => setRegRole(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-2 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                      >
                        {registerableRoles.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">Department</label>
                    <input
                      type="text"
                      value={regDepartment}
                      onChange={(e) => setRegDepartment(e.target.value)}
                      placeholder="Branch Operations"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-slate-700 font-semibold text-[11px]">Branch Location</label>
                  <div className="relative">
                    <Building2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <select
                      value={regBranch}
                      onChange={(e) => setRegBranch(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                    >
                      {BRANCHES.map((b) => (
                        <option key={b.branch} value={b.branch}>
                          {b.branch}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">Password</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Min 4 characters"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-700 font-semibold text-[11px]">Confirm Password</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {isLoading ? (
                    <span>Creating Account...</span>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Create Staff Account</span>
                    </>
                  )}
                </button>
              </form>
            </>
          )}

        </div>

        <div className="text-center text-[11px] text-slate-400 pt-2">
          <span>Eagle Eye ERRMS v1.0 • Statutory Risk Governance Framework</span>
        </div>

      </main>

      {/* DIRECTORY MODAL */}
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

            <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center space-x-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Find by name, role, staff ID, or branch..."
                  value={searchDirectory}
                  onChange={(e) => setSearchDirectory(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setDirectorySort((prev) => (prev === 'az' ? 'za' : 'az'))}
                className="shrink-0 px-2.5 py-2 bg-white border border-slate-200 hover:border-emerald-500 rounded-xl text-xs font-semibold text-slate-700 flex items-center space-x-1 transition"
                title="Toggle A–Z / Z–A sorting"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-emerald-600" />
                <span>{directorySort === 'az' ? 'A–Z' : 'Z–A'}</span>
              </button>
            </div>

            <div className="p-3 overflow-y-auto space-y-1.5 flex-1">
              {filteredDirectory.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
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

      {/* FORGOT PASSWORD HELP DIALOG */}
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
                Demo Mode: Any password with 3+ characters is accepted for pre-seeded accounts.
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
