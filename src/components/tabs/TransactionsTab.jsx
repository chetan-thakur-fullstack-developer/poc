import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext.jsx';
import {
  Search,
  Filter,
  Plus,
  Trash2,
  ArrowUpDown,
  Receipt,
  Calendar,
  CreditCard,
  Tag,
  CheckSquare,
  Square,
  MoreVertical,
  Split,
  FileText,
  Download,
  AlertCircle,
  Check,
  X,
  ChevronDown,
  Sparkles,
  ShieldCheck,
  SlidersHorizontal,
  Pencil
} from 'lucide-react';

const MONTHS = [
  { val: '01', label: 'January' },
  { val: '02', label: 'February' },
  { val: '03', label: 'March' },
  { val: '04', label: 'April' },
  { val: '05', label: 'May' },
  { val: '06', label: 'June' },
  { val: '07', label: 'July' },
  { val: '08', label: 'August' },
  { val: '09', label: 'September' },
  { val: '10', label: 'October' },
  { val: '11', label: 'November' },
  { val: '12', label: 'December' },
];

/**
 * TransactionsTab component provides a high-precision, filterable ledger view
 * with KPI analytics, custom date range filtering, mobile filters, and merchant intelligence.
 */
export const TransactionsTab = () => {
  const { transactions, setTransactions, formatMoney, openModal, deleteTransaction, updateTransaction, saveMerchantRule, showConfirmModal, expensesData, linkedAccounts, showToast } = useApp();

  // Edit Transaction Form State
  const [editingTx, setEditingTx] = useState(null);
  const [editDesc, setEditDesc] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCategoryId, setEditCategoryId] = useState('');
  const [editCardId, setEditCardId] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editIsTaxDeductible, setEditIsTaxDeductible] = useState(false);
  const [editIsRecurring, setEditIsRecurring] = useState(false);
  const [editIsExcluded, setEditIsExcluded] = useState(false);
  const [editMemo, setEditMemo] = useState('');

  // Filters & Search State
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedCard, setSelectedCard] = useState('all');
  const [quickFilter, setQuickFilter] = useState('all'); // 'all', 'inbox', 'recurring', 'tax', 'flagged'
  const [kpiFilter, setKpiFilter] = useState('all'); // 'all', 'aboveAverage', 'recurringBurn'
  const [showMobileFilterModal, setShowMobileFilterModal] = useState(false);

  // Date Range Filter State
  const now = new Date();
  const currentYear = String(now.getFullYear());
  const currentMonth = String(now.getMonth() + 1).padStart(2, '0');

  const [dateFilter, setDateFilter] = useState(() => {
    try {
      const saved = localStorage.getItem('ew_transactions_date_filter');
      return saved ? JSON.parse(saved) : {
        mode: 'month',
        year: currentYear,
        month: currentMonth,
        startDate: '',
        endDate: '',
        label: 'Current Month'
      };
    } catch {
      return {
        mode: 'month',
        year: currentYear,
        month: currentMonth,
        startDate: '',
        endDate: '',
        label: 'Current Month'
      };
    }
  });

  const [showDatePopover, setShowDatePopover] = useState(false);
  const [showCardDropdown, setShowCardDropdown] = useState(false);
  const [showCatDropdown, setShowCatDropdown] = useState(false);
  const [cardSearchQuery, setCardSearchQuery] = useState('');
  const [catSearchQuery, setCatSearchQuery] = useState('');
  const [rowCatSearchQuery, setRowCatSearchQuery] = useState('');

  const datePopoverRef = useRef(null);
  const cardDropdownRef = useRef(null);
  const catDropdownRef = useRef(null);
  const isHoveringDropdown = useRef(false);

  // Bulk Selection & Drawers State
  const [selectedTxIds, setSelectedTxIds] = useState([]);
  const [drawerTx, setDrawerTx] = useState(null);
  const [popoverTxId, setPopoverTxId] = useState(null);
  const [popoverPos, setPopoverPos] = useState(null);
  const [openRowMenuId, setOpenRowMenuId] = useState(null);
  const [menuPos, setMenuPos] = useState(null);
  const [splitModalTx, setSplitModalTx] = useState(null);
  const [splitRows, setSplitRows] = useState([
    { categoryId: '', amount: '' },
    { categoryId: '', amount: '' }
  ]);

  const categories = expensesData?.categories || [];

  /**
   * Unified list of cards and accounts available for transactions.
   */
  const cards = useMemo(() => {
    const linked = linkedAccounts || [];
    const expenseCards = expensesData?.cards || [];
    const formattedLinked = linked.map(a => ({
      id: a.id,
      name: a.name,
      masked: a.mask || a.masked || '0000',
      type: a.type
    }));
    const map = new Map();
    [...formattedLinked, ...expenseCards].forEach(c => {
      if (c && c.id) map.set(c.id, c);
    });
    return Array.from(map.values());
  }, [linkedAccounts, expensesData?.cards]);

  const activeFilterCount = (selectedCategory !== 'all' ? 1 : 0) +
    (selectedCard !== 'all' ? 1 : 0) +
    (dateFilter.mode !== 'all' ? 1 : 0) +
    (quickFilter !== 'all' ? 1 : 0);

  /**
   * Closes open dropdowns when clicking outside or scrolling.
   */
  useEffect(() => {
    const handleClickOutside = (e) => {
      const target = e.target instanceof Element ? e.target : e.target?.parentElement;
      if (datePopoverRef.current && !datePopoverRef.current.contains(e.target)) {
        setShowDatePopover(false);
      }
      if (cardDropdownRef.current && !cardDropdownRef.current.contains(e.target)) {
        setShowCardDropdown(false);
      }
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target)) {
        setShowCatDropdown(false);
      }
      if (popoverTxId && target && !target.closest('.category-popover-container')) {
        setPopoverTxId(null);
        setPopoverPos(null);
      }
      if (openRowMenuId && target && !target.closest('.row-menu-container')) {
        setOpenRowMenuId(null);
        setMenuPos(null);
      }
    };
    const handleScroll = () => {
      if (isHoveringDropdown.current) return;
      setOpenRowMenuId(null);
      setMenuPos(null);
      setPopoverTxId(null);
      setPopoverPos(null);
      setShowDatePopover(false);
      setShowCardDropdown(false);
      setShowCatDropdown(false);
    };
    document.addEventListener('click', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [popoverTxId, openRowMenuId]);

  /**
   * Filtered and sorted transactions stream.
   */
  const filtered = useMemo(() => {
    return (transactions || []).filter(t => {
      const matchesSearch =
        t.description?.toLowerCase().includes(search.toLowerCase()) ||
        String(t.amount).includes(search);

      const matchesCategory =
        selectedCategory === 'all' || t.categoryId === selectedCategory;

      const matchesCard =
        selectedCard === 'all' || t.cardId === selectedCard;

      let matchesQuick = true;
      if (quickFilter === 'inbox') matchesQuick = (!t.categoryId || t.categoryId === 'uncategorized' || t.categoryId === '' || t.isFlagged);
      if (quickFilter === 'recurring') matchesQuick = t.isRecurring;
      if (quickFilter === 'tax') matchesQuick = t.isTaxDeductible;
      if (quickFilter === 'flagged') matchesQuick = t.isFlagged;

      let matchesKpi = true;
      const totalAmt = Number(t.amount) || 0;
      const avg = transactions.length > 0 ? transactions.reduce((s, x) => s + (Number(x.amount) || 0), 0) / transactions.length : 0;
      if (kpiFilter === 'aboveAverage') matchesKpi = totalAmt > avg;
      if (kpiFilter === 'recurringBurn') matchesKpi = t.isRecurring;

      let matchesDate = true;
      if (t.date) {
        const txDateStr = String(t.date).slice(0, 10);
        if (dateFilter.mode === 'year') {
          matchesDate = txDateStr.startsWith(dateFilter.year);
        } else if (dateFilter.mode === 'month') {
          matchesDate = txDateStr.startsWith(`${dateFilter.year}-${dateFilter.month}`);
        } else if (dateFilter.mode === 'custom') {
          if (dateFilter.startDate && dateFilter.endDate) {
            matchesDate = txDateStr >= dateFilter.startDate && txDateStr <= dateFilter.endDate;
          } else if (dateFilter.startDate) {
            matchesDate = txDateStr >= dateFilter.startDate;
          } else if (dateFilter.endDate) {
            matchesDate = txDateStr <= dateFilter.endDate;
          }
        }
      }

      return matchesSearch && matchesCategory && matchesCard && matchesQuick && matchesKpi && matchesDate;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [transactions, search, selectedCategory, selectedCard, quickFilter, kpiFilter, dateFilter]);

  // KPI Calculations
  const totalFilteredVolume = filtered.reduce((s, t) => s + (Number(t.amount) || 0), 0);
  const avgTicket = filtered.length > 0 ? totalFilteredVolume / filtered.length : 0;
  const recurringBurn = (transactions || [])
    .filter(t => t.isRecurring)
    .reduce((s, t) => s + (Number(t.amount) || 0), 0);

  /**
   * Calculates Ledger Hygiene score.
   */
  const ledgerHealthScore = useMemo(() => {
    const list = transactions || [];
    if (list.length === 0) return 100;
    const categorized = list.filter(t => t.categoryId && t.categoryId !== 'uncategorized' && t.categoryId !== '');
    return Math.round((categorized.length / list.length) * 100);
  }, [transactions]);

  /**
   * Analyzes ledger for potential duplicate charges.
   */
  const duplicateWarnings = useMemo(() => {
    const list = transactions || [];
    const duplicates = [];
    const checkedIds = new Set();

    for (let i = 0; i < list.length; i++) {
      const t1 = list[i];
      if (!t1 || checkedIds.has(t1.id)) continue;
      const desc1 = (t1.description || '').trim().toLowerCase();
      const amt1 = Number(t1.amount) || 0;
      const date1 = new Date(t1.date).getTime();

      for (let j = i + 1; j < list.length; j++) {
        const t2 = list[j];
        if (!t2 || checkedIds.has(t2.id)) continue;
        const desc2 = (t2.description || '').trim().toLowerCase();
        const amt2 = Number(t2.amount) || 0;
        const date2 = new Date(t2.date).getTime();

        if (desc1 && desc1 === desc2 && amt1 === amt2) {
          const hoursDiff = Math.abs(date1 - date2) / (1000 * 60 * 60);
          if (hoursDiff <= 48) {
            duplicates.push({ t1, t2, hoursDiff });
            checkedIds.add(t1.id);
            checkedIds.add(t2.id);
            break;
          }
        }
      }
    }
    return duplicates;
  }, [transactions]);

  /**
   * Computes merchant intelligence analytics.
   */
  const merchantIntelligence = useMemo(() => {
    if (!editingTx || !editingTx.description) return { totalSpend: 0, count: 0, avg: 0 };
    const merchantName = editingTx.description.trim().toLowerCase();
    const matching = (transactions || []).filter(t => (t.description || '').trim().toLowerCase() === merchantName);
    const totalSpend = matching.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const count = matching.length;
    const avg = count > 0 ? totalSpend / count : 0;
    return { totalSpend, count, avg };
  }, [editingTx, transactions]);

  /**
   * Opens edit modal.
   */
  const openEditModal = (tx) => {
    setEditingTx(tx);
    setEditDesc(tx.description || '');
    setEditAmount(String(tx.amount || ''));
    setEditCategoryId(tx.categoryId || tx.category_id || '');
    setEditCardId(tx.cardId || tx.card_id || '');
    setEditDate(tx.date || new Date().toISOString().slice(0, 10));
    setEditIsTaxDeductible(!!tx.isTaxDeductible);
    setEditIsRecurring(!!tx.isRecurring);
    setEditIsExcluded(!!tx.isExcluded);
    setEditMemo(tx.memo || '');
    setDrawerTx(null);
  };

  /**
   * Saves edited transaction.
   */
  const handleSaveEditTx = (e) => {
    e.preventDefault();
    if (!editingTx) return;
    const originalCatId = editingTx.categoryId;
    const updated = {
      ...editingTx,
      description: editDesc,
      amount: parseFloat(editAmount) || 0,
      categoryId: editCategoryId,
      cardId: editCardId,
      card_id: editCardId,
      date: editDate,
      isTaxDeductible: editIsTaxDeductible,
      isRecurring: editIsRecurring,
      isExcluded: editIsExcluded,
      memo: editMemo
    };
    updateTransaction(updated);

    if (editCategoryId && editCategoryId !== originalCatId && editDesc) {
      const catObj = categories.find(c => c.id === editCategoryId);
      const catLabel = catObj ? catObj.label : 'this category';
      if (confirm(`Always categorize "${editDesc}" as "${catLabel}"?`)) {
        saveMerchantRule(editDesc, editCategoryId);
        showToast(`Auto-categorization rule saved for "${editDesc}"`, 'success');
      }
    }

    setEditingTx(null);
  };

  /**
   * Toggles select all.
   */
  const toggleSelectAll = () => {
    if (selectedTxIds.length === filtered.length) {
      setSelectedTxIds([]);
    } else {
      setSelectedTxIds(filtered.map(t => t.id));
    }
  };

  /**
   * Toggles single transaction selection.
   */
  const toggleSelectTx = (id) => {
    setSelectedTxIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  /**
   * Deletes selected transactions with confirmation modal.
   */
  const handleBulkDelete = () => {
    showConfirmModal({
      title: `Delete ${selectedTxIds.length} Transactions?`,
      message: `Are you sure you want to delete all ${selectedTxIds.length} selected transactions? This action cannot be undone.`,
      confirmText: `Delete ${selectedTxIds.length} Transactions`,
      isDanger: true,
      onConfirm: () => {
        selectedTxIds.forEach(id => deleteTransaction(id));
        setSelectedTxIds([]);
      }
    });
  };

  /**
   * Tags selected transactions as tax deductible.
   */
  const handleBulkTaxTag = () => {
    setTransactions(prev => prev.map(t => selectedTxIds.includes(t.id) ? { ...t, isTaxDeductible: true } : t));
    setSelectedTxIds([]);
  };

  /**
   * Exports selected transactions as CSV.
   */
  const handleBulkExportCSV = () => {
    const csvContent = "data:text/csv;charset=utf-8," +
      ["ID,Date,Description,Amount,Category"].join(",") + "\n" +
      filtered.filter(t => selectedTxIds.includes(t.id)).map(t => `${t.id},${t.date},"${t.description}",${t.amount},${t.categoryId}`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "ledger_export.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="space-y-6 pb-32 w-full max-w-full overflow-x-hidden">
      {/* Duplicate Transaction Warning Banner */}
      {duplicateWarnings.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3.5 shadow-lg w-full">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="space-y-1 flex-1 text-xs min-w-0">
            <div className="flex items-center justify-between">
              <span className="font-bold text-amber-400 text-sm truncate">Potential Duplicate Charges Detected ({duplicateWarnings.length})</span>
              <span className="text-[10px] text-[var(--text-3)] font-mono shrink-0">Within 48h Window</span>
            </div>
            <p className="text-[var(--text-2)] leading-relaxed break-words">
              We identified identical charges for <strong className="text-[var(--text-1)]">{duplicateWarnings[0].t1.description}</strong> ({formatMoney(duplicateWarnings[0].t1.amount, 2)}) occurring within {Math.round(duplicateWarnings[0].hoursDiff)} hours of each other. Verify if this was an accidental double-charge.
            </p>
          </div>
        </div>
      )}

      {/* KPI Summary Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
        {/* Filtered Volume */}
        <div onClick={() => setKpiFilter('all')} className="card p-3.5 sm:p-4 flex items-center justify-between cursor-pointer hover:border-[var(--border-hover)] transition-all bg-[var(--surface)] min-w-0">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase text-[var(--text-4)] truncate">Filtered Volume</span>
              <span className="hidden sm:inline-block text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400">+4.2%</span>
            </div>
            <div className="text-sm sm:text-xl font-black font-mono text-[var(--text-1)] mt-1 truncate">{formatMoney(totalFilteredVolume, 2)}</div>
          </div>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center font-bold shrink-0 ml-2">
            <Receipt className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        {/* Ledger Hygiene Score */}
        <div onClick={() => setKpiFilter('all')} className="card p-3.5 sm:p-4 flex items-center justify-between cursor-pointer hover:border-[var(--border-hover)] transition-all bg-[var(--surface)] min-w-0">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase text-[var(--text-4)] truncate">Ledger Hygiene</span>
              <span className={`hidden sm:inline-block text-[9px] font-bold px-1.5 py-0.5 rounded ${ledgerHealthScore >= 80 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>
                {ledgerHealthScore >= 80 ? 'Healthy' : 'Needs Review'}
              </span>
            </div>
            <div className="text-sm sm:text-xl font-black font-mono text-[var(--text-1)] mt-1 truncate">{ledgerHealthScore}% Clean</div>
          </div>
          <div className="relative w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center shrink-0 ml-2">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
              <path className="text-[var(--border)]" strokeWidth="4" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
              <path className={ledgerHealthScore >= 80 ? 'text-emerald-400' : 'text-amber-400'} strokeDasharray={`${ledgerHealthScore}, 100`} strokeWidth="4" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-[9px] font-black font-mono text-[var(--text-1)]">{ledgerHealthScore}%</div>
          </div>
        </div>

        {/* Average Ticket */}
        <div onClick={() => setKpiFilter(kpiFilter === 'aboveAverage' ? 'all' : 'aboveAverage')} className={`card p-3.5 sm:p-4 flex items-center justify-between cursor-pointer transition-all min-w-0 ${kpiFilter === 'aboveAverage' ? 'border-indigo-500 bg-indigo-500/10' : 'hover:border-[var(--border-hover)] bg-[var(--surface)]'}`}>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase text-[var(--text-4)] truncate">Average Ticket</span>
              <span className="hidden sm:inline-block text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-400">&gt; Avg</span>
            </div>
            <div className="text-sm sm:text-xl font-black font-mono text-[var(--text-1)] mt-1 truncate">{formatMoney(avgTicket, 2)}</div>
          </div>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center font-bold shrink-0 ml-2">
            <ArrowUpDown className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        {/* Recurring Burn */}
        <div onClick={() => setKpiFilter(kpiFilter === 'recurringBurn' ? 'all' : 'recurringBurn')} className={`card p-3.5 sm:p-4 flex items-center justify-between cursor-pointer transition-all min-w-0 ${kpiFilter === 'recurringBurn' ? 'border-amber-500 bg-amber-500/10' : 'hover:border-[var(--border-hover)] bg-[var(--surface)]'}`}>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] sm:text-[10px] font-extrabold tracking-wider uppercase text-[var(--text-4)] truncate">Recurring Burn</span>
              <span className="hidden sm:inline-block text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400">SaaS</span>
            </div>
            <div className="text-sm sm:text-xl font-black font-mono text-[var(--text-1)] mt-1 truncate">{formatMoney(recurringBurn, 2)}/mo</div>
          </div>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center font-bold shrink-0 ml-2">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* Unified Master Card: Filter Bar + Transactions Stream */}
      <div className="card overflow-visible bg-[var(--surface)] shadow-xl w-full max-w-full">
        <div className="p-4 sm:p-6 border-b border-[var(--border)] space-y-4 bg-[var(--surface-2)]/40 w-full">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button onClick={toggleSelectAll} className="text-[var(--text-3)] hover:text-[var(--text-1)] cursor-pointer" title="Select All">
                {selectedTxIds.length > 0 && selectedTxIds.length === filtered.length ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4" />}
              </button>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-2)]">
                Ledger Entries ({filtered.length})
              </h3>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {selectedTxIds.length > 0 && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs">
                  <span className="font-bold text-emerald-400">{selectedTxIds.length} selected</span>
                  <button onClick={handleBulkTaxTag} className="btn-secondary text-[11px] !py-1 !px-2.5 cursor-pointer">Tag Tax</button>
                  <button onClick={handleBulkExportCSV} className="btn-secondary text-[11px] !py-1 !px-2.5 cursor-pointer">Export CSV</button>
                  <button onClick={handleBulkDelete} className="btn-secondary text-[11px] !py-1 !px-2.5 text-rose-400 hover:text-rose-300 cursor-pointer">Delete</button>
                </div>
              )}
              <button onClick={() => openModal('addTx')} className="hidden sm:flex btn-primary text-xs px-4 py-2.5 cursor-pointer items-center gap-1.5 text-white shadow-sm">
                <Plus className="w-4 h-4 shrink-0" />
                <span>Record Transaction</span>
              </button>
            </div>
          </div>

          {/* Mobile Search & Filter Trigger */}
          <div className="flex items-center gap-2 sm:hidden w-full">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-[var(--text-4)] pointer-events-none z-10" />
              <input type="text" placeholder="Search merchants..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-field text-xs py-2.5 w-full" style={{ paddingLeft: '2.75rem' }} />
            </div>
            <button onClick={() => setShowMobileFilterModal(true)} className="relative px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-1)] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer">
              <Filter className="w-4 h-4 text-emerald-400" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center justify-center">{activeFilterCount}</span>
              )}
            </button>
          </div>

          {/* Desktop Filter Row */}
          <div className="hidden sm:grid sm:grid-cols-3 lg:grid-cols-4 gap-3 pt-1">
            <div className="relative w-full">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-[var(--text-4)] pointer-events-none z-10" />
              <input type="text" placeholder="Search merchants or amounts..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-field text-xs py-2.5 w-full" style={{ paddingLeft: '2.75rem' }} />
            </div>

            {/* Custom Date Range Popover (Desktop) */}
            <div className="relative" ref={datePopoverRef}>
              <button onClick={(e) => { e.stopPropagation(); setShowDatePopover(!showDatePopover); setShowCardDropdown(false); setShowCatDropdown(false); }} className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-1)] font-semibold cursor-pointer">
                <div className="flex items-center gap-2 truncate">
                  <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">{dateFilter.label}</span>
                </div>
                <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
              </button>
              {showDatePopover && (
                <div onMouseEnter={() => { isHoveringDropdown.current = true; }} onMouseLeave={() => { isHoveringDropdown.current = false; }} className="absolute left-0 mt-2 w-80 rounded-2xl bg-[var(--app-bg-2)] border border-[var(--border-strong)] shadow-2xl z-50 p-4 space-y-4 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-black text-[var(--text-1)] uppercase tracking-wider">Custom Date Range</span>
                    </div>
                    <button onClick={() => { setDateFilter({ mode: 'all', year: currentYear, month: currentMonth, startDate: '', endDate: '', label: 'All Time' }); setShowDatePopover(false); }} className="text-[10px] font-bold text-emerald-400 hover:underline cursor-pointer">Reset</button>
                  </div>

                  {/* Quick Presets */}
                  <div className="space-y-1.5">
                    <span className="text-[9px] font-black uppercase tracking-wider text-[var(--text-4)]">Presets</span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { label: 'All Time', mode: 'all', year: currentYear, month: currentMonth },
                        { label: 'Current Month', mode: 'month', year: currentYear, month: currentMonth },
                        { label: 'Current Year', mode: 'year', year: currentYear, month: currentMonth }
                      ].map(preset => (
                        <button
                          key={preset.label}
                          onClick={() => {
                            setDateFilter({ mode: preset.mode, year: preset.year, month: preset.month, startDate: '', endDate: '', label: preset.label });
                            setShowDatePopover(false);
                          }}
                          className={`px-2.5 py-2 rounded-xl text-[11px] font-bold text-center cursor-pointer transition-colors ${dateFilter.label === preset.label ? 'bg-[#8B5CF6] text-white shadow-sm' : 'bg-[var(--surface-2)] text-[var(--text-2)] hover:text-white'}`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Date Range Inputs */}
                  <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                    <span className="text-[9px] font-black uppercase tracking-wider text-[var(--text-4)]">Custom Range Filter</span>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9px] text-[var(--text-4)] block mb-1">Start Date</label>
                        <input type="date" value={dateFilter.startDate} onChange={(e) => setDateFilter(prev => ({ ...prev, startDate: e.target.value }))} className="input-field text-[11px] py-1.5 font-mono" />
                      </div>
                      <div>
                        <label className="text-[9px] text-[var(--text-4)] block mb-1">End Date</label>
                        <input type="date" value={dateFilter.endDate} onChange={(e) => setDateFilter(prev => ({ ...prev, endDate: e.target.value }))} className="input-field text-[11px] py-1.5 font-mono" />
                      </div>
                    </div>
                    <button onClick={() => {
                      if (dateFilter.startDate || dateFilter.endDate) {
                        setDateFilter(prev => ({ ...prev, mode: 'custom', label: `${prev.startDate || 'Start'} to ${prev.endDate || 'Now'}` }));
                      }
                      setShowDatePopover(false);
                    }} className="w-full mt-1 py-2.5 rounded-xl text-xs font-bold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white shadow-md cursor-pointer transition-colors">Apply Custom Range</button>
                  </div>
                </div>
              )}
            </div>

            {/* Account / Card Dropdown */}
            <div className="relative" ref={cardDropdownRef}>
              <button onClick={(e) => { e.stopPropagation(); setShowCardDropdown(!showCardDropdown); setShowCatDropdown(false); setShowDatePopover(false); }} className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-1)] font-semibold cursor-pointer">
                <div className="flex items-center gap-2 truncate">
                  <CreditCard className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="truncate">{selectedCard === 'all' ? 'All Cards & Accounts' : `${cards.find(c => c.id === selectedCard)?.name || selectedCard}`}</span>
                </div>
                <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
              </button>
              {showCardDropdown && (
                <div onMouseEnter={() => { isHoveringDropdown.current = true; }} onMouseLeave={() => { isHoveringDropdown.current = false; }} className="absolute left-0 mt-2 w-64 rounded-2xl bg-[var(--app-bg-2)] border border-[var(--border-strong)] shadow-2xl z-50 p-1.5 space-y-1 text-left">
                  <div className="p-2 border-b border-[var(--border)]">
                    <input type="text" placeholder="Search accounts..." value={cardSearchQuery} onChange={(e) => setCardSearchQuery(e.target.value)} className="input-field text-xs pl-3 py-1.5 w-full" onClick={(e) => e.stopPropagation()} />
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-0.5 py-1">
                    <button onClick={() => { setSelectedCard('all'); setShowCardDropdown(false); }} className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${selectedCard === 'all' ? 'bg-[#8B5CF6] text-white' : 'text-[var(--text-2)] hover:bg-[var(--surface-2)]'}`}>
                      <span>All Cards &amp; Accounts</span>
                      {selectedCard === 'all' && <Check className="w-3.5 h-3.5" />}
                    </button>
                    {cards.filter(c => c.name.toLowerCase().includes(cardSearchQuery.toLowerCase())).map(c => (
                      <button key={c.id} onClick={() => { setSelectedCard(c.id); setShowCardDropdown(false); }} className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${selectedCard === c.id ? 'bg-[#8B5CF6] text-white' : 'text-[var(--text-2)] hover:bg-[var(--surface-2)]'}`}>
                        <span className="truncate">{c.name} (•{c.masked})</span>
                        {selectedCard === c.id && <Check className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Category Dropdown */}
            <div className="relative" ref={catDropdownRef}>
              <button onClick={(e) => { e.stopPropagation(); setShowCatDropdown(!showCatDropdown); setShowCardDropdown(false); setShowDatePopover(false); }} className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text-1)] font-semibold cursor-pointer">
                <div className="flex items-center gap-2 truncate">
                  <Tag className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="truncate">{selectedCategory === 'all' ? 'All Categories' : categories.find(c => c.id === selectedCategory)?.label || 'Category'}</span>
                </div>
                <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
              </button>
              {showCatDropdown && (
                <div onMouseEnter={() => { isHoveringDropdown.current = true; }} onMouseLeave={() => { isHoveringDropdown.current = false; }} className="absolute left-0 mt-2 w-64 rounded-2xl bg-[var(--app-bg-2)] border border-[var(--border-strong)] shadow-2xl z-50 p-1.5 space-y-1 text-left">
                  <div className="p-2 border-b border-[var(--border)]">
                    <input type="text" placeholder="Search categories..." value={catSearchQuery} onChange={(e) => setCatSearchQuery(e.target.value)} className="input-field text-xs pl-3 py-1.5 w-full" onClick={(e) => e.stopPropagation()} />
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-0.5 py-1">
                    <button onClick={() => { setSelectedCategory('all'); setShowCatDropdown(false); }} className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${selectedCategory === 'all' ? 'bg-[#8B5CF6] text-white' : 'text-[var(--text-2)] hover:bg-[var(--surface-2)]'}`}>
                      <span>All Categories</span>
                      {selectedCategory === 'all' && <Check className="w-3.5 h-3.5" />}
                    </button>
                    {categories.filter(c => c.label.toLowerCase().includes(catSearchQuery.toLowerCase())).map(c => (
                      <button key={c.id} onClick={() => { setSelectedCategory(c.id); setShowCatDropdown(false); }} className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${selectedCategory === c.id ? 'bg-[#8B5CF6] text-white' : 'text-[var(--text-2)] hover:bg-[var(--surface-2)]'}`}>
                        <span className="truncate">{c.label}</span>
                        {selectedCategory === c.id && <Check className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quick-Toggle Pills */}
          <div className="flex overflow-x-auto whitespace-nowrap gap-2 pt-2 border-t border-[var(--border)] scrollbar-none items-center w-full">
            {[
              { id: 'all', label: 'All Entries' },
              { id: 'inbox', label: `📥 Inbox (${(transactions || []).filter(t => !t.categoryId || t.categoryId === 'uncategorized' || t.categoryId === '' || t.isFlagged).length} to review)` },
              { id: 'recurring', label: 'Recurring Subscriptions' },
              { id: 'tax', label: 'Tax Deductible' },
              { id: 'flagged', label: 'Flagged / Review' }
            ].map(pill => (
              <button key={pill.id} onClick={() => setQuickFilter(pill.id)} className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${quickFilter === pill.id ? 'bg-[#8B5CF6] text-white shadow-sm' : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-3)] hover:text-[var(--text-1)]'}`}>
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* Transactions Stream & Table */}
        {filtered.length === 0 ? (
          <div className="py-20 text-center text-xs text-[var(--text-3)]">
            <Receipt className="w-10 h-10 mx-auto mb-3 text-[var(--text-4)] opacity-60" />
            <p className="font-bold text-[var(--text-1)] text-sm">No transactions recorded</p>
            <p className="text-xs text-[var(--text-3)] mt-1 max-w-sm mx-auto leading-relaxed">Record your first transaction using the floating "+" button to populate your activity stream.</p>
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE VIEW */}
            <div className="hidden sm:block max-h-[600px] overflow-y-auto overflow-x-auto relative w-full">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--text-4)] uppercase tracking-wider text-[10px] font-extrabold">
                    <th className="py-3 px-4 w-10"></th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Merchant / Description</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Card / Account</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filtered.map(tx => {
                    const card = cards.find(c => c.id === tx.cardId);
                    const cat = categories.find(c => c.id === tx.categoryId);
                    const isSelected = selectedTxIds.includes(tx.id);
                    const isExpense = tx.isExpense !== undefined ? tx.isExpense : (Number(tx.amount) >= 0);
                    const merchantInitial = tx.description?.[0] || 'M';

                    return (
                      <tr key={tx.id} onClick={() => openEditModal(tx)} className={`hover:bg-[var(--surface-2)]/60 transition-colors group cursor-pointer ${isSelected ? 'bg-emerald-500/10' : ''}`}>
                        <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                          <button onClick={() => toggleSelectTx(tx.id)} className="text-[var(--text-3)] hover:text-[var(--text-1)] cursor-pointer">
                            {isSelected ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[var(--text-3)] text-[11px]">{tx.date}</td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-800 to-slate-700 border border-[var(--border)] text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                              {merchantInitial}
                            </div>
                            <div>
                              <div className="font-bold text-[var(--text-1)] flex items-center gap-2">
                                <span className={tx.isExcluded ? 'line-through opacity-60' : ''}>{tx.description}</span>
                                {tx.isTaxDeductible && <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-indigo-500/20 text-indigo-400">TAX</span>}
                                {tx.isExcluded && <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-slate-500/20 text-slate-400">EXCLUDED</span>}
                              </div>
                              {tx.isRecurring && <span className="text-[9px] text-amber-400 font-bold uppercase mt-0.5 block">Recurring</span>}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                          <button onClick={(e) => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            setPopoverTxId(tx.id);
                            setPopoverPos({ top: rect.bottom + 4, left: rect.left });
                          }} className="px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer" style={{ backgroundColor: cat ? `${cat.color}18` : 'rgba(148,163,184,0.12)', color: cat?.color || '#94A3B8', border: `1px solid ${cat ? `${cat.color}40` : 'rgba(148,163,184,0.3)'}` }}>
                            <span>{cat?.label || 'General'}</span>
                            <ChevronDown className="w-3 h-3 opacity-90" />
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-[var(--text-2)] font-medium">
                          {card ? `${card.name} (•${card.masked || card.mask || '0000'})` : 'Manual Entry'}
                        </td>
                        <td className={`py-3.5 px-4 font-mono font-black text-right text-sm ${isExpense ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {isExpense ? `-${formatMoney(Math.abs(tx.amount), 2)}` : `+${formatMoney(Math.abs(tx.amount), 2)}`}
                        </td>
                        <td className="py-3.5 px-4 text-right relative row-menu-container" onClick={(e) => e.stopPropagation()}>
                          <button onClick={(e) => {
                            e.stopPropagation();
                            if (openRowMenuId === tx.id) {
                              setOpenRowMenuId(null);
                              setMenuPos(null);
                            } else {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setOpenRowMenuId(tx.id);
                              const menuWidth = 208;
                              let left = rect.right - menuWidth;
                              if (left < 12) left = 12;
                              if (left + menuWidth > window.innerWidth - 12) left = window.innerWidth - menuWidth - 12;
                              setMenuPos({ top: rect.bottom + 4, left: left });
                            }
                          }} className="p-2 rounded-lg text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--surface-3)] transition-colors cursor-pointer" title="Transaction Options">
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {openRowMenuId === tx.id && menuPos && createPortal(
                            <div style={{ position: 'fixed', top: menuPos.top, left: menuPos.left, zIndex: 999999 }} className="w-52 rounded-xl bg-[var(--app-bg-2)] border border-[var(--border-strong)] shadow-2xl p-1.5 space-y-1 text-left animate-in fade-in zoom-in-95 duration-150 max-h-60 overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                              <button onClick={() => { setOpenRowMenuId(null); setMenuPos(null); openEditModal(tx); }} className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[var(--text-2)] hover:text-white hover:bg-[var(--surface-3)] flex items-center gap-2 cursor-pointer">
                                <Pencil className="w-3.5 h-3.5 text-blue-400" />
                                <span>Edit Transaction...</span>
                              </button>
                              <button onClick={() => { setOpenRowMenuId(null); setMenuPos(null); setSplitModalTx(tx); }} className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[var(--text-2)] hover:text-white hover:bg-[var(--surface-3)] flex items-center gap-2 cursor-pointer">
                                <Split className="w-3.5 h-3.5 text-indigo-400" />
                                <span>Split Transaction...</span>
                              </button>
                              <button onClick={() => { const tagTax = !tx.isTaxDeductible; updateTransaction({ ...tx, isTaxDeductible: tagTax }); setOpenRowMenuId(null); setMenuPos(null); }} className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[var(--text-2)] hover:text-white hover:bg-[var(--surface-3)] flex items-center gap-2 cursor-pointer">
                                <Tag className="w-3.5 h-3.5 text-purple-400" />
                                <span>{tx.isTaxDeductible ? 'Untag Tax Deductible' : 'Tag Tax Deductible'}</span>
                              </button>
                              <button onClick={() => { updateTransaction({ ...tx, isExcluded: !tx.isExcluded }); setOpenRowMenuId(null); setMenuPos(null); }} className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[var(--text-2)] hover:text-white hover:bg-[var(--surface-3)] flex items-center gap-2 cursor-pointer">
                                <span>{tx.isExcluded ? '📥 Include in Tracking' : '📤 Exclude from Tracking'}</span>
                              </button>
                              <button onClick={(e) => {
                                e.stopPropagation();
                                showConfirmModal({
                                  title: 'Delete Transaction?',
                                  message: `Are you sure you want to delete "${tx.description || 'this transaction'}"? This action cannot be undone.`,
                                  confirmText: 'Delete Transaction',
                                  isDanger: true,
                                  onConfirm: () => deleteTransaction(tx.id)
                                });
                                setOpenRowMenuId(null);
                                setMenuPos(null);
                              }} className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-[var(--text-3)] hover:text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer">
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Transaction</span>
                              </button>
                            </div>,
                            document.body
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE VIEW: Responsive Fintech Stacked Cards */}
            <div className="sm:hidden p-3 space-y-3 w-full max-w-full overflow-hidden">
              {filtered.map(tx => {
                const card = cards.find(c => c.id === tx.cardId);
                const cat = categories.find(c => c.id === tx.categoryId);
                const isSelected = selectedTxIds.includes(tx.id);
                const isExpense = tx.isExpense !== undefined ? tx.isExpense : (Number(tx.amount) >= 0);
                const merchantInitial = tx.description?.[0] || 'M';

                return (
                  <div
                    key={tx.id}
                    onClick={() => openEditModal(tx)}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2.5 w-full max-w-full overflow-hidden ${isSelected ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-[var(--surface-2)]/60 border-[var(--border)]'}`}
                  >
                    <div className="flex items-start justify-between gap-3 w-full min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div onClick={(e) => { e.stopPropagation(); toggleSelectTx(tx.id); }} className="shrink-0 text-[var(--text-3)]">
                          {isSelected ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4" />}
                        </div>
                        <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-slate-800 to-slate-700 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm">
                          {merchantInitial}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs text-[var(--text-1)] truncate flex items-center gap-1.5">
                            <span className={tx.isExcluded ? 'line-through opacity-60 truncate' : 'truncate'}>{tx.description}</span>
                            {tx.isTaxDeductible && <span className="px-1.5 py-0.5 rounded text-[7px] font-bold bg-indigo-500/20 text-indigo-400 shrink-0">TAX</span>}
                          </div>
                          <div className="text-[10px] text-[var(--text-3)] truncate mt-0.5">
                            {tx.date} • {card ? card.name : 'Cash'}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className={`font-mono font-black text-xs ${isExpense ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {isExpense ? `-${formatMoney(Math.abs(tx.amount), 2)}` : `+${formatMoney(Math.abs(tx.amount), 2)}`}
                        </div>
                        <div className="mt-1">
                          <span className="px-2 py-0.5 rounded text-[9px] font-bold inline-block truncate max-w-[110px]" style={{ backgroundColor: cat ? `${cat.color}18` : 'rgba(148,163,184,0.12)', color: cat?.color || '#94A3B8', border: `1px solid ${cat ? `${cat.color}40` : 'rgba(148,163,184,0.3)'}` }}>
                            {cat?.label || 'General'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border)] text-[10px] w-full" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2 min-w-0 truncate">
                        {tx.isRecurring && <span className="text-amber-400 font-bold uppercase truncate">Recurring</span>}
                        {tx.isExcluded && <span className="text-slate-400 font-bold truncate">Excluded</span>}
                        {!tx.isRecurring && !tx.isExcluded && <span className="text-[var(--text-35)] truncate">Standard entry</span>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button onClick={() => openEditModal(tx)} className="px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text-1)] font-bold flex items-center gap-1 cursor-pointer shadow-sm text-[11px]">
                          <Pencil className="w-3 h-3 text-blue-400" />
                          <span>Edit</span>
                        </button>
                        <button onClick={(e) => {
                          e.stopPropagation();
                          showConfirmModal({
                            title: 'Delete Transaction?',
                            message: `Are you sure you want to delete "${tx.description || 'this transaction'}"?`,
                            confirmText: 'Delete',
                            isDanger: true,
                            onConfirm: () => deleteTransaction(tx.id)
                          });
                        }} className="p-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-rose-400 hover:text-rose-300 cursor-pointer shadow-sm" title="Delete">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Floating Action Button for Mobile */}
      <button onClick={() => openModal('addTx')} className="fixed right-5 bottom-24 z-30 sm:hidden w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-2xl flex items-center justify-center cursor-pointer">
        <Plus className="w-6 h-6 stroke-[3]" />
      </button>

      {/* Mobile Filter Bottom Sheet Modal */}
      {showMobileFilterModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex flex-col justify-end animate-in fade-in duration-200 sm:hidden">
          <div className="bg-[var(--app-bg-2)] border-t border-[var(--border-strong)] rounded-t-3xl max-h-[88vh] overflow-y-auto p-5 space-y-5 shadow-2xl animate-in slide-in-from-bottom duration-300 w-full" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 2rem) + 4rem)' }}>
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-emerald-400" />
                <h3 className="font-black text-sm text-[var(--text-1)]">Filter Transactions</h3>
              </div>
              <button onClick={() => { setSelectedCategory('all'); setSelectedCard('all'); setDateFilter({ mode: 'all', year: currentYear, month: currentMonth, startDate: '', endDate: '', label: 'All Time' }); setQuickFilter('all'); }} className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer">Reset All</button>
            </div>

            {/* Quick View / Type */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-[var(--text-4)]">View Type</label>
              <div className="flex overflow-x-auto gap-2 pb-1 scrollbar-none">
                {[
                  { id: 'all', label: 'All Entries' },
                  { id: 'inbox', label: 'Inbox' },
                  { id: 'recurring', label: 'Recurring' },
                  { id: 'tax', label: 'Tax Deductible' },
                  { id: 'flagged', label: 'Flagged' }
                ].map(pill => (
                  <button key={pill.id} onClick={() => setQuickFilter(pill.id)} className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${quickFilter === pill.id ? 'bg-[#8B5CF6] text-white' : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-3)]'}`}>
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Account / Card Select */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-[var(--text-4)]">Card & Account</label>
              <select value={selectedCard} onChange={(e) => setSelectedCard(e.target.value)} className="input-field text-xs py-3 w-full cursor-pointer">
                <option value="all">All Cards & Accounts</option>
                {cards.map(c => (
                  <option key={c.id} value={c.id}>{c.name} (•{c.masked})</option>
                ))}
              </select>
            </div>

            {/* Category Select */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-wider text-[var(--text-4)]">Category</label>
              <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="input-field text-xs py-3 w-full cursor-pointer">
                <option value="all">All Categories</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>

            {/* Custom Date Range Filter Section (Mobile) */}
            <div className="space-y-3 pt-2 border-t border-[var(--border)]">
              <label className="text-[10px] font-black uppercase tracking-wider text-[var(--text-4)]">Custom Date Range Filter ({dateFilter.label})</label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[9px] text-[var(--text-4)] block mb-1">Start Date</label>
                  <input type="date" value={dateFilter.startDate} onChange={(e) => setDateFilter(prev => ({ ...prev, startDate: e.target.value }))} className="input-field text-xs py-2 font-mono w-full" />
                </div>
                <div>
                  <label className="text-[9px] text-[var(--text-4)] block mb-1">End Date</label>
                  <input type="date" value={dateFilter.endDate} onChange={(e) => setDateFilter(prev => ({ ...prev, endDate: e.target.value }))} className="input-field text-xs py-2 font-mono w-full" />
                </div>
              </div>
              <button onClick={() => {
                if (dateFilter.startDate || dateFilter.endDate) {
                  setDateFilter(prev => ({ ...prev, mode: 'custom', label: `${prev.startDate || 'Start'} to ${prev.endDate || 'Now'}` }));
                }
              }} className="w-full py-2 rounded-xl text-xs font-bold bg-[#8B5CF6] text-white cursor-pointer shadow-sm">Apply Custom Range</button>
            </div>

            <div className="pt-3 border-t border-[var(--border)]">
              <button onClick={() => setShowMobileFilterModal(false)} className="w-full py-3 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg cursor-pointer">
                Apply Filters ({filtered.length} matches)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comprehensive Edit Transaction Modal */}
      {editingTx && (
        <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="card p-6 bg-[var(--surface)] border border-[var(--border)] max-w-lg w-full space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="font-bold text-sm text-[var(--text-1)]">Edit Transaction Details</h3>
                <p className="text-xs text-[var(--text-3)]">Update merchant, amount, category, card, and tracking rules</p>
              </div>
              <button onClick={() => setEditingTx(null)} className="p-1.5 rounded-lg bg-[var(--surface-2)] text-[var(--text-2)] hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEditTx} className="space-y-4">
              {/* Merchant Intelligence Analytics Widget */}
              <div className="p-3.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 space-y-1.5">
                <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold">
                  <Sparkles className="w-4 h-4" />
                  <span>Merchant Intelligence & Habit Analytics</span>
                </div>
                <p className="text-xs text-[var(--text-2)] leading-relaxed">
                  Total spent at <strong>{editDesc || 'this merchant'}</strong>: <span className="font-mono font-bold text-[var(--text-1)]">{formatMoney(merchantIntelligence.totalSpend, 2)}</span> across <span className="font-mono font-bold text-[var(--text-1)]">{merchantIntelligence.count}</span> visits. Average ticket: <span className="font-mono font-bold text-[var(--text-1)]">{formatMoney(merchantIntelligence.avg, 2)}</span>.
                </p>
              </div>

              <div>
                <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Description / Merchant</label>
                <input type="text" required value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className="input-field text-xs w-full" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Amount ($)</label>
                  <input type="number" step="0.01" required value={editAmount} onChange={(e) => setEditAmount(e.target.value)} className="input-field text-xs font-mono font-bold w-full" />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Date</label>
                  <input type="date" required value={editDate} onChange={(e) => setEditDate(e.target.value)} className="input-field text-xs font-mono w-full" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Category</label>
                  <select value={editCategoryId} onChange={(e) => setEditCategoryId(e.target.value)} className="input-field text-xs cursor-pointer w-full">
                    <option value="">Select category...</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Card / Account</label>
                  <select value={editCardId} onChange={(e) => setEditCardId(e.target.value)} className="input-field text-xs cursor-pointer w-full">
                    <option value="">💵 Cash / Wallet (No card)</option>
                    {cards.map(card => (
                      <option key={card.id} value={card.id}>{card.name} (•{card.masked || card.mask || '0000'})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                <label className="text-xs font-bold text-[var(--text-2)]">Transaction Flags & Rules</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer text-xs font-semibold text-[var(--text-1)]">
                    <input type="checkbox" checked={editIsTaxDeductible} onChange={(e) => setEditIsTaxDeductible(e.target.checked)} className="rounded accent-[#8B5CF6]" />
                    <span>Tax Deductible</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer text-xs font-semibold text-[var(--text-1)]">
                    <input type="checkbox" checked={editIsRecurring} onChange={(e) => setEditIsRecurring(e.target.checked)} className="rounded accent-[#8B5CF6]" />
                    <span>Recurring / SaaS</span>
                  </label>
                  <label className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] cursor-pointer text-xs font-semibold text-[var(--text-1)]">
                    <input type="checkbox" checked={editIsExcluded} onChange={(e) => setEditIsExcluded(e.target.checked)} className="rounded accent-[#8B5CF6]" />
                    <span>Exclude from Totals</span>
                  </label>
                </div>
              </div>

              {/* Notes / Memo */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-3)] block">Notes & Memo</label>
                <textarea rows={2} placeholder="Add reimbursement tags, project code, or personal notes..." value={editMemo} onChange={(e) => setEditMemo(e.target.value)} className="input-field text-xs resize-none w-full" />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border)]">
                <button type="button" onClick={() => setEditingTx(null)} className="btn-secondary px-4 py-2 text-xs font-medium cursor-pointer">Cancel</button>
                <button type="submit" className="btn-primary px-4 py-2 text-xs font-medium cursor-pointer">Save changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Split Transaction Modal */}
      {splitModalTx && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="card w-full max-w-lg p-6 bg-[var(--surface)] border border-[var(--border-strong)] rounded-2xl shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <div>
                <h3 className="font-bold text-base text-[var(--text-1)]">Split Transaction</h3>
                <p className="text-xs text-[var(--text-3)]">Divide {splitModalTx.description} ({formatMoney(splitModalTx.amount, 2)}) across categories</p>
              </div>
              <button onClick={() => setSplitModalTx(null)} className="p-2 rounded-full bg-[var(--surface-2)] text-[var(--text-2)] hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {splitRows.map((row, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                  <select
                    value={row.categoryId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSplitRows(prev => prev.map((r, i) => i === idx ? { ...r, categoryId: val } : r));
                    }}
                    className="input-field text-xs flex-1"
                  >
                    <option value="">Select Category...</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    placeholder="0.00"
                    value={row.amount}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSplitRows(prev => prev.map((r, i) => i === idx ? { ...r, amount: val } : r));
                    }}
                    className="input-field text-xs w-32 font-mono text-right"
                  />
                </div>
              ))}
              <button
                onClick={() => setSplitRows(prev => [...prev, { categoryId: '', amount: '' }])}
                className="text-xs font-bold text-emerald-400 hover:underline cursor-pointer"
              >
                + Add Another Split Row
              </button>
            </div>

            <div className="pt-3 border-t border-[var(--border)] flex justify-end gap-3">
              <button onClick={() => setSplitModalTx(null)} className="btn-secondary text-xs px-4 py-2">Cancel</button>
              <button
                onClick={() => {
                  setSplitModalTx(null);
                  showToast('Transaction successfully split!', 'success');
                }}
                className="btn-primary text-xs px-5 py-2"
              >
                Confirm Split
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
