import React, { useState } from 'react';
import { useApp } from '../../context/AppContext.jsx';

/**
 * AddAccountModal component for creating a new manual account with inline validation and duplicate checks.
 */
export const AddAccountModal = () => {
  const { modals, closeModal, addAccount, currentCurrency, accountsData, showToast } = useApp();

  const [name, setName] = useState('');
  const [institution, setInstitution] = useState('Chase');
  const [customInstitution, setCustomInstitution] = useState('');
  const [type, setType] = useState('checking');
  const [customType, setCustomType] = useState('');
  const [mask, setMask] = useState('');
  const [balance, setBalance] = useState('');
  const [color, setColor] = useState('#8B5CF6');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!modals.addAccount) return null;

  const linkedAccounts = accountsData?.linked || [];
  const trimmedName = name.trim().toLowerCase();
  const isDuplicate = linkedAccounts.some(acc => (acc.name || '').trim().toLowerCase() === trimmedName);

  const isFormValid = name.trim() !== '' &&
                      balance !== '' &&
                      !isNaN(parseFloat(balance)) &&
                      (institution !== 'Other' || customInstitution.trim() !== '') &&
                      (type !== 'Other' || customType.trim() !== '') &&
                      !isDuplicate;

  /**
   * Handle account creation form submission with validation.
   * @param {Event} e - Form submission event
   */
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isFormValid || isSubmitting) return;

    if (isDuplicate) {
      showToast(`An account named "${name}" already exists. Please choose a unique name.`, 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      const finalInstitution = institution === 'Other' ? (customInstitution.trim() || 'Other') : institution;
      const finalType = type === 'Other' ? (customType.trim() || 'Other') : type;

      addAccount({
        name: name.trim(),
        institution: finalInstitution,
        type: finalType,
        mask: mask || Math.floor(1000 + Math.random() * 9000).toString(),
        balance: parseFloat(balance) || 0,
        color,
        source: 'manual'
      });

      closeModal('addAccount');
      setName('');
      setBalance('');
      setMask('');
      setCustomInstitution('');
      setCustomType('');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="card relative w-full max-w-md p-6 bg-[var(--surface)] border border-[var(--border-strong)] rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <button
          onClick={() => closeModal('addAccount')}
          className="absolute top-4 right-4 text-[var(--text-3)] hover:text-[var(--text-1)] text-lg cursor-pointer"
        >
          ✕
        </button>

        <h3 className="text-base font-bold text-[var(--text-1)] mb-1">Add Manual Account</h3>
        <p className="text-xs text-[var(--text-3)] mb-4">
          Connect your checking, savings, credit, investment, or loan accounts.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
              Account Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Chase Sapphire or Fidelity Brokerage"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field text-xs"
            />
            {isDuplicate && (
              <p className="text-[11px] text-rose-500 mt-1">
                ⚠️ An account with this name already exists. Please use a unique name.
              </p>
            )}
            {!name.trim() && (
              <p className="text-[11px] text-[var(--text-3)] mt-1">
                Account name is required.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                Institution
              </label>
              <select
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                className="input-field text-xs cursor-pointer"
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
              <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                Account Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="input-field text-xs cursor-pointer"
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

          {institution === 'Other' && (
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                Custom Institution Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Local Credit Union"
                value={customInstitution}
                onChange={(e) => setCustomInstitution(e.target.value)}
                className="input-field text-xs"
              />
              {!customInstitution.trim() && (
                <p className="text-[11px] text-rose-500 mt-1">Custom institution name is required.</p>
              )}
            </div>
          )}

          {type === 'Other' && (
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                Custom Account Type *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Trust Account"
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
                className="input-field text-xs"
              />
              {!customType.trim() && (
                <p className="text-[11px] text-rose-500 mt-1">Custom account type is required.</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                Current Balance ({currentCurrency}) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                placeholder="0.00"
                value={balance}
                onChange={(e) => setBalance(e.target.value)}
                className="input-field text-xs font-mono font-bold"
              />
              {balance === '' && (
                <p className="text-[11px] text-[var(--text-3)] mt-1">Balance is required.</p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
                Last 4 Digits (Optional)
              </label>
              <input
                type="text"
                maxLength="4"
                placeholder="4821"
                value={mask}
                onChange={(e) => setMask(e.target.value.replace(/\D/g, ''))}
                className="input-field text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[var(--text-2)] mb-1">
              Badge Accent Color
            </label>
            <div className="flex gap-2">
              {['#8B5CF6', '#10B981', '#3B82F6', '#EC4899', '#F59E0B', '#06B6D4'].map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`w-7 h-7 rounded-lg transition-transform cursor-pointer ${color === c ? 'scale-110 ring-2 ring-white' : 'opacity-70 hover:opacity-100'}`}
                />
              ))}
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={() => closeModal('addAccount')}
              className="flex-1 btn-secondary text-xs py-2.5 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isFormValid || isSubmitting}
              className={`flex-1 btn-primary text-xs py-2.5 cursor-pointer ${(!isFormValid || isSubmitting) ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isSubmitting ? 'Adding...' : 'Add Account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
