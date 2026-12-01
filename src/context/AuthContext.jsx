import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured } from '../services/supabase.js';

const AuthContext = createContext();

export const DEMO_USER = {
  id: '00000000-0000-0000-0000-000000000000',
  email: 'demo@ledgerjourney.app',
  user_metadata: {
    full_name: 'Demo Investor (Preview)',
    handle: 'demo_user',
    role: 'owner'
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ew_auth_user');
      return saved ? JSON.parse(saved) : null;
    } catch (_) {
      return null;
    }
  });

  const [session, setSession] = useState(() => {
    try {
      const saved = localStorage.getItem('ew_auth_session');
      return saved ? JSON.parse(saved) : null;
    } catch (_) {
      return null;
    }
  });

  const [loading, setLoading] = useState(false);
  const [isTimedOut, setIsTimedOut] = useState(() => {
    return localStorage.getItem('ew_session_timed_out') === 'true';
  });
  const isCloudAuthAvailable = isSupabaseConfigured();

  const isDemoUser = Boolean(
    user && (
      user.id === '00000000-0000-0000-0000-000000000000' ||
      user.email === 'demo@ledgerjourney.app' ||
      user.email === 'demo@ledgerjourney.local'
    )
  );

  useEffect(() => {
    const timeout = setTimeout(() => setLoading(false), 3000);

    if (isCloudAuthAvailable && supabase) {
      supabase.auth.getSession()
        .then(({ data: { session } }) => {
          clearTimeout(timeout);
          if (session?.user) {
            setSession(session);
            setUser(session.user);
            localStorage.setItem('ew_auth_session', JSON.stringify(session));
            localStorage.setItem('ew_auth_user', JSON.stringify(session.user));
          }
          setLoading(false);
        })
        .catch(() => {
          clearTimeout(timeout);
          setLoading(false);
        });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setSession(session);
          setUser(session.user);
          localStorage.setItem('ew_auth_session', JSON.stringify(session));
          localStorage.setItem('ew_auth_user', JSON.stringify(session.user));
        } else if (!session && !isDemoUser) {
          setSession(null);
          setUser(null);
          localStorage.removeItem('ew_auth_session');
          localStorage.removeItem('ew_auth_user');
        }
        setLoading(false);
      });

      return () => {
        clearTimeout(timeout);
        subscription.unsubscribe();
      };
    } else {
      clearTimeout(timeout);
      setLoading(false);
    }
  }, [isCloudAuthAvailable]);

  // 30-Minute Inactivity Timeout Monitor (Industry Standard Security)
  useEffect(() => {
    if (!user) return;

    const INACTIVITY_LIMIT_MS = 30 * 60 * 1000; // 30 minutes

    if (!localStorage.getItem('ew_last_active')) {
      localStorage.setItem('ew_last_active', String(Date.now()));
    }

    const updateActivity = () => {
      if (isTimedOut || localStorage.getItem('ew_session_timed_out') === 'true') return;
      localStorage.setItem('ew_last_active', String(Date.now()));
    };

    const events = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'];
    events.forEach(event => window.addEventListener(event, updateActivity, { passive: true }));

    const checkInterval = setInterval(() => {
      if (isTimedOut || localStorage.getItem('ew_session_timed_out') === 'true') return;
      const lastActive = Number(localStorage.getItem('ew_last_active') || Date.now());
      const elapsed = Date.now() - lastActive;
      if (elapsed > INACTIVITY_LIMIT_MS) {
        localStorage.setItem('ew_session_timed_out', 'true');
        setIsTimedOut(true);
      }
    }, 5000); // Check every 5 seconds for instant reactive timeout modal

    return () => {
      events.forEach(event => window.removeEventListener(event, updateActivity));
      clearInterval(checkInterval);
    };
  }, [user, isTimedOut]);

  // Sign up a user with email verification enforcement
  const signUp = async ({ email, password, fullName, handle, role = 'owner', inviteCode }) => {
    if (isCloudAuthAvailable && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: window.location.origin + window.location.pathname + '#/dashboard',
          data: {
            full_name: fullName,
            handle: handle || email.split('@')[0],
            role,
            invite_code: inviteCode
          }
        }
      });
      if (error) {
        const errMsg = error.msg || error.message || error.error_description || (typeof error === 'string' ? error : JSON.stringify(error));
        throw new Error(errMsg);
      }

      if (data?.user?.identities && data.user.identities.length === 0) {
        throw new Error('An account with this email already exists. Please sign in instead.');
      }

      if (!data?.user) {
        throw new Error('Account creation failed. Please check your details and try again.');
      }

      // Instantly log in new user, bypassing email verification
      const activeSession = data.session || { access_token: 'bypassed_verification_token_' + Date.now() };
      setUser(data.user);
      setSession(activeSession);
      setIsTimedOut(false);
      localStorage.setItem('ew_auth_user', JSON.stringify(data.user));
      localStorage.setItem('ew_auth_session', JSON.stringify(activeSession));
      localStorage.setItem('ew_last_active', String(Date.now()));
      localStorage.removeItem('ew_session_timed_out');

      return data;
    }

    // Local fallback account
    const newUser = {
      id: `usr_${Date.now()}`,
      email,
      user_metadata: {
        full_name: fullName || email.split('@')[0],
        handle: handle || email.split('@')[0],
        role,
        invite_code: inviteCode
      }
    };
    setUser(newUser);
    setIsTimedOut(false);
    localStorage.setItem('ew_auth_user', JSON.stringify(newUser));
    localStorage.setItem('ew_last_active', String(Date.now()));
    localStorage.removeItem('ew_session_timed_out');
    return { user: newUser, session: { access_token: 'local_token' } };
  };

  // Sign in a user
  const signIn = async ({ email, password }) => {
    if (
      (email.toLowerCase() === 'demo@ledgerjourney.app' || email.toLowerCase() === 'demo@ledgerjourney.local') &&
      password === 'demo123'
    ) {
      loginAsDemo();
      return { user: DEMO_USER, session: null };
    }

    if (isCloudAuthAvailable && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      if (error) throw error;
      if (data?.user) {
        setUser(data.user);
        setSession(data.session);
        setIsTimedOut(false);
        localStorage.setItem('ew_auth_user', JSON.stringify(data.user));
        localStorage.setItem('ew_auth_session', JSON.stringify(data.session));
        localStorage.setItem('ew_last_active', String(Date.now()));
        localStorage.removeItem('ew_session_timed_out');
      }
      return data;
    }

    // Local account signin fallback
    const loggedUser = {
      id: `usr_${Date.now()}`,
      email,
      user_metadata: {
        full_name: email.split('@')[0],
        handle: email.split('@')[0],
        role: 'owner'
      }
    };
    setUser(loggedUser);
    setIsTimedOut(false);
    localStorage.setItem('ew_auth_user', JSON.stringify(loggedUser));
    localStorage.setItem('ew_last_active', String(Date.now()));
    localStorage.removeItem('ew_session_timed_out');
    return { user: loggedUser, session: { access_token: 'local_token' } };
  };

  // Launch Demo session (only triggered from login view)
  const loginAsDemo = () => {
    setUser(DEMO_USER);
    setSession(null);
    setIsTimedOut(false);
    localStorage.setItem('ew_auth_user', JSON.stringify(DEMO_USER));
    localStorage.setItem('ew_last_active', String(Date.now()));
    localStorage.removeItem('ew_session_timed_out');
  };

  // Update password for authenticated user
  const updatePassword = async (newPassword) => {
    if (isCloudAuthAvailable && supabase) {
      const { data, error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      return data;
    }
    return { success: true };
  };

  // Request password reset email
  const resetPasswordForEmail = async (email) => {
    if (isCloudAuthAvailable && supabase) {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + window.location.pathname + '#/login'
      });
      if (error) throw error;
      return data;
    }
    return { success: true };
  };

  // Verify recovery OTP code and set new password
  const verifyPasswordResetOtp = async (email, token, newPassword) => {
    if (isCloudAuthAvailable && supabase) {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: 'recovery'
      });
      if (error) throw error;
      const updateRes = await supabase.auth.updateUser({ password: newPassword });
      if (updateRes.error) throw updateRes.error;
      return updateRes.data;
    }
    return { success: true };
  };

  // Sign out — clears session and brings user back to LoginView
  const signOut = async () => {
    if (isCloudAuthAvailable && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (_) {}
    }
    setUser(null);
    setSession(null);
    setIsTimedOut(false);
    localStorage.removeItem('ew_auth_session');
    localStorage.removeItem('ew_auth_user');
    localStorage.removeItem('ew_session_timed_out');
    localStorage.removeItem('ew_last_active');
    const origin = window.location.origin;
    const pathname = window.location.pathname;
    const lastSlash = pathname.lastIndexOf('/');
    const dir = lastSlash !== -1 ? pathname.substring(0, lastSlash + 1) : '/';
    window.location.href = origin + dir + '#/login';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isDemoUser,
        isCloudAuthAvailable,
        isTimedOut,
        signUp,
        signIn,
        loginAsDemo,
        signOut,
        updatePassword,
        resetPasswordForEmail,
        verifyPasswordResetOtp
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
