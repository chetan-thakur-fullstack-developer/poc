/**
 * @file OfflineBanner.jsx
 * @description Persistent offline status banner and queue sync notification.
 */

import React, { useState, useEffect } from 'react';
import { WifiOff, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';
import { getOfflineQueue, syncOfflineQueue } from '../services/offlineQueue.js';
import { useApp } from '../context/AppContext.jsx';
import { supabase } from '../services/supabase.js';

/**
 * Renders a persistent banner when offline or when unsaved offline mutations are pending.
 * @returns {JSX.Element|null} The rendered offline banner or null.
 */
export const OfflineBanner = () => {
  const { showToast } = useApp();
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const [pendingCount, setPendingCount] = useState(() => getOfflineQueue().length);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      const queue = getOfflineQueue();
      setPendingCount(queue.length);
      if (queue.length > 0 && supabase) {
        setIsSyncing(true);
        try {
          const { successCount, errorCount } = await syncOfflineQueue(supabase);
          if (successCount > 0) {
            showToast(`Synced ${successCount} offline change(s) to cloud! ✨`, 'success');
          }
          setPendingCount(getOfflineQueue().length);
        } catch (err) {
          console.error('Offline queue sync error', err);
        } finally {
          setIsSyncing(false);
        }
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Periodic queue check
    const interval = setInterval(() => {
      setPendingCount(getOfflineQueue().length);
      setIsOnline(navigator.onLine);
    }, 5000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [showToast]);

  const handleManualSync = async () => {
    if (!navigator.onLine) {
      showToast('Still offline. Check network connection.', 'error');
      return;
    }
    if (!supabase) {
      showToast('Supabase cloud not configured.', 'info');
      return;
    }

    setIsSyncing(true);
    try {
      const { successCount, errorCount } = await syncOfflineQueue(supabase);
      setPendingCount(getOfflineQueue().length);
      if (successCount > 0) {
        showToast(`Successfully synced ${successCount} queued change(s)! ✨`, 'success');
      } else {
        showToast('No pending changes to sync.', 'info');
      }
    } catch (err) {
      showToast('Sync failed. Please retry.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  if (isOnline && pendingCount === 0) {
    return null;
  }

  return (
    <div className={`w-full px-4 py-2.5 text-xs font-bold transition-all flex items-center justify-between gap-3 shadow-md z-50 ${
      !isOnline
        ? 'bg-amber-500 text-slate-950 border-b border-amber-600'
        : 'bg-emerald-600 text-white border-b border-emerald-700'
    }`}>
      <div className="flex items-center gap-2.5 min-w-0">
        {!isOnline ? (
          <WifiOff className="w-4 h-4 shrink-0 animate-pulse" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0" />
        )}
        <div className="truncate">
          {!isOnline ? (
            <span>You are currently offline. Changes are saved locally and queued ({pendingCount} pending).</span>
          ) : (
            <span>Reconnected! You have {pendingCount} unsaved offline change(s) ready to sync.</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {pendingCount > 0 && isOnline && (
          <button
            onClick={handleManualSync}
            disabled={isSyncing}
            className="px-3 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white font-black text-[11px] transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
