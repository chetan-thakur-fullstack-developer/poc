import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { AnimatedNumber } from '../AnimatedNumber.jsx';
import { AreaChart } from '../charts/AreaChart.jsx';
import { DonutChart } from '../charts/DonutChart.jsx';
import { GettingStartedChecklist } from '../GettingStartedChecklist.jsx';
import { DashboardGoalsWidget } from '../DashboardGoalsWidget.jsx';
import { SlidersHorizontal, RotateCcw, Check, EyeOff, Eye, ArrowUp, ArrowDown, Calendar, Settings, ChevronDown, Filter, X } from 'lucide-react';

/**
 * DashboardTab component displaying financial command center, KPIs, charts, and recent activity.
 * Unslopped design: quiet chrome, refined typography, precise spacing, and clear visual hierarchy.
 */
export const DashboardTab = () => {
  const {
    formatMoney,
    portfolioData,
    accountsData,
    expensesData,
    transactions,
    netWorthGrowth,
    setCurrentTab,
    openModal,
    syncToCloud,
    isSyncing
  } = useApp();

  const { user } = useAuth();
  const userName = user?.user_metadata?.full_name || (user?.email?.split('@')[0]) || 'Demo Investor';

  const [isCustomizing, setIsCustomizing] = useState(false);
  const [hiddenWidgets, setHiddenWidgets] = useState([]);
  const [widgetOrder, setWidgetOrder] = useState(['checklist', 'kpis', 'charts', 'accounts', 'goals', 'scorecard', 'recent']);

  // Global Time Frame Filter State
  const [timeFrame, setTimeFrame] = useState('ytd');
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [showMobileFilterModal, setShowMobileFilterModal] = useState(false);
  const [showAllTxModal, setShowAllTxModal] = useState(false);

  // Calculate Net Worth from accounts and latest portfolio year
  const accounts = (accountsData?.linked || []).filter(a => !a.isExcluded);
  const latestYear = portfolioData?.defaultAccountData?.[portfolioData.defaultAccountData.length - 1];

  const totalAssets = accounts
    .filter(a => a.type !== 'credit')
    .reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

  const totalDebts = accounts
    .filter(a => a.type === 'credit')
    .reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

  const netWorth = totalAssets - totalDebts;

  // Monthly Budget & Spend (excluding excluded transactions)
  const monthlyBudget = expensesData?.monthlyBudget || 0;
  const activeTxs = (transactions || []).filter(t => !t.isExcluded);
  const currentMonthSpent = activeTxs.reduce((sum, t) => {
    const isExp = t.isExpense !== undefined ? t.isExpense : (Number(t.amount) >= 0);
    return isExp ? sum + (Number(t.amount) || 0) : sum;
  }, 0);
  const remainingBudget = Math.max(0, monthlyBudget - currentMonthSpent);
  const budgetPacePct = Math.min(100, Math.round((currentMonthSpent / monthlyBudget) * 100));

  const toggleHideWidget = (key) => {
    setHiddenWidgets(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const moveWidget = (index, direction) => {
    const newOrder = [...widgetOrder];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= newOrder.length) return;
    const temp = newOrder[index];
    newOrder[index] = newOrder[targetIndex];
    newOrder[targetIndex] = temp;
    setWidgetOrder(newOrder);
  };

  const widgetMeta = {
    checklist: 'Getting Started Checklist',
    kpis: 'Net Worth & KPI Cards',
    goals: 'Active Goals Snapshot',
    charts: 'Interactive Growth & Allocation Charts',
    accounts: 'Linked Accounts & Portfolio Mix',
    scorecard: 'Financial Health Scorecard',
    recent: 'Recent Transactions Activity'
  };

  return (
    <div className="space-y-6 select-none">
      {/* Refreshed Dashboard Welcome Banner */}
      <div className="card p-6 bg-[var(--surface)] border border-[var(--border)] flex flex-col xl:flex-row xl:items-center justify-between gap-6 shadow-sm">
        <div className="flex items-start justify-between w-full xl:w-auto">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs font-medium text-[var(--text-3)]">
                Financial Command Center
              </span>
              <span className="text-xs font-medium text-[var(--text-3)]">
                FIRE Target: 2038
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[var(--text-1)] tracking-tight">
              Welcome, {userName}
            </h2>
            <p className="text-xs text-[var(--text-2)] leading-relaxed max-w-xl">
              Your net worth is {netWorthGrowth.isPositive ? 'up' : 'down'}{' '}
              <strong className={`font-semibold ${netWorthGrowth.isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
                {netWorthGrowth.isPositive ? '+' : ''}{netWorthGrowth.percent}% ({formatMoney(netWorthGrowth.amount)})
              </strong>{' '}
              vs previous month. All accounts and active milestones are synchronized.
            </p>
          </div>

          {/* Mobile Filter Button */}
          <button
            onClick={() => setShowMobileFilterModal(true)}
            className="lg:hidden p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-1)] flex items-center justify-center cursor-pointer shrink-0"
            title="Filter & Options"
          >
            <Filter className="w-4 h-4" />
          </button>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 bg-[var(--surface-2)] px-3 py-2 rounded-lg border border-[var(--border)]">
            <Calendar className="w-4 h-4 text-[var(--text-3)]" />
            <select
              value={timeFrame}
              onChange={(e) => setTimeFrame(e.target.value)}
              className="bg-transparent text-xs font-medium text-[var(--text-1)] outline-none cursor-pointer"
            >
              <option value="month">This Month</option>
              <option value="30days">Last 30 Days</option>
              <option value="ytd">Year to Date (YTD)</option>
              <option value="all">All Time</option>
            </select>
          </div>

          <button
            onClick={() => setIsCustomizing(!isCustomizing)}
            className={`p-2.5 rounded-lg border cursor-pointer flex items-center justify-center transition-colors ${
              isCustomizing ? 'bg-[var(--surface-3)] border-[var(--border-strong)] text-[var(--text-1)]' : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--text-2)] hover:text-[var(--text-1)]'
            }`}
            title="Customize Layout"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Filter Modal */}
      {showMobileFilterModal && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end">
          <div className="bg-[var(--surface)] border-t border-[var(--border)] rounded-t-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-semibold text-sm text-[var(--text-1)] flex items-center gap-2">
                <Filter className="w-4 h-4 text-[var(--text-3)]" />
                <span>Filter &amp; Options</span>
              </h3>
              <button
                onClick={() => setShowMobileFilterModal(false)}
                className="p-1.5 rounded-lg bg-[var(--surface-2)] text-[var(--text-2)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[var(--text-3)] block mb-1.5">
                  Timeframe
                </label>
                <select
                  value={timeFrame}
                  onChange={(e) => setTimeFrame(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs font-medium text-[var(--text-1)] outline-none cursor-pointer"
                >
                  <option value="month">This Month</option>
                  <option value="30days">Last 30 Days</option>
                  <option value="ytd">Year to Date (YTD)</option>
                  <option value="all">All Time</option>
                </select>
              </div>

              <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                <button
                  onClick={() => { setIsCustomizing(!isCustomizing); setShowMobileFilterModal(false); }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs font-medium text-[var(--text-1)] cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[var(--text-3)]" />
                  <span>{isCustomizing ? 'Done customizing layout' : 'Customize layout'}</span>
                </button>
                <button
                  onClick={() => { syncToCloud(); setShowMobileFilterModal(false); }}
                  disabled={isSyncing}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs font-medium text-[var(--text-1)] cursor-pointer"
                >
                  <span>{isSyncing ? 'Syncing...' : 'Synchronize to Cloud'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customize Panel Drawer */}
      {isCustomizing && (
        <div className="card p-5 space-y-3 bg-[var(--surface)] border border-[var(--border)]">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-[var(--text-1)] flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[var(--text-3)]" />
              <span>Layout Manager</span>
            </h3>
            <span className="text-xs text-[var(--text-3)] font-mono">Reorder or toggle widgets</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2">
            {widgetOrder.map((key, idx) => {
              const isHidden = hiddenWidgets.includes(key);
              return (
                <div key={key} className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs">
                  <div className="flex items-center gap-2 truncate">
                    <span className="font-mono text-xs text-[var(--text-3)]">{idx + 1}.</span>
                    <span className={`font-medium truncate ${isHidden ? 'line-through opacity-50' : 'text-[var(--text-1)]'}`}>
                      {widgetMeta[key]}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => moveWidget(idx, -1)} disabled={idx === 0} className="p-1 rounded hover:bg-[var(--surface-3)] text-[var(--text-3)] disabled:opacity-30 cursor-pointer">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => moveWidget(idx, 1)} disabled={idx === widgetOrder.length - 1} className="p-1 rounded hover:bg-[var(--surface-3)] text-[var(--text-3)] disabled:opacity-30 cursor-pointer">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => toggleHideWidget(key)} className={`p-1 rounded hover:bg-[var(--surface-3)] cursor-pointer ${isHidden ? 'text-emerald-500' : 'text-[var(--text-3)]'}`}>
                      {isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Render Widgets Dynamically */}
      {widgetOrder.map(key => {
        if (hiddenWidgets.includes(key)) return null;

        if (key === 'checklist') {
          return <GettingStartedChecklist key="checklist" />;
        }

        if (key === 'kpis') {
          return (
            <div key="kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Net Worth */}
              <div className="card p-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-[var(--text-2)] block truncate">
                    Total net worth
                  </span>
                  <div className="text-2xl sm:text-3xl font-semibold text-[var(--text-1)] font-mono mt-1">
                    <AnimatedNumber value={netWorth} />
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
                  <span className="text-emerald-500 font-medium">+14.8%</span>
                  <span className="text-[var(--text-3)]">{accounts.length} accounts</span>
                </div>
              </div>

              {/* Invested Portfolio */}
              <div className="card p-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-[var(--text-2)] block truncate">
                    Invested portfolio
                  </span>
                  <div className="text-2xl sm:text-3xl font-semibold text-[var(--text-1)] font-mono mt-1">
                    <AnimatedNumber value={
                      latestYear?.balances
                        ? Object.values(latestYear.balances).reduce((a, b) => a + Number(b), 0)
                        : 0
                    } />
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
                  <span className="text-[var(--text-2)] font-medium">Retirement</span>
                  <span className="text-[var(--text-3)]">FIRE 2038</span>
                </div>
              </div>

              {/* Monthly Budget Spend */}
              <div className="card p-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-[var(--text-2)] block truncate">
                    Monthly spend
                  </span>
                  <div className="text-2xl sm:text-3xl font-semibold text-[var(--text-1)] font-mono mt-1">
                    <AnimatedNumber value={currentMonthSpent} />
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
                  <span className={`font-medium ${budgetPacePct >= 90 ? 'text-rose-500' : 'text-emerald-500'}`}>
                    {budgetPacePct}% budget
                  </span>
                  <span className="text-[var(--text-3)]">{formatMoney(remainingBudget)} left</span>
                </div>
              </div>

              {/* Total Liabilities */}
              <div className="card p-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-[var(--text-2)] block truncate">
                    Liabilities
                  </span>
                  <div className="text-2xl sm:text-3xl font-semibold text-[var(--text-1)] font-mono mt-1">
                    <AnimatedNumber value={totalDebts} />
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs">
                  <span className="text-emerald-500 font-medium">FICO 782</span>
                  <span className="text-[var(--text-3)]">Excellent</span>
                </div>
              </div>
            </div>
          );
        }

        if (key === 'charts') {
          return (
            <div key="charts" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <AreaChart
                  title="Net worth growth trajectory"
                  color="#10B981"
                  height={260}
                  data={(portfolioData?.defaultAccountData || []).map(y => ({
                    label: y.year,
                    value: Object.values(y.balances || {}).reduce((a, b) => a + Number(b), 0)
                  }))}
                />
              </div>
              <div>
                <DonutChart
                  title="Asset allocation mix"
                  height={260}
                  data={(portfolioData?.categories || []).map(cat => ({
                    label: cat.label,
                    value: latestYear?.balances?.[cat.key] || 0,
                    color: cat.color
                  }))}
                />
              </div>
            </div>
          );
        }

        if (key === 'recent') {
          const topTxs = (transactions || []).slice(0, 3);
          return (
            <div key="recent" className="card p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                <h3 className="font-semibold text-sm text-[var(--text-1)] flex items-center gap-2">
                  <span>Recent activity</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--surface-2)] text-[var(--text-2)]">Top 3</span>
                </h3>
                <button
                  onClick={() => setShowAllTxModal(true)}
                  className="text-xs font-medium text-emerald-500 hover:underline cursor-pointer"
                >
                  View all ({transactions.length}) →
                </button>
              </div>

              <div className="space-y-2">
                {(transactions || []).length === 0 ? (
                  <div className="py-10 text-center text-xs text-[var(--text-3)]">
                    <p className="font-medium text-[var(--text-1)] text-sm">No recent activity recorded</p>
                    <p className="text-xs text-[var(--text-3)] mt-1 max-w-sm mx-auto leading-relaxed">
                      Your recent transactions feed will appear here as soon as you record or sync transactions in the ledger.
                    </p>
                  </div>
                ) : (
                  topTxs.map((tx, idx) => {
                    const isPositive = Number(tx.amount) > 0 && (tx.description?.toLowerCase().includes('refund') || tx.description?.toLowerCase().includes('deposit'));
                    return (
                      <div key={tx.id || idx} className="p-3.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between text-xs hover:border-[var(--border-strong)] transition-colors">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-[var(--surface-3)] text-[var(--text-1)] font-semibold text-xs flex items-center justify-center shrink-0">
                            {tx.description?.[0] || 'M'}
                          </div>
                          <div>
                            <p className="font-medium text-[var(--text-1)]">{tx.description}</p>
                            <p className="text-[11px] text-[var(--text-3)]">{tx.date} • {isPositive ? 'Income' : 'Expense'}</p>
                          </div>
                        </div>
                        <div className={`font-mono font-semibold ${isPositive ? 'text-emerald-500' : 'text-[var(--text-1)]'}`}>
                          {isPositive ? `+${formatMoney(Math.abs(tx.amount), 2)}` : formatMoney(tx.amount, 2)}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        }

        if (key === 'goals') {
          return <DashboardGoalsWidget key="goals" />;
        }
        return null;
      })}

      {/* Full-Screen Transactions List Modal */}
      {showAllTxModal && (
        <div className="fixed inset-0 z-50 bg-[var(--app-bg)] overflow-y-auto p-6 space-y-6 select-none">
          <div className="max-w-4xl mx-auto space-y-6 pb-24">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <div>
                <span className="text-xs font-medium text-[var(--text-3)]">
                  Ledger
                </span>
                <h2 className="text-2xl font-semibold text-[var(--text-1)] tracking-tight mt-1">
                  All transactions ({transactions.length})
                </h2>
              </div>
              <button
                onClick={() => setShowAllTxModal(false)}
                className="p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-1)] hover:bg-[var(--surface-3)] cursor-pointer flex items-center justify-center"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {(transactions || []).map((tx, idx) => {
                const isPositive = Number(tx.amount) > 0 && (tx.description?.toLowerCase().includes('refund') || tx.description?.toLowerCase().includes('deposit'));
                return (
                  <div key={tx.id || idx} className="p-4 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[var(--surface-3)] text-[var(--text-1)] font-semibold text-xs flex items-center justify-center shrink-0">
                        {tx.description?.[0] || 'M'}
                      </div>
                      <div>
                        <p className="font-medium text-[var(--text-1)] text-sm">{tx.description}</p>
                        <p className="text-[11px] text-[var(--text-3)]">{tx.date} • {tx.source || 'Manual entry'}</p>
                      </div>
                    </div>
                    <div className={`font-mono font-semibold text-sm ${isPositive ? 'text-emerald-500' : 'text-[var(--text-1)]'}`}>
                      {isPositive ? `+${formatMoney(Math.abs(tx.amount), 2)}` : formatMoney(tx.amount, 2)}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center pt-4">
              <button
                onClick={() => setShowAllTxModal(false)}
                className="btn-primary px-6 py-2.5 text-xs font-medium cursor-pointer"
              >
                Close and return
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
