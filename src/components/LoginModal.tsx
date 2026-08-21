import React, { useState, useEffect } from 'react';
import {
  X,
  Shield,
  User,
  Building2,
  CheckCircle2,
  ArrowRight,
  Lock,
  KeyRound,
  Mail,
  Phone,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  AlertCircle,
  Sparkles,
  RefreshCw,
  LogOut,
  BadgeCheck,
} from 'lucide-react';
import { UserProfile, UserRole } from '../types/pras';
import {
  authenticateUser,
  getRegisteredAccounts,
  registerUser,
  resetUserPassword,
  setActiveUserSession,
  UserAccount,
} from '../services/authService';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectUser: (user: UserProfile) => void;
  currentUser?: UserProfile | null;
  onLogout?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onSelectUser,
  currentUser,
  onLogout,
}) => {
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'reset' | 'accounts'>('signin');
  
  // Sign In Form States
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>('citizen');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Sign Up / Registration States (Real User Data)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('citizen');
  const [regPhone, setRegPhone] = useState('');
  const [regAgencyName, setRegAgencyName] = useState('');
  const [regOfficerId, setRegOfficerId] = useState('');
  const [regDesignation, setRegDesignation] = useState('');

  // Reset Password State
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');

  // Registered Accounts List
  const [registeredAccounts, setRegisteredAccounts] = useState<UserAccount[]>([]);

  useEffect(() => {
    if (isOpen) {
      setRegisteredAccounts(getRegisteredAccounts());
      setAuthError('');
      setAuthSuccess('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setIsLoading(true);

    try {
      const result = await authenticateUser({
        email: signInEmail,
        password: signInPassword,
        expectedRole: selectedRole,
        rememberMe,
      });

      if (result.success && result.user) {
        setAuthSuccess(`Welcome back, ${result.user.name}!`);
        setTimeout(() => {
          onSelectUser(result.user!);
          onClose();
        }, 500);
      } else {
        setAuthError(result.error || 'Authentication failed. Please check your credentials.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'An unexpected authentication error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (regPassword !== regConfirmPassword) {
      setAuthError('Passwords do not match. Please re-enter your password.');
      return;
    }

    if (regPassword.length < 6) {
      setAuthError('Password must contain at least 6 characters.');
      return;
    }

    setIsLoading(true);

    try {
      const result = await registerUser({
        name: regName,
        email: regEmail,
        password: regPassword,
        role: regRole,
        agencyName: regAgencyName,
        phone: regPhone,
        officerId: regOfficerId,
        designation: regDesignation,
      });

      if (result.success && result.user) {
        setAuthSuccess(`Account created successfully for ${result.user.name}!`);
        setRegisteredAccounts(getRegisteredAccounts());
        setTimeout(() => {
          onSelectUser(result.user!);
          onClose();
        }, 600);
      } else {
        setAuthError(result.error || 'Registration failed. Please check your input.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Error creating account.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setIsLoading(true);

    try {
      const result = await resetUserPassword(resetEmail, resetNewPassword);
      if (result.success) {
        setAuthSuccess(`Password updated successfully for ${resetEmail}. You may now sign in.`);
        setRegisteredAccounts(getRegisteredAccounts());
        setTimeout(() => {
          setSignInEmail(resetEmail);
          setSignInPassword(resetNewPassword);
          setAuthMode('signin');
          setAuthSuccess('');
        }, 1200);
      } else {
        setAuthError(result.error || 'Password reset failed.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Error updating password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLoginWithAccount = (acc: UserAccount) => {
    setSignInEmail(acc.email);
    setSignInPassword(acc.password);
    setSelectedRole(acc.role);
    setAuthMode('signin');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 text-white rounded-3xl max-w-lg w-full p-6 shadow-2xl relative overflow-hidden my-6 animate-in fade-in zoom-in duration-200">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3.5 mb-5">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center font-bold">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <div className="text-[10px] font-black uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
              <span>National PRAS Unified Identity</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            </div>
            <h3 className="text-lg font-bold text-white">Official Authentication & Access</h3>
          </div>
        </div>

        {/* Currently Active Profile Strip (if logged in) */}
        {currentUser && (
          <div className="mb-4 p-3 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-300 font-extrabold flex items-center justify-center text-xs">
                {currentUser.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">{currentUser.name}</span>
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    {currentUser.role}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 block">{currentUser.email}</span>
              </div>
            </div>
            {onLogout && (
              <button
                onClick={() => {
                  setActiveUserSession(null);
                  onLogout();
                  setAuthSuccess('Signed out successfully.');
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-rose-300 hover:bg-rose-500/10 border border-slate-700 transition-colors flex items-center gap-1"
                title="Sign out of current account"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        )}

        {/* Primary Auth Mode Navigation Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950 rounded-xl mb-4 border border-slate-800 text-xs">
          <button
            onClick={() => {
              setAuthMode('signin');
              setAuthError('');
              setAuthSuccess('');
            }}
            className={`py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
              authMode === 'signin'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Sign In</span>
          </button>

          <button
            onClick={() => {
              setAuthMode('signup');
              setAuthError('');
              setAuthSuccess('');
            }}
            className={`py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
              authMode === 'signup'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Register</span>
          </button>

          <button
            onClick={() => {
              setAuthMode('accounts');
              setAuthError('');
              setAuthSuccess('');
            }}
            className={`py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
              authMode === 'accounts'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Directory ({registeredAccounts.length})</span>
          </button>
        </div>

        {/* Alerts & Feedback */}
        {authError && (
          <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-start gap-2.5 mb-4 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        {authSuccess && (
          <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-start gap-2.5 mb-4 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>{authSuccess}</span>
          </div>
        )}

        {/* ===================== TAB 1: REAL SIGN IN ===================== */}
        {authMode === 'signin' && (
          <form onSubmit={handleSignIn} className="space-y-4">
            {/* Portal Role Selector */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                Target Department / Access Scope
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedRole('citizen')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    selectedRole === 'citizen'
                      ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <User className="w-3 h-3" />
                  Citizen
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRole('authority')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    selectedRole === 'authority'
                      ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Building2 className="w-3 h-3" />
                  Authority
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRole('government')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    selectedRole === 'government'
                      ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Shield className="w-3 h-3" />
                  Gov Admin
                </button>
              </div>
            </div>

            {/* Email Field */}
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">
                Official Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="email"
                  required
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  placeholder="e.g. rahul.citizen@pras.in or your registered email"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-300">Account Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(signInEmail);
                    setAuthMode('reset');
                  }}
                  className="text-[11px] text-amber-400 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={signInPassword}
                  onChange={(e) => setSignInPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me Checkbox */}
            <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded bg-slate-950 border-slate-800 text-amber-500 focus:ring-amber-500"
                />
                <span>Keep me signed in on this device</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-lg hover:shadow-amber-500/20 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Authenticating Credentials...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Sign In to {selectedRole.toUpperCase()} Dashboard</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* ===================== TAB 2: REAL SIGN UP / REGISTER ===================== */}
        {authMode === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
            {/* Account Role */}
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Account Type & Authority Level
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
                <button
                  type="button"
                  onClick={() => setRegRole('citizen')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    regRole === 'citizen'
                      ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <User className="w-3 h-3" />
                  Citizen
                </button>
                <button
                  type="button"
                  onClick={() => setRegRole('authority')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    regRole === 'authority'
                      ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Building2 className="w-3 h-3" />
                  Authority
                </button>
                <button
                  type="button"
                  onClick={() => setRegRole('government')}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1 ${
                    regRole === 'government'
                      ? 'bg-slate-800 text-amber-400 border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Shield className="w-3 h-3" />
                  Government
                </button>
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Full Legal Name</label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="e.g. Dr. Rajesh Kumar"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Official / Personal Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="e.g. rajesh.kumar@morth.gov.in"
                  className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Role-Specific Fields */}
            {regRole === 'authority' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Agency / Department</label>
                  <input
                    type="text"
                    value={regAgencyName}
                    onChange={(e) => setRegAgencyName(e.target.value)}
                    placeholder="e.g. Traffic Police / NHAI"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Officer / Badge ID</label>
                  <input
                    type="text"
                    value={regOfficerId}
                    onChange={(e) => setRegOfficerId(e.target.value)}
                    placeholder="e.g. TP-DL-8821"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}

            {regRole === 'government' && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Ministry / Commission</label>
                  <input
                    type="text"
                    value={regAgencyName}
                    onChange={(e) => setRegAgencyName(e.target.value)}
                    placeholder="e.g. MoRTH / Safety Board"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">Official Designation</label>
                  <input
                    type="text"
                    value={regDesignation}
                    onChange={(e) => setRegDesignation(e.target.value)}
                    placeholder="e.g. Chief Safety Commissioner"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}

            {regRole === 'citizen' && (
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Phone Number (Optional)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    placeholder="+91 98100 00000"
                    className="w-full pl-10 pr-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>
            )}

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Create Password</label>
                <input
                  type="password"
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Min 6 chars"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">Confirm Password</label>
                <input
                  type="password"
                  required
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Register Action Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-black text-xs uppercase tracking-wider transition-all shadow-lg hover:shadow-amber-500/20 flex items-center justify-center gap-2 mt-3"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Registering Profile in PRAS...</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Create Registered Account & Sign In</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* ===================== TAB 3: RESET PASSWORD ===================== */}
        {authMode === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-start gap-2">
              <KeyRound className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>Enter your registered email address and provide your new account password to reset credentials.</span>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">Registered Email Address</label>
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="e.g. rahul.citizen@pras.in"
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300 block mb-1">New Secure Password</label>
              <input
                type="password"
                required
                value={resetNewPassword}
                onChange={(e) => setResetNewPassword(e.target.value)}
                placeholder="Enter at least 6 characters"
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAuthMode('signin')}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-all"
              >
                Back to Sign In
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider transition-all"
              >
                {isLoading ? 'Resetting...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}

        {/* ===================== TAB 4: REGISTERED ACCOUNTS DIRECTORY ===================== */}
        {authMode === 'accounts' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Registered Accounts ({registeredAccounts.length})
              </label>
              <span className="text-[10px] text-amber-400 font-semibold">Click to load credentials</span>
            </div>

            <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
              {registeredAccounts.map((account) => (
                <div
                  key={account.id}
                  onClick={() => handleQuickLoginWithAccount(account)}
                  className="p-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 hover:border-amber-500/50 cursor-pointer transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-700 text-amber-400 font-extrabold flex items-center justify-center text-sm shrink-0 group-hover:border-amber-500/50 transition-colors">
                      {account.name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors">
                          {account.name}
                        </h4>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-slate-900 text-slate-300 border border-slate-700">
                          {account.role}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">{account.email}</p>
                      {account.agencyName && (
                        <span className="text-[10px] text-amber-400/80 font-medium block mt-0.5">
                          {account.agencyName}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold text-slate-500 group-hover:text-amber-400 flex items-center gap-1 transition-colors">
                      <span>Use</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Security / System Footer Note */}
        <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <BadgeCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Govt PKI / 256-bit TLS Protected</span>
          </div>
          <span>v2.8 Live Production</span>
        </div>

      </div>
    </div>
  );
};
