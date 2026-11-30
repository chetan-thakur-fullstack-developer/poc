import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { ShieldAlert, Lock, ArrowRight } from 'lucide-react';

/**
 * Professional session timeout modal informing the user of automatic logout due to inactivity.
 * @returns {JSX.Element|null} The rendered modal or null if session is active
 */
export const SessionTimeoutModal = () => {
  const { signOut, isTimedOut } = useAuth();

  if (!isTimedOut) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 sm:p-7 shadow-2xl text-center space-y-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
          <ShieldAlert className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/15 text-amber-400 border border-amber-500/30">
            Security Inactivity Lock
          </div>
          <h3 className="text-xl font-black text-[var(--text-1)] tracking-tight">
            Session Expired
          </h3>
          <p className="text-xs text-[var(--text-2)] leading-relaxed max-w-sm mx-auto font-medium">
            For your financial security and privacy, LedgerJourney has automatically ended your session after 30 minutes of inactivity.
          </p>
        </div>

        <div className="pt-2">
          <button
            onClick={() => {
              localStorage.removeItem('ew_session_timed_out');
              signOut();
            }}
            className="w-full py-3 px-4 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>Sign In Again Securely</span>
            <ArrowRight className="w-4 h-4 ml-1 opacity-80" />
          </button>
        </div>
      </div>
    </div>
  );
};
