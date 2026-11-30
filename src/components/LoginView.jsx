import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useApp } from '../context/AppContext.jsx';
import { ShieldCheck, Lock, Users, Sparkles, ArrowRight, Zap, CheckCircle2, Sun, Moon, Check, X as XIcon } from 'lucide-react';

/**
 * Formats authentication and API errors into clear, human-friendly guidance.
 * @param {Error|string} err - The error caught from auth operations
 * @returns {string} Meaningful error message
 */
const formatAuthError = (err) => {
  const msg = (err?.message || String(err)).toLowerCase();

  if (msg.includes('already registered') || msg.includes('already exists') || msg.includes('email_exists') || msg.includes('user already')) {
    return "An account with this email address already exists. Please sign in instead.";
  }
  if (msg.includes('invalid login credentials') || msg.includes('user not found') || msg.includes('invalid grant') || msg.includes('no user') || msg.includes('not found') || msg.includes('invalid credentials')) {
    return "Incorrect email or password. Please check your credentials or sign up if you don't have an account yet.";
  }
  if (msg.includes('400') || msg.includes('email not confirmed') || msg.includes('bad request')) {
    return "Sign-in failed (400 Bad Request). Please disable 'Confirm email' in your Supabase Dashboard -> Authentication -> Providers -> Email.";
  }
  if (msg.includes('password') && (msg.includes('short') || msg.includes('weak') || msg.includes('should be'))) {
    return "Password is too weak. Please ensure it meets all security criteria (8+ characters, uppercase, lowercase, number, and special character).";
  }
  if (msg.includes('422') || msg.includes('unprocessable') || msg.includes('weak_password')) {
    return "Sign-up failed (422 Unprocessable Content): Please check that your password meets security requirements and your email is valid.";
  }
  if (msg.includes('429') || msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('over_email_rate_limit')) {
    return "Too many sign-up requests. Please wait a few minutes before trying again, or use the 'Try Demo with Sample Data' button below for instant access!";
  }
  if (msg.includes('cors') || msg.includes('access-control-allow-origin') || msg.includes('blocked by cors policy')) {
    return "CORS policy error: Please add 'https://chetan-thakur-fullstack-developer.github.io' to your Supabase Dashboard -> Authentication -> URL Configuration -> Site URL.";
  }

  return err?.message || "An unexpected error occurred. Please try again.";
};

export const LoginView = () => {
  const { signIn, signUp, loginAsDemo, resetPasswordForEmail, verifyPasswordResetOtp } = useAuth();
  const { showToast } = useApp();

  const [mode, setMode] = useState(() => {
    return window.location.hash.includes('signup') ? 'signup' : 'signin';
  }); // 'signin' | 'signup' | 'forgot' | 'verify_reset' | 'verification_sent'

  useEffect(() => {
    const targetHash = mode === 'signup' ? '#/signup' : '#/login';
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
  }, [mode]);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash.includes('signup')) {
        setMode('signup');
      } else if (window.location.hash.includes('login') || window.location.hash === '#/') {
        setMode('signin');
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('owner');
  const [inviteCode, setInviteCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [theme, setTheme] = useState(() => localStorage.getItem('ew_theme') || 'dark');

  useEffect(() => {
    document.documentElement.className = theme;
    localStorage.setItem('ew_theme', theme);
  }, [theme]);

  useEffect(() => {
    if (localStorage.getItem('ew_session_expired') === 'true') {
      setErrorMsg('Your session expired due to 30 minutes of inactivity. Please sign in again for security.');
      localStorage.removeItem('ew_session_expired');
    }
  }, []);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : prev === 'light' ? 'glass' : 'dark'));
  };

  const getPasswordStrength = (pw, name = '', userEmail = '') => {
    const checks = {
      length: pw.length >= 8,
      uppercase: /[A-Z]/.test(pw),
      lowercase: /[a-z]/.test(pw),
      number: /[0-9]/.test(pw),
      special: /[^A-Za-z0-9]/.test(pw),
      notMatchingName: true
    };

    if (name && pw) {
      const parts = name.toLowerCase().split(/\s+/);
      for (const part of parts) {
        if (part.length > 2 && pw.toLowerCase().includes(part)) {
          checks.notMatchingName = false;
        }
      }
    }

    if (userEmail && pw) {
      const prefix = userEmail.split('@')[0].toLowerCase();
      if (prefix.length > 2 && pw.toLowerCase().includes(prefix)) {
        checks.notMatchingName = false;
      }
    }

    const passedCount = Object.values(checks).filter(Boolean).length;
    let score = 'Weak';
    let color = 'bg-rose-500';
    let width = '16%';

    if (passedCount >= 3) { score = 'Fair'; color = 'bg-amber-500'; width = '50%'; }
    if (passedCount >= 5) { score = 'Good'; color = 'bg-blue-500'; width = '80%'; }
    if (passedCount === 6) { score = 'Strong Secure'; color = 'bg-emerald-500'; width = '100%'; }

    return { checks, score, color, width, passedCount };
  };

  const activePasswordInput = mode === 'verify_reset' ? newResetPassword : password;
  const passwordStrength = getPasswordStrength(activePasswordInput, fullName, email);

  const handleSignIn = async (e) => {
    if (e) e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email and password.');
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      if (email.toLowerCase().trim() === 'demo@ledgerjourney.app' && password === 'demo123') {
        loginAsDemo();
        showToast('Welcome to the Demo Workspace!', 'success');
        window.location.hash = '#/dashboard';
        window.location.reload();
        return;
      }
      await signIn({ email: email.trim(), password });
      showToast('Welcome back!', 'success');
      window.location.hash = '#/dashboard';
      window.location.reload();
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e) => {
    if (e) e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password) {
      setErrorMsg('Please fill in all required fields.');
      return;
    }
    if (passwordStrength.passedCount < 6) {
      setErrorMsg('Please ensure your password meets all security criteria (8+ chars, uppercase, lowercase, number, special char, and not matching your name/email).');
      return;
    }
    if (role === 'coowner' && !inviteCode.trim()) {
      setErrorMsg('Please enter the household invite code (e.g. 7KX-4P2).');
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      await signUp({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        role,
        inviteCode: inviteCode.trim().toUpperCase()
      });
      showToast('Account created successfully! Welcome to LedgerJourney.', 'success');
      window.location.hash = '#/dashboard';
      window.location.reload();
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    if (e) e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }
    if (trimmedEmail === 'demo@ledgerjourney.app' || trimmedEmail === 'demo@execwealth.local' || trimmedEmail.includes('demo')) {
      setErrorMsg("Demo accounts cannot have their passwords reset. Please use the 'Try Demo with Sample Data' button below to test drive instantly!");
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      await resetPasswordForEmail(email.trim());
      setSuccessMsg('Verification code sent to your email! Please check your inbox.');
      setMode('verify_reset');
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndResetSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!email.trim() || !resetCode.trim() || !newResetPassword) {
      setErrorMsg('Please enter email, verification code, and new password.');
      return;
    }
    if (passwordStrength.passedCount < 6) {
      setErrorMsg('Please ensure your new password meets all security criteria.');
      return;
    }
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      await verifyPasswordResetOtp(email.trim(), resetCode.trim(), newResetPassword);
      showToast('Password reset successfully! Welcome back.', 'success');
      window.location.hash = '#/dashboard';
      window.location.reload();
    } catch (err) {
      setErrorMsg(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleInstantDemo = () => {
    setDemoLoading(true);
    setErrorMsg('');
    setTimeout(() => {
      loginAsDemo();
      showToast('Demo workspace loaded with live sample portfolios & data!', 'success');
      window.location.hash = '#/dashboard';
      window.location.reload();
      setDemoLoading(false);
    }, 350);
  };

  const handlePrefillDemo = () => {
    setEmail('demo@ledgerjourney.app');
    setPassword('demo123');
    setErrorMsg('');
    showToast('Demo credentials prefilled. Click Sign In.', 'info');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[var(--app-bg)] text-[var(--text-1)] flex flex-col select-none">
      {/* Background Aurora Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="absolute top-1/2 -right-40 w-[30rem] h-[30rem] rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="absolute -bottom-20 left-1/3 w-80 h-80 rounded-full bg-purple-500/10 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(#1E293B_1px,transparent_1px)] [background-size:24px_24px] opacity-25" />
      </div>

      {/* Top Header */}
      <header className="relative z-10 w-full max-w-5xl mx-auto p-4 sm:p-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white font-black text-sm shadow-md">
            💎
          </span>
          <span className="font-extrabold text-sm tracking-tight text-[var(--text-1)]">LedgerJourney</span>
        </div>
      </header>

      {/* Main Login Card Container */}
      <main className="relative z-10 w-full max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-3xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-2xl p-6 sm:p-10 shadow-2xl">

          {/* LEFT: Hero Value Proposition */}
          <div className="lg:col-span-6 order-2 lg:order-1 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Executive Personal Finance OS</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-5xl font-black text-[var(--text-1)] tracking-tight leading-tight">
                Master your wealth with absolute clarity.
              </h1>
              <p className="text-sm sm:text-base text-[var(--text-2)] leading-relaxed">
                Connect your accounts, track multi-year net worth growth, simulate tax brackets, and model your FIRE horizon in one lightning-fast ledger.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3 text-xs font-semibold text-[var(--text-2)]">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Zero-spreadsheet automated bank & portfolio synchronization</span>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold text-[var(--text-2)]">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>IRS tax bracket & retirement deduction modeling</span>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold text-[var(--text-2)]">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Enterprise-grade security with email verification</span>
              </div>
            </div>
          </div>

          {/* RIGHT: Form Panel */}
          <div className="lg:col-span-6 order-1 lg:order-2 bg-[var(--surface-2)] rounded-2xl border border-[var(--border-strong)] p-6 sm:p-8 shadow-xl">
            {mode !== 'forgot' && mode !== 'verify_reset' && mode !== 'verification_sent' && (
              <div role="tablist" className="flex rounded-xl bg-[var(--surface-3)] p-1 border border-[var(--border)] mb-6">
                <button
                  role="tab"
                  aria-selected={mode === 'signin'}
                  type="button"
                  onClick={() => { setMode('signin'); setErrorMsg(''); setSuccessMsg(''); }}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    mode === 'signin'
                      ? 'bg-[#8B5CF6] text-white shadow-md'
                      : 'text-[var(--text-3)] hover:text-[var(--text-1)]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  role="tab"
                  aria-selected={mode === 'signup'}
                  type="button"
                  onClick={() => { setMode('signup'); setErrorMsg(''); setSuccessMsg(''); }}
                  className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[#8B5CF6] text-white shadow-md'
                      : 'text-[var(--text-3)] hover:text-[var(--text-1)]'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {/* Error Message */}
            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-semibold flex items-center gap-2">
                <span>⚠️</span>
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Success Message */}
            {successMsg && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-2">
                <span>✅</span>
                <span>{successMsg}</span>
              </div>
            )}

            {mode === 'signin' && (
              /* Sign In Form */
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                    Email or Username <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="username"
                    className="w-full px-3.5 py-3 text-base sm:text-xs rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-1)] placeholder:text-[var(--text-4)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                    Password <span className="text-emerald-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className="w-full px-3.5 py-3 pr-10 text-base sm:text-xs rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-1)] placeholder:text-[var(--text-4)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-3)] hover:text-[var(--text-1)] text-xs p-1.5 cursor-pointer"
                    >
                      {showPassword ? '👁️' : '🔒'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="flex items-center gap-2 text-[var(--text-2)] cursor-pointer">
                    <input type="checkbox" className="rounded border-slate-700 text-emerald-500 focus:ring-0 cursor-pointer w-4 h-4" />
                    <span className="font-semibold">Remember this device</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setErrorMsg(''); setSuccessMsg(''); }}
                    className="text-emerald-400 hover:underline font-bold cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="inline-block animate-spin">⏳</span>
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <span>Sign In to Workspace</span>
                  )}
                </button>

                {/* Prominent Demo Access */}
                <div className="pt-4 border-t border-[var(--border)] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--text-2)]">Want to test drive first?</span>
                    <span className="text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      Zero Risk
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleInstantDemo}
                    disabled={demoLoading}
                    className="w-full py-3 px-4 rounded-xl font-bold text-xs bg-gradient-to-r from-emerald-500/25 via-teal-500/25 to-blue-500/25 hover:from-emerald-500/35 hover:via-teal-500/35 hover:to-blue-500/35 border border-emerald-500/50 text-emerald-300 hover:text-white transition-all duration-200 shadow-lg hover:-translate-y-0.5 cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98]"
                  >
                    {demoLoading ? (
                      <span className="inline-block animate-spin mr-1">⏳</span>
                    ) : (
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                    )}
                    <span>Try Demo with Sample Data</span>
                  </button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      onClick={handlePrefillDemo}
                      className="text-[11px] font-semibold text-[var(--text-3)] hover:text-emerald-400 hover:underline transition-colors cursor-pointer"
                    >
                      Prefill demo credentials (demo@ledgerjourney.app)
                    </button>
                  </div>
                </div>
              </form>
            )}

            {mode === 'signup' && (
              /* Create Account Form */
              <form onSubmit={handleSignUp} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                    Full Name <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    autoComplete="name"
                    className="w-full px-3.5 py-3 text-base sm:text-xs rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-1)] placeholder:text-[var(--text-4)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                    Email Address <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="w-full px-3.5 py-3 text-base sm:text-xs rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-1)] placeholder:text-[var(--text-4)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                    Password <span className="text-emerald-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Strong password required"
                      autoComplete="new-password"
                      className="w-full px-3.5 py-3 pr-10 text-base sm:text-xs rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-1)] placeholder:text-[var(--text-4)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-3)] hover:text-[var(--text-1)] text-xs p-1.5 cursor-pointer"
                    >
                      {showPassword ? '👁️' : '🔒'}
                    </button>
                  </div>

                  {/* Real-time Password Strength & Criteria Checklist */}
                  {password && (
                    <div className="mt-3 p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-[var(--text-3)]">Password Strength:</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] text-white ${passwordStrength.color}`}>{passwordStrength.score}</span>
                      </div>
                      <div className="h-1.5 w-full bg-[var(--surface-3)] rounded-full overflow-hidden">
                        <div className={`h-full transition-all duration-300 ${passwordStrength.color}`} style={{ width: passwordStrength.width }} />
                      </div>
                      <ul className="space-y-1 pt-1 text-[11px]">
                        <li className={`flex items-center gap-1.5 ${passwordStrength.checks.length ? 'text-emerald-400 font-bold' : 'text-[var(--text-4)]'}`}>
                          <span>{passwordStrength.checks.length ? '✓' : '•'}</span> At least 8 characters
                        </li>
                        <li className={`flex items-center gap-1.5 ${passwordStrength.checks.uppercase && passwordStrength.checks.lowercase ? 'text-emerald-400 font-bold' : 'text-[var(--text-4)]'}`}>
                          <span>{passwordStrength.checks.uppercase && passwordStrength.checks.lowercase ? '✓' : '•'}</span> Upper & lowercase letters
                        </li>
                        <li className={`flex items-center gap-1.5 ${passwordStrength.checks.number ? 'text-emerald-400 font-bold' : 'text-[var(--text-4)]'}`}>
                          <span>{passwordStrength.checks.number ? '✓' : '•'}</span> At least one number (0-9)
                        </li>
                        <li className={`flex items-center gap-1.5 ${passwordStrength.checks.special ? 'text-emerald-400 font-bold' : 'text-[var(--text-4)]'}`}>
                          <span>{passwordStrength.checks.special ? '✓' : '•'}</span> Special character (!@#$%^&*)
                        </li>
                        <li className={`flex items-center gap-1.5 ${passwordStrength.checks.notMatchingName ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}`}>
                          <span>{passwordStrength.checks.notMatchingName ? '✓' : '✕'}</span> Not containing name or email
                        </li>
                      </ul>
                    </div>
                  )}
                </div>

                {/* Account Type Selector */}
                <div>
                  <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                    Household Membership
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('owner')}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        role === 'owner'
                          ? 'bg-[#8B5CF6]/25 border-[#8B5CF6] text-purple-200'
                          : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-2)] hover:text-white'
                      }`}
                    >
                      <span>👑</span>
                      <span>Primary Owner</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('coowner')}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        role === 'coowner'
                          ? 'bg-[#8B5CF6]/25 border-[#8B5CF6] text-purple-200'
                          : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-2)] hover:text-white'
                      }`}
                    >
                      <span>🤝</span>
                      <span>Co-Owner</span>
                    </button>
                  </div>
                </div>

                {role === 'coowner' && (
                  <div>
                    <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                      Household Invite Code <span className="text-emerald-400">*</span>
                    </label>
                    <input
                      type="text"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value)}
                      placeholder="e.g. 7KX-4P2"
                      className="w-full px-3.5 py-3 text-base sm:text-xs rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-1)] placeholder:text-[var(--text-4)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-mono tracking-wider transition-all uppercase"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="inline-block animate-spin">⏳</span>
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <span>Create Household Account</span>
                  )}
                </button>
              </form>
            )}

            {mode === 'verification_sent' && (
              /* Verification Email Sent Success Card */
              <div className="text-center py-4 space-y-6 animate-fadeIn">
                <div className="w-16 h-16 rounded-3xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/30 text-2xl shadow-lg animate-bounce">
                  📬
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-black text-[var(--text-1)]">Verify your email address</h3>
                  <p className="text-xs text-[var(--text-2)] leading-relaxed max-w-sm mx-auto">
                    We've sent a secure verification link to <strong className="text-emerald-400">{email}</strong>. Please click the link inside the email to activate your account.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] text-left space-y-2 text-xs text-[var(--text-3)]">
                  <div className="font-bold text-[var(--text-1)] flex items-center gap-2">
                    <span>💡</span> Next Steps:
                  </div>
                  <ul className="list-disc pl-5 space-y-1">
                    <li>Open your email inbox and look for the message from LedgerJourney / Supabase.</li>
                    <li>Click the confirmation link to activate your account.</li>
                    <li>Return here and sign in with your credentials.</li>
                  </ul>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => { setMode('signin'); setErrorMsg(''); setSuccessMsg(''); }}
                    className="w-full py-3 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg transition-all cursor-pointer"
                  >
                    Proceed to Sign In
                  </button>
                </div>
              </div>
            )}

            {mode === 'forgot' && (
              /* Forgot Password Request Form */
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div>
                  <h3 className="text-sm font-black text-[var(--text-1)] mb-1">Reset Your Password</h3>
                  <p className="text-xs text-[var(--text-3)] leading-relaxed mb-4">
                    Enter your registered email address and we will send you a verification code to reset your password.
                  </p>
                  <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                    Email Address <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="w-full px-3.5 py-3 text-base sm:text-xs rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-1)] placeholder:text-[var(--text-4)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="inline-block animate-spin">⏳</span>
                      <span>Sending code...</span>
                    </>
                  ) : (
                    <span>Send Verification Code</span>
                  )}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => { setMode('signin'); setErrorMsg(''); setSuccessMsg(''); }}
                    className="text-xs font-semibold text-[var(--text-3)] hover:text-white transition-colors cursor-pointer"
                  >
                    ← Back to Sign In
                  </button>
                </div>
              </form>
            )}

            {mode === 'verify_reset' && (
              /* Verify OTP Code & Set New Password Form */
              <form onSubmit={handleVerifyAndResetSubmit} className="space-y-4">
                <div>
                  <h3 className="text-sm font-black text-[var(--text-1)] mb-1">Enter Verification Code</h3>
                  <p className="text-xs text-[var(--text-3)] leading-relaxed mb-4">
                    Check your email for the verification code, then enter it below along with a strong new password.
                  </p>
                  <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                    Email Address <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-3 text-base sm:text-xs rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-1)] placeholder:text-[var(--text-4)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                    Verification Code (OTP) <span className="text-emerald-400">*</span>
                  </label>
                  <input
                    type="text"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full px-3.5 py-3 text-base sm:text-xs rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-1)] placeholder:text-[var(--text-4)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 font-mono tracking-widest transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[var(--text-2)] mb-1.5">
                    New Secure Password <span className="text-emerald-400">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newResetPassword}
                      onChange={(e) => setNewResetPassword(e.target.value)}
                      placeholder="Strong password required"
                      className="w-full px-3.5 py-3 pr-10 text-base sm:text-xs rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] text-[var(--text-1)] placeholder:text-[var(--text-4)] focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-3)] hover:text-[var(--text-1)] text-xs p-1.5 cursor-pointer"
                    >
                      {showPassword ? '👁️' : '🔒'}
                    </button>
                  </div>

                  {newResetPassword && (
                    <div className="mt-3 p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-[var(--text-3)]">Password Strength:</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] text-white ${passwordStrength.color}`}>{passwordStrength.score}</span>
                      </div>
                      <div className="h-1.5 w-full bg-[var(--surface-3)] rounded-full overflow-hidden">
                        <div className={`h-full transition-all duration-300 ${passwordStrength.color}`} style={{ width: passwordStrength.width }} />
                      </div>
                      <ul className="space-y-1 pt-1 text-[11px]">
                        <li className={`flex items-center gap-1.5 ${passwordStrength.checks.length ? 'text-emerald-400 font-bold' : 'text-[var(--text-4)]'}`}>
                          <span>{passwordStrength.checks.length ? '✓' : '•'}</span> At least 8 characters
                        </li>
                        <li className={`flex items-center gap-1.5 ${passwordStrength.checks.uppercase && passwordStrength.checks.lowercase ? 'text-emerald-400 font-bold' : 'text-[var(--text-4)]'}`}>
                          <span>{passwordStrength.checks.uppercase && passwordStrength.checks.lowercase ? '✓' : '•'}</span> Upper & lowercase letters
                        </li>
                        <li className={`flex items-center gap-1.5 ${passwordStrength.checks.number ? 'text-emerald-400 font-bold' : 'text-[var(--text-4)]'}`}>
                          <span>{passwordStrength.checks.number ? '✓' : '•'}</span> At least one number (0-9)
                        </li>
                        <li className={`flex items-center gap-1.5 ${passwordStrength.checks.special ? 'text-emerald-400 font-bold' : 'text-[var(--text-4)]'}`}>
                          <span>{passwordStrength.checks.special ? '✓' : '•'}</span> Special character (!@#$%^&*)
                        </li>
                        <li className={`flex items-center gap-1.5 ${passwordStrength.checks.notMatchingName ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}`}>
                          <span>{passwordStrength.checks.notMatchingName ? '✓' : '✕'}</span> Not containing name or email
                        </li>
                      </ul>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <span className="inline-block animate-spin">⏳</span>
                      <span>Resetting password...</span>
                    </>
                  ) : (
                    <span>Verify & Reset Password</span>
                  )}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => { setMode('signin'); setErrorMsg(''); setSuccessMsg(''); }}
                    className="text-xs font-semibold text-[var(--text-3)] hover:text-white transition-colors cursor-pointer"
                  >
                    ← Back to Sign In
                  </button>
                </div>
              </form>
            )}
          </div>

        </div>
      </main>
    </div>
  );
};
