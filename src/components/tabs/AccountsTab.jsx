import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext.jsx';
import { AnimatedNumber } from '../AnimatedNumber.jsx';
import { EmptyState, Badge } from '../ui';
import { Plus, Link2, Layers, TrendingUp, TrendingDown, Pencil, AlertCircle, ShieldCheck, Trash2, MoreVertical, X, Check, DollarSign, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../../services/supabase.js';

/**
 * AccountsTab component displaying linked and manual accounts categorized by master sections:
 * Banks & Cash, Investments & Retirement, and Liabilities & Loans.
 * Includes collapsible accordions, comprehensive account editing, automatic Supabase sync, and robust local persistence.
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
    syncToCloud,
    isSyncing,
    showToast,
    netWorthGrowth,
    showConfirmModal,
    user,
    isDemoUser
  } = useApp();

  const [filter, setFilter] = useState('all');
  const [openRowMenuId, setOpenRowMenuId] = useState(null);
  const [menuPos, setMenuPos] = useState(null);

  // Accordions State (Open by default on load)
  const [bankOpen, setBankOpen] = useState(true);
  const [investOpen, setInvestOpen] = useState(true);
  const [liabOpen, setLiabOpen] = useState(true);

  // Edit Account Comprehensive Modal State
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
   * Automatically persist accountsData to localStorage and sync with Supabase on change.
   * Prevents account loss on refresh and ensures cloud synchronization.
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
          }, { onConflict: 'id' }).catch((err) => {
            console.warn('Supabase account sync warning:', err);
          });
        });
      }
    } catch (err) {
      console.warn('Accounts persistence warning:', err);
    }
  }, [accountsData, isDemoUser, user?.id]);

  /**
   * Handle click outside and scroll events to close floating action menus cleanly.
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

  const effectiveAPY = totalAssets > 0 ? 7.0 : 0.0;
  const debtToAssetRatio = totalAssets > 0 ? ((Math.abs(totalLiab) / totalAssets) * 100).toFixed(1) : '0';
  const healthStatus = linked.length === 0 ? 'Clean slate' : Number(debtToAssetRatio) < 30 ? 'Strong financial health' : 'Moderate leverage';

  /**
   * Categorize an account into master sections: bank, investments, or liabilities.
   * @param {Object} acc - The account object
   * @returns {string} Category key ('liabilities' | 'investments' | 'bank')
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

  const trimmedEditName = editAccName.trim().toLowerCase();
  const isEditDuplicate = linked.some(acc => acc.id !== editingAccount?.id && (acc.name || '').trim().toLowerCase() === trimmedEditName);

  const isEditFormValid = editAccName.trim() !== '' &&
                          editAccBalance !== '' &&
                          !isNaN(parseFloat(editAccBalance)) &&
                          (editAccInstitution !== 'Other' || editAccCustomInst.trim() !== '') &&
                          (editAccType !== 'Other' || editAccCustomType.trim() !== '') &&
                          !isEditDuplicate;

  /**
   * Handle saving edited account details and syncing updates.
   * @param {Event} e - Form submission event
   */
  const handleSaveAccountEdit = (e) => {
    e.preventDefault();
    if (!editingAccount || !isEditFormValid) return;

    if (isEditDuplicate) {
      showToast(`An account named "${editAccName}" already exists. Please choose a unique name.`, 'error');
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
      showToast(`Account "${editAccName}" updated successfully`, 'success');
    }
    setEditingAccount(null);
  };

  /**
   * Render an individual account row with status badges, balance, and action menu.
   * @param {Object} acc - Account object
   * @param {number} idx - Index number
   * @returns {JSX.Element} Rendered account row
   */
  const renderAccountRow = (acc, idx) => {
    const isLiability = acc.type === 'credit' || Number(acc.balance) < 0 || (acc.type || '').toLowerCase().includes('loan') || (acc.type || '').toLowerCase().includes('mortgage') || (acc.type || '').toLowerCase().includes('auto');
    const isLinked = acc.source === 'plaid' || acc.source === 'linked';
    return (
      <div
        key={acc.id || idx}
        className={`p-4 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between text-xs hover:border-[var(--border-strong)] transition-colors ${acc.isExcluded ? 'opacity-50 bg-[var(--surface)]' : ''}`}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[var(--surface-3)] text-[var(--text-1)] font-medium text-xs flex items-center justify-center shrink-0">
            {acc.name?.[0] || 'A'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className={`font-medium text-[var(--text-1)] text-sm ${acc.isExcluded ? 'line-through' : ''}`}>{acc.name}</p>
              <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--surface-3)] text-[var(--text-2)]">
                {isLinked ? 'Linked' : 'Manual'}
              </span>
              {acc.isExcluded && (
                <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-amber-500/20 text-amber-400">
                  Excluded
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-3)] mt-0.5">
              {acc.institution || 'Personal'} • {acc.type || 'Checking'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className={`font-mono font-semibold text-sm ${isLiability ? 'text-rose-500' : 'text-[var(--text-1)]'}`}>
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
                  const menuWidth = 208;
                  let left = rect.right - menuWidth;
                  if (left < 12) left = 12;
                  if (left + menuWidth > window.innerWidth - 12) left = window.innerWidth - menuWidth - 12;
                  setMenuPos({ top: rect.bottom + 4, left });
                }
              }}
              className="p-1.5 rounded hover:bg-[var(--surface-3)] text-[var(--text-3)] hover:text-[var(--text-1)] cursor-pointer"
              title="Account options"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {openRowMenuId === acc.id && menuPos && createPortal(
              <div
                style={{ position: 'fixed', top: menuPos.top, left: menuPos.left, zIndex: 999999 }}
                className="w-52 rounded-xl bg-[var(--surface)] border border-[var(--border-strong)] shadow-2xl p-1.5 space-y-1 text-left animate-in fade-in zoom-in-95 duration-150"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => {
                    setOpenRowMenuId(null);
                    setMenuPos(null);
                    setEditingAccount(acc);
                    setEditAccName(acc.name || '');

                    const standardInsts = ['Chase', 'Vanguard', 'Fidelity', 'Bank of America', 'Citi', 'Charles Schwab', 'Capital One'];
                    if (standardInsts.includes(acc.institution)) {
                      setEditAccInstitution(acc.institution);
                      setEditAccCustomInst('');
                    } else {
                      setEditAccInstitution('Other');
                      setEditAccCustomInst(acc.institution || '');
                    }

                    const standardTypes = ['checking', 'savings', 'credit', 'investment', 'retirement', 'loan'];
                    if (standardTypes.includes(acc.type)) {
                      setEditAccType(acc.type);
                      setEditAccCustomType('');
                    } else {
                      setEditAccType('Other');
                      setEditAccCustomType(acc.type || '');
                    }

                    setEditAccBalance(String(acc.balance ?? ''));
                    setEditAccMask(acc.mask || '');
                    setEditAccColor(acc.color || '#8B5CF6');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--surface-2)] flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5 text-blue-400" />
                  <span>Edit account details...</span>
                </button>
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
                    setEditAccColor(acc.color || '#8B5CF6');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--surface-2)] flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Update balance...</span>
                </button>
                <button
                  onClick={() => {
                    setOpenRowMenuId(null);
                    setMenuPos(null);
                    const updatedLinked = linked.map(a => a.id === acc.id ? { ...a, isExcluded: !a.isExcluded } : a);
                    setAccountsData(prev => ({ ...prev, linked: updatedLinked }));
                    showToast(acc.isExcluded ? `Account "${acc.name}" included in net worth` : `Account "${acc.name}" excluded from net worth`, 'info');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-2)] hover:text-[var(--text-1)] hover:bg-[var(--surface-2)] flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <span>{acc.isExcluded ? '📥 Include in Net Worth' : '📤 Exclude from Net Worth'}</span>
                </button>
                <div className="border-t border-[var(--border)] my-1" />
                <button
                  onClick={() => {
                    setOpenRowMenuId(null);
                    setMenuPos(null);
                    showConfirmModal({
                      title: `Delete account "${acc.name}"?`,
                      message: `Are you sure you want to delete "${acc.name}"? This action cannot be undone.`,
                      confirmText: 'Delete Account',
                      isDanger: true,
                      onConfirm: () => {
                        deleteAccount(acc.id);
                        showToast(`Account "${acc.name}" deleted successfully`, 'success');
                      }
                    });
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-rose-500 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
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
    <div className="space-y-6 select-none relative">
      {/* Hero Summary Card with Live MoM Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 card p-6 bg-[var(--surface)] border border-[var(--border)]">
        <div className="space-y-1 lg:border-r lg:border-[var(--border)] lg:pr-6">
          <span className="text-xs font-medium text-[var(--text-3)]">
            Total household net worth
          </span>
          <div className="text-3xl lg:text-4xl font-semibold tracking-tight text-[var(--text-1)] font-mono my-1">
            <AnimatedNumber value={netWorth} />
          </div>
          <div className="flex items-center gap-2 text-xs text-[var(--text-2)] flex-wrap">
            <span className={`font-semibold ${netWorthGrowth.isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
              {netWorthGrowth.isPositive ? '+' : '-'}{formatMoney(netWorthGrowth.amount)} ({netWorthGrowth.isPositive ? '+' : ''}{netWorthGrowth.percent}%)
            </span>
            <span className="text-[var(--text-2)]">this month</span>
            <span className="text-[var(--text-3)]">•</span>
            <span>{linked.length} accounts</span>
          </div>
        </div>

        <div className="space-y-2 lg:border-r lg:border-[var(--border)] lg:pr-6 lg:pl-2">
          <span className="text-xs font-medium text-[var(--text-3)]">
            Asset vs liability split
          </span>
          <div className="flex justify-between text-xs font-medium">
            <span className="text-emerald-500">Assets: <strong className="font-mono">{formatMoney(totalAssets)}</strong></span>
            <span className="text-rose-500">Liabilities: <strong className="font-mono">{formatMoney(totalLiab)}</strong></span>
          </div>
          <div className="h-2.5 rounded-full overflow-hidden flex bg-[var(--surface-3)] w-full">
            <div
              className="h-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${Math.max(4, Math.min(96, (totalAssets / (totalAssets + totalLiab || 1)) * 100))}%` }}
            />
            <div
              className="h-full bg-rose-500 transition-all duration-500"
              style={{ width: `${Math.max(4, Math.min(96, (totalLiab / (totalAssets + totalLiab || 1)) * 100))}%` }}
            />
          </div>
        </div>

        <div className="space-y-2 lg:pl-2">
          <span className="text-xs font-medium text-[var(--text-3)]">
            Health &amp; metrics
          </span>
          <div className="flex items-center justify-between text-xs text-[var(--text-1)]">
            <span>Debt-to-asset ratio:</span>
            <span className="font-mono font-medium text-emerald-500">{debtToAssetRatio}%</span>
          </div>
          <div className="flex items-center justify-between text-xs text-[var(--text-1)]">
            <span>Annual compounding APY:</span>
            <span className="font-mono font-medium">{effectiveAPY.toFixed(1)}%</span>
          </div>
          <p className="text-xs text-[var(--text-3)] pt-1">
            Status: <strong className="text-[var(--text-1)] font-medium">{healthStatus}</strong>
          </p>
        </div>
      </div>

      {/* Filter and Actions Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 card p-4 bg-[var(--surface)] border border-[var(--border)]">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: 'All accounts' },
            { id: 'assets', label: 'Assets' },
            { id: 'liabilities', label: 'Liabilities' },
            { id: 'linked', label: 'Linked' },
            { id: 'manual', label: 'Manual' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[var(--surface-3)] text-[var(--text-1)] border border-[var(--border-strong)]'
                  : 'text-[var(--text-3)] hover:text-[var(--text-1)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => openModal('addAccount')}
            className="btn-primary px-4 py-2 text-xs font-medium cursor-pointer flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add account</span>
          </button>
          <button
            onClick={() => openModal('plaidLink')}
            className="btn-secondary px-4 py-2 text-xs font-medium cursor-pointer flex items-center justify-center gap-2"
          >
            <Link2 className="w-4 h-4" />
            <span>Link via Plaid</span>
          </button>
        </div>
      </div>

      {/* Categorized Master Sections with Collapsible Accordions (Open by Default) */}
      <div className="space-y-6">
        {/* Bank & Cash Section */}
        {(filter === 'all' || filter === 'assets' || filter === 'linked' || filter === 'manual') && (
          <div className="card p-6 space-y-4 bg-[var(--surface)] border border-[var(--border)]">
            <div
              onClick={() => setBankOpen(!bankOpen)}
              className="flex items-center justify-between border-b border-[var(--border)] pb-3 cursor-pointer select-none group"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <h3 className="font-semibold text-sm text-[var(--text-1)] group-hover:text-blue-400 transition-colors">
                  Banks &amp; Cash ({bankAccounts.length})
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-medium text-[var(--text-1)]">
                  {formatMoney(bankAccounts.reduce((s, a) => s + (Number(a.balance) || 0), 0))}
                </span>
                <span className="text-[var(--text-3)]">
                  {bankOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </div>
            </div>

            {bankOpen && (
              <div className="space-y-2 animate-in fade-in duration-200">
                {bankAccounts.length === 0 ? (
                  <p className="text-xs text-[var(--text-3)] py-4 text-center">No checking, savings, or cash accounts found.</p>
                ) : (
                  bankAccounts.map((acc, idx) => renderAccountRow(acc, idx))
                )}
              </div>
            )}
          </div>
        )}

        {/* Investments & Retirement Section */}
        {(filter === 'all' || filter === 'assets' || filter === 'linked' || filter === 'manual') && (
          <div className="card p-6 space-y-4 bg-[var(--surface)] border border-[var(--border)]">
            <div
              onClick={() => setInvestOpen(!investOpen)}
              className="flex items-center justify-between border-b border-[var(--border)] pb-3 cursor-pointer select-none group"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                <h3 className="font-semibold text-sm text-[var(--text-1)] group-hover:text-purple-400 transition-colors">
                  Investments &amp; Retirement ({investmentAccounts.length})
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-medium text-[var(--text-1)]">
                  {formatMoney(investmentAccounts.reduce((s, a) => s + (Number(a.balance) || 0), 0))}
                </span>
                <span className="text-[var(--text-3)]">
                  {investOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </div>
            </div>

            {investOpen && (
              <div className="space-y-2 animate-in fade-in duration-200">
                {investmentAccounts.length === 0 ? (
                  <p className="text-xs text-[var(--text-3)] py-4 text-center">No 401(k), IRA, or investment accounts found.</p>
                ) : (
                  investmentAccounts.map((acc, idx) => renderAccountRow(acc, idx))
                )}
              </div>
            )}
          </div>
        )}

        {/* Liabilities & Loans Section */}
        {(filter === 'all' || filter === 'liabilities' || filter === 'linked' || filter === 'manual') && (
          <div className="card p-6 space-y-4 bg-[var(--surface)] border border-[var(--border)]">
            <div
              onClick={() => setLiabOpen(!liabOpen)}
              className="flex items-center justify-between border-b border-[var(--border)] pb-3 cursor-pointer select-none group"
            >
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                <h3 className="font-semibold text-sm text-[var(--text-1)] group-hover:text-rose-400 transition-colors">
                  Liabilities &amp; Loans ({liabilityAccounts.length})
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-medium text-rose-500">
                  {formatMoney(liabilityAccounts.reduce((s, a) => s + Math.abs(Number(a.balance) || 0), 0))}
                </span>
                <span className="text-[var(--text-3)]">
                  {liabOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </div>
            </div>

            {liabOpen && (
              <div className="space-y-2 animate-in fade-in duration-200">
                {liabilityAccounts.length === 0 ? (
                  <p className="text-xs text-[var(--text-3)] py-4 text-center">No credit cards, auto loans, or mortgages found.</p>
                ) : (
                  liabilityAccounts.map((acc, idx) => renderAccountRow(acc, idx))
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Comprehensive Edit Account Modal */}
      {editingAccount && (
        <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="card p-6 bg-[var(--surface)] border border-[var(--border)] max-w-md w-full space-y-4 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="font-semibold text-sm text-[var(--text-1)]">Edit account details</h3>
                <p className="text-xs text-[var(--text-3)]">Update name, institution, type, balance or color</p>
              </div>
              <button onClick={() => setEditingAccount(null)} className="p-1.5 rounded-lg bg-[var(--surface-2)] text-[var(--text-2)] hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveAccountEdit} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Account name *</label>
                <input
                  type="text"
                  required
                  value={editAccName}
                  onChange={(e) => setEditAccName(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none"
                />
                {isEditDuplicate && (
                  <p className="text-[11px] text-rose-500 mt-1">
                    ⚠️ An account with this name already exists. Please choose a unique name.
                  </p>
                )}
                {!editAccName.trim() && (
                  <p className="text-[11px] text-[var(--text-3)] mt-1">Account name is required.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Institution</label>
                  <select
                    value={editAccInstitution}
                    onChange={(e) => setEditAccInstitution(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none cursor-pointer"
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
                  <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Account type</label>
                  <select
                    value={editAccType}
                    onChange={(e) => setEditAccType(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none cursor-pointer"
                  >
                    <option value="checking">Checking</option>
                    <option value="savings">Savings / CD</option>
                    <option value="credit">Credit Card</option>
                    <option value="investment">Taxable Investment</option>
                    <option value="retirement">Retirement (401k/IRA)</option>
                    <option value="loan">Loan / Mortgage / Auto</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {editAccInstitution === 'Other' && (
                <div>
                  <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Custom institution name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Local Credit Union"
                    value={editAccCustomInst}
                    onChange={(e) => setEditAccCustomInst(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none"
                  />
                </div>
              )}

              {editAccType === 'Other' && (
                <div>
                  <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Custom account type *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Trust Account"
                    value={editAccCustomType}
                    onChange={(e) => setEditAccCustomType(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Current balance ($) *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={editAccBalance}
                    onChange={(e) => setEditAccBalance(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Last 4 digits</label>
                  <input
                    type="text"
                    maxLength="4"
                    value={editAccMask}
                    onChange={(e) => setEditAccMask(e.target.value.replace(/\D/g, ''))}
                    className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Badge color</label>
                <div className="flex gap-2">
                  {['#8B5CF6', '#10B981', '#3B82F6', '#EC4899', '#F59E0B', '#06B6D4'].map(c => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setEditAccColor(c)}
                      style={{ backgroundColor: c }}
                      className={`w-7 h-7 rounded-lg transition-transform cursor-pointer ${editAccColor === c ? 'scale-110 ring-2 ring-white' : 'opacity-70 hover:opacity-100'}`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setEditingAccount(null)}
                  className="btn-secondary px-4 py-2 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isEditFormValid}
                  className={`btn-primary px-4 py-2 text-xs font-medium cursor-pointer ${!isEditFormValid ? 'opacity-50 cursor-not-allowed' : ''}`}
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
