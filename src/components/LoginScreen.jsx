import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  Shield,
  Lock,
  Mail,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  AlertCircle,
  KeyRound,
  ShieldCheck,
  BarChart3,
  MessageSquare,
  UserPlus,
  User,
  Building2,
  Briefcase,
  Clock
} from 'lucide-react';
import { STAFF_TYPES } from '../data/mockData';
import { BRANCHES } from '../data/simulationGenerator';

export default function LoginScreen() {
  const {
    loginWithCredentials,
    registerUser,
    isSimulationActive,
    toggleSimulation,
    firebaseStatus,
    firebaseError,
    loginLockoutUntil,
  } = useApp();

  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [authStep, setAuthStep] = useState('credentials'); // 'credentials' | 'company-code'

  // Login states (no pre-filled credentials)
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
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

  // Step 2: Extra Login Security Pass (Company Code — required for ALL user types)
  const [companyCode, setCompanyCode] = useState('');
  const [showCompanyCode, setShowCompanyCode] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

  // Countdown timer for failed-attempt lockout
  useEffect(() => {
    const updateRemaining = () => {
      if (!loginLockoutUntil) {
        setLockoutSeconds(0);
        return;
      }
      const diff = Math.ceil((loginLockoutUntil - Date.now()) / 1000);
      setLockoutSeconds(diff > 0 ? diff : 0);
    };

    updateRemaining();
    if (!loginLockoutUntil || loginLockoutUntil <= Date.now()) return undefined;

    const timer = setInterval(updateRemaining, 1000);
    return () => clearInterval(timer);
  }, [loginLockoutUntil]);

  const isLockedOut = lockoutSeconds > 0;

  // Step 1 (Login): Validate credentials fields and proceed to Step 2 (Company Code Pass)
  const handleLoginStepOne = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isLockedOut) {
      setErrorMsg(`Too many failed attempts. Please wait ${lockoutSeconds}s before trying again.`);
      return;
    }

    if (!identifier.trim()) {
      setErrorMsg('Please enter your work email, username, or Staff ID.');
      return;
    }

    if (!password || password.trim().length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }

    setCompanyCode('');
    setAuthStep('company-code');
  };

  // Step 1 (Register): Validate registration fields and proceed to Step 2 (Company Code Pass)
  const handleRegisterStepOne = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isLockedOut) {
      setErrorMsg(`Too many failed attempts. Please wait ${lockoutSeconds}s before trying again.`);
      return;
    }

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

    setCompanyCode('');
    setAuthStep('company-code');
  };

  // Step 2: Verify Company Login Code against Firebase and complete Login or Registration
  const handleCompanyCodeVerify = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (isLockedOut) {
      setErrorMsg(`Too many failed attempts. Please wait ${lockoutSeconds}s before trying again.`);
      return;
    }

    if (!companyCode.trim()) {
      setErrorMsg('Please enter the Company Login Code to complete authentication.');
      return;
    }

    setIsLoading(true);
    try {
      if (authMode === 'login') {
        const res = await loginWithCredentials(identifier, password, companyCode, rememberMe);
        if (!res?.success) {
          if (!res?.codeError) {
            // Company code was accepted, but email/password failed -> return to Step 1 so user can fix credentials
            setAuthStep('credentials');
          }
          setErrorMsg(res?.error || 'Authentication failed. Please verify your Company Code and credentials.');
        }
      } else {
        const selectedBranchObj = BRANCHES.find((b) => b.branch === regBranch);
        const res = await registerUser({
          name: regName,
          email: regEmail,
          password: regPassword,
          role: regRole,
          department: regDepartment,
          branch: regBranch,
          area: selectedBranchObj?.area || 'Commercial Hub',
          companyCode,
        });
        if (!res?.success) {
          if (!res?.codeError) {
            setAuthStep('credentials');
          }
          setErrorMsg(res?.error || 'Registration failed.');
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const registerableRoles = Object.values(STAFF_TYPES).filter(
    (r) => r !== STAFF_TYPES.AUDITOR_HEAD && r !== STAFF_TYPES.COMPLIANCE_HEAD
  );

  return (
    <div className="min-h-dvh flex bg-white text-slate-900 select-none overflow-x-hidden">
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
      {/* RIGHT PANEL: TWO-STEP SIGN-IN & COMPANY CODE SECURITY PASS     */}
      {/* ============================================================== */}
      <main className="flex-1 flex flex-col justify-between bg-[#F8FAFC] p-3 sm:p-8 lg:p-10 overflow-y-auto min-w-0">
        {/* Mobile Brand Header */}
        <div className="flex lg:hidden items-center justify-between gap-2 pb-3">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-xs tracking-wider text-slate-900 block leading-none truncate">
                EAGLE EYE
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5 truncate">ERRMS v1.0</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleSimulation(!isSimulationActive)}
            className="shrink-0 text-[10px] text-slate-500 bg-white border border-slate-200 px-2.5 py-1 rounded-full flex items-center space-x-1.5"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isSimulationActive ? 'bg-emerald-500' : 'bg-slate-300'}`}></span>
            <span>{isSimulationActive ? '500-Demo On' : '500-Demo'}</span>
          </button>
        </div>

        {/* Centered Auth Container */}
        <div className="w-full max-w-[430px] mx-auto my-auto py-2 sm:py-4 space-y-4 sm:space-y-5">
          {/* Mode Switcher Tabs (Step 1 only) */}
          {authStep === 'credentials' && (
            <div className="grid grid-cols-2 gap-1 bg-slate-200/70 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMsg('');
                }}
                className={`py-2.5 sm:py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center space-x-1.5 ${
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
                className={`py-2.5 sm:py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center space-x-1.5 ${
                  authMode === 'register'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Register User</span>
              </button>
            </div>
          )}

          {authStep === 'company-code' ? (
            /* ============================================================ */
            /* STEP 2: EXTRA LOGIN SECURITY PASS — COMPANY CODE ("2020")    */
            /* ============================================================ */
            <>
              <div className="space-y-1">
                <span className="inline-flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 rounded-full">
                  <KeyRound className="w-3 h-3" />
                  <span>Step 2 of 2 • Extra Security Pass</span>
                </span>
                <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight pt-1">
                  Enter Company Login Code
                </h2>
                <p className="text-xs text-slate-500">
                  Required for all user roles. Enter your organization Company Code to verify and complete{' '}
                  {authMode === 'login' ? 'sign-in' : 'account registration'}.
                </p>
              </div>

              <form
                onSubmit={handleCompanyCodeVerify}
                className="bg-white p-4 sm:p-7 rounded-2xl border border-slate-200/90 shadow-sm space-y-4 text-xs"
              >
                {/* Account Summary Pill */}
                <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      {authMode === 'login' ? 'Signing in as' : 'Registering'}
                    </span>
                    <span className="font-bold text-slate-900 text-xs truncate block">
                      {authMode === 'login' ? identifier : `${regName} (${regEmail})`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthStep('credentials');
                      setErrorMsg('');
                    }}
                    className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 shrink-0"
                  >
                    Change
                  </button>
                </div>

                {(firebaseStatus === 'unconfigured' || firebaseStatus === 'error') && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-[11px] flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Firestore Sync Notice:</strong>{' '}
                      {firebaseError || 'Publish the updated firestore.rules in Firebase Console so Company Code verification can sync.'}
                    </span>
                  </div>
                )}

                {isLockedOut && (
                  <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-[11px] flex items-start space-x-2">
                    <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Security Cooldown Active:</strong> Too many failed attempts. Please wait{' '}
                      <strong className="font-mono">{lockoutSeconds}s</strong> before retrying.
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
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-slate-700 font-semibold text-[11px]">
                      Company Login Code <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-emerald-700 font-medium">
                      Firebase Verified
                    </span>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showCompanyCode ? 'text' : 'password'}
                      value={companyCode}
                      onChange={(e) => setCompanyCode(e.target.value.toUpperCase())}
                      placeholder="Enter company login code"
                      autoFocus
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-10 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition font-mono font-bold uppercase tracking-[0.2em]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCompanyCode(!showCompanyCode)}
                      aria-label={showCompanyCode ? 'Hide company code' : 'Show company code'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5"
                    >
                      {showCompanyCode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    Verified live against Cloud Firestore before granting access.
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="submit"
                    disabled={isLoading || isLockedOut}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <span>Verifying Company Code...</span>
                    ) : isLockedOut ? (
                      <span>Locked ({lockoutSeconds}s)</span>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>{authMode === 'login' ? 'Verify Code & Sign In' : 'Verify Code & Create Account'}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthStep('credentials');
                      setErrorMsg('');
                    }}
                    className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 transition flex items-center justify-center space-x-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to {authMode === 'login' ? 'Login Credentials' : 'Registration Form'}</span>
                  </button>
                </div>
              </form>

              <div className="bg-white/90 border border-slate-200/80 rounded-xl px-3.5 py-2.5 flex items-center space-x-2.5 text-[11px] text-slate-600">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Two-Step Organization Security Pass • Enforced for all user roles
                </span>
              </div>
            </>
          ) : authMode === 'login' ? (
            /* ============================================================ */
            /* STEP 1: SIGN IN CREDENTIALS                                  */
            /* ============================================================ */
            <>
              <div className="space-y-1">
                <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  Sign in to your account
                </h2>
                <p className="text-xs text-slate-500">
                  Step 1 of 2 — Enter your credentials, then verify with your Company Login Code.
                </p>
              </div>

              <form
                onSubmit={handleLoginStepOne}
                className="bg-white p-4 sm:p-7 rounded-2xl border border-slate-200/90 shadow-sm space-y-3.5 sm:space-y-4 text-xs"
              >
                {(firebaseStatus === 'unconfigured' || firebaseStatus === 'error') && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-[11px] flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Firestore Sync Notice:</strong>{' '}
                      {firebaseError || 'Publish the updated firestore.rules in Firebase Console so Company Code verification can sync.'}
                    </span>
                  </div>
                )}

                {isLockedOut && (
                  <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-[11px] flex items-start space-x-2">
                    <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>
                      <strong>Security Cooldown Active:</strong> Too many failed sign-in attempts. Please wait{' '}
                      <strong className="font-mono">{lockoutSeconds}s</strong> before retrying.
                    </span>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* Email / Username / Staff ID */}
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
                      placeholder="name@eagleeye.org or Staff ID"
                      autoComplete="username"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-[13px] sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition font-medium"
                      required
                    />
                  </div>
                </div>

                {/* Password */}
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
                      Need access help?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      autoComplete="current-password"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-10 py-2.5 text-[13px] sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition font-medium"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-0.5"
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
                </div>

                <button
                  type="submit"
                  disabled={isLoading || isLockedOut}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  {isLockedOut ? (
                    <span>Locked ({lockoutSeconds}s)</span>
                  ) : (
                    <>
                      <span>Continue to Company Code</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="bg-white/90 border border-slate-200/80 rounded-xl px-3.5 py-2.5 flex items-center space-x-2.5 text-[11px] text-slate-600">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Firebase Auth + Company Login Code Pass • Required for all staff roles
                </span>
              </div>
            </>
          ) : (
            /* ============================================================ */
            /* STEP 1: REGISTER NEW USER FORM                               */
            /* ============================================================ */
            <>
              <div className="space-y-1">
                <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  Create staff account
                </h2>
                <p className="text-xs text-slate-500">
                  Step 1 of 2 — Complete your staff details, then verify with the Company Login Code.
                </p>
              </div>

              <form
                onSubmit={handleRegisterStepOne}
                className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-3.5 text-xs"
              >
                {(firebaseStatus === 'unconfigured' || firebaseStatus === 'error') && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-[11px] flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>Firebase Configuration Required:</strong>{' '}
                      {firebaseStatus === 'unconfigured'
                        ? 'Add your VITE_FIREBASE_* keys to .env.local so registrations verify and save to Firebase.'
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
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 sm:py-2 text-[13px] sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition"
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
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2.5 sm:py-2 text-[13px] sm:text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/15 transition"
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
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-2 py-2.5 sm:py-2 text-[13px] sm:text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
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
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 sm:py-2 text-[13px] sm:text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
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
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2.5 sm:py-2 text-[13px] sm:text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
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
                      placeholder="Min 6 characters"
                      autoComplete="new-password"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 sm:py-2 text-[13px] sm:text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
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
                      autoComplete="new-password"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 sm:py-2 text-[13px] sm:text-xs text-slate-900 focus:outline-none focus:bg-white focus:border-emerald-600"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || isLockedOut}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-xl shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
                >
                  <span>Continue to Company Code</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>

        <div className="text-center text-[11px] text-slate-400 pt-2">
          <span>Eagle Eye ERRMS v1.0 • Statutory Risk Governance Framework</span>
        </div>
      </main>

      {/* ACCESS & CREDENTIALS HELP DIALOG */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-sm p-4 sm:p-5 text-xs space-y-3">
            <div className="flex items-center space-x-2 text-slate-900">
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm">IT Security & Access Helpdesk</h3>
            </div>
            <p className="text-slate-600 leading-relaxed text-[11px]">
              Eagle Eye ERRMS uses two-step access verification for all staff roles. After entering your login credentials, enter the organization{' '}
              <strong>Company Login Code</strong> to access the workspace in accordance with Section 12.2.
            </p>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] space-y-1">
              <div>
                Email: <strong className="text-emerald-700 font-mono">security@eagleeye.org</strong>
              </div>
              <div>
                Internal Extension: <strong className="text-slate-900 font-mono">x4092</strong>
              </div>
              <div className="text-slate-500 text-[10px] pt-1 border-t border-slate-200 mt-1">
                Contact the Auditor Head, Compliance Head, or IT Security Desk for your Company Login Code or password reset.
              </div>
            </div>
            <div className="text-right pt-1">
              <button
                onClick={() => setShowHelpModal(false)}
                className="w-full sm:w-auto px-4 py-2 sm:py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-xs transition"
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
