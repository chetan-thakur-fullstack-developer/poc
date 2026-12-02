/**
 * @file snapshotService.js
 * @description Historical net worth and portfolio snapshot tracking with dynamic baseline for accurate MoM percentage changes.
 */

const SNAPSHOT_STORAGE_KEY = 'ew_net_worth_snapshots';

/**
 * Retrieves all saved financial snapshots for the user from localStorage.
 * @returns {Array<Object>} Array of snapshot objects [{ yearMonth, netWorth, totalAssets, totalLiabilities, timestamp }].
 */
export const getLocalSnapshots = () => {
  try {
    const raw = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

/**
 * Saves or updates a snapshot in localStorage.
 * @param {Object} snapshot - Snapshot object { yearMonth, netWorth, totalAssets, totalLiabilities, liquidCash, investments }
 */
export const saveLocalSnapshot = (snapshot) => {
  try {
    const snapshots = getLocalSnapshots();
    const existingIndex = snapshots.findIndex(s => s.yearMonth === snapshot.yearMonth);
    const entry = {
      ...snapshot,
      timestamp: Date.now()
    };

    if (existingIndex >= 0) {
      snapshots[existingIndex] = { ...snapshots[existingIndex], ...entry };
    } else {
      snapshots.push(entry);
    }

    // Sort chronologically
    snapshots.sort((a, b) => a.yearMonth.localeCompare(b.yearMonth));
    localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshots));
  } catch (err) {
    console.error('Failed to save local snapshot', err);
  }
};

/**
 * Gets the current year-month key in 'YYYY-MM' format.
 * @returns {string} Year-month string.
 */
export const getCurrentYearMonth = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

/**
 * Gets the previous month's year-month key in 'YYYY-MM' format.
 * @returns {string} Previous year-month string.
 */
export const getPreviousYearMonth = () => {
  const now = new Date();
  now.setMonth(now.getMonth() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

/**
 * Computes Month-over-Month (MoM) percentage change and absolute difference using previous month snapshot or dynamic baseline.
 * @param {Array<Object>} snapshots - Array of snapshots.
 * @param {number} currentNetWorth - Live current net worth value.
 * @returns {{ percent: number, amount: number, isPositive: boolean }} Growth metrics.
 */
export const computeMoMGrowth = (snapshots, currentNetWorth) => {
  const prevMonthKey = getPreviousYearMonth();
  let prevSnapshot = snapshots.find(s => s.yearMonth === prevMonthKey);

  if (!prevSnapshot && snapshots.length > 1) {
    const sorted = [...snapshots].sort((a, b) => a.yearMonth.localeCompare(b.yearMonth));
    prevSnapshot = sorted[sorted.length - 2];
  }

  if (!prevSnapshot) {
    let baselineNetWorth = Number(localStorage.getItem('ew_baseline_net_worth'));
    if (!baselineNetWorth || isNaN(baselineNetWorth)) {
      if (snapshots && snapshots.length > 0) {
        const sorted = [...snapshots].sort((a, b) => a.yearMonth.localeCompare(b.yearMonth));
        baselineNetWorth = sorted[0].netWorth;
      } else {
        baselineNetWorth = currentNetWorth;
      }
      localStorage.setItem('ew_baseline_net_worth', String(baselineNetWorth));
    }
    const diff = currentNetWorth - baselineNetWorth;
    const pct = baselineNetWorth !== 0 ? (diff / Math.abs(baselineNetWorth)) * 100 : 0;
    return {
      percent: Number(Math.abs(pct).toFixed(1)),
      amount: Math.abs(diff),
      isPositive: diff >= 0
    };
  }

  const diff = currentNetWorth - prevSnapshot.netWorth;
  const pct = prevSnapshot.netWorth !== 0 ? (diff / Math.abs(prevSnapshot.netWorth)) * 100 : 0;
  return {
    percent: Number(Math.abs(pct).toFixed(1)),
    amount: Math.abs(diff),
    isPositive: diff >= 0
  };
};

/**
 * Automatically records the current month's financial snapshot locally and in Supabase.
 * @param {Object} metrics - { netWorth, totalAssets, totalLiabilities, liquidCash, investments }
 * @param {Object} [supabaseClient] - Optional Supabase client.
 * @param {string} [userId] - Optional user ID.
 */
export const recordMonthlySnapshot = async (metrics, supabaseClient, userId) => {
  const yearMonth = getCurrentYearMonth();
  const snapshot = {
    yearMonth,
    ...metrics
  };

  // 1. Save locally
  saveLocalSnapshot(snapshot);

  // 2. Sync to Supabase if available
  if (supabaseClient && userId) {
    try {
      await supabaseClient.from('net_worth_snapshots').upsert({
        user_id: userId,
        year_month: yearMonth,
        net_worth: metrics.netWorth,
        total_assets: metrics.totalAssets,
        total_liabilities: metrics.totalLiabilities,
        liquid_cash: metrics.liquidCash,
        investments: metrics.investments
      }, { onConflict: 'user_id,year_month' });
    } catch (err) {
      console.warn('Supabase snapshot upsert warning:', err);
    }
  }
};
