import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext.jsx';
import { AnimatedNumber } from '../AnimatedNumber.jsx';
import { Plus, Link2, Layers, Pencil, Trash2, MoreVertical, X, DollarSign, ChevronDown, ChevronUp, Zap, Building2, Wallet, Download, Trophy, Clock, TrendingUp } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../services/supabase.js';
import { getLocalSnapshots } from '../../services/snapshotService.js';

/**
 * AccountsTab component displaying linked and manual accounts categorized by master sections or institutions.
 * Designed with a clean, refined, human-crafted fintech aesthetic (unslotted).
 */
export const AccountsTab = () => {
  const {
    accountsData,
    setAccountsData,
    updateAccount,
    transactions,
    formatMoney,
    openModal,
    deleteAccount,
    showToast,
    netWorthGrowth,
    showConfirmModal,
    user,
    isDemoUser
  } = useApp();

  const [filter, setFilter] = useState('all');
  const [viewMode, setViewMode] = useState('categories'); // 'categories' | 'institution'
  const [openRowMenuId, setOpenRowMenuId] = useState(null);
  const [menuPos, setMenuPos] = useState(null);
  const [staleBannerDismissed, setStaleBannerDismissed] = useState(false);

  // Accordions State
  const [bankOpen, setBankOpen] = useState(true);
  const [investOpen, setInvestOpen] = useState(true);
  const [liabOpen, setLiabOpen] = useState(true);
  const [instAccordions, setInstAccordions] = useState({});

  // Edit Account Modal State
  const [editingAccount, setEditingAccount] = useState(null);
  const [editAccName, setEditAccName] = useState('');
  const [editAccInstitution, setEditAccInstitution] = useState('Chase');
  const [editAccCustomInst, setEditAccCustomInst] = useState('');
  const [editAccType, setEditAccType] = useState('checking');
  const [editAccCustomType, setEditAccCustomType] = useState('');
  const [editAccBalance, setEditAccBalance] = useState('');
  const [editAccMask, setEditAccMask] = useState('');
  const [editAccColor, setEditAccColor] = useState('#8B5CF6');

  /**
   * Persist accountsData to localStorage and sync with Supabase on change.
   */
  React.useEffect(() => {
    try {
      const key = isDemoUser ? 'ew_demo_accounts' : `ew_user_${user?.id || 'real'}_accounts`;
      localStorage.setItem(key, JSON.stringify(accountsData));
      localStorage.setItem('ew_user_real_accounts', JSON.stringify(accountsData));
      localStorage.setItem('ew_demo_accounts', JSON.stringify(accountsData));

      if (user?.id && !isDemoUser && isSupabaseConfigured() && supabase && accountsData?.linked) {
        accountsData.linked.forEach(acc => {
          supabase.from('accounts').upsert({
            id: acc.id,
            user_id: user.id,
            name: acc.name,
            institution: acc.institution || 'Personal',
            type: acc.type || 'checking',
            mask: acc.mask || '',
            balance: Number(acc.balance) || 0,
            color: acc.color || '#8B5CF6',
            source: acc.source || 'manual',
            last_synced: new Date().toISOString()
          }, { onConflict: 'id' }).catch(() => {});
        });
      }
    } catch (_) {}
  }, [accountsData, isDemoUser, user?.id]);

  /**
   * Handle click outside and scroll to close floating dropdown menus.
   */
  React.useEffect(() => {
    const handleClickOutside = (e) => {
      const target = e.target instanceof Element ? e.target : e.target?.parentElement;
      if (openRowMenuId && target && !target.closest('.row-menu-container')) {
        setOpenRowMenuId(null);
        setMenuPos(null);
      }
    };
    const handleScroll = () => {
      if (openRowMenuId) {
        setOpenRowMenuId(null);
        setMenuPos(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [openRowMenuId]);

  const linked = accountsData?.linked || [];

  const filteredAccounts = linked.filter(acc => {
    const isLiability = acc.type === 'credit' || Number(acc.balance) < 0 || (acc.type || '').toLowerCase().includes('loan') || (acc.type || '').toLowerCase().includes('mortgage') || (acc.type || '').toLowerCase().includes('auto');
    const isLinked = acc.source === 'plaid' || acc.source === 'linked';
    const isManual = !isLinked;

    if (filter === 'assets') return !isLiability;
    if (filter === 'liabilities') return isLiability;
    if (filter === 'linked') return isLinked;
    if (filter === 'manual') return isManual;
    if (filter === 'unmapped') return !acc.mapping || Object.keys(acc.mapping).length === 0;
    return true;
  });

  const activeLinked = linked.filter(a => !a.isExcluded);
  const totalAssets = activeLinked
    .filter(a => !(a.type === 'credit' || Number(a.balance) < 0 || (a.type || '').toLowerCase().includes('loan') || (a.type || '').toLowerCase().includes('mortgage')))
    .reduce((s, a) => s + (Number(a.balance) || 0), 0);

  const totalLiab = activeLinked
    .filter(a => a.type === 'credit' || Number(a.balance) < 0 || (a.type || '').toLowerCase().includes('loan') || (a.type || '').toLowerCase().includes('mortgage') || (a.type || '').toLowerCase().includes('auto'))
    .reduce((s, a) => s + Math.abs(Number(a.balance) || 0), 0);

  const netWorth = totalAssets - totalLiab;

  // Stale accounts (> 30 days)
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const staleAccounts = linked.filter(acc => {
    const isManual = acc.source !== 'plaid' && acc.source !== 'linked';
    const lastTime = acc.lastSynced || acc.last_synced ? new Date(acc.lastSynced || acc.last_synced).getTime() : 0;
    return isManual && (lastTime === 0 || lastTime < thirtyDaysAgo);
  });

  // Net Worth Milestones
  const milestones = [10000, 25000, 50000, 100000, 250000, 500000, 1000000, 2500000, 5000000, 10000000];
  const nextMilestone = milestones.find(m => m > netWorth) || (Math.floor(netWorth / 1000000) + 1) * 1000000;
  const prevMilestone = milestones[milestones.indexOf(nextMilestone) - 1] || 0;
  const milestoneProgress = Math.min(100, Math.max(0, ((netWorth - prevMilestone) / (nextMilestone - prevMilestone)) * 100));

  // Sparkline points
  const snapshots = getLocalSnapshots();
  const chartPoints = snapshots.length > 0
    ? snapshots.map(s => Number(s.netWorth) || 0)
    : [Math.max(0, netWorth * 0.92), Math.max(0, netWorth * 0.95), Math.max(0, netWorth * 0.98), netWorth];

  const minVal = Math.min(...chartPoints, netWorth * 0.9);
  const maxVal = Math.max(...chartPoints, netWorth * 1.1, minVal + 1);
  const range = maxVal - minVal || 1;
  const sparkWidth = 240;
  const sparkHeight = 45;

  const points = chartPoints.map((val, i) => {
    const x = (i / (chartPoints.length - 1 || 1)) * sparkWidth;
    const y = sparkHeight - ((val - minVal) / range) * (sparkHeight - 8) - 4;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const areaPath = `M0,${sparkHeight} L${points} L${sparkWidth},${sparkHeight} Z`;

  // Liquidity breakdown
  const liquidCashAssets = activeLinked
    .filter(a => {
      const t = (a.type || '').toLowerCase();
      const n = (a.name || '').toLowerCase();
      return (t.includes('checking') || t.includes('savings') || t.includes('cash') || n.includes('checking') || n.includes('savings')) && Number(a.balance) >= 0;
    })
    .reduce((s, a) => s + (Number(a.balance) || 0), 0);

  const retirementInvestAssets = activeLinked
    .filter(a => {
      const t = (a.type || '').toLowerCase();
      const n = (a.name || '').toLowerCase();
      return (t.includes('invest') || t.includes('401k') || t.includes('ira') || t.includes('retirement') || n.includes('401k') || n.includes('ira') || n.includes('invest') || n.includes('brokerage')) && Number(a.balance) >= 0;
    })
    .reduce((s, a) => s + (Number(a.balance) || 0), 0);

  const otherAssets = Math.max(0, totalAssets - liquidCashAssets - retirementInvestAssets);
  const effectiveAPY = totalAssets > 0 ? 7.0 : 0.0;
  const debtToAssetRatio = totalAssets > 0 ? ((Math.abs(totalLiab) / totalAssets) * 100).toFixed(1) : '0';
  const healthStatus = linked.length === 0 ? 'Clean slate' : Number(debtToAssetRatio) < 30 ? 'Strong financial health' : 'Moderate leverage';

  /**
   * Categorize account into master section.
   */
  const categorizeAccount = (acc) => {
    const t = (acc.type || '').toLowerCase();
    const n = (acc.name || '').toLowerCase();
    if (t.includes('credit') || t.includes('loan') || t.includes('mortgage') || t.includes('auto') || t.includes('debt') || Number(acc.balance) < 0) {
      return 'liabilities';
    }
    if (t.includes('invest') || t.includes('401k') || t.includes('ira') || t.includes('brokerage') || t.includes('retirement') || n.includes('401k') || n.includes('ira') || n.includes('invest') || n.includes('portfolio')) {
      return 'investments';
    }
    return 'bank';
  };

  const bankAccounts = filteredAccounts.filter(acc => categorizeAccount(acc) === 'bank');
  const investmentAccounts = filteredAccounts.filter(acc => categorizeAccount(acc) === 'investments');
  const liabilityAccounts = filteredAccounts.filter(acc => categorizeAccount(acc) === 'liabilities');

  const institutionGroups = {};
  filteredAccounts.forEach(acc => {
    const inst = acc.institution || 'Personal';
    if (!institutionGroups[inst]) institutionGroups[inst] = [];
    institutionGroups[inst].push(acc);
  });

  const trimmedEditName = editAccName.trim().toLowerCase();
  const isEditDuplicate = linked.some(acc => acc.id !== editingAccount?.id && (acc.name || '').trim().toLowerCase() === trimmedEditName);

  const isEditFormValid = editAccName.trim() !== '' &&
                          editAccBalance !== '' &&
                          !isNaN(parseFloat(editAccBalance)) &&
                          (editAccInstitution !== 'Other' || editAccCustomInst.trim() !== '') &&
                          (editAccType !== 'Other' || editAccCustomType.trim() !== '') &&
                          !isEditDuplicate;

  /**
   * Save edited account.
   */
  const handleSaveAccountEdit = (e) => {
    e.preventDefault();
    if (!editingAccount || !isEditFormValid) return;

    if (isEditDuplicate) {
      showToast(`An account named "${editAccName}" already exists.`, 'error');
      return;
    }

    const finalInst = editAccInstitution === 'Other' ? (editAccCustomInst.trim() || 'Other') : editAccInstitution;
    const finalType = editAccType === 'Other' ? (editAccCustomType.trim() || 'Other') : editAccType;

    const updatedAccountObj = {
      ...editingAccount,
      name: editAccName.trim(),
      institution: finalInst,
      type: finalType,
      balance: parseFloat(editAccBalance) || 0,
      mask: editAccMask || editingAccount.mask,
      color: editAccColor || editingAccount.color,
      lastSynced: new Date().toISOString()
    };

    if (updateAccount) {
      updateAccount(updatedAccountObj);
    } else {
      const updatedLinked = linked.map(a => a.id === editingAccount.id ? updatedAccountObj : a);
      setAccountsData(prev => ({ ...prev, linked: updatedLinked }));
      showToast(`Account updated successfully`, 'success');
    }
    setEditingAccount(null);
  };

  /**
   * Export balance sheet as clean CSV.
   */
  const exportBalanceSheetCSV = () => {
    try {
      const headers = ['Account Name', 'Institution', 'Type', 'Source', 'Balance', 'Last Synced'];
      const rows = linked.map(a => [
        `"${(a.name || '').replace(/"/g, '""')}"`,
        `"${(a.institution || 'Personal').replace(/"/g, '""')}"`,
        `"${(a.type || 'checking').replace(/"/g, '""')}"`,
        `"${(a.source || 'manual').replace(/"/g, '""')}"`,
        Number(a.balance) || 0,
        `"${a.lastSynced || a.last_synced || new Date().toISOString()}"`
      ]);

      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `balance-sheet-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Balance sheet exported successfully', 'success');
    } catch (_) {
      showToast('Failed to export CSV', 'error');
    }
  };

  /**
   * Count active recurring subscriptions.
   */
  const getActiveSubscriptionsCount = (acc) => {
    if (!transactions || !Array.isArray(transactions)) return 0;
    return transactions.filter(t =>
      t.isRecurring && (t.cardId === acc.id || (t.source || '').toLowerCase().includes((acc.name || '').toLowerCase()))
    ).length;
  };

  /**
   * Format relative timestamp.
   */
  const getRelativeSyncTime = (isoString) => {
    if (!isoString) return 'Updated today';
    const diffMin = Math.floor((Date.now() - new Date(isoString).getTime()) / 60000);
    if (diffMin < 1) return 'Updated just now';
    if (diffMin < 60) return `Updated ${diffMin}m ago`;
    const diffHours = Math.floor(diffMin / 60);
    if (diffHours < 24) return `Updated ${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `Updated ${diffDays}d ago`;
  };

  /**
   * Render account row item.
   */
  const renderAccountRow = (acc, idx) => {
    const isLiability = acc.type === 'credit' || Number(acc.balance) < 0 || (acc.type || '').toLowerCase().includes('loan') || (acc.type || '').toLowerCase().includes('mortgage') || (acc.type || '').toLowerCase().includes('auto');
    const isLinked = acc.source === 'plaid' || acc.source === 'linked';
    const subsCount = getActiveSubscriptionsCount(acc);

    return (
      <div
        key={acc.id || idx}
        className={`p-3.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between text-xs hover:border-[var(--border-strong)] transition-all ${acc.isExcluded ? 'opacity-40 bg-[var(--surface-2)]' : ''}`}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-lg font-medium text-xs flex items-center justify-center shrink-0 text-white shadow-xs"
            style={{ backgroundColor: acc.color || '#6366F1' }}
          >
            {acc.name?.[0] || 'A'}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className={`font-medium text-[var(--text-1)] text-xs ${acc.isExcluded ? 'line-through' : ''}`}>{acc.name}</p>
              <span className="text-[10px] text-[var(--text-3)] font-normal">
                {isLinked ? 'Linked' : 'Manual'}
              </span>
              {subsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-purple-500/10 text-purple-400">
                  {subsCount} sub{subsCount > 1 ? 's' : ''}
                </span>
              )}
              {acc.isExcluded && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-medium bg-amber-500/15 text-amber-400">
                  Excluded
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--text-3)]">
              <span>{acc.institution || 'Personal'} • {acc.type || 'Checking'} {acc.mask ? `(•${acc.mask})` : ''}</span>
              <span>·</span>
              <span>{getRelativeSyncTime(acc.lastSynced || acc.last_synced)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className={`font-mono font-medium text-xs ${isLiability ? 'text-rose-400' : 'text-[var(--text-1)]'}`}>
            {formatMoney(acc.balance, 2)}
          </div>

          <div className="relative row-menu-container">
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (openRowMenuId === acc.id) {
                  setOpenRowMenuId(null);
                  setMenuPos(null);
                } else {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setOpenRowMenuId(acc.id);
                  const menuWidth = 190;
                  let left = rect.right - menuWidth;
                  if (left < 12) left = 12;
                  if (left + menuWidth > window.innerWidth - 12) left = window.innerWidth - menuWidth - 12;
                  setMenuPos({ top: rect.bottom + 4, left });
                }
              }}
              className="p-1 rounded hover:bg-[var(--surface-2)] text-[var(--text-3)] hover:text-[var(--text-1)] cursor-pointer"
              title="Options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {openRowMenuId === acc.id && menuPos && createPortal(
              <div
                style={{ position: 'fixed', top: menuPos.top, left: menuPos.left, zIndex: 999999 }}
                className="w-48 rounded-lg bg-[var(--surface)] border border-[var(--border)] shadow-xl p-1 space-y-0.5 text-left"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => {
                    setOpenRowMenuId(null);
                    setMenuPos(null);
                    setEditingAccount(acc);
                    setEditAccName(acc.name || '');
                    setEditAccInstitution(acc.institution || 'Chase');
                    setEditAccType(acc.type || 'checking');
                    setEditAccBalance(String(acc.balance ?? ''));
                    setEditAccMask(acc.mask || '');
                    setEditAccColor(acc.color || '#6366F1');
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded text-xs text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--surface-2)] flex items-center gap-2 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5 text-blue-400" />
                  <span>Edit account</span>
                </button>
                <button
                  onClick={() => {
                    setOpenRowMenuId(null);
                    setMenuPos(null);
                    const updatedLinked = linked.map(a => a.id === acc.id ? { ...a, isExcluded: !a.isExcluded } : a);
                    setAccountsData(prev => ({ ...prev, linked: updatedLinked }));
                    showToast(acc.isExcluded ? `Account included in net worth` : `Account excluded from net worth`, 'info');
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded text-xs text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--surface-2)] flex items-center gap-2 cursor-pointer"
                >
                  <span>{acc.isExcluded ? 'Include in Net Worth' : 'Exclude from Net Worth'}</span>
                </button>
                <div className="border-t border-[var(--border)] my-0.5" />
                <button
                  onClick={() => {
                    setOpenRowMenuId(null);
                    setMenuPos(null);
                    showConfirmModal({
                      title: `Delete "${acc.name}"?`,
                      message: 'This action cannot be undone.',
                      confirmText: 'Delete',
                      isDanger: true,
                      onConfirm: () => {
                        deleteAccount(acc.id);
                        showToast('Account deleted', 'success');
                      }
                    });
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  <span>Delete account</span>
                </button>
              </div>,
              document.body
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5 select-none">
      {/* Stale Account Alert */}
      {staleAccounts.length > 0 && !staleBannerDismissed && (
        <div className="px-4 py-3 rounded-lg bg-[var(--surface)] border border-amber-500/30 flex items-center justify-between text-xs text-amber-300">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>{staleAccounts.length} manual account(s)</strong> have not been updated in over 30 days. Please verify balances.
            </span>
          </div>
          <button
            onClick={() => setStaleBannerDismissed(true)}
            className="text-amber-400 hover:text-amber-200 cursor-pointer text-xs font-medium"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Hero Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5 bg-[var(--surface)] border border-[var(--border)] space-y-1">
          <span className="text-xs text-[var(--text-3)] font-medium">Net Worth</span>
          <div className="text-2xl font-semibold tracking-tight text-[var(--text-1)] font-mono">
            <AnimatedNumber value={netWorth} />
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            <span className={`font-medium ${netWorthGrowth.isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
              {netWorthGrowth.isPositive ? '+' : '-'}{formatMoney(netWorthGrowth.amount)} ({netWorthGrowth.isPositive ? '+' : ''}{netWorthGrowth.percent}%)
            </span>
            <span className="text-[var(--text-3)]">this month</span>
          </div>
        </div>

        <div className="card p-5 bg-[var(--surface)] border border-[var(--border)] space-y-2">
          <div className="flex justify-between text-xs font-medium">
            <span className="text-[var(--text-3)]">Asset vs Liability</span>
            <span className="text-emerald-400 font-mono">{formatMoney(totalAssets)}</span>
          </div>
          <div className="flex justify-between text-xs font-medium text-rose-400">
            <span>Total Debt</span>
            <span className="font-mono">{formatMoney(totalLiab)}</span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden flex bg-[var(--surface-2)] w-full">
            <div className="h-full bg-emerald-500" style={{ width: `${Math.max(4, Math.min(96, (totalAssets / (totalAssets + totalLiab || 1)) * 100))}%` }} />
            <div className="h-full bg-rose-500" style={{ width: `${Math.max(4, Math.min(96, (totalLiab / (totalAssets + totalLiab || 1)) * 100))}%` }} />
          </div>
        </div>

        <div className="card p-5 bg-[var(--surface)] border border-[var(--border)] space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-3)]">Debt-to-Asset</span>
            <span className="font-mono font-medium text-[var(--text-1)]">{debtToAssetRatio}%</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-[var(--text-3)]">Accounts Tracked</span>
            <span className="font-mono font-medium text-[var(--text-1)]">{linked.length}</span>
          </div>
          <div className="flex justify-between text-xs pt-0.5">
            <span className="text-[var(--text-3)]">Health Status</span>
            <span className="font-medium text-emerald-400">{healthStatus}</span>
          </div>
        </div>
      </div>

      {/* Compact Trend & Milestone Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sparkline Trend Card */}
        <div className="card p-4 bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between gap-4">
          <div className="space-y-0.5">
            <span className="text-[11px] text-[var(--text-3)] font-medium">30-Day Trend</span>
            <div className="text-sm font-semibold text-[var(--text-1)] font-mono">{formatMoney(netWorth)}</div>
            <span className="text-[10px] text-emerald-400">Baseline: {formatMoney(chartPoints[0] || 0)}</span>
          </div>
          <div className="w-48 h-12">
            <svg viewBox={`0 0 ${sparkWidth} ${sparkHeight}`} className="w-full h-full overflow-visible" preserveAspectRatio="none">
              <path d={areaPath} fill="#10B981" fillOpacity="0.1" />
              <polyline fill="none" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={points} />
            </svg>
          </div>
        </div>

        {/* Milestone Tracker Card */}
        <div className="card p-4 bg-[var(--surface)] border border-[var(--border)] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-3)] font-medium">Next Milestone ({formatMoney(nextMilestone, 0)})</span>
            <span className="font-mono font-semibold text-amber-400">{milestoneProgress.toFixed(1)}%</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden bg-[var(--surface-2)] w-full">
            <div className="h-full bg-amber-500 rounded-full" style={{ width: `${milestoneProgress}%` }} />
          </div>
          <p className="text-[10px] text-[var(--text-3)]">
            {milestoneProgress >= 100 ? 'Milestone reached!' : `${formatMoney(nextMilestone - netWorth, 0)} away from tier target.`}
          </p>
        </div>
      </div>

      {/* Filter and Actions Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 card p-3 bg-[var(--surface)] border border-[var(--border)]">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All' },
            { id: 'assets', label: 'Assets' },
            { id: 'liabilities', label: 'Liabilities' },
            { id: 'linked', label: 'Linked' },
            { id: 'manual', label: 'Manual' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[var(--surface-2)] text-[var(--text-1)] border border-[var(--border)]'
                  : 'text-[var(--text-3)] hover:text-[var(--text-1)]'
              }`}
            >
              {tab.label}
            </button>
          ))}

          <div className="h-3.5 w-[1px] bg-[var(--border)] mx-1" />

          <button
            onClick={() => setViewMode(viewMode === 'categories' ? 'institution' : 'categories')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
              viewMode === 'institution'
                ? 'bg-[var(--surface-2)] text-[var(--text-1)] border border-[var(--border)]'
                : 'text-[var(--text-3)] hover:text-[var(--text-1)]'
            }`}
          >
            {viewMode === 'institution' ? 'Group by Institution' : 'Group by Institution'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportBalanceSheetCSV}
            className="btn-secondary px-3 py-1.5 text-xs font-medium cursor-pointer flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => openModal('addAccount')}
            className="btn-primary px-3 py-1.5 text-xs font-medium cursor-pointer flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add account</span>
          </button>
          <button
            onClick={() => openModal('plaidLink')}
            className="btn-secondary px-3 py-1.5 text-xs font-medium cursor-pointer flex items-center gap-1"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Plaid</span>
          </button>
        </div>
      </div>

      {/* Account Sections */}
      {viewMode === 'categories' ? (
        <div className="space-y-4">
          {/* Bank & Cash */}
          {(filter === 'all' || filter === 'assets' || filter === 'linked' || filter === 'manual') && (
            <div className="card p-4 space-y-3 bg-[var(--surface)] border border-[var(--border)]">
              <div
                onClick={() => setBankOpen(!bankOpen)}
                className="flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  <h3 className="font-medium text-xs text-[var(--text-1)]">
                    Banks &amp; Cash ({bankAccounts.length})
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-[var(--text-1)]">
                    {formatMoney(bankAccounts.reduce((s, a) => s + (Number(a.balance) || 0), 0))}
                  </span>
                  <span className="text-[var(--text-3)]">
                    {bankOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </div>
              </div>
              {bankOpen && (
                <div className="space-y-2 pt-1">
                  {bankAccounts.length === 0 ? (
                    <p className="text-xs text-[var(--text-3)] py-3 text-center">No accounts found.</p>
                  ) : (
                    bankAccounts.map((acc, idx) => renderAccountRow(acc, idx))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Investments */}
          {(filter === 'all' || filter === 'assets' || filter === 'linked' || filter === 'manual') && (
            <div className="card p-4 space-y-3 bg-[var(--surface)] border border-[var(--border)]">
              <div
                onClick={() => setInvestOpen(!investOpen)}
                className="flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-purple-500" />
                  <h3 className="font-medium text-xs text-[var(--text-1)]">
                    Investments &amp; Retirement ({investmentAccounts.length})
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-[var(--text-1)]">
                    {formatMoney(investmentAccounts.reduce((s, a) => s + (Number(a.balance) || 0), 0))}
                  </span>
                  <span className="text-[var(--text-3)]">
                    {investOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </div>
              </div>
              {investOpen && (
                <div className="space-y-2 pt-1">
                  {investmentAccounts.length === 0 ? (
                    <p className="text-xs text-[var(--text-3)] py-3 text-center">No accounts found.</p>
                  ) : (
                    investmentAccounts.map((acc, idx) => renderAccountRow(acc, idx))
                  )}
                </div>
              )}
            </div>
          )}

          {/* Liabilities */}
          {(filter === 'all' || filter === 'liabilities' || filter === 'linked' || filter === 'manual') && (
            <div className="card p-4 space-y-3 bg-[var(--surface)] border border-[var(--border)]">
              <div
                onClick={() => setLiabOpen(!liabOpen)}
                className="flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <h3 className="font-medium text-xs text-[var(--text-1)]">
                    Liabilities &amp; Loans ({liabilityAccounts.length})
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-rose-400">
                    {formatMoney(liabilityAccounts.reduce((s, a) => s + Math.abs(Number(a.balance) || 0), 0))}
                  </span>
                  <span className="text-[var(--text-3)]">
                    {liabOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </div>
              </div>
              {liabOpen && (
                <div className="space-y-2 pt-1">
                  {liabilityAccounts.length === 0 ? (
                    <p className="text-xs text-[var(--text-3)] py-3 text-center">No accounts found.</p>
                  ) : (
                    liabilityAccounts.map((acc, idx) => renderAccountRow(acc, idx))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Institution Group View */
        <div className="space-y-4">
          {Object.entries(institutionGroups).map(([instName, accs]) => {
            const isOpen = instAccordions[instName] !== false;
            const instTotal = accs.reduce((s, a) => s + (Number(a.balance) || 0), 0);
            return (
              <div key={instName} className="card p-4 space-y-3 bg-[var(--surface)] border border-[var(--border)]">
                <div
                  onClick={() => setInstAccordions(prev => ({ ...prev, [instName]: !isOpen }))}
                  className="flex items-center justify-between cursor-pointer select-none"
                >
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-purple-400" />
                    <h3 className="font-medium text-xs text-[var(--text-1)]">
                      {instName} ({accs.length})
                    </h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono text-[var(--text-1)]">
                      {formatMoney(instTotal)}
                    </span>
                    <span className="text-[var(--text-3)]">
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </div>
                </div>
                {isOpen && (
                  <div className="space-y-2 pt-1">
                    {accs.map((acc, idx) => renderAccountRow(acc, idx))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Modal */}
      {editingAccount && (
        <div className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card p-5 bg-[var(--surface)] border border-[var(--border)] max-w-sm w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
              <h3 className="font-medium text-xs text-[var(--text-1)]">Edit account</h3>
              <button onClick={() => setEditingAccount(null)} className="text-[var(--text-3)] hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAccountEdit} className="space-y-3">
              <div>
                <label className="text-[11px] font-medium text-[var(--text-3)] block mb-1">Account name *</label>
                <input
                  type="text"
                  required
                  value={editAccName}
                  onChange={(e) => setEditAccName(e.target.value)}
                  className="w-full p-2 rounded bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none"
                />
                {isEditDuplicate && <p className="text-[10px] text-rose-400 mt-1">Name already exists.</p>}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-[var(--text-3)] block mb-1">Institution</label>
                  <select
                    value={editAccInstitution}
                    onChange={(e) => setEditAccInstitution(e.target.value)}
                    className="w-full p-2 rounded bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none cursor-pointer"
                  >
                    <option value="Chase">Chase</option>
                    <option value="Vanguard">Vanguard</option>
                    <option value="Fidelity">Fidelity</option>
                    <option value="Bank of America">Bank of America</option>
                    <option value="Citi">Citi</option>
                    <option value="Charles Schwab">Charles Schwab</option>
                    <option value="Capital One">Capital One</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[var(--text-3)] block mb-1">Type</label>
                  <select
                    value={editAccType}
                    onChange={(e) => setEditAccType(e.target.value)}
                    className="w-full p-2 rounded bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none cursor-pointer"
                  >
                    <option value="checking">Checking</option>
                    <option value="savings">Savings</option>
                    <option value="credit">Credit Card</option>
                    <option value="investment">Investment</option>
                    <option value="retirement">Retirement</option>
                    <option value="loan">Loan</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-[var(--text-3)] block mb-1">Balance ($) *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={editAccBalance}
                    onChange={(e) => setEditAccBalance(e.target.value)}
                    className="w-full p-2 rounded bg-[var(--surface-2)] border border-[var(--border)] text-xs font-mono text-[var(--text-1)] outline-none font-medium"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[var(--text-3)] block mb-1">Last 4 digits</label>
                  <input
                    type="text"
                    maxLength="4"
                    value={editAccMask}
                    onChange={(e) => setEditAccMask(e.target.value.replace(/\D/g, ''))}
                    className="w-full p-2 rounded bg-[var(--surface-2)] border border-[var(--border)] text-xs font-mono text-[var(--text-1)] outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="btn-secondary px-3 py-1.5 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isEditFormValid}
                  className={`btn-primary px-3 py-1.5 text-xs font-medium cursor-pointer ${!isEditFormValid ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  Save changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
