'use client';

/**
 * ============================================
 * TollGate Engine AGENT - ADD FORM
 * ============================================
 * 
 * Side-by-side layout with:
 * - market feed (Token A configuration)
 * - Simulation Feed (Token B configuration)
 */

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  memo,
  Suspense,
} from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  MdAdd,
  MdCheckCircle,
  MdWarning,
  MdShowChart,
  MdSpeed,
  MdTrendingUp,
  MdSettings,
  MdSwapHoriz,
} from 'react-icons/md';
import { AutoPageHeader } from '../../../components/ui';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';

const DEX_EXCHANGES = ['raydium'];
const isDexExchange = (name) => DEX_EXCHANGES.includes(name?.toLowerCase?.());

/** DexCrossPanel — shown when crossExchangeName is a known DEX */
const DexCrossPanel = memo(({ formData, errors, touched, setField, blurField, accountOptions }) => {
  const [poolsLoading, setPoolsLoading] = useState(false);

  const lastFetchedPoolRef = useRef(null);

  // We fetch tokens when dexPoolId changes
  useEffect(() => {
    if (!formData.dexPoolId || formData.dexPoolId.length < 32) return;
    if (formData.dexPoolId === lastFetchedPoolRef.current) return;

    lastFetchedPoolRef.current = formData.dexPoolId;
    setPoolsLoading(true);
    // Fetch from Raydium API to get detailed type info
    fetch(`https://api-v3.raydium.io/pools/info/ids?ids=${formData.dexPoolId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data && data.success && data.data && data.data.length > 0) {
          const pool = data.data[0];
          setField('tokenA', pool.mintA?.address || '');
          setField('tokenB', pool.mintB?.address || '');

          let pType = 'AMM';
          // Decode raydium types
          if (pool.type === 'Concentrated' || (pool.pooltype && pool.pooltype.includes('Concentrated'))) pType = 'CLMM';
          else if (pool.type === 'Standard' && pool.pooltype && pool.pooltype.includes('Cpmm')) pType = 'CPMM';
          else pType = 'AMM'; // Default AMM / V4

          setField('poolType', pType);
        } else {
          // Fallback to dexscreener API if raydium doesn't find it directly
          return fetch(`https://api.dexscreener.com/latest/dex/pairs/solana/${formData.dexPoolId}`)
            .then((res) => res.json())
            .then((dexData) => {
              if (dexData && dexData.pairs && dexData.pairs[0]) {
                const pair = dexData.pairs[0];
                setField('tokenA', pair.baseToken.address || '');
                setField('tokenB', pair.quoteToken.address || '');

                let pType = 'AMM';
                const lbls = pair.labels || [];
                if (lbls.includes('clmm') || lbls.includes('v3') || lbls.includes('concentrated')) pType = 'CLMM';
                else if (lbls.includes('cpmm')) pType = 'CPMM';

                setField('poolType', pType);
              }
            });
        }
      })
      .catch((err) => console.error("Error fetching pair", err))
      .finally(() => setPoolsLoading(false));

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.dexPoolId]);

  const fieldCls = (name) =>
    `w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none ${errors[name] && touched[name]
      ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
      : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
    }`;

  const Err = ({ name }) =>
    errors[name] && touched[name]
      ? <p className="text-sm text-red-600 animate-in fade-in slide-in-from-top-1">{errors[name]}</p>
      : null;

  return (
    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="md:col-span-2">
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-violet-100 text-violet-700 text-xs font-semibold uppercase tracking-wide">
          <MdSwapHoriz className="w-4 h-4" />
          DEX Swap — {formData.crossExchangeName}
        </span>
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700">
          DEX Pool ID
          {poolsLoading && <span className="ml-2 text-xs text-violet-500 animate-pulse">Loading pair data…</span>}
        </label>
        <input
          type="text"
          placeholder="Enter pool address"
          value={formData.dexPoolId || ''}
          onChange={(e) => setField('dexPoolId', e.target.value)}
          onBlur={() => blurField('dexPoolId')}
          className={fieldCls('dexPoolId')}
        />
        <Err name="dexPoolId" />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700">Token A (Base)</label>
        <input
          type="text"
          placeholder="Token A Address"
          value={formData.tokenA || ''}
          onChange={(e) => setField('tokenA', e.target.value)}
          onBlur={() => blurField('tokenA')}
          className={fieldCls('tokenA')}
        />
        <Err name="tokenA" />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700">Token B (Quote)</label>
        <input
          type="text"
          placeholder="Token B Address"
          value={formData.tokenB || ''}
          onChange={(e) => setField('tokenB', e.target.value)}
          onBlur={() => blurField('tokenB')}
          className={fieldCls('tokenB')}
        />
        <Err name="tokenB" />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700">Wallet / Trade Account</label>
        <select
          value={formData.crossTradeAccount || ''}
          onChange={(e) => setField('crossTradeAccount', e.target.value)}
          className={`${fieldCls('crossTradeAccount')} cursor-pointer ${!formData.crossTradeAccount ? 'text-zinc-400' : 'text-zinc-900'}`}
        >
          <option value="">Select account</option>
          {accountOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <Err name="crossTradeAccount" />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700">Buy Amount</label>
        <input
          type="number"
          placeholder="Enter buy amount"
          value={formData.buyAmount || ''}
          onChange={(e) => { const v = e.target.value; if (v === '' || /^-?\d*\.?\d{0,10}$/.test(v)) setField('buyAmount', v); }}
          onBlur={() => blurField('buyAmount')}
          onWheel={(e) => e.currentTarget.blur()}
          className={fieldCls('buyAmount')}
        />
        <Err name="buyAmount" />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700">Sell Amount</label>
        <input
          type="number"
          placeholder="Enter sell amount"
          value={formData.sellAmount || ''}
          onChange={(e) => { const v = e.target.value; if (v === '' || /^-?\d*\.?\d{0,10}$/.test(v)) setField('sellAmount', v); }}
          onBlur={() => blurField('sellAmount')}
          onWheel={(e) => e.currentTarget.blur()}
          className={fieldCls('sellAmount')}
        />
        <Err name="sellAmount" />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700">Slippage Tolerance (%)</label>
        <input
          type="number"
          placeholder="e.g. 0.5"
          value={formData.dexSlippage || ''}
          onChange={(e) => { const v = e.target.value; if (v === '' || /^-?\d*\.?\d{0,10}$/.test(v)) setField('dexSlippage', v); }}
          onBlur={() => blurField('dexSlippage')}
          onWheel={(e) => e.currentTarget.blur()}
          className={fieldCls('dexSlippage')}
        />
        <Err name="dexSlippage" />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700">Priority Fee</label>
        <input
          type="number"
          placeholder="Enter priority fee"
          value={formData.priorityFee || ''}
          onChange={(e) => { const v = e.target.value; if (v === '' || /^-?\d*\.?\d{0,10}$/.test(v)) setField('priorityFee', v); }}
          onBlur={() => blurField('priorityFee')}
          onWheel={(e) => e.currentTarget.blur()}
          className={fieldCls('priorityFee')}
        />
        <Err name="priorityFee" />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-zinc-700">DEX Pool Type</label>
        <select
          value={formData.poolType || ''}
          onChange={(e) => setField('poolType', e.target.value)}
          className={`${fieldCls('poolType')} cursor-pointer ${!formData.poolType ? 'text-zinc-400' : 'text-zinc-900'}`}
        >
          <option value="">Select pool type</option>
          <option value="AMM">AMM</option>
          <option value="CLMM">CLMM</option>
          <option value="CPMM">CPMM</option>
        </select>
        <Err name="poolType" />
      </div>

      <div className="col-span-1 md:col-span-2 space-y-4">
        <label className="flex items-center gap-3 cursor-pointer p-4 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 transition-colors">
          <input
            type="checkbox"
            checked={!!formData.bundle}
            onChange={(e) => setField('bundle', e.target.checked)}
            className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm font-medium text-zinc-800">Enable Bundle Orders</span>
        </label>
      </div>

      {formData.bundle && (
        <>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-zinc-700">No. of Buys (Bundle)</label>
            <input
              type="number"
              placeholder="e.g. 5"
              value={formData.noOfBuys || ''}
              onChange={(e) => { const v = e.target.value; if (v === '' || /^\d+$/.test(v)) setField('noOfBuys', v); }}
              onBlur={() => blurField('noOfBuys')}
              onWheel={(e) => e.currentTarget.blur()}
              className={fieldCls('noOfBuys')}
            />
            <Err name="noOfBuys" />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-zinc-700">No. of Sells (Bundle)</label>
            <input
              type="number"
              placeholder="e.g. 5"
              value={formData.noOfSells || ''}
              onChange={(e) => { const v = e.target.value; if (v === '' || /^\d+$/.test(v)) setField('noOfSells', v); }}
              onBlur={() => blurField('noOfSells')}
              onWheel={(e) => e.currentTarget.blur()}
              className={fieldCls('noOfSells')}
            />
            <Err name="noOfSells" />
          </div>
        </>
      )}

    </div>
  );
});
DexCrossPanel.displayName = 'DexCrossPanel';
/* ── END NEW ─────────────────────────────────────────────────────────────── */

/* -------------------------------------------------------------------------- */
/*  MEMOIZED INPUT COMPONENTS                                                 */
/* -------------------------------------------------------------------------- */
const Input = memo(({ name, label, type = 'text', placeholder = '', value, error, touched, onChange, onBlur }) => {
  const isNumber = type === 'number';
  return (
    <div className="space-y-2">
      <label htmlFor={name} className="block text-sm font-medium text-zinc-700">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          if (isNumber) {
            const v = e.target.value;
            if (v === '' || /^-?\d*\.?\d{0,10}$/.test(v)) onChange(v);
          } else {
            onChange(e.target.value);
          }
        }}
        onBlur={() => onBlur(name)}
        onWheel={isNumber ? (e) => e.currentTarget.blur() : undefined}
        onKeyDown={
          isNumber
            ? (e) => {
              if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                e.preventDefault();
              }
            }
            : undefined
        }
        className={`w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none ${error && touched
          ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
          : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
          }`}
        autoComplete="off"
      />
      {error && touched && (
        <p className="text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
          {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

const Select = memo(({ name, label, options, value, error, touched, onChange }) => (
  <div className="space-y-2">
    <label htmlFor={name} className="block text-sm font-medium text-zinc-700">
      {label}
    </label>
    <select
      id={name}
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all focus:bg-white focus:outline-none cursor-pointer ${error && touched
        ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
        : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
        } ${!value ? 'text-zinc-400' : 'text-zinc-900'}`}
    >
      <option value="">Select {label}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
    {error && touched && (
      <p className="text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
        {error}
      </p>
    )}
  </div>
));

Select.displayName = 'Select';

/* ── NEW: Toggle checkbox ── */
const Checkbox = memo(({ name, label, value, onChange }) => (
  <div className="flex items-center gap-3">
    <div className="relative" onClick={() => onChange(!value)}>
      <div className={`w-11 h-6 rounded-full cursor-pointer transition-colors ${value ? 'bg-blue-500' : 'bg-slate-200'}`}>
        <div className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${value ? 'translate-x-5' : 'translate-x-0'}`} />
      </div>
    </div>
    <label className="text-sm font-medium text-zinc-700 cursor-pointer" onClick={() => onChange(!value)}>
      {label}
    </label>
  </div>
));
Checkbox.displayName = 'Checkbox';

const SearchableSelect = memo(({ name, label, options, value, error, touched, onChange }) => {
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
    return options.filter((o) =>
      o.label?.toLowerCase().startsWith(term) || o.value?.toLowerCase().startsWith(term)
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
    if (highlightedIndex >= 0 && optionRefs.current[highlightedIndex] && dropdownRef.current) {
      const optionElement = optionRefs.current[highlightedIndex];
      const dropdownElement = dropdownRef.current;

      const optionTop = optionElement.offsetTop;
      const optionBottom = optionElement.offsetTop + optionElement.offsetHeight;
      const dropdownTop = dropdownElement.scrollTop;
      const dropdownBottom = dropdownTop + dropdownElement.offsetHeight;

      if (optionTop < dropdownTop) {
        dropdownElement.scrollTop = optionTop;
      } else if (optionBottom > dropdownBottom) {
        dropdownElement.scrollTop = optionBottom - dropdownElement.offsetHeight;
      }
    }
  }, [highlightedIndex]);

  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setSearchTerm(newValue);
    setIsOpen(true);
    setHighlightedIndex(-1);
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
        setHighlightedIndex((prev) => prev < filteredOptions.length - 1 ? prev + 1 : prev);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => prev > 0 ? prev - 1 : -1);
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

  const handleSelect = (optionValue) => {
    onChange(optionValue);
    setIsOpen(false);
    setHighlightedIndex(-1);
    setSearchTerm('');
  };

  const handleInputClick = () => {
    if (!isOpen) {
      setIsOpen(true);
      setSearchTerm('');
      setHighlightedIndex(-1);
    }
  };

  return (
    <div className="space-y-2" ref={containerRef}>
      <label htmlFor={name} className="block text-sm font-medium text-zinc-700">
        {label}
      </label>
      <div className="relative">
        <div className="relative">
          <input
            ref={inputRef}
            type="text"
            value={displayValue}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            onClick={handleInputClick}
            onKeyDown={handleKeyDown}
            placeholder={!value ? `Select ${label}` : ''}
            className={`w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 pr-10 text-base transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none ${error && touched
              ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
              : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
              } ${!value && !isOpen ? 'text-zinc-400' : 'text-zinc-900'}`}
            autoComplete="off"
          />
          <svg
            className={`absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400 pointer-events-none transition-transform ${isOpen ? 'rotate-180' : ''
              }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        {isOpen && (
          <div className="absolute z-50 w-full mt-1 bg-white border-2 border-slate-200 rounded-xl shadow-lg max-h-60 overflow-hidden">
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
                        ? 'bg-blue-50 text-blue-700 font-medium'
                        : 'text-zinc-700 hover:bg-slate-50'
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
      {error && touched && (
        <p className="text-sm text-red-600 animate-in fade-in slide-in-from-top-1">
          {error}
        </p>
      )}
    </div>
  );
});

SearchableSelect.displayName = 'SearchableSelect';

/* -------------------------------------------------------------------------- */
/*  MAIN COMPONENT                                                            */
/* -------------------------------------------------------------------------- */
function AddQuotingAgentContent() {
  const { theme } = useTheme();
  const { showSuccess, showError, showApiError } = useAlert();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditMode = searchParams.get('edit') === 'true';

  /* -------------------------- FORM STATE -------------------------- */
  const [formData, setFormData] = useState({
    Agent_name: '',
    Agent_type: '',
    // market feed (Token A)
    TokenAExchangeName: '',
    priceSource: '',
    TokenACurrency: '',
    TradeASymbol: '',
    decimalsA: '',
    levels: '',
    // Simulation Feed (Token B)
    TokenBExchangeName: '',
    secondPriceSource: '',
    TokenBCurrency: '',
    TradeBSymbol: '',
    decimalsB: '',
    TradeAccount: '',
    spread: '',
    Sets: '',
    Entryprice: '',
    Bidtickspace: '',
    BidspaceIncrement: '',
    Biddist: '',
    Bidqty: '',
    Askdist: '',
    Askqty: '',
    Asktickspace: '',
    AskspaceIncrement: '',
    bidDirection: '',
    askDirection: '',
    asktargetspread: '',
    bidtargetspread: '',
    revbidDirection: '',
    revaskDirection: '',
    RevBidtickspace: '',
    RevAsktickspace: '',
    // Cross Order
    crossEnabled: false,
    crossExchangeName: '',
    crossTradeAccount: '',
    crossCurrency: '',
    crossTradeSymbol: '',
    crossPriceSource: '',
    crossqty: '',
    crossOrderType: '',
    crossOrderSpread: '',
    crossDecimals: '',
    // ── NEW: DEX cross fields ──────────────────────────────────────
    dexPoolId: '',
    tokenA: '',
    tokenB: '',
    buyAmount: '',
    sellAmount: '',
    dexSlippage: '',
    priorityFee: '',
    poolType: '',
    bundle: false,
    noOfBuys: '',
    noOfSells: '',

    // ── END NEW ───────────────────────────────────────────────────
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  /* -------------------------- STATIC DATA -------------------------- */
  const [staticData, setStaticData] = useState({
    accounts: [],
    currencies: [],
  });

  const [tokenASymbols, setTokenASymbols] = useState([]);
  const [tokenBSymbols, setTokenBSymbols] = useState([]);
  const [crossSymbols, setCrossSymbols] = useState([]);  // ← NEW

  /* -------------------------- FETCH STATIC DATA -------------------------- */
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const [accRes, curRes] = await Promise.allSettled([
        api.getAccounts().catch(() => ({ accounts: [] })),
        api.getDeribitCurrencies().catch(() => ({ currencyList: [] })),
      ]);

      if (cancelled) return;

      let accounts = [];
      if (accRes.status === 'fulfilled' && accRes.value) {
        const accData = accRes.value;
        const accountsArray = accData.accounts || accData.data?.accounts || accData.data || accData;
        if (Array.isArray(accountsArray)) {
          accounts = accountsArray
            .filter(a => a && (a.Trade_Account || a.Trade_Account === ''))
            .map((a) => a.Trade_Account || a)
            .filter(a => a !== undefined && a !== null && a !== '');
        }
      }

      const currencies = curRes.status === 'fulfilled' && curRes.value?.currencyList
        ? curRes.value.currencyList
        : [];

      setStaticData({ accounts, currencies });
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const getAccountOptions = useCallback((selectedValue) => {
    const baseAccounts = (staticData.accounts || []).map((a) => ({ value: a, label: a }));
    if (selectedValue && selectedValue.trim() && !baseAccounts.find(opt => opt.value === selectedValue)) {
      return [{ value: selectedValue, label: selectedValue }, ...baseAccounts];
    }
    return baseAccounts;
  }, [staticData.accounts]);

  /* -------------------------- SYMBOL FETCH FUNCTIONS -------------------------- */
  const fetchSymbols = useCallback(async (source, setFn) => {
    if (!source) return;
    setFn([]);

    const map = {
      binance: api.getBinanceSpotSymbols,
      binanceFut: api.getBinanceUsdMSymbols,
      binanceCoinm: api.getBinanceCoinMSymbols,
      asterdexFut: api.getAsterdexFutSymbols,
      apexPerp: api.getApexSymbols,
    };

    if (source.startsWith('hyperliquid')) {
      const type = source.split('-')[1];
      try {
        const res = await api.getHyperLiqSymbols(type);
        if (res) setFn(res.map((s) => ({ value: s, label: s })));
      } catch (e) {
        console.error(`Symbol fetch error (${source})`, e);
      }
      return;
    }

    if (!map[source] || source === 'deribit') return;

    try {
      const res = await map[source]();
      let symbols = [];
      if (Array.isArray(res)) {
        symbols = res;
      } else if (res && typeof res === 'object') {
        if (Array.isArray(res.symbolList)) symbols = res.symbolList;
        else if (Array.isArray(res.symbols)) symbols = res.symbols;
        else if (Array.isArray(res.data)) symbols = res.data;
        else {
          const arrayKey = Object.keys(res).find(key => Array.isArray(res[key]));
          if (arrayKey) symbols = res[arrayKey];
        }
      }

      symbols = symbols
        .filter(s => s != null && s !== '')
        .map(s => {
          if (typeof s === 'string') return s;
          if (typeof s === 'object' && s !== null) {
            return s.symbol || s.name || s.Symbol || s.Name || String(s);
          }
          return String(s);
        })
        .filter(s => s && s !== '');

      if (symbols.length > 0) {
        setFn(symbols.map((s) => ({ value: s, label: s })));
      }
    } catch (e) {
      console.error(`Symbol fetch error (${source})`, e);
    }
  }, []);

  const fetchDeribitSymbols = useCallback(async (currency, setFn) => {
    if (!currency) return;
    try {
      const res = await api.getDeribitSymbols(currency);
      if (res?.symbolList) {
        setFn(res.symbolList.map((s) => ({ value: s, label: s })));
      }
    } catch (e) {
      console.error('Deribit symbols error', e);
    }
  }, []);

  /* -------------------------- EDIT MODE: Load agent data from sessionStorage -------------------------- */
  useEffect(() => {
    if (!isEditMode || !staticData.accounts) return;
    try {
      const stored = sessionStorage.getItem('editAgentData');
      if (!stored) return;
      const agent = JSON.parse(stored);
      const mapPriceSource = (ps, ex) => {
        if (ps) return ps === 'hyperliquid' ? 'hyperliquid-perp' : ps;
        if (ex === 'hyperliquid') return 'hyperliquid-perp';
        return ps || '';
      };
      const newFormData = {
        Agent_name: agent.Agent_name || '',
        Agent_type: agent.Agent_type || 'dynamic',
        TokenAExchangeName: agent.TokenAExchangeName || '',
        priceSource: mapPriceSource(agent.priceSource, agent.TokenAExchangeName),
        TokenACurrency: agent.TokenACurrency || '',
        TradeASymbol: agent.TradeASymbol || '',
        decimalsA: agent.decimalsA != null ? String(agent.decimalsA) : '',
        levels: agent.levels != null ? String(agent.levels) : '',
        TokenBExchangeName: agent.TokenBExchangeName || '',
        secondPriceSource: mapPriceSource(agent.secondPriceSource, agent.TokenBExchangeName),
        TokenBCurrency: agent.TokenBCurrency || '',
        TradeBSymbol: agent.TradeBSymbol || '',
        decimalsB: agent.decimalsB != null ? String(agent.decimalsB) : '',
        TradeAccount: agent.TradeAccount || '',
        spread: agent.spread != null ? String(agent.spread) : '',
        Sets: agent.Sets != null ? String(agent.Sets) : '',
        Entryprice: '', // always empty in edit; we send null on submit
        Bidtickspace: agent.Bidtickspace != null ? String(agent.Bidtickspace) : '',
        BidspaceIncrement: agent.BidspaceIncrement != null ? String(agent.BidspaceIncrement) : '',
        Biddist: agent.Biddist != null ? String(agent.Biddist) : '',
        Bidqty: agent.Bidqty != null ? String(agent.Bidqty) : '',
        Askdist: agent.Askdist != null ? String(agent.Askdist) : '',
        Askqty: agent.Askqty != null ? String(agent.Askqty) : '',
        Asktickspace: agent.Asktickspace != null ? String(agent.Asktickspace) : '',
        AskspaceIncrement: agent.AskspaceIncrement != null ? String(agent.AskspaceIncrement) : '',
        bidDirection: agent.bidDirection || '',
        askDirection: agent.askDirection || '',
        asktargetspread: agent.asktargetspread != null ? String(agent.asktargetspread) : '',
        bidtargetspread: agent.bidtargetspread != null ? String(agent.bidtargetspread) : '',
        revbidDirection: agent.revbidDirection || '',
        revaskDirection: agent.revaskDirection || '',
        RevBidtickspace: agent.RevBidtickspace != null ? String(agent.RevBidtickspace) : '',
        RevAsktickspace: agent.RevAsktickspace != null ? String(agent.RevAsktickspace) : '',
        // Cross Order
        crossEnabled: agent.crossEnabled || false,
        crossExchangeName: agent.crossExchangeName || '',
        crossTradeAccount: agent.crossTradeAccount || '',
        crossCurrency: agent.crossCurrency || '',
        crossTradeSymbol: agent.crossTradeSymbol || '',
        crossPriceSource: mapPriceSource(agent.crossPriceSource, agent.crossExchangeName),
        crossqty: agent.crossqty != null ? String(agent.crossqty) : '',
        crossOrderType: agent.crossOrderType || '',
        crossOrderSpread: agent.crossOrderSpread != null ? String(agent.crossOrderSpread) : '',
        crossDecimals: agent.crossDecimals != null ? String(agent.crossDecimals) : '',
        // ── NEW: restore DEX fields ───────────────────────────────
        dexPoolId: agent.dexPoolId || '',
        tokenA: agent.tokenA || '',
        tokenB: agent.tokenB || '',
        buyAmount: agent.buyAmount != null ? String(agent.buyAmount) : '',
        sellAmount: agent.sellAmount != null ? String(agent.sellAmount) : '',
        dexSlippage: agent.dexSlippage != null ? String(agent.dexSlippage) : '',
        priorityFee: agent.priorityFee != null ? String(agent.priorityFee) : '',
        poolType: agent.poolType || '',
        bundle: agent.bundle || false,
        noOfBuys: agent.noOfBuys != null ? String(agent.noOfBuys) : '',
        noOfSells: agent.noOfSells != null ? String(agent.noOfSells) : '',

        // ── END NEW ───────────────────────────────────────────────
      };
      setFormData(newFormData);
      if (newFormData.priceSource) fetchSymbols(newFormData.priceSource, setTokenASymbols);
      if (newFormData.secondPriceSource) fetchSymbols(newFormData.secondPriceSource, setTokenBSymbols);
      if (agent.TokenAExchangeName === 'deribit' && agent.TokenACurrency) fetchDeribitSymbols(agent.TokenACurrency, setTokenASymbols);
      if (agent.TokenBExchangeName === 'deribit' && agent.TokenBCurrency) fetchDeribitSymbols(agent.TokenBCurrency, setTokenBSymbols);
      // Cross edit-mode symbol restore
      if (newFormData.crossPriceSource) fetchSymbols(newFormData.crossPriceSource, setCrossSymbols);
      if (agent.crossExchangeName === 'deribit' && agent.crossCurrency) fetchDeribitSymbols(agent.crossCurrency, setCrossSymbols);
      sessionStorage.removeItem('editAgentData');
      showSuccess('Edit mode', `Agent "${agent.Agent_name}" configuration loaded. Change Agent Name to create a new agent.`);
    } catch (err) {
      console.error('Error loading edit data:', err);
      showError('Failed to load agent configuration.');
      sessionStorage.removeItem('editAgentData');
    }
  }, [isEditMode, staticData.accounts, fetchSymbols, fetchDeribitSymbols, showSuccess, showError]);

  /* -------------------------- VALIDATION -------------------------- */
  const validateField = useCallback((name, value) => {
    const f = formData;
    const isTokenADer = f.priceSource === 'deribit';
    const isTokenBDer = f.secondPriceSource === 'deribit';
    const isTokenAHyper = f.priceSource?.startsWith('hyperliquid');
    const isTokenBHyper = f.secondPriceSource?.startsWith('hyperliquid');
    const isCrossDer = f.crossPriceSource === 'deribit';
    const isCrossHyper = f.crossPriceSource?.startsWith('hyperliquid');
    const cx = f.crossEnabled;
    // ── NEW ──────────────────────────────────────────────────────────
    const isCDex = isDexExchange(f.crossExchangeName);
    // ── END NEW ──────────────────────────────────────────────────────

    switch (name) {
      case 'Agent_name':
        if (!value?.trim()) return 'Agent name is required';
        if (value.length < 3) return 'Must be at least 3 characters';
        return;
      case 'TokenAExchangeName':
      case 'TokenBExchangeName':
      case 'priceSource':
      case 'secondPriceSource':
      case 'TradeAccount':
        if (!value) return 'This field is required';
        return;
      case 'TradeASymbol':
      case 'TradeBSymbol':
        if (!value) return 'Symbol is required';
        return;
      case 'TokenACurrency':
        if (isTokenADer && !value) return 'Currency is required for Deribit';
        return;
      case 'TokenBCurrency':
        if (isTokenBDer && !value) return 'Currency is required for Deribit';
        return;
      case 'levels':
      case 'spread':
      // case 'Entryprice':
      case 'Bidtickspace':
      case 'BidspaceIncrement':
      case 'Biddist':
      case 'Bidqty':
      case 'Askdist':
      case 'Askqty':
      case 'Asktickspace':
      case 'AskspaceIncrement':
        if (!value) return 'This field is required';
        if (parseFloat(value) < 0) return 'Must be 0 or greater';

        return;
      case 'RevBidtickspace':
      case 'RevAsktickspace':
        if (value && parseFloat(value) < 0) return 'Must be 0 or greater';
        return;
      case 'asktargetspread':
      case 'bidtargetspread':
        if (value && parseFloat(value) < 0) return 'Must be 0 or greater';
        return;
      case 'Sets':
        if (!value) return 'This field is required';
        if (parseInt(value) < 0) return 'Must be 0 or greater';

        return;
      case 'decimalsA':
        if (isTokenAHyper && !value) return 'Decimals A is required for Hyperliquid';
        return;
      case 'decimalsB':
        if (isTokenBHyper && !value) return 'Decimals B is required for Hyperliquid';
        return;
      // ── Cross validations ──
      case 'crossPriceSource':
        if (cx && !isCDex && !value) return 'Cross price source is required';
        return;
      case 'crossExchangeName':
        if (cx && !value) return 'Cross exchange name is required';
        return;
      case 'crossTradeAccount':
        if (cx && !value) return 'Trade account is required';
        return;
      case 'crossTradeSymbol':
        if (cx && !isCDex && !value) return 'Cross symbol is required';
        return;
      case 'crossCurrency':
        if (cx && !isCDex && isCrossDer && !value) return 'Currency is required for Deribit';
        return;
      case 'crossDecimals':
        if (cx && !isCDex && isCrossHyper && !value) return 'Decimals is required for Hyperliquid';
        return;
      case 'crossqty':
        if (cx && !isCDex && !value) return 'Cross quantity is required';
        if (cx && !isCDex && value && parseFloat(value) < 0) return 'Must be 0 or greater';
        return;
      case 'crossOrderType':
        if (cx && !isCDex && !value) return 'Cross order type is required';
        return;
      case 'crossOrderSpread':
        if (cx && !isCDex && f.crossOrderType === 'LIMIT' && !value) return 'Required for LIMIT orders';
        if (cx && !isCDex && f.crossOrderType === 'LIMIT' && value && parseFloat(value) < 0) return 'Must be 0 or greater';
        return;
      // ── NEW: DEX validations ──────────────────────────────────────
      case 'dexPoolId':
        if (cx && isCDex && !value) return 'DEX pool ID is required';
        return;
      case 'tokenA':
        if (cx && isCDex && f.dexPoolId && !value) return 'Token A is required';
        return;
      case 'tokenB':
        if (cx && isCDex && f.dexPoolId && !value) return 'Token B is required';
        return;
      case 'buyAmount':
        if (cx && isCDex && value && parseFloat(value) < 0) return 'Must be 0 or greater';
        return;
      case 'sellAmount':
        if (cx && isCDex && value && parseFloat(value) < 0) return 'Must be 0 or greater';
        return;
      case 'dexSlippage':
        if (cx && isCDex && !value) return 'Slippage is required';
        if (cx && isCDex && value && (parseFloat(value) < 0 || parseFloat(value) > 100)) return 'Must be between 0 and 100';
        return;
      case 'priorityFee':
        if (cx && isCDex && f.priorityFee && parseFloat(value) < 0) return 'Must be 0 or greater';
        return;
      case 'poolType':
        if (cx && isCDex && !value) return 'Pool type is required';
        return;
      case 'noOfBuys':
        if (cx && isCDex && f.bundle && !value) return 'Required when bundle enabled';
        return;
      case 'noOfSells':
        if (cx && isCDex && f.bundle && !value) return 'Required when bundle enabled';
        return;
      // ── END NEW ───────────────────────────────────────────────────
      default:
        return;
    }
  }, [formData]);

  /* -------------------------- HANDLERS -------------------------- */
  const setField = useCallback((name, value) => {
    setFormData((p) => ({ ...p, [name]: value }));
    setTouched((t) => {
      if (t[name]) {
        const err = validateField(name, value);
        setErrors((e) => ({ ...e, [name]: err }));
      }
      return t;
    });
  }, [validateField]);

  const blurField = useCallback((name) => {
    setTouched((t) => ({ ...t, [name]: true }));
    const err = validateField(name, formData[name]);
    setErrors((e) => ({ ...e, [name]: err }));
  }, [formData, validateField]);

  const onPriceSourceChange = useCallback((value) => {
    setFormData((p) => ({
      ...p,
      priceSource: value,
      TradeASymbol: '',
      TokenAExchangeName: value === 'binanceFut' || value === 'binance' || value === 'binanceCoinm' ? 'binance' :
        value?.startsWith('hyperliquid') ? 'hyperliquid' :
          value === 'deribit' ? 'deribit' :
            value === 'asterdexFut' ? 'asterdex' :
              value === 'apexPerp' ? 'apex' : '',
      TokenACurrency: '',
    }));
    setTokenASymbols([]);
    if (value !== 'deribit') fetchSymbols(value, setTokenASymbols);
  }, [fetchSymbols]);

  const onSecondPriceSourceChange = useCallback((value) => {
    setFormData((p) => ({
      ...p,
      secondPriceSource: value,
      TradeBSymbol: '',
      TokenBExchangeName: value === 'binanceFut' || value === 'binance' || value === 'binanceCoinm' ? 'binance' :
        value?.startsWith('hyperliquid') ? 'hyperliquid' :
          value === 'deribit' ? 'deribit' :
            value === 'asterdexFut' ? 'asterdex' :
              value === 'apexPerp' ? 'apex' : '',
      TokenBCurrency: '',
    }));
    setTokenBSymbols([]);
    if (value !== 'deribit') fetchSymbols(value, setTokenBSymbols);
  }, [fetchSymbols]);

  const onTokenACurrencyChange = useCallback((value) => {
    setFormData((p) => ({ ...p, TokenACurrency: value, TradeASymbol: '' }));
    setTokenASymbols([]);
    fetchDeribitSymbols(value, setTokenASymbols);
  }, [fetchDeribitSymbols]);

  const onTokenBCurrencyChange = useCallback((value) => {
    setFormData((p) => ({ ...p, TokenBCurrency: value, TradeBSymbol: '' }));
    setTokenBSymbols([]);
    fetchDeribitSymbols(value, setTokenBSymbols);
  }, [fetchDeribitSymbols]);

  // ── NEW: Cross handlers ──
  const onCrossPriceSourceChange = useCallback((value) => {
    setFormData((p) => ({
      ...p,
      crossPriceSource: value,
      crossTradeSymbol: '',
      crossExchangeName: value === 'binanceFut' || value === 'binance' || value === 'binanceCoinm' ? 'binance' :
        value?.startsWith('hyperliquid') ? 'hyperliquid' :
          value === 'deribit' ? 'deribit' :
            value === 'asterdexFut' ? 'asterdex' :
              value === 'apexPerp' ? 'apex' : '',
      crossCurrency: '',
      crossDecimals: '',
    }));
    setCrossSymbols([]);
    if (value !== 'deribit') fetchSymbols(value, setCrossSymbols);
  }, [fetchSymbols]);

  const onCrossCurrencyChange = useCallback((value) => {
    setFormData((p) => ({ ...p, crossCurrency: value, crossTradeSymbol: '' }));
    setCrossSymbols([]);
    fetchDeribitSymbols(value, setCrossSymbols);
  }, [fetchDeribitSymbols]);

  // ── NEW: handler for manually typing crossExchangeName ───────────
  const onCrossExchangeNameChange = useCallback((value) => {
    const willBeDex = isDexExchange(value);
    const wasDex = isDexExchange(formData.crossExchangeName);
    setFormData((p) => ({
      ...p,
      crossExchangeName: value,
      // switching TO dex → clear CEX-only fields
      ...(willBeDex && !wasDex ? {
        crossPriceSource: '', crossTradeSymbol: '',
        crossCurrency: '', crossDecimals: '',
        crossqty: '', crossOrderType: '', crossOrderSpread: '',
      } : {}),
      // switching AWAY from dex → clear DEX fields
      ...(!willBeDex && wasDex ? {
        dexPoolId: '', tokenA: '', tokenB: '',
        buyAmount: '', sellAmount: '', dexSlippage: '', priorityFee: '', poolType: '',
        bundle: false, noOfBuys: '', noOfSells: '',
      } : {}),
    }));
    if (!willBeDex) setCrossSymbols([]);
  }, [formData.crossExchangeName]);
  // ── END NEW ───────────────────────────────────────────────────────

  /* -------------------------- SUBMIT -------------------------- */
  const submitTimer = useRef(null);

  useEffect(() => {
    return () => {
      if (submitTimer.current) clearTimeout(submitTimer.current);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const allTouched = Object.keys(formData).reduce((a, k) => ({ ...a, [k]: true }), {});
    setTouched(allTouched);

    const newErrs = {};
    Object.entries(formData).forEach(([k, v]) => {
      const err = validateField(k, v);
      if (err) newErrs[k] = err;
    });
    setErrors(newErrs);

    if (Object.keys(newErrs).length) {
      setErrorMessage('Please fix all validation errors before submitting');
      showError('Validation Error', 'Please fix all validation errors before submitting');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const isHyperliquidSelected =
        formData.priceSource?.startsWith('hyperliquid') ||
        formData.secondPriceSource?.startsWith('hyperliquid');
      const isCrossHyper = formData.crossPriceSource?.startsWith('hyperliquid');
      const cx = formData.crossEnabled;
      // ── NEW ──────────────────────────────────────────────────────
      const isCDex = isDexExchange(formData.crossExchangeName);
      // ── END NEW ──────────────────────────────────────────────────

      const parsed = {
        ...formData,
        levels: formData.levels ? parseFloat(formData.levels) : null,
        spread: formData.spread ? parseFloat(formData.spread) : null,
        Sets: formData.Sets ? parseInt(formData.Sets) : null,
        // Entryprice: isEditMode ? null : (formData.Entryprice ? parseFloat(formData.Entryprice) : null),
        Entryprice: formData.Entryprice?.toString().trim() !== '' ? parseFloat(formData.Entryprice) : null,
        Bidtickspace: formData.Bidtickspace ? parseFloat(formData.Bidtickspace) : null,
        BidspaceIncrement: formData.BidspaceIncrement ? parseFloat(formData.BidspaceIncrement) : null,
        Biddist: formData.Biddist ? parseFloat(formData.Biddist) : null,
        Bidqty: formData.Bidqty ? parseFloat(formData.Bidqty) : null,
        bidtargetspread: (formData.Agent_type === 'dynamicV2' || formData.Agent_type === 'dynamicV3') && formData.bidtargetspread ? parseFloat(formData.bidtargetspread) : null,
        Askdist: formData.Askdist ? parseFloat(formData.Askdist) : null,
        Askqty: formData.Askqty ? parseFloat(formData.Askqty) : null,
        asktargetspread: (formData.Agent_type === 'dynamicV2' || formData.Agent_type === 'dynamicV3') && formData.asktargetspread ? parseFloat(formData.asktargetspread) : null,
        Asktickspace: formData.Asktickspace ? parseFloat(formData.Asktickspace) : null,
        AskspaceIncrement: formData.AskspaceIncrement ? parseFloat(formData.AskspaceIncrement) : null,
        revbidDirection: formData.Agent_type === 'dynamicV3' && formData.revbidDirection ? formData.revbidDirection : null,
        revaskDirection: formData.Agent_type === 'dynamicV3' && formData.revaskDirection ? formData.revaskDirection : null,
        RevBidtickspace: formData.Agent_type === 'dynamicV3' && formData.RevBidtickspace ? parseFloat(formData.RevBidtickspace) : null,
        RevAsktickspace: formData.Agent_type === 'dynamicV3' && formData.RevAsktickspace ? parseFloat(formData.RevAsktickspace) : null,
        decimalsA: isHyperliquidSelected && formData.decimalsA ? parseInt(formData.decimalsA) : null,
        decimalsB: isHyperliquidSelected && formData.decimalsB ? parseInt(formData.decimalsB) : null,
        priceSource: formData.priceSource?.startsWith('hyperliquid') ? 'hyperliquid' : formData.priceSource,
        secondPriceSource: formData.secondPriceSource?.startsWith('hyperliquid') ? 'hyperliquid' : formData.secondPriceSource,
        // ── Cross fields ──
        crossEnabled: formData.crossEnabled,
        crossExchangeName: cx ? formData.crossExchangeName : null,
        crossTradeAccount: cx ? formData.crossTradeAccount : null,
        crossCurrency: cx && !isCDex && formData.crossPriceSource === 'deribit' ? formData.crossCurrency : null,
        crossTradeSymbol: cx && !isCDex ? formData.crossTradeSymbol : null,
        crossPriceSource: cx && !isCDex ? (formData.crossPriceSource?.startsWith('hyperliquid') ? 'hyperliquid' : formData.crossPriceSource) : null,
        crossqty: cx && !isCDex && formData.crossqty ? parseFloat(formData.crossqty) : null,
        crossOrderType: cx && !isCDex ? formData.crossOrderType : null,
        crossOrderSpread: cx && !isCDex && formData.crossOrderType === 'LIMIT' && formData.crossOrderSpread ? parseFloat(formData.crossOrderSpread) : null,
        crossDecimals: cx && !isCDex && isCrossHyper && formData.crossDecimals ? parseInt(formData.crossDecimals) : null,
        // ── NEW: DEX payload ──────────────────────────────────────
        dexPoolId: cx && isCDex ? formData.dexPoolId : null,
        tokenA: cx && isCDex ? formData.tokenA : null,
        tokenB: cx && isCDex ? formData.tokenB : null,
        buyAmount: cx && isCDex && formData.buyAmount ? parseFloat(formData.buyAmount) : null,
        sellAmount: cx && isCDex && formData.sellAmount ? parseFloat(formData.sellAmount) : null,
        dexSlippage: cx && isCDex && formData.dexSlippage ? parseFloat(formData.dexSlippage) : null,
        priorityFee: cx && isCDex && formData.priorityFee ? parseFloat(formData.priorityFee) : null,
        poolType: cx && isCDex ? formData.poolType : null,
        bundle: cx && isCDex ? !!formData.bundle : false,
        noOfBuys: cx && isCDex && formData.bundle && formData.noOfBuys ? parseInt(formData.noOfBuys) : null,
        noOfSells: cx && isCDex && formData.bundle && formData.noOfSells ? parseInt(formData.noOfSells) : null,
        // ── END NEW ───────────────────────────────────────────────
      };

      const resp = await api.addQuotingAgent(parsed);
      if (!resp) throw new Error('No response');

      setSuccessMessage('Quoting Agent added successfully!');
      showSuccess('Success!', 'TollGate Engine Agent has been created successfully.');

      if (submitTimer.current) clearTimeout(submitTimer.current);
      submitTimer.current = setTimeout(() => {
        router.push('/features/tollGateEngine');
      }, 1500);
    } catch (err) {
      const msg = err.apiError?.message || err.response?.data?.error || err.message || 'Failed to add agent. Please try again.';
      setErrorMessage(msg);
      showApiError(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  /* -------------------------- PRICE SOURCE OPTIONS -------------------------- */
  const priceSourceOptions = [
    { value: 'binanceFut', label: 'Binance Futures' },
    { value: 'binance', label: 'Binance Spot' },
    { value: 'binanceCoinm', label: 'Binance CoinM' },
    { value: 'deribit', label: 'Deribit' },
    { value: 'hyperliquid-perp', label: 'Hyperliquid Perpetual' },
    { value: 'hyperliquid-spot', label: 'Hyperliquid Spot' },
    { value: 'asterdexFut', label: 'Aster' },
    { value: 'apexPerp', label: 'Apex' },
  ];

  const directionOptions = [
    { value: 'increment', label: 'Increment' },
    { value: 'decrement', label: 'Decrement' },
  ];

  const orderTypeOptions = [
    { value: 'LIMIT', label: 'Limit' },
    { value: 'MARKET', label: 'Market' },
  ];

  // ── NEW: derived flag used in JSX ────────────────────────────────
  const isCrossDex = isDexExchange(formData.crossExchangeName);
  // ── END NEW ───────────────────────────────────────────────────────

  /* -------------------------- RENDER -------------------------- */
  return (
    <div className="flex flex-col gap-6">
      <div className="p-6">
        <AutoPageHeader
          title="Add TollGate Agent"
          subtitle="Configure market making parameters with Source and Target feeds"
          icon={MdAdd}
        />

        <div className="mx-auto max-w-7xl mt-6">
          <form onSubmit={handleSubmit}>
            {/* Messages */}
            {successMessage && (
              <div className="mb-6 rounded-xl bg-green-50 border border-green-200 p-4 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center gap-2">
                  <MdCheckCircle className="w-5 h-5 text-green-600" />
                  <p className="text-sm font-medium text-green-800">{successMessage}</p>
                </div>
              </div>
            )}
            {errorMessage && (
              <div className="mb-6 rounded-xl bg-red-50 border border-red-200 p-4 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center gap-2">
                  <MdWarning className="w-5 h-5 text-red-600" />
                  <p className="text-sm font-medium text-red-800">{errorMessage}</p>
                </div>
              </div>
            )}

            {/* Agent Name Section */}
            <div className="mb-6 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <div
                  className="p-2 rounded-lg"
                  style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                >
                  <MdSettings className="w-5 h-5" style={{ color: theme.primary }} />
                </div>
                <h3 className="text-lg font-semibold text-zinc-800">Agent Configuration</h3>
              </div>
              <div className="max-w-2xl grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  name="Agent_name"
                  label="Agent Name"
                  value={formData.Agent_name}
                  error={errors.Agent_name}
                  touched={touched.Agent_name}
                  onChange={(v) => setField('Agent_name', v)}
                  onBlur={blurField}
                  placeholder="Enter a unique agent name"
                />
                <Select
                  name="Agent_type"
                  label="Agent Type"
                  options={[
                    { value: 'dynamic', label: 'Dynamic' },
                    { value: 'dynamicV2', label: 'Dynamic V2' },
                    { value: 'dynamicV3', label: 'Dynamic V3' },
                    { value: 'static', label: 'Standard' },
                  ]}
                  value={formData.Agent_type}
                  error={errors.Agent_type}
                  touched={touched.Agent_type}
                  onChange={(v) => setField('Agent_type', v)}
                />
              </div>
            </div>

            {/* Side-by-Side Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Source Feed (Token A) */}
              <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
                <div
                  className="px-6 py-4 border-b border-slate-200"
                  style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.05)` }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="p-2 rounded-lg"
                      style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                    >
                      <MdShowChart className="w-5 h-5" style={{ color: theme.primary }} />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-zinc-800">Source Feed</h3>
                      <p className="text-sm text-zinc-500">Token A Configuration</p>
                    </div>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <Select
                    name="priceSource"
                    label="Price Source"
                    options={priceSourceOptions}
                    value={formData.priceSource}
                    error={errors.priceSource}
                    touched={touched.priceSource}
                    onChange={onPriceSourceChange}
                  />

                  <Input
                    name="TokenAExchangeName"
                    label="Exchange Name"
                    value={formData.TokenAExchangeName}
                    error={errors.TokenAExchangeName}
                    touched={touched.TokenAExchangeName}
                    onChange={(v) => setField('TokenAExchangeName', v)}
                    onBlur={blurField}
                    placeholder="Auto-filled from price source"
                  />

                  {formData.priceSource === 'deribit' && (
                    <Select
                      name="TokenACurrency"
                      label="Currency"
                      options={staticData.currencies.map((c) => ({ value: c, label: c }))}
                      value={formData.TokenACurrency}
                      error={errors.TokenACurrency}
                      touched={touched.TokenACurrency}
                      onChange={onTokenACurrencyChange}
                    />
                  )}

                  <SearchableSelect
                    name="TradeASymbol"
                    label="Symbol"
                    options={tokenASymbols}
                    value={formData.TradeASymbol}
                    error={errors.TradeASymbol}
                    touched={touched.TradeASymbol}
                    onChange={(v) => setField('TradeASymbol', v)}
                  />

                  {formData.priceSource?.startsWith('hyperliquid') && (
                    <Input
                      name="decimalsA"
                      label="Decimals"
                      type="number"
                      value={formData.decimalsA}
                      error={errors.decimalsA}
                      touched={touched.decimalsA}
                      onChange={(v) => setField('decimalsA', v)}
                      onBlur={blurField}
                      placeholder="Enter decimal precision"
                    />
                  )}

                  <Input
                    name="levels"
                    label="Levels"
                    type="number"
                    value={formData.levels}
                    error={errors.levels}
                    touched={touched.levels}
                    onChange={(v) => setField('levels', v)}
                    onBlur={blurField}
                    placeholder="Number of price levels"
                  />
                </div>
              </div>

              {/* Target Feed (Token B) */}
              <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
                <div className="px-6 py-4 border-b border-slate-200 bg-emerald-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-100">
                      <MdSpeed className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-zinc-800">Target Feed</h3>
                      <p className="text-sm text-zinc-500">Token B Configuration</p>
                    </div>
                  </div>
                </div>
                <div className="p-6 space-y-4">
                  <Select
                    name="secondPriceSource"
                    label="Price Source"
                    options={priceSourceOptions}
                    value={formData.secondPriceSource}
                    error={errors.secondPriceSource}
                    touched={touched.secondPriceSource}
                    onChange={onSecondPriceSourceChange}
                  />

                  <Input
                    name="TokenBExchangeName"
                    label="Exchange Name"
                    value={formData.TokenBExchangeName}
                    error={errors.TokenBExchangeName}
                    touched={touched.TokenBExchangeName}
                    onChange={(v) => setField('TokenBExchangeName', v)}
                    onBlur={blurField}
                    placeholder="Auto-filled from price source"
                  />

                  {formData.secondPriceSource === 'deribit' && (
                    <Select
                      name="TokenBCurrency"
                      label="Currency"
                      options={staticData.currencies.map((c) => ({ value: c, label: c }))}
                      value={formData.TokenBCurrency}
                      error={errors.TokenBCurrency}
                      touched={touched.TokenBCurrency}
                      onChange={onTokenBCurrencyChange}
                    />
                  )}

                  <SearchableSelect
                    name="TradeBSymbol"
                    label="Symbol"
                    options={tokenBSymbols}
                    value={formData.TradeBSymbol}
                    error={errors.TradeBSymbol}
                    touched={touched.TradeBSymbol}
                    onChange={(v) => setField('TradeBSymbol', v)}
                  />

                  {formData.secondPriceSource?.startsWith('hyperliquid') && (
                    <Input
                      name="decimalsB"
                      label="Decimals"
                      type="number"
                      value={formData.decimalsB}
                      error={errors.decimalsB}
                      touched={touched.decimalsB}
                      onChange={(v) => setField('decimalsB', v)}
                      onBlur={blurField}
                      placeholder="Enter decimal precision"
                    />
                  )}

                  <Select
                    name="TradeAccount"
                    label="Trade Account"
                    options={getAccountOptions(formData.TradeAccount)}
                    value={formData.TradeAccount}
                    error={errors.TradeAccount}
                    touched={touched.TradeAccount}
                    onChange={(v) => setField('TradeAccount', v)}
                  />



                  <Input
                    name="Sets"
                    label="Set Count"
                    type="number"
                    value={formData.Sets}
                    error={errors.Sets}
                    touched={touched.Sets}
                    onChange={(v) => setField('Sets', v)}
                    onBlur={blurField}
                    placeholder="Enter set count"
                  />

                  <Input
                    name="Askdist"
                    label="Ask Distance"
                    type="number"
                    value={formData.Askdist}
                    error={errors.Askdist}
                    touched={touched.Askdist}
                    onChange={(v) => setField('Askdist', v)}
                    onBlur={blurField}
                    placeholder="Enter ask distance"
                  />

                  <Input
                    name="Asktickspace"
                    label="Ask Tick Space"
                    type="number"
                    value={formData.Asktickspace}
                    error={errors.Asktickspace}
                    touched={touched.Asktickspace}
                    onChange={(v) => setField('Asktickspace', v)}
                    onBlur={blurField}
                    placeholder="Enter ask tick space"
                  />

                  <Select
                    name="askDirection"
                    label="Ask Direction"
                    options={directionOptions}
                    value={formData.askDirection}
                    error={errors.askDirection}
                    touched={touched.askDirection}
                    onChange={(v) => setField('askDirection', v)}
                  />

                  <Input
                    name="AskspaceIncrement"
                    label="Ask Space Increment"
                    type="number"
                    value={formData.AskspaceIncrement}
                    error={errors.AskspaceIncrement}
                    touched={touched.AskspaceIncrement}
                    onChange={(v) => setField('AskspaceIncrement', v)}
                    onBlur={blurField}
                    placeholder="Enter ask space increment"
                  />



                  <Input
                    name="Askqty"
                    label="Ask Quantity"
                    type="number"
                    value={formData.Askqty}
                    error={errors.Askqty}
                    touched={touched.Askqty}
                    onChange={(v) => setField('Askqty', v)}
                    onBlur={blurField}
                    placeholder="Enter ask quantity"
                  />

                  {(formData.Agent_type === 'dynamicV2' || formData.Agent_type === 'dynamicV3') && (
                    <Input
                      name="asktargetspread"
                      label="Ask Target Spread"
                      type="number"
                      value={formData.asktargetspread}
                      error={errors.asktargetspread}
                      touched={touched.asktargetspread}
                      onChange={(v) => setField('asktargetspread', v)}
                      onBlur={blurField}
                      placeholder="Enter ask target spread "
                    />
                  )}

                  {formData.Agent_type === 'dynamicV3' && (
                    <>
                      <Select
                        name="revaskDirection"
                        label="Rev Ask Direction"
                        options={directionOptions}
                        value={formData.revaskDirection}
                        error={errors.revaskDirection}
                        touched={touched.revaskDirection}
                        onChange={(v) => setField('revaskDirection', v)}
                      />
                      <Input
                        name="RevAsktickspace"
                        label="Rev Ask Tick Space"
                        type="number"
                        value={formData.RevAsktickspace}
                        error={errors.RevAsktickspace}
                        touched={touched.RevAsktickspace}
                        onChange={(v) => setField('RevAsktickspace', v)}
                        onBlur={blurField}
                        placeholder="Rev ask tick space"
                      />
                    </>
                  )}

                  <Input
                    name="Biddist"
                    label="Bid Distance"
                    type="number"
                    value={formData.Biddist}
                    error={errors.Biddist}
                    touched={touched.Biddist}
                    onChange={(v) => setField('Biddist', v)}
                    onBlur={blurField}
                    placeholder="Enter bid distance"
                  />
                  <Input
                    name="Bidtickspace"
                    label="Bid Tick Space"
                    type="number"
                    value={formData.Bidtickspace}
                    error={errors.Bidtickspace}
                    touched={touched.Bidtickspace}
                    onChange={(v) => setField('Bidtickspace', v)}
                    onBlur={blurField}
                    placeholder="Enter bid tick space"
                  />

                  <Select
                    name="bidDirection"
                    label="Bid Direction"
                    options={directionOptions}
                    value={formData.bidDirection}
                    error={errors.bidDirection}
                    touched={touched.bidDirection}
                    onChange={(v) => setField('bidDirection', v)}
                  />

                  <Input
                    name="BidspaceIncrement"
                    label="Bid Space Increment"
                    type="number"
                    value={formData.BidspaceIncrement}
                    error={errors.BidspaceIncrement}
                    touched={touched.BidspaceIncrement}
                    onChange={(v) => setField('BidspaceIncrement', v)}
                    onBlur={blurField}
                    placeholder="Enter bid space increment"
                  />



                  <Input
                    name="Bidqty"
                    label="Bid Quantity"
                    type="number"
                    value={formData.Bidqty}
                    error={errors.Bidqty}
                    touched={touched.Bidqty}
                    onChange={(v) => setField('Bidqty', v)}
                    onBlur={blurField}
                    placeholder="Enter bid quantity"
                  />

                  {(formData.Agent_type === 'dynamicV2' || formData.Agent_type === 'dynamicV3') && (
                    <Input
                      name="bidtargetspread"
                      label="Bid Target Spread"
                      type="number"
                      value={formData.bidtargetspread}
                      error={errors.bidtargetspread}
                      touched={touched.bidtargetspread}
                      onChange={(v) => setField('bidtargetspread', v)}
                      onBlur={blurField}
                      placeholder="Enter bid target spread"
                    />
                  )}

                  {formData.Agent_type === 'dynamicV3' && (
                    <>
                      <Select
                        name="revbidDirection"
                        label="Rev Bid Direction"
                        options={directionOptions}
                        value={formData.revbidDirection}
                        error={errors.revbidDirection}
                        touched={touched.revbidDirection}
                        onChange={(v) => setField('revbidDirection', v)}
                      />
                      <Input
                        name="RevBidtickspace"
                        label="Rev Bid Tick Space"
                        type="number"
                        value={formData.RevBidtickspace}
                        error={errors.RevBidtickspace}
                        touched={touched.RevBidtickspace}
                        onChange={(v) => setField('RevBidtickspace', v)}
                        onBlur={blurField}
                        placeholder="Rev bid tick space"
                      />
                    </>
                  )}

                  <Input
                    name="spread"
                    label="Buy Sell Gap"
                    type="number"
                    value={formData.spread}
                    error={errors.spread}
                    touched={touched.spread}
                    onChange={(v) => setField('spread', v)}
                    onBlur={blurField}
                    placeholder="Enter buy sell gap value"
                  />


                  <Input
                    name="Entryprice"
                    label="Entry Price (Optional)"
                    type="number"
                    value={formData.Entryprice}
                    error={errors.Entryprice}
                    touched={touched.Entryprice}
                    onChange={(v) => setField('Entryprice', v)}
                    onBlur={blurField}
                    placeholder="Enter entry price"
                  />

                </div>
              </div>
            </div>

            {/* ── CROSS ORDER SECTION (NEW) ── */}
            <div className="mt-6 rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-200 bg-violet-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-violet-100">
                      <MdSwapHoriz className="w-5 h-5 text-violet-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-zinc-800">Cross Order</h3>
                      <p className="text-sm text-zinc-500">Optional cross-exchange order configuration</p>
                    </div>
                  </div>
                  <Checkbox
                    name="crossEnabled"
                    label="Enable Cross Order"
                    value={formData.crossEnabled}
                    onChange={(v) => setField('crossEnabled', v)}
                  />
                </div>
              </div>

              {formData.crossEnabled ? (
                <>
                  {/* ── NEW: Exchange name row + DEX preset pills ── */}
                  <div className="px-6 pt-6 pb-2 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium text-zinc-700">Exchange Name</label>
                      <input
                        type="text"
                        value={formData.crossExchangeName}
                        onChange={(e) => onCrossExchangeNameChange(e.target.value)}
                        onBlur={() => blurField('crossExchangeName')}
                        placeholder="e.g. raydium, binance, hyperliquid"
                        className={`w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none ${errors.crossExchangeName && touched.crossExchangeName
                          ? 'border-red-300 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                          : 'border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20'
                          }`}
                        autoComplete="off"
                      />
                      {/* DEX quick-select pills */}
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {DEX_EXCHANGES.map((dex) => (
                          <button
                            key={dex}
                            type="button"
                            onClick={() => onCrossExchangeNameChange(dex)}
                            className={`px-2.5 py-1 text-xs rounded-lg border font-medium transition-colors capitalize ${formData.crossExchangeName === dex
                              ? 'bg-violet-600 text-white border-violet-600'
                              : 'bg-white text-zinc-600 border-slate-200 hover:border-violet-400 hover:text-violet-600'
                              }`}
                          >
                            {dex}
                          </button>
                        ))}
                      </div>
                      {errors.crossExchangeName && touched.crossExchangeName && (
                        <p className="text-sm text-red-600">{errors.crossExchangeName}</p>
                      )}
                    </div>
                  </div>
                  {/* ── END NEW ── */}

                  {/* ── NEW: DEX panel (shown when exchange is a DEX) ── */}
                  {isCrossDex && (
                    <DexCrossPanel
                      formData={formData}
                      errors={errors}
                      touched={touched}
                      setField={setField}
                      blurField={blurField}
                      accountOptions={getAccountOptions(formData.crossTradeAccount)}
                    />
                  )}
                  {/* ── END NEW ── */}

                  {/* Existing CEX fields — shown only when NOT a DEX */}
                  {!isCrossDex && (
                    <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Price Source */}
                      <Select
                        name="crossPriceSource"
                        label="Price Source"
                        options={priceSourceOptions}
                        value={formData.crossPriceSource}
                        error={errors.crossPriceSource}
                        touched={touched.crossPriceSource}
                        onChange={onCrossPriceSourceChange}
                      />

                      {/* Exchange Name */}
                      <Input
                        name="crossExchangeName"
                        label="Exchange Name"
                        value={formData.crossExchangeName}
                        error={errors.crossExchangeName}
                        touched={touched.crossExchangeName}
                        onChange={(v) => setField('crossExchangeName', v)}
                        onBlur={blurField}
                        placeholder="Auto-filled from price source"
                      />

                      {/* Currency — Deribit only */}
                      {formData.crossPriceSource === 'deribit' && (
                        <Select
                          name="crossCurrency"
                          label="Currency"
                          options={staticData.currencies.map((c) => ({ value: c, label: c }))}
                          value={formData.crossCurrency}
                          error={errors.crossCurrency}
                          touched={touched.crossCurrency}
                          onChange={onCrossCurrencyChange}
                        />
                      )}

                      {/* Symbol */}
                      <SearchableSelect
                        name="crossTradeSymbol"
                        label="Symbol"
                        options={crossSymbols}
                        value={formData.crossTradeSymbol}
                        error={errors.crossTradeSymbol}
                        touched={touched.crossTradeSymbol}
                        onChange={(v) => setField('crossTradeSymbol', v)}
                      />

                      {/* Decimals — Hyperliquid only */}
                      {formData.crossPriceSource?.startsWith('hyperliquid') && (
                        <Input
                          name="crossDecimals"
                          label="Decimals"
                          type="number"
                          value={formData.crossDecimals}
                          error={errors.crossDecimals}
                          touched={touched.crossDecimals}
                          onChange={(v) => setField('crossDecimals', v)}
                          onBlur={blurField}
                          placeholder="Enter decimal precision"
                        />
                      )}

                      {/* Trade Account */}
                      <Select
                        name="crossTradeAccount"
                        label="Trade Account"
                        options={getAccountOptions(formData.crossTradeAccount)}
                        value={formData.crossTradeAccount}
                        error={errors.crossTradeAccount}
                        touched={touched.crossTradeAccount}
                        onChange={(v) => setField('crossTradeAccount', v)}
                      />

                      {/* Cross Qty */}
                      <Input
                        name="crossqty"
                        label="Cross Quantity"
                        type="number"
                        value={formData.crossqty}
                        error={errors.crossqty}
                        touched={touched.crossqty}
                        onChange={(v) => setField('crossqty', v)}
                        onBlur={blurField}
                        placeholder="Enter cross quantity"
                      />

                      {/* Order Type */}
                      <Select
                        name="crossOrderType"
                        label="Order Type"
                        options={orderTypeOptions}
                        value={formData.crossOrderType}
                        error={errors.crossOrderType}
                        touched={touched.crossOrderType}
                        onChange={(v) => {
                          setField('crossOrderType', v);
                          if (v !== 'LIMIT') setField('crossOrderSpread', '');
                        }}
                      />

                      {/* Order Spread — LIMIT only */}
                      {formData.crossOrderType === 'LIMIT' && (
                        <Input
                          name="crossOrderSpread"
                          label="Cross Order Spread"
                          type="number"
                          value={formData.crossOrderSpread}
                          error={errors.crossOrderSpread}
                          touched={touched.crossOrderSpread}
                          onChange={(v) => setField('crossOrderSpread', v)}
                          onBlur={blurField}
                          placeholder="Enter cross order spread"
                        />
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="px-6 py-8 text-center text-sm text-zinc-400">
                  Enable cross order to configure cross-exchange parameters.
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="mt-6 flex justify-end gap-4">
              <button
                type="button"
                onClick={() => router.push('/features/tollGateEngine')}
                className="h-12 px-8 rounded-xl border-2 border-slate-200 bg-white text-zinc-700 font-medium transition-all hover:bg-slate-50 hover:border-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="h-12 px-8 rounded-xl text-white font-semibold transition-all hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                style={{
                  background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`
                }}
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Creating Agent...
                  </>
                ) : (
                  <>
                    <MdAdd className="w-5 h-5" />
                    Create Agent
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Info Cards */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
              className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm"
            >
              <MdShowChart className="w-8 h-8 mb-3" style={{ color: theme.primary }} />
              <h4 className="font-semibold text-zinc-800 mb-1">Market Making</h4>
              <p className="text-sm text-zinc-500">Configure bid-ask spreads and order levels for optimal market making</p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <MdSpeed className="w-8 h-8 text-emerald-600 mb-3" />
              <h4 className="font-semibold text-zinc-800 mb-1">High Frequency</h4>
              <p className="text-sm text-zinc-500">Real-time price feeds with low-latency order execution</p>
            </div>
            <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
              <MdTrendingUp className="w-8 h-8 text-purple-600 mb-3" />
              <h4 className="font-semibold text-zinc-800 mb-1">Risk Management</h4>
              <p className="text-sm text-zinc-500">Set quantity limits and spread parameters for controlled exposure</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  MAIN EXPORT WITH SUSPENSE                                                 */
/* -------------------------------------------------------------------------- */
export default function AddQuotingAgentPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-500">Loading...</p>
        </div>
      </div>
    }>
      <AddQuotingAgentContent />
    </Suspense>
  );
}
