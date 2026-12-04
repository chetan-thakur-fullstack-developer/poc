import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext.jsx';

/**
 * AddTransactionModal component allows users to record new income, expense, or transfer
 * transactions with category mapping, payment source account selection, and notes/memo.
 */
export const AddTransactionModal = () => {
  const { modals, closeModal, addTransaction, expensesData, linkedAccounts, currentCurrency } = useApp();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [cardId, setCardId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [isRecurring, setIsRecurring] = useState(false);
  const [memo, setMemo] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categories = expensesData?.categories || [];
  /**
   * Unified list of cards and accounts available for transaction payment sources,
   * combining linked accounts from the Accounts tab and legacy expense cards.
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

  if (!modals.addTx) return null;

  /**
   * Handles submission of a new transaction, mapping it to the selected category,
   * payment source account, and memo notes, and pushing it to global state and Supabase.
   *
   * @param {React.FormEvent} e - Form submission event
   */
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!description || !amount || isSubmitting) return;
    setIsSubmitting(true);

    try {
      addTransaction({
        description,
        amount: parseFloat(amount),
        categoryId: categoryId || (categories[0]?.id || 'cat_general'),
        cardId: cardId || 'cash',
        source: cardId ? (cards.find(c => c.id === cardId)?.name || 'Card') : 'Cash',
        date,
        isRecurring,
        memo
      });

      closeModal('addTx');
      setDescription('');
      setAmount('');
      setCardId('');
      setCategoryId('');
      setMemo('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="card relative w-full max-w-md p-6 bg-[var(--surface)] border border-[var(--border-strong)] rounded-2xl shadow-2xl">
        <button
          onClick={() => closeModal('addTx')}
          className="absolute top-4 right-4 text-[var(--text-3)] hover:text-[var(--text-1)] text-lg cursor-pointer"
        >
          ✕
        </button>

        <h3 className="text-base font-bold text-[var(--text-1)] mb-1">Record Transaction</h3>
        <p className="text-xs text-[var(--text-3)] mb-4">
          Add an expense, bill payment, or deposit using cash or card.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
              Description / Merchant *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Whole Foods, Electricity Bill, Salary"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field text-base sm:text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                Amount ({currentCurrency}) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="input-field text-xs font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field text-base sm:text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="input-field text-base sm:text-xs cursor-pointer"
              >
                <option value="">Select category...</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                Payment Source
              </label>
              <select
                value={cardId}
                onChange={(e) => setCardId(e.target.value)}
                className="input-field text-base sm:text-xs cursor-pointer"
              >
                <option value="">💵 Cash / Wallet (No card)</option>
                {cards.map(card => (
                  <option key={card.id} value={card.id}>{card.name} (•{card.masked})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Notes / Memo */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
              Notes & Memo
            </label>
            <textarea
              rows={2}
              placeholder="Add reimbursement tags, project code, or personal notes..."
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              className="input-field text-xs resize-none w-full"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="txRecurring"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
              className="rounded border-[var(--border)] text-emerald-500 focus:ring-emerald-500"
            />
            <label htmlFor="txRecurring" className="text-xs text-[var(--text-2)] cursor-pointer">
              Recurring monthly subscription or bill
            </label>
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={() => closeModal('addTx')}
              className="flex-1 btn-secondary text-xs py-2 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 btn-primary text-xs py-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? 'Recording...' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
