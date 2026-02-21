'use client';

/**
 * ============================================
 * SPREAD NUM-DEN V4 ADD AGENT - COMPLETE IMPLEMENTATION
 * ============================================
 * 
 * Based on: AddNumDenSpreadOCOUnwindingAgent from old project
 * 
 * Features:
 * ✅ All 45+ fields from initialValues implemented
 * ✅ All validation rules and conditions from old code
 * ✅ Wheel event blur on all number inputs
 * ✅ Dynamic theme switching (like AddOcoNumSpreadV3Page)
 * ✅ Clean, single-card layout
 * ✅ API integration for dynamic data (accounts, symbols, wallets, pairs)
 * ✅ Conditional field rendering based on selections
 * ✅ Form submission with proper data parsing
 * ✅ Toast notifications for success/error
 * 
 * API Routes Used:
 * - GET_ACCOUNTS: /get_accounts
 * - GET_DERIBIT_CURRENCIES: /getderibitcurrencies
 * - GET_DERIBIT_SYMBOLS: /getderibitsymbols/{currency}
 * - GET_PAIRS: http://192.168.7.182:3100/getdextoken
 * - GET_WALLET: http://192.168.7.182:3100/getwallet
 * - GET_MULTI_WALLET: http://192.168.7.182:3100/getmultiwallet
 * - ADD_SPREAD_BOT: /addspreadratiobot
 */

import { useState, useEffect, useCallback, useMemo, useRef, memo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { MdAdd, MdCheckCircle, MdInfo, MdTrendingUp } from 'react-icons/md';
import { AutoPageHeader, ThemedButton } from '../../../components/ui';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';

/* -------------------------------------------------------------------------- */
/*  ✅ MEMOIZED INPUT COMPONENTS - Prevent unnecessary re-renders             */
/* -------------------------------------------------------------------------- */

/**
 * Optimized Input component with wheel event blur for number inputs
 * This prevents accidental changes when scrolling
 */
const Input = memo(({
  name,
  label,
  type = 'text',
  placeholder = '',
  value,
  error,
  touched,
  onChange,
  onBlur,
}) => {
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
            // Allow negative numbers and decimals up to 10 places
            if (v === '' || /^-?\d*\.?\d{0,10}$/.test(v)) onChange(v);
          } else {
            onChange(e.target.value);
          }
        }}
        onBlur={() => onBlur(name)}
        // ✅ WHEEL EVENT BLUR: Prevent accidental scroll changes on number inputs
        onWheel={isNumber ? (e) => e.currentTarget.blur() : undefined}
        onKeyDown={
          isNumber
            ? (e) => {
                // Prevent arrow up/down from changing value
                if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'e' || e.key === 'E') {
                  e.preventDefault();
                }
              }
            : undefined
        }
        className={`w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none themed-input-focus ${
          error && touched ? 'border-red-300 focus:border-red-500' : 'border-slate-200'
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

/**
 * Optimized Select component
 */
const Select = memo(({
  name,
  label,
  options,
  value,
  error,
  touched,
  onChange,
}) => (
  <div className="space-y-2">
    <label htmlFor={name} className="block text-sm font-medium text-zinc-700">
      {label}
    </label>
    <select
      id={name}
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 text-base transition-all focus:bg-white focus:outline-none cursor-pointer themed-input-focus ${
        error && touched ? 'border-red-300 focus:border-red-500' : 'border-slate-200'
      } ${!value ? 'text-zinc-400' : 'text-zinc-900'}`}
    >
      <option value="">Select {label}</option>
      {options.map((o) => (
        <option key={typeof o === 'string' ? o : o.value} value={typeof o === 'string' ? o : o.value}>
          {typeof o === 'string' ? o : o.label}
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

const SearchableSelect = memo(({ name, label, options, value, error, touched, onChange }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const dropdownRef = useRef(null);
  const optionRefs = useRef([]);

  // Get selected option label
  const selectedLabel = useMemo(() => {
    const selected = options.find((o) => o.value === value);
    return selected?.label || '';
  }, [options, value]);

  // Display value: show search term when typing, selected label when closed and value exists
  const displayValue = isOpen ? searchTerm : (selectedLabel || '');

  // Filter options based on search term - only show options that start with the typed string
  const filteredOptions = useMemo(() => {
    if (!searchTerm) return options;
    const term = searchTerm.toLowerCase();
    return options.filter((o) => 
      o.label?.toLowerCase().startsWith(term) || o.value?.toLowerCase().startsWith(term)
    );
  }, [options, searchTerm]);

  // Reset refs when filtered options change
  useEffect(() => {
    optionRefs.current = [];
  }, [filteredOptions]);
    
  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus input when opened and position cursor at end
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

  // Scroll highlighted option into view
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
        setHighlightedIndex((prev) => {
          const next = prev < filteredOptions.length - 1 ? prev + 1 : prev;
          return next;
        });
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex((prev) => {
          const next = prev > 0 ? prev - 1 : -1;
          return next;
        });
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
            className={`w-full h-12 rounded-xl border-2 bg-slate-50/50 px-4 pr-10 text-base transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none themed-input-focus ${
              error && touched ? 'border-red-300 focus:border-red-500' : 'border-slate-200'
            } ${!value && !isOpen ? 'text-zinc-400' : 'text-zinc-900'}`}
            autoComplete="off"
          />
          <svg
            className={`absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 pointer-events-none transition-transform ${
              isOpen ? 'rotate-180' : ''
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
                    className={`px-4 py-2 cursor-pointer transition-colors ${
                      highlightedIndex === index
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
/*  Component that uses searchParams - wrapped in Suspense                   */
/* -------------------------------------------------------------------------- */
function AddSpreadNumDenV4PageContent() {
  const { theme } = useTheme();
  const { showSuccess, showError, showApiError } = useAlert();
  const searchParams = useSearchParams();

  // ✅ Check if this is a bot replication request
  const isReplicating = searchParams.get('replicate') === 'true';

  /* -------------------------- FORM STATE (ALL FIELDS FROM initialValues) -------------------------- */
  const [formData, setFormData] = useState({
    Bot_name: '',
    TokenAExchangeName: '',
    TokenATradeAccount: '',
    TokenBExchangeName: '',
    TokenBTradeAccount: '',
    TokenA: '',
    TokenB: '',
    TokenAQuantity: '',
    TokenBQuantity: '',
    Ratioavgspread: '',
    TokenAMaxQuantity: '',
    TokenBMaxQuantity: '',
    InitialRatio: '',
    upperLimitRatio: '',
    lowerLimitRatio: '',
    Meantype: '',
    TokenBMaker: '',
    priceSource: '',
    secondPriceSource: '',
    Bot_type: 'numDenSpreadOCOunwinding', // Fixed value from old code
    TokenAMaker: '',
    RatioSteps: '',
    Meanperiod: '',
    MeanInterval: '',
    spreadtype: '',
    Algo_type: 'ratio', // Fixed value from old code
    TokenACurrency: '',
    TokenBCurrency: '',
    EntryOrderMaxTime: '',
    ExitOrderMaxTime: '',
    dexenabled: '',
    pair: '',
    swaptype: '',
    swapnetwork: '',
    swapsellamount: '',
    swapbuyamount: '',
    walletname: '',
    slippage: '',
    swapfee: '',
    swapbotcount: '',
    UpsideClosingTradeAccount: '',
    DownsideClosingTradeAccount: '',
    TargetProfitPercent: '',
    TargetProfitPercentB: '',
    StopLossPercent: '',
    StopLossPercentB: '',
    swapbotbuycount: '',
    timeLimitForNextOrder: '',
    priceavgspread: '',
    priceavgspreadB: '',
    Priceenabled: '',
    tokenAprice: '',
    tokenBprice: '',
    Meanavgspread: '',
    TokenAClosingQuantity: '',
    TokenBClosingQuantity: '',
    dexexchange: '',
    walletgroup: '',
    swapwallettype: '',
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  /* -------------------------- DYNAMIC DATA STATE -------------------------- */
  const [accountsData, setAccountsData] = useState([]);
  const [currenciesData, setCurrenciesData] = useState([]);
  const [tokenASymbols, setTokenASymbols] = useState([]);
  const [tokenBSymbols, setTokenBSymbols] = useState([]);
  const [pairData, setPairData] = useState([]);
  const [walletData, setWalletData] = useState([]);
  const [multiWalletData, setMultiWalletData] = useState([]);

  /* -------------------------- ✅ DATA FETCHING: Load static data on mount -------------------------- */
  useEffect(() => {
    /**
     * Fetch all static dropdown data in parallel
     * This includes: accounts, currencies, pairs, wallets, multi-wallets
     */
    const fetchStaticData = async () => {
      try {
        const [accRes, curRes, pairRes, walletRes, multiWalletRes] = await Promise.all([
          api.getAccounts().catch(() => null),
          api.getDeribitCurrencies().catch(() => null),
          api.getPairs().catch(() => null),
          api.getWalletLedger().catch(() => null),
          api.getMultiWalletLedger().catch(() => null),
        ]);

        // Process accounts
        if (accRes?.accounts) {
          setAccountsData(accRes.accounts.map((a) => a.Trade_Account));
        }

        // Process currencies
        if (curRes?.currencyList) {
          setCurrenciesData(curRes.currencyList);
        }

        // Process pairs
        if (pairRes?.dex_Del) {
          setPairData(pairRes.dex_Del.map((p) => ({ value: p.Pair, label: p.Pair })));
        }

        // Process wallets
        if (walletRes?.wallets) {
          setWalletData(walletRes.wallets.map((w) => w.Wallet_name));
        }

        // Process multi wallets
        if (multiWalletRes?.walletgroup) {
          setMultiWalletData(multiWalletRes.walletgroup.map((w) => w.Bot_name));
        }
      } catch (error) {
        console.error('❌ Error fetching static data:', error);
      }
    };

    fetchStaticData();
  }, []);

  /* -------------------------- ✅ BOT REPLICATION: Pre-fill form from inactive ledger -------------------------- */
  /**
   * Bot Replication Feature
   * 
   * Purpose: Pre-fills the form when user clicks "Replicate Bot" from inactive-ledger
   * This saves time by copying existing bot configuration without manual re-entry
   * 
   * Data Flow:
   * 1. User clicks "Replicate Bot" in inactive-ledger table
   * 2. Bot data stored in sessionStorage
   * 3. Navigate to this page with ?replicate=true
   * 4. This useEffect reads data and pre-fills form
   * 5. SessionStorage cleaned up after consumption
   * 
   * Field Mapping:
   * - Direct mappings: All bot configuration fields map 1:1
   * - Bot_name: Appended with " (Copy)" to indicate duplication
   * - Handles missing fields gracefully with fallback to empty string
   */
  useEffect(() => {
    if (!isReplicating) return;
    
    console.log('🔄 Replication mode detected, loading bot data...');
    
    try {
      // ✅ Read bot data from sessionStorage
      const storedData = sessionStorage.getItem('replicateBotData');
      
      if (!storedData) {
        console.warn('No replication data found in sessionStorage');
        return;
      }
      
      const botData = JSON.parse(storedData);
      console.log('✅ Bot data loaded for replication:', botData.Bot_name);
      
      // ✅ Map bot data to form fields
      // Creating a copy of configuration with "(Copy)" appended to name
      setFormData({
        // Bot identification (modified)
        Bot_name: `${botData.Bot_name || ''} (Copy)`,
        Bot_type: botData.Bot_type || '',
        
        // Exchange and account configuration
        TokenAExchangeName: botData.TokenAExchangeName || '',
        TokenBExchangeName: botData.TokenBExchangeName || '',
        TokenATradeAccount: botData.TokenATradeAccount || '',
        TokenBTradeAccount: botData.TokenBTradeAccount || '',
        TokenATradeType: botData.TokenATradeType || '',
        TokenBTradeType: botData.TokenBTradeType || '',
        UpsideClosingTradeAccount: botData.UpsideClosingTradeAccount || '',
        DownsideClosingTradeAccount: botData.DownsideClosingTradeAccount || '',
        
        // Price sources
        priceSource: botData.priceSource || '',
        secondPriceSource: botData.secondPriceSource || '',
        
        // Token configuration
        TokenACurrency: botData.TokenACurrency || '',
        TokenA: botData.TokenA || '',
        TokenBCurrency: botData.TokenBCurrency || '',
        TokenB: botData.TokenB || '',
        
        // Quantity configuration
        TokenAQuantity: botData.TokenAQuantity != null ? String(botData.TokenAQuantity) : '',
        TokenAMaxQuantity: botData.TokenAMaxQuantity != null ? String(botData.TokenAMaxQuantity) : '',
        TokenBQuantity: botData.TokenBQuantity != null ? String(botData.TokenBQuantity) : '',
        TokenBMaxQuantity: botData.TokenBMaxQuantity != null ? String(botData.TokenBMaxQuantity) : '',
        NetTokenAQuantity: botData.NetTokenAQuantity != null ? String(botData.NetTokenAQuantity) : '',
        NetTokenBQuantity: botData.NetTokenBQuantity != null ? String(botData.NetTokenBQuantity) : '',
        NetTokenAQuantitydn: botData.NetTokenAQuantitydn != null ? String(botData.NetTokenAQuantitydn) : '',
        NetTokenBQuantitydn: botData.NetTokenBQuantitydn != null ? String(botData.NetTokenBQuantitydn) : '',
        TokenAClosingQuantity: botData.TokenAClosingQuantity != null ? String(botData.TokenAClosingQuantity) : '',
        TokenBClosingQuantity: botData.TokenBClosingQuantity != null ? String(botData.TokenBClosingQuantity) : '',
        
        // Spread configuration
        TokenAMaker: botData.TokenAMaker != null ? String(botData.TokenAMaker) : '',
        TokenBMaker: botData.TokenBMaker != null ? String(botData.TokenBMaker) : '',
        Ratioavgspread: botData.Ratioavgspread != null ? String(botData.Ratioavgspread) : '',
        spreadtype: botData.spreadtype || '',
        InitialRatio: botData.InitialRatio != null ? String(botData.InitialRatio) : '',
        RatioSteps: botData.RatioSteps != null ? String(botData.RatioSteps) : '',
        RatiotargetSpread: botData.RatiotargetSpread != null ? String(botData.RatiotargetSpread) : '',
        upperLimitRatio: botData.upperLimitRatio != null ? String(botData.upperLimitRatio) : '',
        lowerLimitRatio: botData.lowerLimitRatio != null ? String(botData.lowerLimitRatio) : '',
        
        // Mean configuration
        Meantype: botData.Meantype || '',
        Meanperiod: botData.Meanperiod != null ? String(botData.Meanperiod) : '',
        MeanInterval: botData.MeanInterval != null ? String(botData.MeanInterval) : '',
        Meanavgspread: botData.Meanavgspread != null ? String(botData.Meanavgspread) : '',
        MeanSteps: botData.MeanSteps != null ? String(botData.MeanSteps) : '',
        MeantargetSpread: botData.MeantargetSpread != null ? String(botData.MeantargetSpread) : '',
        StoredInitialMeanRatio: botData.StoredInitialMeanRatio != null ? String(botData.StoredInitialMeanRatio) : '',
        StartedInitialMeanRatio: botData.StartedInitialMeanRatio != null ? String(botData.StartedInitialMeanRatio) : '',
        
        // Price configuration
        priceavgspread: botData.priceavgspread != null ? String(botData.priceavgspread) : '',
        priceavgspreadB: botData.priceavgspreadB != null ? String(botData.priceavgspreadB) : '',
        targetpricespread: botData.targetpricespread != null ? String(botData.targetpricespread) : '',
        Priceenabled: botData.Priceenabled || '',
        tokenAprice: botData.tokenAprice != null ? String(botData.tokenAprice) : '',
        tokenBprice: botData.tokenBprice != null ? String(botData.tokenBprice) : '',
        StoredInitialPrice: botData.StoredInitialPrice != null ? String(botData.StoredInitialPrice) : '',
        priceSteps: botData.priceSteps != null ? String(botData.priceSteps) : '',
        
        // Order timing
        EntryOrderMaxTime: botData.EntryOrderMaxTime != null ? String(botData.EntryOrderMaxTime) : '',
        ExitOrderMaxTime: botData.ExitOrderMaxTime != null ? String(botData.ExitOrderMaxTime) : '',
        timeLimitForNextOrder: botData.timeLimitForNextOrder != null ? String(botData.timeLimitForNextOrder) : '',
        
        // Profit/Loss targets
        StopLossPercent: botData.StopLossPercent != null ? String(botData.StopLossPercent) : '',
        StopLossPercentB: botData.StopLossPercentB != null ? String(botData.StopLossPercentB) : '',
        TargetProfitPercent: botData.TargetProfitPercent != null ? String(botData.TargetProfitPercent) : '',
        TargetProfitPercentB: botData.TargetProfitPercentB != null ? String(botData.TargetProfitPercentB) : '',
        MinTokenApnl: botData.MinTokenApnl != null ? String(botData.MinTokenApnl) : '',
        MinTokenBpnl: botData.MinTokenBpnl != null ? String(botData.MinTokenBpnl) : '',
        
        // DEX configuration
        dexenabled: botData.dexenabled || '',
        dexexchange: botData.dexexchange || '',
        swaptype: botData.swaptype || '',
        pair: botData.pair || '',
        swapnetwork: botData.swapnetwork || '',
        swapwallettype: botData.swapwallettype || '',
        swapsellamount: botData.swapsellamount != null ? String(botData.swapsellamount) : '',
        swapbuyamount: botData.swapbuyamount != null ? String(botData.swapbuyamount) : '',
        walletname: botData.walletname || '',
        walletgroup: botData.walletgroup || '',
        slippage: botData.slippage != null ? String(botData.slippage) : '',
        swapfee: botData.swapfee != null ? String(botData.swapfee) : '',
        swapbotbuycount: botData.swapbotbuycount != null ? String(botData.swapbotbuycount) : '',
        swapbotcount: botData.swapbotcount != null ? String(botData.swapbotcount) : '',
        
        // Additional fields
        Algo_type: botData.Algo_type || '',
        BotDirection: botData.BotDirection || '',
        Bot_Ran_Once: botData.Bot_Ran_Once || '',
        NetocoCount: botData.NetocoCount != null ? String(botData.NetocoCount) : '',
      });
      
      // ✅ Clean up sessionStorage after consuming data
      sessionStorage.removeItem('replicateBotData');
      console.log('✅ Form pre-filled successfully, sessionStorage cleaned');
      
      // ✅ Show success message to user
      showSuccess(`Bot configuration loaded from "${botData.Bot_name}". Please review and modify as needed.`);
      
    } catch (error) {
      console.error('❌ Error during replication:', error);
      showError('Failed to load bot configuration. Please try again.');
      // Clear potentially corrupted data
      sessionStorage.removeItem('replicateBotData');
    }
  }, [isReplicating, showSuccess, showError]);

  /* -------------------------- ✅ SYMBOL FETCHING FUNCTIONS -------------------------- */
  
  /**
   * Fetch symbols for Token A based on price source
   */
  const fetchTokenASymbols = useCallback(async (source) => {
    if (!source || source === 'deribit') return;
    
    setTokenASymbols([]);

    const symbolFetchers = {
      binance: api.getBinanceSpotSymbols,
      binanceFut: api.getBinanceUsdMSymbols,
      binanceCoinm: api.getBinanceCoinMSymbols,
      bybitspot: api.getBybitSpotSymbols,
      bybitlinear: api.getBybitLinearSymbols,
      bybitinverse: api.getBybitInverseSymbols,
      gatefut: api.getGateFutSymbols,
      gatespot: api.getGateSpotSymbols,
    };

    const fetcher = symbolFetchers[source];
    if (!fetcher) return;

    try {
      const res = await fetcher();
      
      // Handle different response formats
      let symbols = [];
      if (Array.isArray(res)) {
        // Direct array response
        symbols = res;
      } else if (res && typeof res === 'object') {
        // Check for common property names
        if (Array.isArray(res.symbolList)) {
          symbols = res.symbolList;
        } else if (Array.isArray(res.symbols)) {
          symbols = res.symbols;
        } else if (Array.isArray(res.data)) {
          symbols = res.data;
        } else {
          // Check if any property is an array (handles cases like symbolApiResponse)
          const arrayKey = Object.keys(res).find(key => Array.isArray(res[key]));
          if (arrayKey) {
            symbols = res[arrayKey];
          }
        }
      }
      
      if (symbols.length > 0) {
        setTokenASymbols(symbols.map((s) => ({ value: s, label: s })));
      }
    } catch (error) {
      console.error(`❌ Error fetching Token A symbols for ${source}:`, error);
      setTokenASymbols([]);
    }
  }, []);

  /**
   * Fetch symbols for Token B based on price source
   */
  const fetchTokenBSymbols = useCallback(async (source) => {
    if (!source || source === 'deribit') return;
    
    setTokenBSymbols([]);

    const symbolFetchers = {
        binance: api.getBinanceSpotSymbols,
        binanceFut: api.getBinanceUsdMSymbols,
        binanceCoinm: api.getBinanceCoinMSymbols,
        bybitspot: api.getBybitSpotSymbols,
        bybitlinear: api.getBybitLinearSymbols,
        bybitinverse: api.getBybitInverseSymbols,
        gatefut: api.getGateFutSymbols,
        gatespot: api.getGateSpotSymbols,
      };

    const fetcher = symbolFetchers[source];
    if (!fetcher) return;

      try {
      const res = await fetcher();
      
      // Handle different response formats
      let symbols = [];
      if (Array.isArray(res)) {
        // Direct array response
        symbols = res;
      } else if (res && typeof res === 'object') {
        // Check for common property names
        if (Array.isArray(res.symbolList)) {
          symbols = res.symbolList;
        } else if (Array.isArray(res.symbols)) {
          symbols = res.symbols;
        } else if (Array.isArray(res.data)) {
          symbols = res.data;
        } else {
          // Check if any property is an array (handles cases like symbolApiResponse)
          const arrayKey = Object.keys(res).find(key => Array.isArray(res[key]));
          if (arrayKey) {
            symbols = res[arrayKey];
          }
        }
      }
      
      if (symbols.length > 0) {
        setTokenBSymbols(symbols.map((s) => ({ value: s, label: s })));
      }
    } catch (error) {
      console.error(`❌ Error fetching Token B symbols for ${source}:`, error);
      setTokenBSymbols([]);
      }
  }, []);

  /**
   * Fetch Deribit symbols based on currency
   */
  const fetchDeribitSymbols = useCallback(async (currency, isTokenA) => {
      if (!currency) return;

    try {
      const res = await api.getDeribitSymbols(currency);
      
      // Handle different response formats
      let symbols = [];
      if (Array.isArray(res)) {
        symbols = res;
      } else if (res?.symbolList && Array.isArray(res.symbolList)) {
        symbols = res.symbolList;
      } else if (res?.symbols && Array.isArray(res.symbols)) {
        symbols = res.symbols;
      }
      
      if (symbols.length > 0) {
        const formattedSymbols = symbols.map((s) => ({ value: s, label: s }));
        if (isTokenA) {
          setTokenASymbols(formattedSymbols);
        } else {
          setTokenBSymbols(formattedSymbols);
        }
        }
    } catch (error) {
      console.error(`❌ Error fetching Deribit symbols for ${currency}:`, error);
      }
  }, []);

  /* -------------------------- ✅ VALIDATION LOGIC -------------------------- */
  
  /**
   * Validate individual field based on rules from old project
   */
  const validateField = useCallback((name, value) => {
      const f = formData;

      switch (name) {
        case 'Bot_name':
        if (!value?.trim()) return 'This value is required';
          return;

        case 'TokenAExchangeName':
        case 'TokenATradeAccount':
      case 'UpsideClosingTradeAccount':
      case 'TokenBExchangeName':
        case 'TokenBTradeAccount':
      case 'DownsideClosingTradeAccount':
        case 'TokenA':
        case 'TokenB':
        case 'TokenBQuantity':
      case 'TokenBClosingQuantity':
      case 'spreadtype':
      case 'TokenBMaker':
        case 'EntryOrderMaxTime':
        case 'ExitOrderMaxTime':
      case 'TokenAMaker':
      case 'TokenAQuantity':
        case 'TokenAClosingQuantity':
      case 'timeLimitForNextOrder':
        case 'TargetProfitPercent':
        case 'TargetProfitPercentB':
        case 'StopLossPercent':
        case 'StopLossPercentB':
      case 'TokenAMaxQuantity':
      case 'TokenBMaxQuantity':
      case 'Ratioavgspread':
        case 'priceavgspread':
        case 'priceavgspreadB':
        case 'Priceenabled':
      case 'Meanavgspread':
      case 'dexenabled':
        if (!value) return 'This value is required';
          return;

      case 'priceSource':
        if (!value) return 'Please Select Token A Price Source';
          return;

      case 'secondPriceSource':
        if (!value) return 'Please Select Token B Price Source';
          return;

      case 'InitialRatio':
        if (f.spreadtype === 'spread' && !value) return 'Initial Ratio is required for spread type';
          return;

      case 'Meantype':
        if (f.spreadtype === 'mean' && !value) return 'Mean type is required';
        return;

      case 'Meanperiod':
        if (f.spreadtype === 'mean' && !value) return 'Mean period is required';
        return;

      case 'MeanInterval':
        if (f.spreadtype === 'mean' && !value) return 'Mean interval is required';
        return;

        case 'dexexchange':
        case 'swaptype':
        case 'pair':
        case 'swapnetwork':
        case 'swapwallettype':
        case 'swapsellamount':
        case 'swapbuyamount':
        case 'slippage':
        case 'swapfee':
        case 'swapbotcount':
        if (f.dexenabled === 'yes' && !value) return 'This field is required when DEX is enabled';
          return;

        case 'walletname':
        if (f.dexenabled === 'yes' && f.swapwallettype === 'single' && !value) {
          return 'Wallet is required for single wallet type';
        }
          return;

        case 'walletgroup':
        if (f.dexenabled === 'yes' && f.swapwallettype === 'multiple' && !value) {
          return 'Wallet group is required for multiple wallet type';
        }
          return;

        case 'swapbotbuycount':
        if (f.dexenabled === 'yes' && f.swaptype === 'Bundleswap' && !value) {
          return 'Bundle buy count is required for bundle swap';
        }
          return;

      case 'tokenAprice':
      case 'tokenBprice':
        if (f.Priceenabled === 'yes' && !value) return 'This field is required when price is enabled';
        return;

        default:
          return;
      }
  }, [formData]);

  /* -------------------------- ✅ FORM HANDLERS -------------------------- */
  
  /**
   * Update form field value
   */
  const setField = useCallback((name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
    
    // If field is already touched, validate immediately
    if (touched[name]) {
        const err = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: err }));
      }
  }, [touched, validateField]);

  /**
   * Mark field as touched and validate
   */
  const blurField = useCallback((name) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
      const err = validateField(name, formData[name]);
    setErrors((prev) => ({ ...prev, [name]: err }));
  }, [formData, validateField]);

  /**
   * Handle Token A Price Source change
   */
  const handlePriceSourceChange = useCallback((value) => {
    setFormData((prev) => ({
      ...prev,
        priceSource: value,
        TokenA: '',
        TokenACurrency: '',
      TokenAExchangeName: '',
      }));
      setTokenASymbols([]);
    fetchTokenASymbols(value);
  }, [fetchTokenASymbols]);

  /**
   * Handle Token B Price Source change
   */
  const handleSecondPriceSourceChange = useCallback((value) => {
    setFormData((prev) => ({
      ...prev,
        secondPriceSource: value,
        TokenB: '',
        TokenBCurrency: '',
      TokenBExchangeName: '',
      }));
      setTokenBSymbols([]);
    fetchTokenBSymbols(value);
  }, [fetchTokenBSymbols]);

  /**
   * Handle Token A Currency change (Deribit)
   */
  const handleTokenACurrencyChange = useCallback((value) => {
    setFormData((prev) => ({ ...prev, TokenACurrency: value, TokenA: '' }));
      setTokenASymbols([]);
    fetchDeribitSymbols(value, true);
  }, [fetchDeribitSymbols]);

  /**
   * Handle Token B Currency change (Deribit)
   */
  const handleTokenBCurrencyChange = useCallback((value) => {
    setFormData((prev) => ({ ...prev, TokenBCurrency: value, TokenB: '' }));
      setTokenBSymbols([]);
    fetchDeribitSymbols(value, false);
  }, [fetchDeribitSymbols]);

  /* -------------------------- ✅ FORM SUBMISSION -------------------------- */
  
  /**
   * Submit form and create agent
   */
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Mark all fields as touched
    const allTouched = Object.keys(formData).reduce((acc, key) => ({ ...acc, [key]: true }), {});
    setTouched(allTouched);

    // Validate all fields
    const newErrors = {};
    Object.entries(formData).forEach(([key, value]) => {
      const err = validateField(key, value);
      if (err) newErrors[key] = err;
    });
    setErrors(newErrors);

    // Stop if there are validation errors
    if (Object.keys(newErrors).length > 0) {
      showError('Validation Error', 'Please fix all validation errors before submitting');
      return;
    }

    setIsSubmitting(true);

    try {
      // Parse numeric fields (matching old project logic)
      const parsedInitialRatio = formData.InitialRatio ? parseFloat(formData.InitialRatio) : null;
      const parsedRatioSteps = formData.RatioSteps ? parseFloat(formData.RatioSteps) : 0;
      const parsedRatioavgspread = formData.Ratioavgspread ? parseFloat(formData.Ratioavgspread) : null;

      // Calculate upper and lower limit ratios (from old code logic)
      const calculatedUpperLimitRatio = parsedInitialRatio && parsedRatioSteps && parsedRatioavgspread
        ? parseFloat(parsedInitialRatio + parsedRatioSteps * parsedRatioavgspread)
        : null;
      const calculatedLowerLimitRatio = parsedInitialRatio && parsedRatioSteps && parsedRatioavgspread
        ? parseFloat(parsedInitialRatio - parsedRatioSteps * parsedRatioavgspread)
        : null;

      const updatedValues = {
        ...formData,
        TokenAQuantity: formData.TokenAQuantity ? parseFloat(formData.TokenAQuantity) : null,
        TokenBQuantity: formData.TokenBQuantity ? parseFloat(formData.TokenBQuantity) : null,
        TokenAMaxQuantity: formData.TokenAMaxQuantity ? parseFloat(formData.TokenAMaxQuantity).toFixed(3) : null,
        TokenBMaxQuantity: formData.TokenBMaxQuantity ? parseFloat(formData.TokenBMaxQuantity).toFixed(3) : null,
        TokenAClosingQuantity: formData.TokenAClosingQuantity ? parseFloat(formData.TokenAClosingQuantity) : null,
        TokenBClosingQuantity: formData.TokenBClosingQuantity ? parseFloat(formData.TokenBClosingQuantity) : null,
        Ratioavgspread: parsedRatioavgspread,
        TokenAMaker: formData.TokenAMaker ? parseFloat(formData.TokenAMaker) : null,
        TokenBMaker: formData.TokenBMaker ? parseFloat(formData.TokenBMaker) : null,
        RatioSteps: parsedRatioSteps,
        InitialRatio: parsedInitialRatio,
        upperLimitRatio: calculatedUpperLimitRatio,
        lowerLimitRatio: calculatedLowerLimitRatio,
        Meanperiod: formData.Meanperiod ? parseFloat(formData.Meanperiod) : null,
        Meanavgspread: formData.Meanavgspread ? parseFloat(formData.Meanavgspread) : null,
        EntryOrderMaxTime: formData.EntryOrderMaxTime ? parseFloat(formData.EntryOrderMaxTime) : null,
        ExitOrderMaxTime: formData.ExitOrderMaxTime ? parseFloat(formData.ExitOrderMaxTime) : null,
        TargetProfitPercent: formData.TargetProfitPercent ? parseFloat(formData.TargetProfitPercent) : null,
        TargetProfitPercentB: formData.TargetProfitPercentB ? parseFloat(formData.TargetProfitPercentB) : null,
        StopLossPercent: formData.StopLossPercent ? parseFloat(formData.StopLossPercent) : null,
        StopLossPercentB: formData.StopLossPercentB ? parseFloat(formData.StopLossPercentB) : null,
        timeLimitForNextOrder: formData.timeLimitForNextOrder ? parseFloat(formData.timeLimitForNextOrder) : null,
        priceavgspread: formData.priceavgspread ? parseFloat(formData.priceavgspread) : null,
        priceavgspreadB: formData.priceavgspreadB ? parseFloat(formData.priceavgspreadB) : null,
        tokenAprice: formData.tokenAprice ? parseFloat(formData.tokenAprice) : null,
        tokenBprice: formData.tokenBprice ? parseFloat(formData.tokenBprice) : null,
        swapsellamount: formData.swapsellamount ? parseFloat(formData.swapsellamount) : null,
        swapbuyamount: formData.swapbuyamount ? parseFloat(formData.swapbuyamount) : null,
        slippage: formData.slippage ? parseFloat(formData.slippage) : null,
        swapfee: formData.swapfee ? parseFloat(formData.swapfee) : null,
        swapbotcount: formData.swapbotcount ? parseFloat(formData.swapbotcount) : null,
        swapbotbuycount: formData.swapbotbuycount ? parseFloat(formData.swapbotbuycount) : null,
        // Set currency to null if not deribit
        TokenACurrency: formData.TokenAExchangeName === 'deribit' ? formData.TokenACurrency : null,
        TokenBCurrency: formData.TokenBExchangeName === 'deribit' ? formData.TokenBCurrency : null,
      };

      console.log('📤 Submitting form data:', updatedValues);

      // Call API to add spread ratio bot
      await api.addSpreadRatiobot(updatedValues);

      showSuccess('Success!', 'Ratio Agent Added Successfully!');

      // Reset form after 2 seconds
      setTimeout(() => {
        setFormData({
          Bot_name: '',
          TokenAExchangeName: '',
          TokenATradeAccount: '',
          TokenBExchangeName: '',
          TokenBTradeAccount: '',
          TokenA: '',
          TokenB: '',
          TokenAQuantity: '',
          TokenBQuantity: '',
          Ratioavgspread: '',
          TokenAMaxQuantity: '',
          TokenBMaxQuantity: '',
          InitialRatio: '',
          upperLimitRatio: '',
          lowerLimitRatio: '',
          Meantype: '',
          TokenBMaker: '',
          priceSource: '',
          secondPriceSource: '',
          Bot_type: 'numDenSpreadOCOunwinding',
          TokenAMaker: '',
          RatioSteps: '',
          Meanperiod: '',
          MeanInterval: '',
          spreadtype: '',
          Algo_type: 'ratio',
          TokenACurrency: '',
          TokenBCurrency: '',
          EntryOrderMaxTime: '',
          ExitOrderMaxTime: '',
          dexenabled: '',
          pair: '',
          swaptype: '',
          swapnetwork: '',
          swapsellamount: '',
          swapbuyamount: '',
          walletname: '',
          slippage: '',
          swapfee: '',
          swapbotcount: '',
          UpsideClosingTradeAccount: '',
          DownsideClosingTradeAccount: '',
          TargetProfitPercent: '',
          TargetProfitPercentB: '',
          StopLossPercent: '',
          StopLossPercentB: '',
          swapbotbuycount: '',
          timeLimitForNextOrder: '',
          priceavgspread: '',
          priceavgspreadB: '',
          Priceenabled: '',
          tokenAprice: '',
          tokenBprice: '',
          Meanavgspread: '',
          TokenAClosingQuantity: '',
          TokenBClosingQuantity: '',
          dexexchange: '',
          walletgroup: '',
          swapwallettype: '',
        });
        setTouched({});
        setErrors({});
      }, 2000);
    } catch (error) {
      console.error('❌ Error submitting form:', error);
      if (error.response?.data?.error) {
        showError('Submission Error', error.response.data.error);
      } else if (error.message) {
        showError('Submission Error', error.message);
      } else {
        showApiError(error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  /* -------------------------- ✅ UTILITY FUNCTIONS -------------------------- */
  
  /**
   * Get quantity label based on exchange type and currency
   * Matches old project logic
   */
  const getQuantityLabel = useCallback((source, currency, symbol, baseLabel) => {
    if (source === 'binanceCoinm') {
      return `${baseLabel} ( in Cont )`;
    }
      if (
      source === 'deribit' &&
      currency &&
      currency !== 'USDT' &&
      currency !== 'USDC' &&
      symbol?.includes(`${currency}-`)
    ) {
      return `${baseLabel} ( in Dollars )`;
    }
    return `${baseLabel} ( in Tokens )`;
  }, []);

  /* -------------------------- ✅ THEME STYLES (MEMOIZED) -------------------------- */
  
  const cardStyle = useMemo(
    () => ({
      borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
      boxShadow: `0 20px 50px rgba(${theme.primaryRgb}, 0.05)`,
    }),
    [theme.primaryRgb]
  );

  const headerStyle = useMemo(
    () => ({
      borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
      background: `linear-gradient(to right, rgba(${theme.primaryRgb}, 0.05) 0%, rgba(${theme.primaryRgb}, 0.08) 100%)`,
    }),
    [theme.primaryRgb]
  );

  const dividerStyle = useMemo(
    () => ({
      backgroundColor: theme.primary,
    }),
    [theme.primary]
  );

  /* -------------------------- RENDER -------------------------- */
  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <AutoPageHeader
        title="Add Num-Den Spread Agent"
        subtitle="Create a new Spread Num-Den V4 trading agent with advanced OCO unwinding strategy"
        icon={MdAdd}
      />

      {/* Main Content */}
      <div className="min-h-[calc(100vh-200px)] rounded-xl">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* ============================================ */}
            {/* MAIN FORM CARD                              */}
            {/* ============================================ */}
            <div className="lg:col-span-2">
              <div className="overflow-hidden rounded-3xl border bg-white shadow-2xl" style={cardStyle}>
                {/* Form Header */}
                <div className="border-b px-6 py-5" style={headerStyle}>
                  <h2 className="text-xl font-semibold text-zinc-800">Agent Configuration</h2>
                  <p className="mt-1 text-sm text-zinc-600">
                    Configure your Spread Num-Den V4 agent settings below
                  </p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-6 p-6">
                  
                  {/* ==================== BASIC CONFIGURATION ==================== */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-zinc-800 flex items-center gap-2">
                      <div className="w-1 h-6 rounded-full" style={dividerStyle} />
                      Basic Configuration
                    </h3>

                    <Input
                      name="Bot_name"
                      label="Agent Name"
                      value={formData.Bot_name}
                      error={errors.Bot_name}
                      touched={touched.Bot_name}
                      onChange={(v) => setField('Bot_name', v)}
                      onBlur={blurField}
                      placeholder="Enter agent name"
                    />
                  </div>

                  {/* ==================== TOKEN A CONFIGURATION ==================== */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-zinc-800 flex items-center gap-2">
                      <div className="w-1 h-6 rounded-full" style={dividerStyle} />
                      Token A Configuration
                    </h3>

                    <Select
                      name="priceSource"
                      label="Token A Price Source"
                      options={[
                        { value: 'binanceFut', label: 'Binance Futures' },
                        { value: 'binance', label: 'Binance Spot' },
                        { value: 'binanceCoinm', label: 'Binance CoinM' },
                        { value: 'deribit', label: 'Deribit' },
                      ]}
                      value={formData.priceSource}
                      error={errors.priceSource}
                      touched={touched.priceSource}
                      onChange={handlePriceSourceChange}
                    />

                    <Select
                      name="TokenAExchangeName"
                      label="Token A Exchange Name"
                      options={[
                        { value: 'binance', label: 'Binance' },
                        { value: 'deribit', label: 'Deribit' },
                      ]}
                      value={formData.TokenAExchangeName}
                      error={errors.TokenAExchangeName}
                      touched={touched.TokenAExchangeName}
                      onChange={(v) => setField('TokenAExchangeName', v)}
                    />

                    <Select
                      name="TokenATradeAccount"
                      label="Upside Trade Account"
                      options={accountsData}
                      value={formData.TokenATradeAccount}
                      error={errors.TokenATradeAccount}
                      touched={touched.TokenATradeAccount}
                      onChange={(v) => setField('TokenATradeAccount', v)}
                    />

                    <Select
                      name="UpsideClosingTradeAccount"
                      label="Upside OCO Trade Account"
                      options={accountsData}
                      value={formData.UpsideClosingTradeAccount}
                      error={errors.UpsideClosingTradeAccount}
                      touched={touched.UpsideClosingTradeAccount}
                      onChange={(v) => setField('UpsideClosingTradeAccount', v)}
                    />

                    {/* Show currency selector only for Deribit */}
                    {formData.TokenAExchangeName === 'deribit' && (
                      <Select
                        name="TokenACurrency"
                        label="Token A Currency"
                        options={currenciesData}
                        value={formData.TokenACurrency}
                        error={errors.TokenACurrency}
                        touched={touched.TokenACurrency}
                        onChange={handleTokenACurrencyChange}
                      />
                    )}

                    <SearchableSelect
                      name="TokenA"
                      label="Token A Symbol"
                      options={tokenASymbols}
                      value={formData.TokenA}
                      error={errors.TokenA}
                      touched={touched.TokenA}
                      onChange={(v) => setField('TokenA', v)}
                    />

                    <Input
                      name="TokenAQuantity"
                      label={getQuantityLabel(
                        formData.priceSource,
                        formData.TokenACurrency,
                        formData.TokenA,
                        'Token A Quantity'
                      )}
                      type="number"
                      value={formData.TokenAQuantity}
                      error={errors.TokenAQuantity}
                      touched={touched.TokenAQuantity}
                      onChange={(v) => setField('TokenAQuantity', v)}
                      onBlur={blurField}
                      placeholder="Enter Token A Quantity"
                    />

                    <Input
                      name="TokenAClosingQuantity"
                      label={getQuantityLabel(
                        formData.priceSource,
                        formData.TokenACurrency,
                        formData.TokenA,
                        'Token A Oco Quantity'
                      )}
                      type="number"
                      value={formData.TokenAClosingQuantity}
                      error={errors.TokenAClosingQuantity}
                      touched={touched.TokenAClosingQuantity}
                      onChange={(v) => setField('TokenAClosingQuantity', v)}
                      onBlur={blurField}
                      placeholder="Enter Token A Oco Quantity"
                    />

                    <Input
                      name="TokenAMaxQuantity"
                      label={getQuantityLabel(
                        formData.priceSource,
                        formData.TokenACurrency,
                        formData.TokenA,
                        'Token A Max Quantity'
                      )}
                      type="number"
                      value={formData.TokenAMaxQuantity}
                      error={errors.TokenAMaxQuantity}
                      touched={touched.TokenAMaxQuantity}
                      onChange={(v) => setField('TokenAMaxQuantity', v)}
                      onBlur={blurField}
                      placeholder="Enter Token A Max Quantity"
                    />

                    <Input
                      name="TokenAMaker"
                      label="Token A Maker Spread"
                      type="number"
                      value={formData.TokenAMaker}
                      error={errors.TokenAMaker}
                      touched={touched.TokenAMaker}
                      onChange={(v) => setField('TokenAMaker', v)}
                      onBlur={blurField}
                      placeholder="Enter Token A Maker Spread"
                    />
                  </div>

                  {/* ==================== TOKEN B CONFIGURATION ==================== */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-zinc-800 flex items-center gap-2">
                      <div className="w-1 h-6 rounded-full" style={dividerStyle} />
                      Token B Configuration
                    </h3>

                    <Select
                      name="secondPriceSource"
                      label="Token B Price Source"
                      options={[
                        { value: 'binanceFut', label: 'Binance Futures' },
                        { value: 'binance', label: 'Binance Spot' },
                        { value: 'binanceCoinm', label: 'Binance CoinM' },
                        { value: 'deribit', label: 'Deribit' },
                      ]}
                      value={formData.secondPriceSource}
                      error={errors.secondPriceSource}
                      touched={touched.secondPriceSource}
                      onChange={handleSecondPriceSourceChange}
                    />

                    <Select
                      name="TokenBExchangeName"
                      label="Token B Exchange Name"
                      options={[
                        { value: 'binance', label: 'Binance' },
                        { value: 'deribit', label: 'Deribit' },
                      ]}
                      value={formData.TokenBExchangeName}
                      error={errors.TokenBExchangeName}
                      touched={touched.TokenBExchangeName}
                      onChange={(v) => setField('TokenBExchangeName', v)}
                    />

                    <Select
                      name="TokenBTradeAccount"
                      label="Downside Trade Account"
                      options={accountsData}
                      value={formData.TokenBTradeAccount}
                      error={errors.TokenBTradeAccount}
                      touched={touched.TokenBTradeAccount}
                      onChange={(v) => setField('TokenBTradeAccount', v)}
                    />

                    <Select
                      name="DownsideClosingTradeAccount"
                      label="Downside OCO Trade Account"
                      options={accountsData}
                      value={formData.DownsideClosingTradeAccount}
                      error={errors.DownsideClosingTradeAccount}
                      touched={touched.DownsideClosingTradeAccount}
                      onChange={(v) => setField('DownsideClosingTradeAccount', v)}
                    />

                    {/* Show currency selector only for Deribit */}
                    {formData.TokenBExchangeName === 'deribit' && (
                      <Select
                        name="TokenBCurrency"
                        label="Token B Currency"
                        options={currenciesData}
                        value={formData.TokenBCurrency}
                        error={errors.TokenBCurrency}
                        touched={touched.TokenBCurrency}
                        onChange={handleTokenBCurrencyChange}
                      />
                    )}

                    <SearchableSelect
                      name="TokenB"
                      label="Token B Symbol"
                      options={tokenBSymbols}
                      value={formData.TokenB}
                      error={errors.TokenB}
                      touched={touched.TokenB}
                      onChange={(v) => setField('TokenB', v)}
                    />

                    <Input
                      name="TokenBQuantity"
                      label={getQuantityLabel(
                        formData.secondPriceSource,
                        formData.TokenBCurrency,
                        formData.TokenB,
                        'Token B Quantity'
                      )}
                      type="number"
                      value={formData.TokenBQuantity}
                      error={errors.TokenBQuantity}
                      touched={touched.TokenBQuantity}
                      onChange={(v) => setField('TokenBQuantity', v)}
                      onBlur={blurField}
                      placeholder="Enter Token B Quantity"
                    />

                    <Input
                      name="TokenBClosingQuantity"
                      label={getQuantityLabel(
                        formData.secondPriceSource,
                        formData.TokenBCurrency,
                        formData.TokenB,
                        'Token B OCO Quantity'
                      )}
                      type="number"
                      value={formData.TokenBClosingQuantity}
                      error={errors.TokenBClosingQuantity}
                      touched={touched.TokenBClosingQuantity}
                      onChange={(v) => setField('TokenBClosingQuantity', v)}
                      onBlur={blurField}
                      placeholder="Enter Token B OCO Quantity"
                    />

                    <Input
                      name="TokenBMaxQuantity"
                      label={getQuantityLabel(
                        formData.secondPriceSource,
                        formData.TokenBCurrency,
                        formData.TokenB,
                        'Token B Max Quantity'
                      )}
                      type="number"
                      value={formData.TokenBMaxQuantity}
                      error={errors.TokenBMaxQuantity}
                      touched={touched.TokenBMaxQuantity}
                      onChange={(v) => setField('TokenBMaxQuantity', v)}
                      onBlur={blurField}
                      placeholder="Enter Token B Max Quantity"
                    />

                    <Input
                      name="TokenBMaker"
                      label="Token B Maker Spread"
                      type="number"
                      value={formData.TokenBMaker}
                      error={errors.TokenBMaker}
                      touched={touched.TokenBMaker}
                      onChange={(v) => setField('TokenBMaker', v)}
                      onBlur={blurField}
                      placeholder="Enter Token B Maker Spread"
                    />
                  </div>

                  {/* ==================== RATIO SETTINGS ==================== */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-zinc-800 flex items-center gap-2">
                      <div className="w-1 h-6 rounded-full" style={dividerStyle} />
                      Ratio Settings
                    </h3>

                    <Input
                      name="Ratioavgspread"
                      label="Ratio Avg Spread"
                      type="number"
                      value={formData.Ratioavgspread}
                      error={errors.Ratioavgspread}
                      touched={touched.Ratioavgspread}
                      onChange={(v) => setField('Ratioavgspread', v)}
                      onBlur={blurField}
                      placeholder="Enter Ratio Avg Spread"
                    />

                    <Select
                      name="spreadtype"
                      label="Spread Type"
                      options={[
                        { value: 'spread', label: 'Spread' },
                        { value: 'mean', label: 'Mean' },
                      ]}
                      value={formData.spreadtype}
                      error={errors.spreadtype}
                      touched={touched.spreadtype}
                      onChange={(v) => setField('spreadtype', v)}
                    />

                    {/* Show Initial Ratio only for spread type */}
                    {formData.spreadtype === 'spread' && (
                      <Input
                        name="InitialRatio"
                        label="Initial Ratio"
                        type="number"
                        value={formData.InitialRatio}
                        error={errors.InitialRatio}
                        touched={touched.InitialRatio}
                        onChange={(v) => setField('InitialRatio', v)}
                        onBlur={blurField}
                        placeholder="Enter Initial Ratio"
                      />
                    )}

                    {/* Show Mean settings only for mean type */}
                    {formData.spreadtype === 'mean' && (
                      <>
                        <Select
                          name="Meantype"
                          label="Mean Type"
                          options={[
                            { value: 'EMA', label: 'EMA' },
                            { value: 'SMA', label: 'SMA' },
                          ]}
                          value={formData.Meantype}
                          error={errors.Meantype}
                          touched={touched.Meantype}
                          onChange={(v) => setField('Meantype', v)}
                        />

                        <Select
                          name="Meanperiod"
                          label="Mean Period"
                          options={[
                            { value: '10', label: '10' },
                            { value: '20', label: '20' },
                            { value: '50', label: '50' },
                            { value: '100', label: '100' },
                            { value: '200', label: '200' },
                          ]}
                          value={formData.Meanperiod}
                          error={errors.Meanperiod}
                          touched={touched.Meanperiod}
                          onChange={(v) => setField('Meanperiod', v)}
                        />

                        <Select
                          name="MeanInterval"
                          label="Mean Interval"
                          options={[
                            { value: '1', label: '1 Min' },
                            { value: '5', label: '5 Min' },
                            { value: '15', label: '15 Min' },
                            { value: '1sec', label: '1 Sec' },
                          ]}
                          value={formData.MeanInterval}
                          error={errors.MeanInterval}
                          touched={touched.MeanInterval}
                          onChange={(v) => setField('MeanInterval', v)}
                        />
                      </>
                    )}
                  </div>

                  {/* ==================== ORDER TIMING & PROFIT/LOSS ==================== */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-zinc-800 flex items-center gap-2">
                      <div className="w-1 h-6 rounded-full" style={dividerStyle} />
                      Order Timing & Profit/Loss
                    </h3>

                    <Input
                      name="EntryOrderMaxTime"
                      label="Entry Order Timer (in Seconds)"
                      type="number"
                      value={formData.EntryOrderMaxTime}
                      error={errors.EntryOrderMaxTime}
                      touched={touched.EntryOrderMaxTime}
                      onChange={(v) => setField('EntryOrderMaxTime', v)}
                      onBlur={blurField}
                      placeholder="Enter Entry Order Timer"
                    />

                    <Input
                      name="StopLossPercent"
                      label="Stop Loss Amount (in dollars)"
                      type="number"
                      value={formData.StopLossPercent}
                      error={errors.StopLossPercent}
                      touched={touched.StopLossPercent}
                      onChange={(v) => setField('StopLossPercent', v)}
                      onBlur={blurField}
                      placeholder="Enter Stop Loss Amount"
                    />

                    <Input
                      name="StopLossPercentB"
                      label="Stop Loss Amount For Token B (in dollars)"
                      type="number"
                      value={formData.StopLossPercentB}
                      error={errors.StopLossPercentB}
                      touched={touched.StopLossPercentB}
                      onChange={(v) => setField('StopLossPercentB', v)}
                      onBlur={blurField}
                      placeholder="Enter Stop Loss Amount For Token B"
                    />

                    <Input
                      name="TargetProfitPercent"
                      label="Target Profit Amount (in dollars)"
                      type="number"
                      value={formData.TargetProfitPercent}
                      error={errors.TargetProfitPercent}
                      touched={touched.TargetProfitPercent}
                      onChange={(v) => setField('TargetProfitPercent', v)}
                      onBlur={blurField}
                      placeholder="Enter Target Profit Amount"
                    />

                    <Input
                      name="TargetProfitPercentB"
                      label="Target Profit Amount For Token B (in dollars)"
                      type="number"
                      value={formData.TargetProfitPercentB}
                      error={errors.TargetProfitPercentB}
                      touched={touched.TargetProfitPercentB}
                      onChange={(v) => setField('TargetProfitPercentB', v)}
                      onBlur={blurField}
                      placeholder="Enter Target Profit Amount For Token B"
                    />

                    <Input
                      name="timeLimitForNextOrder"
                      label="Time Limit For Next Order"
                      type="number"
                      value={formData.timeLimitForNextOrder}
                      error={errors.timeLimitForNextOrder}
                      touched={touched.timeLimitForNextOrder}
                      onChange={(v) => setField('timeLimitForNextOrder', v)}
                      onBlur={blurField}
                      placeholder="Enter Time Limit For Next Order"
                    />

                    <Input
                      name="priceavgspread"
                      label="OCO Trigger Difference"
                      type="number"
                      value={formData.priceavgspread}
                      error={errors.priceavgspread}
                      touched={touched.priceavgspread}
                      onChange={(v) => setField('priceavgspread', v)}
                      onBlur={blurField}
                      placeholder="Enter OCO Trigger Difference"
                    />

                    <Input
                      name="priceavgspreadB"
                      label="OCO Trigger Difference For Token B"
                      type="number"
                      value={formData.priceavgspreadB}
                      error={errors.priceavgspreadB}
                      touched={touched.priceavgspreadB}
                      onChange={(v) => setField('priceavgspreadB', v)}
                      onBlur={blurField}
                      placeholder="Enter OCO Trigger Difference for Token B"
                    />

                    <Input
                      name="Meanavgspread"
                      label="Mean Increment"
                      type="number"
                      value={formData.Meanavgspread}
                      error={errors.Meanavgspread}
                      touched={touched.Meanavgspread}
                      onChange={(v) => setField('Meanavgspread', v)}
                      onBlur={blurField}
                      placeholder="Enter Mean Increment"
                    />

                    <Input
                      name="ExitOrderMaxTime"
                      label="Max Oco Count"
                      type="number"
                      value={formData.ExitOrderMaxTime}
                      error={errors.ExitOrderMaxTime}
                      touched={touched.ExitOrderMaxTime}
                      onChange={(v) => setField('ExitOrderMaxTime', v)}
                      onBlur={blurField}
                      placeholder="Enter Max Oco Count"
                    />
                  </div>

                  {/* ==================== PRICE SETTINGS ==================== */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-zinc-800 flex items-center gap-2">
                      <div className="w-1 h-6 rounded-full" style={dividerStyle} />
                      Price Settings
                    </h3>

                    <Select
                      name="Priceenabled"
                      label="Enable Price?"
                      options={[
                        { value: 'yes', label: 'Yes' },
                        { value: 'no', label: 'No' },
                      ]}
                      value={formData.Priceenabled}
                      error={errors.Priceenabled}
                      touched={touched.Priceenabled}
                      onChange={(v) => setField('Priceenabled', v)}
                    />

                    {/* Show price fields only when price is enabled */}
                    {formData.Priceenabled === 'yes' && (
                      <>
                        <Input
                          name="tokenAprice"
                          label="Token A Price"
                          type="number"
                          value={formData.tokenAprice}
                          error={errors.tokenAprice}
                          touched={touched.tokenAprice}
                          onChange={(v) => setField('tokenAprice', v)}
                          onBlur={blurField}
                          placeholder="Enter Token A Price"
                        />

                        <Input
                          name="tokenBprice"
                          label="Token B Price"
                          type="number"
                          value={formData.tokenBprice}
                          error={errors.tokenBprice}
                          touched={touched.tokenBprice}
                          onChange={(v) => setField('tokenBprice', v)}
                          onBlur={blurField}
                          placeholder="Enter Token B Price"
                        />
                      </>
                    )}
                  </div>

                  {/* ==================== DEX CONFIGURATION ==================== */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-zinc-800 flex items-center gap-2">
                      <div className="w-1 h-6 rounded-full" style={dividerStyle} />
                      DEX Configuration
                    </h3>

                    <Select
                      name="dexenabled"
                      label="Enable Dex?"
                      options={[
                        { value: 'yes', label: 'Yes' },
                        { value: 'no', label: 'No' },
                      ]}
                      value={formData.dexenabled}
                      error={errors.dexenabled}
                      touched={touched.dexenabled}
                      onChange={(v) => setField('dexenabled', v)}
                    />

                    {/* Show DEX fields only when DEX is enabled */}
                    {formData.dexenabled === 'yes' && (
                      <>
                        <Select
                          name="dexexchange"
                          label="Dex Exchange"
                          options={[
                            { value: 'raydium', label: 'Raydium' },
                            { value: 'pumpfun', label: 'Pumpfun' },
                            { value: 'pumpfunv2', label: 'Pumpfun V2' },
                          ]}
                          value={formData.dexexchange}
                          error={errors.dexexchange}
                          touched={touched.dexexchange}
                          onChange={(v) => setField('dexexchange', v)}
                        />

                        <Select
                          name="swaptype"
                          label="Swap Type"
                          options={[
                            { value: 'inverse', label: 'Inverse' },
                            { value: 'identical', label: 'Identical' },
                            ...(formData.dexexchange === 'raydium'
                              ? [{ value: 'Bundleswap', label: 'Bundle Swap' }]
                              : []),
                          ]}
                          value={formData.swaptype}
                          error={errors.swaptype}
                          touched={touched.swaptype}
                          onChange={(v) => setField('swaptype', v)}
                        />

                        <Select
                          name="pair"
                          label="Pair"
                          options={pairData}
                          value={formData.pair}
                          error={errors.pair}
                          touched={touched.pair}
                          onChange={(v) => setField('pair', v)}
                        />

                        <Select
                          name="swapnetwork"
                          label="Network"
                          options={[
                            { value: 'SOL', label: 'SOL' },
                            { value: 'BSC', label: 'BSC' },
                            { value: 'BASE', label: 'BASE' },
                            { value: 'TON', label: 'TON' },
                          ]}
                          value={formData.swapnetwork}
                          error={errors.swapnetwork}
                          touched={touched.swapnetwork}
                          onChange={(v) => setField('swapnetwork', v)}
                        />

                        <Select
                          name="swapwallettype"
                          label="Wallet Type"
                          options={[
                            { value: 'single', label: 'Single' },
                            { value: 'multiple', label: 'Multiple' },
                          ]}
                          value={formData.swapwallettype}
                          error={errors.swapwallettype}
                          touched={touched.swapwallettype}
                          onChange={(v) => setField('swapwallettype', v)}
                        />

                        <Input
                          name="swapsellamount"
                          label="Swap Sell Amount"
                          type="number"
                          value={formData.swapsellamount}
                          error={errors.swapsellamount}
                          touched={touched.swapsellamount}
                          onChange={(v) => setField('swapsellamount', v)}
                          onBlur={blurField}
                          placeholder="Enter Swap Sell Amount"
                        />

                        <Input
                          name="swapbuyamount"
                          label="Swap Buy Amount"
                          type="number"
                          value={formData.swapbuyamount}
                          error={errors.swapbuyamount}
                          touched={touched.swapbuyamount}
                          onChange={(v) => setField('swapbuyamount', v)}
                          onBlur={blurField}
                          placeholder="Enter Swap Buy Amount"
                        />

                        {/* Single wallet field */}
                        {formData.swapwallettype === 'single' && (
                          <Select
                            name="walletname"
                            label="Wallet Name"
                            options={walletData}
                            value={formData.walletname}
                            error={errors.walletname}
                            touched={touched.walletname}
                            onChange={(v) => setField('walletname', v)}
                          />
                        )}

                        {/* Multiple wallet field */}
                        {formData.swapwallettype === 'multiple' && (
                          <Select
                            name="walletgroup"
                            label="Multiple Wallet Name"
                            options={multiWalletData}
                            value={formData.walletgroup}
                            error={errors.walletgroup}
                            touched={touched.walletgroup}
                            onChange={(v) => setField('walletgroup', v)}
                          />
                        )}

                        <Input
                          name="slippage"
                          label="Slippage"
                          type="number"
                          value={formData.slippage}
                          error={errors.slippage}
                          touched={touched.slippage}
                          onChange={(v) => setField('slippage', v)}
                          onBlur={blurField}
                          placeholder="Enter Slippage"
                        />

                        <Input
                          name="swapfee"
                          label="Fee in SOL"
                          type="number"
                          value={formData.swapfee}
                          error={errors.swapfee}
                          touched={touched.swapfee}
                          onChange={(v) => setField('swapfee', v)}
                          onBlur={blurField}
                          placeholder="Enter Swap Fee"
                        />

                        {/* Bundle buy count - only for Bundleswap */}
                        {formData.swaptype === 'Bundleswap' && (
                          <Select
                            name="swapbotbuycount"
                            label="Bundle Buy Count"
                            options={[
                              { value: '5', label: '5' },
                              { value: '6', label: '6' },
                              { value: '7', label: '7' },
                              { value: '8', label: '8' },
                              { value: '9', label: '9' },
                            ]}
                            value={formData.swapbotbuycount}
                            error={errors.swapbotbuycount}
                            touched={touched.swapbotbuycount}
                            onChange={(v) => setField('swapbotbuycount', v)}
                          />
                        )}

                        <Input
                          name="swapbotcount"
                          label="Swap Bot Count"
                          type="number"
                          value={formData.swapbotcount}
                          error={errors.swapbotcount}
                          touched={touched.swapbotcount}
                          onChange={(v) => setField('swapbotcount', v)}
                          onBlur={blurField}
                          placeholder="Enter Swap Bot Count"
                        />
                      </>
                    )}
                  </div>

                  {/* ==================== FORM ACTIONS ==================== */}
                  <div className="flex flex-col gap-3 pt-6 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      className="h-12 px-8 rounded-xl border-2 border-slate-200 bg-white text-base font-medium text-zinc-700 transition-all hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 sm:w-auto"
                      onClick={() => window.location.reload()}
                      disabled={isSubmitting}
                    >
                      Cancel
                    </button>
                    <ThemedButton type="submit" disabled={isSubmitting} className="sm:min-w-[200px]">
                      {isSubmitting ? (
                        <span className="flex items-center justify-center gap-2">
                          <div className="w-5 h-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                          Creating Agent...
                        </span>
                      ) : (
                        'Submit'
                      )}
                    </ThemedButton>
                  </div>
                </form>
              </div>
            </div>

            {/* ============================================ */}
            {/* INFO SIDEBAR                                */}
            {/* ============================================ */}
            <div className="space-y-4">
              {/* Strategy Info Card */}
              <div
                className="overflow-hidden rounded-2xl border p-5 shadow-lg"
                style={{
                  borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
                  background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.08) 0%, rgba(${theme.primaryRgb}, 0.12) 100%)`,
                }}
              >
                <div className="mb-3 inline-flex rounded-xl bg-white/80 p-2.5">
                  <MdTrendingUp className="w-6 h-6" style={{ color: theme.primary }} />
                </div>
                <h3 className="mb-2 text-base font-semibold text-zinc-800">Num-Den Strategy</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Spread Num-Den V4 uses advanced numerator/denominator ratio logic with OCO unwinding
                  for precise spread trading across multiple exchanges.
                </p>
              </div>

              {/* Tips Card */}
              <div
                className="overflow-hidden rounded-2xl border p-5 shadow-lg"
                style={{
                  borderColor: `rgba(${theme.primaryRgb}, 0.12)`,
                  background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #eff6ff 100%)`,
                }}
              >
                <div className="mb-3 inline-flex rounded-xl bg-white/80 p-2.5">
                  <MdInfo className="w-6 h-6" style={{ color: theme.secondary }} />
                </div>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                  Configuration Tips
                </h3>
                <ul className="space-y-2 text-sm text-zinc-600">
                  <li className="flex gap-2">
                    <MdCheckCircle className="w-5 h-5 shrink-0" style={{ color: theme.primary }} />
                    <span>Set appropriate ratio limits for your trading range</span>
                  </li>
                  <li className="flex gap-2">
                    <MdCheckCircle className="w-5 h-5 shrink-0" style={{ color: theme.primary }} />
                    <span>Use mean types to smooth out ratio fluctuations</span>
                  </li>
                  <li className="flex gap-2">
                    <MdCheckCircle className="w-5 h-5 shrink-0" style={{ color: theme.primary }} />
                    <span>Configure OCO quantities carefully for risk management</span>
                  </li>
                  <li className="flex gap-2">
                    <MdCheckCircle className="w-5 h-5 shrink-0" style={{ color: theme.primary }} />
                    <span>Test with smaller quantities first before scaling</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ✅ DYNAMIC THEME STYLES - Updates with theme changes */}
      <style jsx>{`
        .themed-input-focus:focus {
          border-color: ${theme.primary} !important;
          box-shadow: 0 0 0 3px rgba(${theme.primaryRgb}, 0.1) !important;
        }
      `}</style>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main page component with Suspense boundary                               */
/* -------------------------------------------------------------------------- */
export default function AddSpreadNumDenV4Page() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-600">Loading...</p>
        </div>
      </div>
    }>
      <AddSpreadNumDenV4PageContent />
    </Suspense>
  );
}
