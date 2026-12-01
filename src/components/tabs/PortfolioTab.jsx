import React, { useState, useRef, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext.jsx';
import { AnimatedNumber } from '../AnimatedNumber.jsx';
import { DonutChart } from '../charts/DonutChart.jsx';
import { AreaChart } from '../charts/AreaChart.jsx';
import { TrendingUp, TrendingDown, Plus, ChevronDown, Calendar, Layers, Trash2, RotateCcw, X, Check } from 'lucide-react';

/**
 * PortfolioTab component for managing investment assets, asset allocation, and multi-year trajectory.
 * Features category addition and deletion, descending year sorting, and Multi-Year Archive section.
 */
export const PortfolioTab = () => {
  const { portfolioData, formatMoney, updateFullPortfolioYear, setPortfolioCategories, addNewPortfolioYear, addNewPortfolioCategory, deletePortfolioCategory, deletePortfolioYear, resetPortfolioYearValues, syncToCloud, isSyncing, showConfirmModal, showToast } = useApp();
  const [selectedYearIndex, setSelectedYearIndex] = useState(
    Math.max(0, (portfolioData?.defaultAccountData?.length || 1) - 1)
  );

  const [showAddCat, setShowAddCat] = useState(false);
  const [catLabel, setCatLabel] = useState('');
  const [catType, setCatType] = useState('taxable');
  const [catColor, setCatColor] = useState('#10B981');
  const [mobileChartTab, setMobileChartTab] = useState('allocation'); // 'allocation' | 'growth'

  // Mobile Year Picker & Add Year Bottom Sheet State
  const [isYearPickerOpen, setIsYearPickerOpen] = useState(false);
  const [isAddYearOpen, setIsAddYearOpen] = useState(false);
  const [newYearInput, setNewYearInput] = useState('2027');

  // Desktop Year Dropdown State
  const [showDesktopYearDropdown, setShowDesktopYearDropdown] = useState(false);
  const [isDesktopAddYearOpen, setIsDesktopAddYearOpen] = useState(false);
  const [desktopNewYearInput, setDesktopNewYearInput] = useState('2027');

  useEffect(() => {
    const handleClickOutside = (e) => {
      const target = e.target instanceof Element ? e.target : e.target?.parentElement;
      if (showDesktopYearDropdown && target && !target.closest('.desktop-year-dropdown-container')) {
        setShowDesktopYearDropdown(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showDesktopYearDropdown]);

  const categories = portfolioData?.categories || [];
  const years = portfolioData?.defaultAccountData || [];

  // Sort years in descending order (newest first)
  const sortedYearsWithIndex = useMemo(() => {
    return years.map((y, idx) => ({ ...y, originalIndex: idx })).sort((a, b) => String(b.year).localeCompare(String(a.year)));
  }, [years]);

  const activeYearData = years[selectedYearIndex] || { year: '2026', balances: {}, invested: {}, contri: {} };

  const [localYearData, setLocalYearData] = useState(() => JSON.parse(JSON.stringify(activeYearData)));
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  useEffect(() => {
    setLocalYearData(JSON.parse(JSON.stringify(activeYearData)));
    setHasUnsavedChanges(false);
  }, [selectedYearIndex, portfolioData]);

  const handleLocalCategoryChange = (field, catKey, value) => {
    setLocalYearData(prev => ({
      ...prev,
      [field]: {
        ...(prev[field] || {}),
        [catKey]: Number(value) || 0
      }
    }));
    setHasUnsavedChanges(true);
  };

  const handleSaveChanges = () => {
    updateFullPortfolioYear(selectedYearIndex, localYearData);
    setHasUnsavedChanges(false);
    showToast('Portfolio changes saved successfully', 'success');
  };

  const handleDiscardChanges = () => {
    setLocalYearData(JSON.parse(JSON.stringify(activeYearData)));
    setHasUnsavedChanges(false);
    showToast('Changes discarded', 'info');
  };

  const totalBalances = localYearData.balances
    ? Object.values(localYearData.balances).reduce((sum, v) => sum + (Number(v) || 0), 0)
    : 0;

  const totalInvested = localYearData.invested
    ? Object.values(localYearData.invested).reduce((sum, v) => sum + (Number(v) || 0), 0)
    : 0;

  const totalContri = localYearData.contri
    ? Object.values(localYearData.contri).reduce((sum, v) => sum + (Number(v) || 0), 0)
    : 0;

  const prevYearData = selectedYearIndex > 0 ? years[selectedYearIndex - 1] : null;
  const prevTotalBalances = prevYearData?.balances
    ? Object.values(prevYearData.balances).reduce((sum, v) => sum + (Number(v) || 0), 0)
    : 0;
  const growthAmount = totalBalances - prevTotalBalances;
  const growthPct = prevTotalBalances > 0 ? (growthAmount / prevTotalBalances) * 100 : 0;

  const formatInputValue = (val) => {
    const num = Number(val);
    return isNaN(num) || val === '' || val === undefined ? '' : num.toLocaleString();
  };

  const parseInputValue = (str) => {
    const cleaned = String(str).replace(/[^0-9.-]/g, '');
    return cleaned === '' ? 0 : Number(cleaned);
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!catLabel.trim()) return;
    addNewPortfolioCategory(catLabel.trim(), catType, catColor);
    setCatLabel('');
    setShowAddCat(false);
  };

  const handleDeleteCurrentYear = () => {
    if (years.length <= 1) {
      showConfirmModal({
        title: 'Cannot delete year',
        message: 'Cannot delete the last remaining portfolio year.',
        confirmText: 'OK',
        isDanger: false
      });
      return;
    }
    showConfirmModal({
      title: `Delete year ${activeYearData.year}?`,
      message: `Are you sure you want to delete year ${activeYearData.year}? All archived balances for this year will be permanently removed.`,
      confirmText: 'Delete year',
      isDanger: true,
      onConfirm: () => {
        const nextIndex = Math.max(0, selectedYearIndex - 1);
        deletePortfolioYear(selectedYearIndex);
        setSelectedYearIndex(nextIndex);
      }
    });
  };

  const handleResetCurrentYear = () => {
    showConfirmModal({
      title: `Reset ${activeYearData.year} to $0?`,
      message: `Are you sure you want to reset all values for ${activeYearData.year} to $0?`,
      confirmText: 'Reset to $0',
      isDanger: true,
      onConfirm: () => {
        resetPortfolioYearValues(selectedYearIndex);
      }
    });
  };

  return (
    <div className="space-y-6 select-none relative">
      {/* Top Banner & Year Selection (overflow-visible to prevent clipping) */}
      <div className="card p-6 bg-[var(--surface)] border border-[var(--border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-visible z-20">
        <div>
          <span className="text-xs font-medium text-[var(--text-3)]">
            Portfolio performance
          </span>
          <h2 className="text-2xl font-semibold text-[var(--text-1)] tracking-tight mt-1">
            {activeYearData.year} allocation &amp; growth
          </h2>
          <p className="text-xs text-[var(--text-2)] mt-0.5">
            Total portfolio value: <strong className="font-mono text-[var(--text-1)]">{formatMoney(totalBalances)}</strong>
            {prevTotalBalances > 0 && (
              <span className={`ml-2 font-medium ${growthAmount >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {growthAmount >= 0 ? '+' : ''}{growthPct.toFixed(1)}% vs prior year
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-3 relative overflow-visible">
          <div className="relative desktop-year-dropdown-container">
            <button
              onClick={() => setShowDesktopYearDropdown(!showDesktopYearDropdown)}
              className="px-4 py-2 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs font-medium text-[var(--text-1)] flex items-center gap-2 cursor-pointer"
            >
              <Calendar className="w-4 h-4 text-[var(--text-3)]" />
              <span>Year: {activeYearData.year}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[var(--text-3)]" />
            </button>

            {showDesktopYearDropdown && (
              <div className="absolute right-0 mt-2 w-48 rounded-lg bg-[var(--surface)] border border-[var(--border-strong)] shadow-2xl z-[9999] p-1 space-y-1">
                {sortedYearsWithIndex.map((y) => (
                  <button
                    key={y.year}
                    onClick={() => { setSelectedYearIndex(y.originalIndex); setShowDesktopYearDropdown(false); }}
                    className={`w-full text-left px-3 py-2 rounded-md text-xs font-medium cursor-pointer flex items-center justify-between ${
                      y.originalIndex === selectedYearIndex ? 'bg-[var(--surface-3)] text-[var(--text-1)]' : 'text-[var(--text-2)] hover:bg-[var(--surface-2)]'
                    }`}
                  >
                    <span>{y.year}</span>
                    {y.originalIndex === selectedYearIndex && <Check className="w-3.5 h-3.5 text-emerald-500" />}
                  </button>
                ))}
                <div className="pt-1 border-t border-[var(--border)]">
                  <button
                    onClick={() => { setShowDesktopYearDropdown(false); setIsDesktopAddYearOpen(true); }}
                    className="w-full text-left px-3 py-2 rounded-md text-xs font-medium text-emerald-500 hover:bg-[var(--surface-2)] cursor-pointer flex items-center gap-2"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add new year</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={() => setShowAddCat(true)}
            className="btn-primary px-4 py-2 text-xs font-medium cursor-pointer flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add category</span>
          </button>
        </div>
      </div>

      {/* Unsaved Changes Banner */}
      {hasUnsavedChanges && (
        <div className="card p-4 bg-[var(--surface)] border border-emerald-500/40 flex items-center justify-between text-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-[var(--text-1)] font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>You have unsaved changes in portfolio balances for {activeYearData.year}.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDiscardChanges}
              className="px-3 py-1.5 rounded-lg bg-[var(--surface-2)] text-[var(--text-2)] hover:text-[var(--text-1)] cursor-pointer"
            >
              Discard
            </button>
            <button
              onClick={handleSaveChanges}
              className="btn-primary px-4 py-1.5 font-medium cursor-pointer"
            >
              Save changes
            </button>
          </div>
        </div>
      )}

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6 bg-[var(--surface)] border border-[var(--border)]">
          <AreaChart
            title="Multi-year portfolio growth trajectory"
            color="#10B981"
            height={260}
            data={years.map(y => ({
              label: y.year,
              value: Object.values(y.balances || {}).reduce((a, b) => a + Number(b), 0)
            }))}
          />
        </div>
        <div className="card p-6 bg-[var(--surface)] border border-[var(--border)]">
          <DonutChart
            title={`Asset allocation mix (${activeYearData.year})`}
            height={260}
            data={categories.map(cat => ({
              label: cat.label,
              value: localYearData.balances?.[cat.key] || 0,
              color: cat.color
            }))}
          />
        </div>
      </div>

      {/* Category Balances Table / Editor */}
      <div className="card p-6 space-y-4 bg-[var(--surface)] border border-[var(--border)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <h3 className="font-semibold text-sm text-[var(--text-1)]">
            Category allocation breakdown ({activeYearData.year})
          </h3>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowAddCat(true)}
              className="text-xs text-emerald-500 hover:underline font-medium cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add category</span>
            </button>
            <button
              onClick={handleResetCurrentYear}
              className="text-xs text-[var(--text-3)] hover:text-rose-500 cursor-pointer flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset year</span>
            </button>
            <button
              onClick={handleDeleteCurrentYear}
              className="text-xs text-[var(--text-3)] hover:text-rose-500 cursor-pointer flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete year</span>
            </button>
          </div>
        </div>

        {categories.length === 0 ? (
          <div className="py-12 text-center text-xs text-[var(--text-3)] space-y-3">
            <p className="font-medium text-[var(--text-1)] text-sm">No portfolio categories defined</p>
            <button
              onClick={() => setShowAddCat(true)}
              className="btn-primary px-4 py-2 text-xs font-medium cursor-pointer inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span>Add first category</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {categories.map((cat) => {
              const balance = localYearData.balances?.[cat.key] || 0;
              const invested = localYearData.invested?.[cat.key] || 0;
              const contri = localYearData.contri?.[cat.key] || 0;
              return (
                <div key={cat.key} className="p-4 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="font-medium text-sm text-[var(--text-1)]">{cat.label}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--surface-3)] text-[var(--text-2)] font-medium">
                        {cat.type}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-xs font-mono font-semibold text-[var(--text-1)]">
                        {formatMoney(balance)}
                      </div>
                      <button
                        onClick={() => {
                          showConfirmModal({
                            title: `Delete category "${cat.label}"?`,
                            message: `Are you sure you want to delete category "${cat.label}"? All associated balances and contributions will be removed across all years.`,
                            confirmText: 'Delete Category',
                            isDanger: true,
                            onConfirm: () => {
                              deletePortfolioCategory(cat.key);
                            }
                          });
                        }}
                        className="p-1 rounded hover:bg-rose-500/10 text-[var(--text-3)] hover:text-rose-500 cursor-pointer"
                        title="Delete category"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border)] text-xs">
                    <div>
                      <label className="text-[11px] text-[var(--text-3)] block mb-1">Current balance ($)</label>
                      <input
                        type="text"
                        value={balance === 0 ? '' : formatInputValue(balance)}
                        onChange={(e) => handleLocalCategoryChange('balances', cat.key, parseInputValue(e.target.value))}
                        placeholder="0"
                        className="w-full p-2 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs font-mono text-[var(--text-1)] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-[var(--text-3)] block mb-1">Invested capital ($)</label>
                      <input
                        type="text"
                        value={invested === 0 ? '' : formatInputValue(invested)}
                        onChange={(e) => handleLocalCategoryChange('invested', cat.key, parseInputValue(e.target.value))}
                        placeholder="0"
                        className="w-full p-2 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs font-mono text-[var(--text-1)] outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-[var(--text-3)] block mb-1">Annual contribution ($)</label>
                      <input
                        type="text"
                        value={contri === 0 ? '' : formatInputValue(contri)}
                        onChange={(e) => handleLocalCategoryChange('contri', cat.key, parseInputValue(e.target.value))}
                        placeholder="0"
                        className="w-full p-2 rounded-md bg-[var(--surface)] border border-[var(--border)] text-xs font-mono text-[var(--text-1)] outline-none"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Portfolio Multi-Year Archive Section (Restored in Descending Order) */}
      <div className="card p-6 space-y-4 bg-[var(--surface)] border border-[var(--border)]">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div>
            <h3 className="font-semibold text-sm text-[var(--text-1)]">
              Multi-year portfolio archive ({years.length} years)
            </h3>
            <p className="text-xs text-[var(--text-3)]">
              Historical snapshot of balances and invested capital across all archived years
            </p>
          </div>
          <button
            onClick={() => setIsDesktopAddYearOpen(true)}
            className="btn-secondary px-3.5 py-2 text-xs font-medium cursor-pointer flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-500" />
            <span>Add archive year</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedYearsWithIndex.map(y => {
            const yrBalances = Object.values(y.balances || {}).reduce((sum, v) => sum + (Number(v) || 0), 0);
            const yrInvested = Object.values(y.invested || {}).reduce((sum, v) => sum + (Number(v) || 0), 0);
            const isActive = selectedYearIndex === y.originalIndex;

            return (
              <div
                key={y.year}
                onClick={() => setSelectedYearIndex(y.originalIndex)}
                className={`p-4 rounded-lg space-y-3 cursor-pointer transition-all border ${
                  isActive ? 'border-emerald-500 bg-emerald-500/10 shadow-md' : 'border-[var(--border)] hover:border-emerald-500/40 bg-[var(--surface-2)]'
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold font-mono px-2.5 py-1 rounded-md bg-[var(--surface)] text-[var(--text-1)] border border-[var(--border)]">
                    Year {y.year}
                  </span>
                  {isActive ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
                      Active
                    </span>
                  ) : (
                    <span className="text-xs text-[var(--text-3)] hover:text-[var(--text-1)] font-medium">
                      Select →
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] text-[var(--text-3)] block">Total portfolio balance</span>
                  <div className="text-xl font-semibold font-mono text-[var(--text-1)]">
                    {formatMoney(yrBalances)}
                  </div>
                </div>

                <div className="flex justify-between text-xs font-mono text-[var(--text-2)] pt-2 border-t border-[var(--border)]">
                  <div>
                    <span className="text-[10px] text-[var(--text-3)] block">Invested</span>
                    <span className="font-semibold text-emerald-500">{formatMoney(yrInvested)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[var(--text-3)] block">Salary</span>
                    <span className="font-semibold text-[var(--text-1)]">{formatMoney(y.salary || 0)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Category Modal */}
      {showAddCat && (
        <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="card p-6 bg-[var(--surface)] border border-[var(--border)] max-w-md w-full space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-semibold text-sm text-[var(--text-1)]">Add portfolio category</h3>
              <button onClick={() => setShowAddCat(false)} className="text-[var(--text-3)] hover:text-[var(--text-1)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddCategory} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Category name *</label>
                <input
                  type="text"
                  value={catLabel}
                  onChange={(e) => setCatLabel(e.target.value)}
                  placeholder="e.g. Growth Stocks"
                  className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Asset type</label>
                <select
                  value={catType}
                  onChange={(e) => setCatType(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-1)] outline-none cursor-pointer"
                >
                  <option value="taxable">Taxable brokerage</option>
                  <option value="retirement">Retirement account (401k/IRA)</option>
                  <option value="realestate">Real estate / Property</option>
                  <option value="crypto">Crypto / Alternative</option>
                  <option value="cash">Cash / HYSA</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Color indicator</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={catColor}
                    onChange={(e) => setCatColor(e.target.value)}
                    className="w-10 h-10 rounded-lg bg-transparent cursor-pointer border border-[var(--border)]"
                  />
                  <span className="text-xs font-mono text-[var(--text-2)]">{catColor}</span>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setShowAddCat(false)}
                  className="btn-secondary px-4 py-2 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary px-4 py-2 text-xs font-medium cursor-pointer"
                >
                  Add category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add New Year Modal */}
      {isDesktopAddYearOpen && (
        <div className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="card p-6 bg-[var(--surface)] border border-[var(--border)] max-w-sm w-full space-y-4 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-semibold text-sm text-[var(--text-1)]">Add new portfolio year</h3>
              <button onClick={() => setIsDesktopAddYearOpen(false)} className="text-[var(--text-3)] hover:text-[var(--text-1)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const yr = desktopNewYearInput.trim();
              if (!yr) return;
              if (years.some(y => y.year === yr)) {
                showToast(`Year ${yr} already exists`, 'error');
                return;
              }
              addNewPortfolioYear(yr);
              setIsDesktopAddYearOpen(false);
              setDesktopNewYearInput(String(Number(yr) + 1));
              showToast(`Year ${yr} added successfully`, 'success');
            }} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[var(--text-3)] block mb-1">Year (e.g. 2027) *</label>
                <input
                  type="text"
                  value={desktopNewYearInput}
                  onChange={(e) => setDesktopNewYearInput(e.target.value)}
                  className="w-full p-2.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs font-mono text-[var(--text-1)] outline-none"
                  required
                />
              </div>
              <div className="flex justify-end gap-3 pt-2 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setIsDesktopAddYearOpen(false)}
                  className="btn-secondary px-4 py-2 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary px-4 py-2 text-xs font-medium cursor-pointer"
                >
                  Add year
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
