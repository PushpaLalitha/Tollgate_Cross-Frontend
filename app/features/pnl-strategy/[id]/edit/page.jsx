'use client';

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  memo,
} from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { MdSave, MdClose, MdWarning, MdDelete } from 'react-icons/md';
import { AutoPageHeader, ThemedButton } from '../../../../components/ui';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';

/* -------------------------------------------------------------------------- */
/*  SearchableSelect - Single select with search                              */
/* -------------------------------------------------------------------------- */
const SearchableSelect = memo(({ name, label, options, value, error, touched, onChange, placeholder }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const dropdownRef = useRef(null);
  const optionRefs = useRef([]);

  const selectedLabel = useMemo(() => {
    const selected = options.find((o) => o.value === value);
    return selected?.label || '';
  }, [options, value]);

  const displayValue = isOpen ? searchTerm : (selectedLabel || '');

  const filteredOptions = useMemo(() => {
    if (!searchTerm) return options;
    const term = searchTerm.toLowerCase();
    return options.filter(
      (o) =>
        o.label?.toLowerCase().includes(term) || o.value?.toLowerCase().includes(term)
    );
  }, [options, searchTerm]);

  useEffect(() => {
    optionRefs.current = [];
  }, [filteredOptions]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => {
        if (inputRef.current) {
          inputRef.current.focus();
          const length = inputRef.current.value.length;
          inputRef.current.setSelectionRange(length, length);
        }
      }, 0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (
      highlightedIndex >= 0 &&
      optionRefs.current[highlightedIndex] &&
      dropdownRef.current
    ) {
      const optionElement = optionRefs.current[highlightedIndex];
      const dropdownElement = dropdownRef.current;
      const optionTop = optionElement.offsetTop;
      const optionBottom = optionElement.offsetTop + optionElement.offsetHeight;
      const dropdownTop = dropdownElement.scrollTop;
      const dropdownBottom = dropdownTop + dropdownElement.offsetHeight;
      if (optionTop < dropdownTop) dropdownElement.scrollTop = optionTop;
      else if (optionBottom > dropdownBottom)
        dropdownElement.scrollTop = optionBottom - dropdownElement.offsetHeight;
    }
  }, [highlightedIndex]);

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
    setHighlightedIndex(-1);
    setSearchTerm('');
  };

  const handleInputFocus = () => {
    setIsOpen(true);
    setHighlightedIndex(-1);
    setSearchTerm('');
  };

  const handleKeyDown = (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter')) {
      setIsOpen(true);
      setSearchTerm('');
      e.preventDefault();
      return;
    }
    if (!isOpen) return;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < filteredOptions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
          handleSelect(filteredOptions[highlightedIndex].value);
        } else if (filteredOptions.length === 1) {
          handleSelect(filteredOptions[0].value);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setHighlightedIndex(-1);
        inputRef.current?.blur();
        break;
    }
  };

  return (
    <div className="space-y-1" ref={containerRef}>
      {label && (
        <label htmlFor={name} className="block text-sm font-medium text-zinc-700">
          {label}
        </label>
      )}
      <div className="relative">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={displayValue}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsOpen(true);
              setHighlightedIndex(-1);
            }}
            onFocus={handleInputFocus}
            onClick={() => {
              if (!isOpen) {
                setIsOpen(true);
                setSearchTerm('');
                setHighlightedIndex(-1);
              }
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder || (!value ? `Select ${label || ''}` : '')}
            className={`w-full h-11 rounded-xl border-2 bg-slate-50/50 px-4 pr-10 text-sm transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none themed-input-focus ${error && touched ? 'border-red-300 focus:border-red-500' : 'border-slate-200'
              } ${!value && !isOpen ? 'text-zinc-400' : 'text-zinc-900'}`}
            autoComplete="off"
          />
          <svg
            className={`absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none transition-transform ${isOpen ? 'rotate-180' : ''
              }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border-2 border-slate-200 rounded-xl shadow-2xl max-h-60 overflow-hidden">
            <div ref={dropdownRef} className="overflow-y-auto max-h-60">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((o, index) => (
                  <div
                    key={o.value}
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    onClick={() => handleSelect(o.value)}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    className={`px-4 py-2 cursor-pointer transition-colors text-sm ${highlightedIndex === index
                      ? 'bg-blue-500 text-white'
                      : value === o.value
                        ? 'bg-blue-100 font-medium'
                        : 'hover:bg-blue-50'
                      }`}
                  >
                    {o.label}
                  </div>
                ))
              ) : (
                <div className="px-4 py-2 text-sm text-zinc-500">No results found</div>
              )}
            </div>
          </div>
        )}
      </div>
      {error && touched && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
});
SearchableSelect.displayName = 'SearchableSelect';

function currencyFromSymbol(symbol) {
  if (!symbol || typeof symbol !== 'string') return '';
  const parts = symbol.split('-');
  return (parts[0] || '').toUpperCase();
}

function getSymbolOptionsForRow(currency, symbol, symbolOptionsMap) {
  const base = symbolOptionsMap[currency] || [];
  if (!symbol || base.some((o) => o.value === symbol)) return base;
  return [...base, { value: symbol, label: symbol }];
}

function getCurrencyOptionsForRow(currency, currencies) {
  const base = currencies || [];
  if (!currency || base.some((o) => o.value === currency)) return base;
  return [...base, { value: currency, label: currency }];
}

/* -------------------------------------------------------------------------- */
/*  Edit PnL Strategy Page                                                     */
/* -------------------------------------------------------------------------- */
export default function EditPnlStrategyPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id;
  const mode = searchParams?.get('mode') || 'update'; // 'update' = edit active (in place), 'create' = new strategy from inactive template
  const isUpdateMode = mode === 'update';
  const { theme } = useTheme();
  const { showSuccess, showError, showApiError } = useAlert();

  const [strategy, setStrategy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    strategy_name: '',
    bot_name: '',
    target_pnl: '',
    capital: '',
  });

  const [rows, setRows] = useState([]);
  const [nextRowId, setNextRowId] = useState(1);

  const [staticData, setStaticData] = useState({
    allAccounts: [],
    currencies: [],
  });
  const [symbolOptionsMap, setSymbolOptionsMap] = useState({});
  const [accountOptions, setAccountOptions] = useState([]);
  const [activeBots, setActiveBots] = useState([]);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load strategy and static data
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!id) return;
      try {
        const [strategyRes, curRes, accRes, botsRes] = await Promise.all([
          api.getPnlStrategyById(id),
          api.getDeribitCurrencies(),
          api.getAccounts(),
          api.getActiveQuotingAgents(),
        ]);
        if (cancelled) return;
        setStrategy(strategyRes);
        if (curRes?.currencyList) {
          setStaticData((p) => ({
            ...p,
            currencies: curRes.currencyList.map((c) => ({ value: c, label: c })),
          }));
        }
        if (accRes?.accounts) {
          setStaticData((p) => ({ ...p, allAccounts: accRes.accounts || [] }));
        }
        if (botsRes) {
          const agents = botsRes?.Agents || [];
          const uniqueAgents = [...new Map(agents.map((a) => [a.Agent_name, a])).values()];
          setActiveBots(uniqueAgents);
        }
      } catch (e) {
        console.error('Error loading data:', e);
        showApiError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [id, showApiError]);

  // Pre-fill form when strategy loads (accounts and symbols are 1:1 parallel arrays from add form)
  useEffect(() => {
    if (!strategy) return;
    setFormData({
      strategy_name: strategy.strategy_name || '',
      bot_name: strategy.bot_name || '',
      target_pnl: strategy.target_pnl != null ? String(strategy.target_pnl) : '',
      capital: strategy.capital != null ? String(strategy.capital) : '',
    });
    const accounts = strategy.accounts || [];
    const symbols = strategy.symbols || [];
    if (accounts.length === 0 && symbols.length === 0) {
      setRows([{ id: 1, currency: '', symbol: '', account: '' }]);
      setNextRowId(2);
      return;
    }
    const initialRows = [];
    let rowId = 1;
    const len = Math.max(accounts.length, symbols.length, 1);
    for (let i = 0; i < len; i++) {
      const account = accounts[i] || '';
      const symbol = symbols[i] || '';
      const currency = symbol ? currencyFromSymbol(symbol) : '';
      initialRows.push({ id: rowId++, currency, symbol, account });
    }
    if (initialRows.length === 0) {
      initialRows.push({ id: 1, currency: '', symbol: '', account: '' });
      setNextRowId(2);
    } else {
      setNextRowId(initialRows.length + 1);
    }
    setRows(initialRows);
  }, [strategy]);

  // Pre-fetch symbols for currencies in rows (so dropdowns work on load)
  useEffect(() => {
    const currencies = [...new Set(rows.map((r) => r.currency).filter(Boolean))];
    if (currencies.length === 0) return;
    Promise.all(
      currencies.map((curr) =>
        api.getDeribitSymbols(curr).then((res) => ({
          curr,
          options: (res?.symbolList || []).map((s) => ({ value: s, label: s })),
        })).catch(() => ({ curr, options: [] }))
      )
    ).then((results) => {
      setSymbolOptionsMap((prev) => {
        const next = { ...prev };
        results.forEach(({ curr, options }) => {
          if (curr) next[curr] = options;
        });
        return next;
      });
    });
  }, [rows]);

  // Filter accounts for deribit
  useEffect(() => {
    if (!staticData.allAccounts?.length) {
      setAccountOptions([]);
      return;
    }
    const filtered = staticData.allAccounts
      .filter((a) => a.Exchange === 'deribit')
      .map((a) => ({ value: a.Trade_Account, label: a.Trade_Account }));
    setAccountOptions(filtered);
  }, [staticData.allAccounts]);

  // Fetch symbols for a currency
  const fetchDeribitSymbols = useCallback(async (curr) => {
    if (!curr) return [];
    if (symbolOptionsMap[curr]) return symbolOptionsMap[curr];
    try {
      const res = await api.getDeribitSymbols(curr);
      const list = res?.symbolList || [];
      const options = list.map((s) => ({ value: s, label: s }));
      setSymbolOptionsMap((prev) => ({ ...prev, [curr]: options }));
      return options;
    } catch (e) {
      console.error('Error fetching Deribit symbols:', e);
      return [];
    }
  }, [symbolOptionsMap]);

  const handleRowCurrencyChange = (rowId, currency) => {
    setRows((prev) => prev.map((r) =>
      r.id === rowId ? { ...r, currency, symbol: '' } : r
    ));
    if (currency) fetchDeribitSymbols(currency);
    if (errors[`row_${rowId}_currency`]) {
      setErrors((e) => ({ ...e, [`row_${rowId}_currency`]: '' }));
    }
  };

  const handleRowSymbolChange = (rowId, symbol) => {
    setRows((prev) => prev.map((r) =>
      r.id === rowId ? { ...r, symbol } : r
    ));
    if (errors[`row_${rowId}_symbol`]) {
      setErrors((e) => ({ ...e, [`row_${rowId}_symbol`]: '' }));
    }
  };

  const handleRowAccountChange = (rowId, account) => {
    setRows((prev) => prev.map((r) =>
      r.id === rowId ? { ...r, account } : r
    ));
    if (errors[`row_${rowId}_account`]) {
      setErrors((e) => ({ ...e, [`row_${rowId}_account`]: '' }));
    }
  };

  const addRow = () => {
    setRows((prev) => [...prev, { id: nextRowId, currency: '', symbol: '', account: '' }]);
    setNextRowId((prev) => prev + 1);
  };

  const removeRow = (rowId) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((r) => r.id !== rowId));
    setErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors[`row_${rowId}_currency`];
      delete newErrors[`row_${rowId}_symbol`];
      delete newErrors[`row_${rowId}_account`];
      return newErrors;
    });
  };

  const setField = (name, value) => {
    setFormData((p) => ({ ...p, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ all: true });

    const newErrs = {};
    if (!isUpdateMode && !formData.strategy_name?.trim()) newErrs.strategy_name = 'Strategy name is required';

    rows.forEach((row) => {
      if (!row.currency) newErrs[`row_${row.id}_currency`] = 'Required';
      if (!row.symbol) newErrs[`row_${row.id}_symbol`] = 'Required';
      if (!row.account) newErrs[`row_${row.id}_account`] = 'Required';
    });

    setErrors(newErrs);

    if (Object.keys(newErrs).length) {
      showError('Validation Error', 'Please fill in all required fields');
      return;
    }

    const accounts = rows.map((r) => r.account);
    const symbols = rows.map((r) => r.symbol);

    setIsSubmitting(true);
    try {
      if (isUpdateMode) {
        await api.updatePnlStrategy(strategy.id, {
          bot_name: formData.bot_name?.trim() || null,
          exchange: strategy?.exchange || 'deribit',
          price_source: strategy?.price_source || null,
          accounts,
          symbols,
          target_pnl: formData.target_pnl ? parseFloat(formData.target_pnl) : null,
          capital: formData.capital ? parseFloat(formData.capital) : null,
        });
        showSuccess('Success', 'Strategy updated successfully');
      } else {
        await api.createPnlStrategy({
          strategy_name: formData.strategy_name.trim(),
          bot_name: formData.bot_name?.trim() || null,
          exchange: strategy?.exchange || 'deribit',
          price_source: strategy?.price_source || null,
          accounts,
          symbols,
          target_pnl: formData.target_pnl ? parseFloat(formData.target_pnl) : null,
          capital: formData.capital ? parseFloat(formData.capital) : null,
        });
        showSuccess('Success', 'New strategy created successfully');
      }
      router.push('/features/pnl-strategy');
    } catch (err) {
      const msg = err?.apiError?.message || err?.message || (isUpdateMode ? 'Failed to update strategy' : 'Failed to create strategy');
      showApiError(err);
      setErrors({ submit: msg });
    } finally {
      setIsSubmitting(false);
    }
  };

  const cardStyle = {
    borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
    boxShadow: `0 20px 50px rgba(${theme.primaryRgb}, 0.08)`,
  };

  const isTouched = touched.all;

  if (loading || !strategy) {
    return (
      <div className="space-y-6">
        <AutoPageHeader icon={MdSave} title="Edit Strategy" />
        <div className="flex items-center justify-center py-16">
          <div
            className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200"
            style={{ borderTopColor: theme.primary }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <AutoPageHeader
        icon={MdSave}
        title={isUpdateMode ? 'Update Strategy' : 'Create New Strategy'}
        subtitle={isUpdateMode ? `Updating: ${strategy.strategy_name}` : `Based on: ${strategy.strategy_name}`}
      />

      {errors.submit && (
        <div
          className="p-4 rounded-lg border flex items-center gap-3"
          style={{ background: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.3)' }}
        >
          <MdWarning className="w-5 h-5 text-red-600 shrink-0" />
          <p className="text-sm font-medium text-red-700">{errors.submit}</p>
        </div>
      )}

      <div className="bg-white rounded-2xl p-8 border" style={cardStyle}>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">
                Strategy Name {!isUpdateMode && <span className="text-red-500">*</span>}
              </label>
              {isUpdateMode ? (
                <>
                  <div className="w-full h-12 rounded-xl border-2 border-slate-200 bg-slate-100 px-4 flex items-center text-base text-zinc-700 font-medium">
                    {formData.strategy_name || strategy?.strategy_name || '—'}
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">Strategy name cannot be changed when updating.</p>
                </>
              ) : (
                <>
                  <input
                    type="text"
                    value={formData.strategy_name}
                    onChange={(e) => setField('strategy_name', e.target.value)}
                    placeholder="Enter new strategy name"
                    className={`w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none themed-input-focus ${errors.strategy_name && isTouched ? 'border-red-300 focus:border-red-500' : 'border-slate-200'}`}
                  />
                  {errors.strategy_name && isTouched && (
                    <p className="text-sm text-red-500 mt-1 flex items-center gap-1">
                      <MdWarning className="w-4 h-4" /> {errors.strategy_name}
                    </p>
                  )}
                  <p className="text-xs text-zinc-500 mt-1">Create a new strategy with a new name (based on this inactive one).</p>
                </>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">Bot Name</label>
              <SearchableSelect
                name="bot_name"
                options={[
                  { value: '', label: 'None' },
                  ...activeBots.map((a) => ({ value: a.Agent_name, label: a.Agent_name })),
                ]}
                value={formData.bot_name}
                onChange={(val) => setField('bot_name', val || '')}
                placeholder="Select active bot"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">Exchange</label>
              <div className="w-full h-12 rounded-xl border-2 border-slate-200 bg-slate-100 px-4 flex items-center text-base text-zinc-700 font-medium">
                {strategy.exchange || 'Deribit'}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">Target PnL</label>
              <input
                type="number"
                step="any"
                value={formData.target_pnl}
                onChange={(e) => setField('target_pnl', e.target.value)}
                placeholder="Optional"
                className="w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none border-slate-200 themed-input-focus"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">Capital</label>
              <input
                type="number"
                step="any"
                value={formData.capital}
                onChange={(e) => setField('capital', e.target.value)}
                placeholder="Optional"
                className="w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none border-slate-200 themed-input-focus"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-semibold text-zinc-800">
                Positions <span className="text-red-500">*</span>
              </label>
              <button
                type="button"
                onClick={addRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors hover:opacity-80"
                style={{ background: `rgba(${theme.primaryRgb}, 0.1)`, color: theme.primary }}
              >
                Add Row
              </button>
            </div>

            <div className="grid grid-cols-[1fr_1fr_1fr_40px] gap-3 px-1">
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wide">Currency</span>
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wide">Symbol</span>
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wide">Account</span>
              <span></span>
            </div>

            {rows.map((row) => (
              <div
                key={row.id}
                className="grid grid-cols-[1fr_1fr_1fr_40px] gap-3 items-start p-3 rounded-xl border border-slate-200 bg-slate-50/30"
              >
                <SearchableSelect
                  name={`currency_${row.id}`}
                  options={getCurrencyOptionsForRow(row.currency, staticData.currencies)}
                  value={row.currency}
                  error={errors[`row_${row.id}_currency`]}
                  touched={isTouched}
                  onChange={(val) => handleRowCurrencyChange(row.id, val)}
                  placeholder="Select Currency"
                />
                <SearchableSelect
                  name={`symbol_${row.id}`}
                  options={getSymbolOptionsForRow(row.currency, row.symbol, symbolOptionsMap)}
                  value={row.symbol}
                  error={errors[`row_${row.id}_symbol`]}
                  touched={isTouched}
                  onChange={(val) => handleRowSymbolChange(row.id, val)}
                  placeholder="Select Symbol"
                />
                <SearchableSelect
                  name={`account_${row.id}`}
                  options={accountOptions}
                  value={row.account}
                  error={errors[`row_${row.id}_account`]}
                  touched={isTouched}
                  onChange={(val) => handleRowAccountChange(row.id, val)}
                  placeholder="Select Account"
                />
                <button
                  type="button"
                  onClick={() => removeRow(row.id)}
                  disabled={rows.length <= 1}
                  className={`mt-0.5 w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${rows.length <= 1
                    ? 'text-zinc-300 cursor-not-allowed'
                    : 'text-red-400 hover:bg-red-50 hover:text-red-600'
                    }`}
                >
                  <MdDelete className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          <div
            className="flex items-center justify-end gap-3 pt-4 border-t"
            style={{ borderColor: `rgba(${theme.primaryRgb}, 0.15)` }}
          >
            <ThemedButton
              type="button"
              variant="secondary"
              onClick={() => router.push('/features/pnl-strategy')}
              disabled={isSubmitting}
              leftIcon={<MdClose className="w-5 h-5" />}
            >
              Cancel
            </ThemedButton>
            <ThemedButton
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              leftIcon={<MdSave className="w-5 h-5" />}
            >
              {isSubmitting ? (isUpdateMode ? 'Updating...' : 'Creating...') : (isUpdateMode ? 'Update Strategy' : 'Create New Strategy')}
            </ThemedButton>
          </div>
        </form>
      </div>
    </div>
  );
}
