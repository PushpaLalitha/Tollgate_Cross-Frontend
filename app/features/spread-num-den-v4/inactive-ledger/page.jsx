'use client';

/**
 * ============================================
 * SPREAD NUM-DEN V4 INACTIVE LEDGER - HYPER-OPTIMIZED
 * ============================================
 * 
 * Features:
 * ✅ Displays inactive Num-Den Spread OCO Unwinding bots
 * ✅ Displays all transactions from selling mean spread
 * ✅ Tab navigation: Bots / Transactions
 * ✅ Summary cards with real-time metrics
 * ✅ Date range filtering & search
 * ✅ CSV export functionality
 * ✅ Dynamic theme switching
 * ✅ Code splitting with lazy loading
 * ✅ Deferred data loading for performance
 * 
 * API Endpoints Used:
 * - POST /get_filtered_spreadbots - Bot data (type: numDenSpreadOCOunwinding, status: Inactive)
 * - GET /getsellingMeanSpreadtransaction - Transaction data (TransBinusdtspreadSellDetails)
 * 
 * Backend Models:
 * - SpreadRatioDetails (bot data)
 * - TransBinusdtspreadSellDetails (transaction data)
 */

import { useState, useMemo, useEffect, useCallback, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { AutoPageHeader } from '../../../components/ui';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';
import { 
  MdCancel,
  MdTrendingUp,
  MdTrendingDown,
  MdSearch, 
  MdFileDownload,
  MdSwapHoriz,
  MdList,
  MdContentCopy,
  MdEdit,
  MdOpenInNew,
  MdCheckCircle,
  MdBarChart,
  MdAccountBalanceWallet,
  MdSettings,
  MdSchedule,
  MdUpdate,
  MdCategory,
  MdCalculate,
  MdSwapVerticalCircle,
  MdArrowUpward,
  MdArrowDownward,
  MdShoppingCart,
  MdAddCircle,
  MdLocalOffer,
  MdTimer,
  MdCreate,
  MdHorizontalSplit,
  MdAttachMoney,
  MdPriceCheck
} from 'react-icons/md';
import { 
  FaRobot,
  FaExchangeAlt,
  FaCoins,
  FaWallet,
  FaBullseye,
  FaShieldAlt,
  FaToggleOn,
  FaDollarSign,
  FaHashtag,
  FaIdCard
} from 'react-icons/fa';
import { 
  HiCurrencyDollar
} from 'react-icons/hi';
import { ImNewTab } from 'react-icons/im';
import { useTheme } from '@/app/contexts/ThemeContext';
import { api } from '@/app/api';

// ✅ LAZY LOAD HEAVY COMPONENTS - Split code, faster initial load
const TradingTable = lazy(() => import('../../../components/ui/DataTable/TradingTable'));
const Pagination = lazy(() => import('../../../components/Pagination'));
const DateRangePicker = lazy(() => import('../../../components/DateRangePicker'));

// ✅ LOADING FALLBACKS - Lightweight placeholders
const TableSkeleton = () => (
  <div className="animate-pulse space-y-4">
    <div className="h-12 bg-zinc-100 rounded"></div>
    <div className="h-64 bg-zinc-50 rounded"></div>
  </div>
);

const ComponentSkeleton = () => (
  <div className="animate-pulse h-10 bg-zinc-100 rounded"></div>
);

// ✅ Card Skeleton Loader - Beautiful animated skeleton for summary cards
const CardSkeleton = () => (
  <div className="rounded-2xl border bg-white p-5 shadow-lg animate-pulse">
    <div className="flex items-center gap-3 mb-3">
      <div className="w-10 h-10 rounded-xl bg-zinc-200"></div>
      <div className="h-4 w-32 bg-zinc-200 rounded"></div>
    </div>
    <div className="h-8 w-24 bg-zinc-200 rounded"></div>
  </div>
);

export default function InactiveSpreadNumDenV4LedgerPage() {
  const { theme } = useTheme();
  const router = useRouter();

  /* ==================== STATE MANAGEMENT ==================== */
  
  // Bot data state
  const [allData, setAllData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Bot statistics (calculated from bot data)
  const [botStats, setBotStats] = useState(null);

  // Transaction data state
  const [transactionsData, setTransactionsData] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState(null);

  // Active tab state
  const [activeTab, setActiveTab] = useState('bots'); // 'bots' | 'transactions'

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  /* ==================== ✅ DATA FETCHING: Priority-based loading ==================== */

  /**
   * Fetch bot data (priority) and transaction data (deferred)
   * This ensures the UI renders quickly with bot data first
   */
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      try {
        // ✅ PRIORITY: Load critical bot data first
        const botResponse = await api.getFilteredSpreadBots('numDenSpreadOCOunwinding', 'Inactive');
        console.log('Bot response in inactive ledger at spread num den v4:', botResponse);
        
        // Extract bots array from response (API returns {bots: Array})
        const botsArray = botResponse?.bots || botResponse;
        
        if (botsArray && Array.isArray(botsArray)) {
          console.log('✅ Loaded', botsArray.length, 'inactive bots');
          setAllData(botsArray);
          setError(null);
        } else {
          console.warn('⚠️ No bots data received or invalid format');
          setAllData([]);
        }
        
        setLoading(false);
        // ✅ Stats will be calculated by useEffect when allData is set
        
        // ✅ DEFERRED: Load transactions after bots render (non-blocking)
        setTimeout(async () => {
          setTransactionsLoading(true);
          try {
            const transactionsResponse = await api.getSellingMeanSpreadTransactions();
            if (transactionsResponse?.transactions && Array.isArray(transactionsResponse.transactions)) {
              console.log('📊 Loaded', transactionsResponse.transactions.length, 'transactions');
              setTransactionsData(transactionsResponse.transactions);
              setTransactionsError(null);
            } else {
              setTransactionsData([]);
            }
          } catch (txError) {
            console.error('❌ Error fetching transactions:', txError);
            setTransactionsError('Unable to fetch transactions');
            setTransactionsData([]);
          } finally {
            setTransactionsLoading(false);
          }
        }, 0);
        
      } catch (error) {
        console.error('❌ Error fetching bot data:', error);
        const errorMessage = error?.apiError?.message || error?.message || 'Failed to load bot data';
        setError(`Unable to fetch bot data: ${errorMessage}`);
        setAllData([]);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // ✅ Calculate bot statistics from bot data
  useEffect(() => {
    if (allData.length > 0) {
      const stats = {
        totalBots: allData.length,
        totalNetTokenAQuantity: allData.reduce((sum, bot) => {
          return sum + (parseFloat(bot.NetTokenAQuantity) || 0);
        }, 0),
        totalNetTokenBQuantity: allData.reduce((sum, bot) => {
          return sum + (parseFloat(bot.NetTokenBQuantity) || 0);
        }, 0),
        totalNetocoCount: allData.reduce((sum, bot) => {
          return sum + (parseInt(bot.NetocoCount) || 0);
        }, 0),
        totalNetTokenAQuantitydn: allData.reduce((sum, bot) => {
          return sum + (parseFloat(bot.NetTokenAQuantitydn) || 0);
        }, 0),
        totalNetTokenBQuantitydn: allData.reduce((sum, bot) => {
          return sum + (parseFloat(bot.NetTokenBQuantitydn) || 0);
        }, 0),
      };
      console.log('📊 Calculated bot statistics:', stats);
      setBotStats(stats);
    } else {
      setBotStats({
        totalBots: 0,
        totalNetTokenAQuantity: 0,
        totalNetTokenBQuantity: 0,
        totalNetocoCount: 0,
        totalNetTokenAQuantitydn: 0,
        totalNetTokenBQuantitydn: 0,
      });
    }
  }, [allData]);

  /* ==================== ✅ FILTERING LOGIC ==================== */

  /**
   * Filter bot data based on search query and date range
   */
  const filteredData = useMemo(() => {
    let filtered = allData;

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item) => {
        return (
          item.Bot_name?.toLowerCase().includes(query) ||
          item.TokenA?.toLowerCase().includes(query) ||
          item.TokenB?.toLowerCase().includes(query) ||
          item.TokenAExchangeName?.toLowerCase().includes(query) ||
          item.TokenBExchangeName?.toLowerCase().includes(query) ||
          item.TokenATradeAccount?.toLowerCase().includes(query) ||
          item.TokenBTradeAccount?.toLowerCase().includes(query)
        );
      });
    }

    // Date range filter
    if (startDate && endDate) {
      filtered = filtered.filter((item) => {
        const itemDate = new Date(item.createdAt);
        return itemDate >= startDate && itemDate <= endDate;
      });
    }

    return filtered;
  }, [allData, searchQuery, startDate, endDate]);

  /**
   * Filter transaction data based on search query and date range
   */
  const filteredTransactions = useMemo(() => {
    let filtered = transactionsData;

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item) => {
        return (
          item.Bot_name?.toLowerCase().includes(query) ||
          item.BotType?.toLowerCase().includes(query) ||
          item.NumFirstTradeSymbol?.toLowerCase().includes(query) ||
          item.NumSecondTradeSymbol?.toLowerCase().includes(query) ||
          item.DenFirstTradeSymbol?.toLowerCase().includes(query) ||
          item.DenSecondTradeSymbol?.toLowerCase().includes(query)
        );
      });
    }

    // Date range filter
    if (startDate && endDate) {
      filtered = filtered.filter((item) => {
        const itemDate = new Date(item.createdAt);
        return itemDate >= startDate && itemDate <= endDate;
      });
    }

    return filtered;
  }, [transactionsData, searchQuery, startDate, endDate]);

  /**
   * Paginated data based on active tab
   */
  const paginatedData = useMemo(() => {
    const dataSource = activeTab === 'bots' ? filteredData : filteredTransactions;
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return dataSource.slice(startIndex, endIndex);
  }, [filteredData, filteredTransactions, currentPage, itemsPerPage, activeTab]);

  /* ==================== ✅ EVENT HANDLERS (OPTIMIZED with useCallback) ==================== */

  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  }, []);

  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setSearchQuery('');
  }, []);

  const handleDateChange = useCallback((start, end) => {
    setStartDate(start);
    setEndDate(end);
    setCurrentPage(1);
  }, []);

  const handleClearDates = useCallback(() => {
    setStartDate(null);
    setEndDate(null);
    setCurrentPage(1);
  }, []);

  const handleItemsPerPageChange = useCallback((newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  }, []);

  /**
   * Navigate to bot-specific transactions page (only on bots tab)
   */
  const handleRowClick = useCallback((row) => {
    // Only navigate on bots tab
    if (activeTab !== 'bots') return;
    
    if (!row || !row.Bot_name) return;
    console.log('Navigate to transactions for:', row.Bot_name);
    router.push(`/features/spread-num-den-v4/transactions/${encodeURIComponent(row.Bot_name)}?from=inactive`);
  }, [router, activeTab]);

  /**
   * Replicate Bot - Clone existing bot configuration to create a new bot
   * 
   * Allows users to quickly duplicate a bot's settings, saving time when creating 
   * similar trading strategies with minor modifications.
   * 
   * Data Flow:
   * 1. Store bot data in sessionStorage with unique key
   * 2. Navigate to add page with replication flag
   * 3. Add page reads from sessionStorage and pre-fills form
   * 4. Clean up sessionStorage after data is consumed
   * 
   * @param {Object} row - The bot data row from the table containing all bot configuration
   * @param {Event} e - Click event (to prevent row click propagation)
   */
  const handleReplicateBot = useCallback((row, e) => {
    // ✅ Prevent row click event from triggering (stop propagation)
    e?.stopPropagation();
    
    if (!row) return;
    
    console.log('Replicating bot configuration:', row.Bot_name);
    
    try {
      // ✅ Store bot data in sessionStorage for transfer to add page
      // Using sessionStorage instead of URL params to:
      // - Avoid URL length limits
      // - Keep sensitive config data out of browser history
      // - Enable complex object transfer without serialization issues
      sessionStorage.setItem('replicateBotData', JSON.stringify(row));
      
      // ✅ Navigate to add page with replication flag
      // Query param signals the add page to check sessionStorage for bot data
      router.push('/features/spread-num-den-v4/add?replicate=true');
      
      console.log('✅ Bot data stored in sessionStorage, navigating to add page');
    } catch (error) {
      console.error('❌ Error replicating bot:', error);
      // Fallback: Clear potentially corrupted data
      sessionStorage.removeItem('replicateBotData');
    }
  }, [router]);

  /**
   * Retry fetch function (parallel fetching)
   */
  const retryFetch = useCallback(async () => {
    setLoading(true);
    setTransactionsLoading(true);
    setError(null);
    setTransactionsError(null);
    
    try {
      const [botResponse, transactionsResponse] = await Promise.all([
        api.getFilteredSpreadBots('numDenSpreadOCOunwinding', 'Inactive'),
        api.getSellingMeanSpreadTransactions(),
      ]);

      // Extract bots array from response
      const botsArray = botResponse?.bots || botResponse;
      
      if (botsArray && Array.isArray(botsArray)) {
        setAllData(botsArray);
        setError(null);
      } else {
        setAllData([]);
      }
      
      if (transactionsResponse?.transactions && Array.isArray(transactionsResponse.transactions)) {
        setTransactionsData(transactionsResponse.transactions);
        setTransactionsError(null);
      } else {
        setTransactionsData([]);
      }
    } catch (error) {
      console.error('Error in retryFetch:', error);
      const errorMessage = error?.apiError?.message || error?.message || 'Failed to load data';
      setError(`Unable to fetch data: ${errorMessage}`);
      setAllData([]);
    } finally {
      setLoading(false);
      setTransactionsLoading(false);
    }
  }, []);

  /* ==================== ✅ RENDER FUNCTIONS (EXTRACTED) ==================== */

  const renderBotName = useCallback((row) => {
    if (!row || !row.Bot_name) return <span className="text-center block text-zinc-400">--</span>;
    return (
      <div 
        className="flex items-center gap-3 cursor-pointer group"
        onClick={() => handleRowClick(row)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && handleRowClick(row)}
      >
        <div 
          className="w-9 h-9 min-w-[36px] rounded-full flex items-center justify-center text-sm font-bold shadow-sm group-hover:shadow-md transition-shadow"
          style={{ 
            aspectRatio: '1/1', 
            borderRadius: '50%', 
            overflow: 'hidden',
            backgroundColor: `rgba(${theme.primaryRgb}, 0.15)`,
            color: theme.primary
          }}
        >
          {row.Bot_name.substring(0, 2).toUpperCase()}
        </div>
        <span 
          className="text-base font-semibold text-zinc-900 group-hover:underline transition-all flex items-center gap-2"
          style={{ color: theme.primary }}
        >
          {row.Bot_name}
          {/* Open in new tab icon - appears on hover */}
          <ImNewTab 
            className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 group-hover:scale-110"
            style={{ color: theme.primary }}
            aria-hidden="true"
          />
        </span>
      </div>
    );
  }, [handleRowClick, theme.primary, theme.primaryRgb]);

  const renderInactiveStatus = useCallback((row) => {
    if (!row || !row.Bot_status) return <span className="text-center block text-zinc-400">--</span>;
    
    const status = row.Bot_status.toLowerCase();
    let colorClass = 'bg-zinc-100 text-zinc-700';
    
    if (status === 'inactive') colorClass = 'bg-red-100 text-red-700';
    else if (status === 'active') colorClass = 'bg-green-100 text-green-700';
    
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${colorClass}`}>
        {row.Bot_status}
      </span>
    );
  }, []);

  const renderDate = useCallback((dateString) => {
    if (!dateString) return <span className="text-center block text-zinc-400">--</span>;
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
  }, []);

  const renderTradeSide = useCallback((side) => {
    if (!side || typeof side !== 'string') return <span className="text-center block text-zinc-400">--</span>;
    const isBuy = side.toLowerCase() === 'buy';
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
        isBuy ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
      }`}>
        {side.toUpperCase()}
      </span>
    );
  }, []);

  const renderTransactionStatus = useCallback((status) => {
    if (!status || typeof status !== 'string') return <span className="text-center block text-zinc-400">--</span>;
    const statusLower = status.toLowerCase();
    let colorClass = 'bg-zinc-100 text-zinc-700';
    
    if (statusLower === 'filled') colorClass = 'bg-green-100 text-green-700';
    else if (statusLower === 'pending') colorClass = 'bg-yellow-100 text-yellow-700';
    else if (statusLower === 'failed' || statusLower === 'cancelled') colorClass = 'bg-red-100 text-red-700';
    
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${colorClass}`}>
        {status}
      </span>
    );
  }, []);

  /* ==================== ✅ TABLE COLUMN DEFINITIONS ==================== */

  /**
   * Bot table columns (memoized)
   */
  const botColumns = useMemo(() => [
    {
      key: 'Bot_name',
      label: 'Agent Name',
      headerIcon: <FaRobot />,
      width: 'min-w-[300px]',
      render: (value, row) => renderBotName(row),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerIcon: <MdEdit />,
      width: 'min-w-[150px]',
      render: (value, row) => {
        if (!row) return <span className="text-center block text-zinc-400">--</span>;
        
        return (
          <button
            onClick={(e) => handleReplicateBot(row, e)}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg transition-all hover:shadow-md"
            style={{
              backgroundColor: theme.primary,
              color: 'white',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.opacity = '0.9';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.opacity = '1';
              e.currentTarget.style.transform = 'translateY(0)';
            }}
            aria-label={`Edit bot configuration for ${row.Bot_name}`}
            title="Edit this bot's configuration"
          >
            <MdEdit className="w-4 h-4" />
            <span>Edit</span>
          </button>
        );
      },
    },
    {
      key: 'Bot_status',
      label: 'Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[110px]',
      render: (value, row) => renderInactiveStatus(row),
    },
    { key: 'Bot_type', label: 'Bot Type', headerIcon: <MdCategory />, width: 'min-w-[180px]' },
    { key: 'InitialRatio', label: 'Initial Ratio', headerIcon: <MdSwapVerticalCircle />, width: 'min-w-[130px]', render: (value, row) => (row && row.InitialRatio != null && row.InitialRatio !== 0) ? parseFloat(row.InitialRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'upperLimitRatio', label: 'Upper Limit', headerIcon: <MdArrowUpward />, width: 'min-w-[130px]', render: (value, row) => (row && row.upperLimitRatio != null && row.upperLimitRatio !== 0) ? parseFloat(row.upperLimitRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'lowerLimitRatio', label: 'Lower Limit', headerIcon: <MdArrowDownward />, width: 'min-w-[130px]', render: (value, row) => (row && row.lowerLimitRatio != null && row.lowerLimitRatio !== 0) ? parseFloat(row.lowerLimitRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenAExchangeName', label: 'Token A Exchange', headerIcon: <FaExchangeAlt />, width: 'min-w-[160px]' },
    { key: 'TokenA', label: 'Token A', headerIcon: <FaCoins />, width: 'min-w-[140px]' },
    { key: 'TokenAQuantity', label: 'Token A Qty', headerIcon: <MdCalculate />, width: 'min-w-[130px]', render: (value, row) => (row && row.TokenAQuantity != null && row.TokenAQuantity !== 0) ? parseFloat(row.TokenAQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenAMaxQuantity', label: 'Token A Max', headerIcon: <MdTrendingUp />, width: 'min-w-[130px]', render: (value, row) => (row && row.TokenAMaxQuantity != null && row.TokenAMaxQuantity !== 0) ? parseFloat(row.TokenAMaxQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'NetTokenAQuantity', label: 'Net Token A', headerIcon: <MdSwapHoriz />, width: 'min-w-[130px]', render: (value, row) => (row && row.NetTokenAQuantity != null && row.NetTokenAQuantity !== 0) ? parseFloat(row.NetTokenAQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBExchangeName', label: 'Token B Exchange', headerIcon: <FaExchangeAlt />, width: 'min-w-[160px]' },
    { key: 'TokenB', label: 'Token B', headerIcon: <FaCoins />, width: 'min-w-[140px]' },
    { key: 'TokenBQuantity', label: 'Token B Qty', headerIcon: <MdCalculate />, width: 'min-w-[130px]', render: (value, row) => (row && row.TokenBQuantity != null && row.TokenBQuantity !== 0) ? parseFloat(row.TokenBQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBMaxQuantity', label: 'Token B Max', headerIcon: <MdTrendingUp />, width: 'min-w-[130px]', render: (value, row) => (row && row.TokenBMaxQuantity != null && row.TokenBMaxQuantity !== 0) ? parseFloat(row.TokenBMaxQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'NetTokenBQuantity', label: 'Net Token B', headerIcon: <MdSwapHoriz />, width: 'min-w-[130px]', render: (value, row) => (row && row.NetTokenBQuantity != null && row.NetTokenBQuantity !== 0) ? parseFloat(row.NetTokenBQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'Ratioavgspread', label: 'Ratio Avg Spread', headerIcon: <MdBarChart />, width: 'min-w-[150px]', render: (value, row) => (row && row.Ratioavgspread != null && row.Ratioavgspread !== 0) ? parseFloat(row.Ratioavgspread).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'Meanavgspread', label: 'Mean Avg Spread', headerIcon: <MdAddCircle />, width: 'min-w-[150px]', render: (value, row) => (row && row.Meanavgspread != null && row.Meanavgspread !== 0) ? parseFloat(row.Meanavgspread).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'spreadtype', label: 'Spread Type', headerIcon: <MdLocalOffer />, width: 'min-w-[130px]' },
    { key: 'Meantype', label: 'Mean Type', headerIcon: <MdCategory />, width: 'min-w-[120px]' },
    { key: 'TokenAMaker', label: 'Token A Maker', headerIcon: <MdSettings />, width: 'min-w-[140px]', render: (value, row) => (row && row.TokenAMaker != null && row.TokenAMaker !== 0) ? parseFloat(row.TokenAMaker).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBMaker', label: 'Token B Maker', headerIcon: <MdSettings />, width: 'min-w-[140px]', render: (value, row) => (row && row.TokenBMaker != null && row.TokenBMaker !== 0) ? parseFloat(row.TokenBMaker).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenATradeAccount', label: 'Token A Account', headerIcon: <FaWallet />, width: 'min-w-[180px]' },
    { key: 'TokenBTradeAccount', label: 'Token B Account', headerIcon: <FaWallet />, width: 'min-w-[180px]' },
    { key: 'NetocoCount', label: 'Net OCO Count', headerIcon: <FaHashtag />, width: 'min-w-[140px]' },
    {
      key: 'createdAt',
      label: 'Created At',
      headerIcon: <MdCreate />,
      width: 'min-w-[180px]',
      render: (value, row) => renderDate(row.createdAt),
    },
    {
      key: 'updatedAt',
      label: 'Updated At',
      headerIcon: <MdUpdate />,
      width: 'min-w-[180px]',
      render: (value, row) => renderDate(row.updatedAt),
    },
  ], [renderBotName, renderInactiveStatus, renderDate, handleReplicateBot, theme.primary]);

  /**
   * Transaction table columns (memoized)
   */
  const transactionColumns = useMemo(() => [
    {
      key: 'Bot_name',
      label: 'Bot Name',
      headerIcon: <FaRobot />,
      width: 'min-w-[250px]',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div 
            className="w-9 h-9 min-w-[36px] rounded-full bg-linear-to-br from-green-500/20 to-emerald-500/40 flex items-center justify-center text-sm font-bold text-green-600 shadow-sm"
            style={{ aspectRatio: '1/1', borderRadius: '50%', overflow: 'hidden' }}
          >
            {row.Bot_name?.substring(0, 2).toUpperCase() || 'TX'}
          </div>
          <span className="text-base font-semibold text-zinc-900">{row.Bot_name}</span>
        </div>
      ),
    },
    { key: 'BotType', label: 'Bot Type', headerIcon: <MdCategory />, width: 'min-w-[200px]' },
    { key: 'entryRatio', label: 'Entry Ratio', headerIcon: <MdSwapVerticalCircle />, width: 'min-w-[130px]', render: (value, row) => (row && row.entryRatio != null && row.entryRatio !== 0) ? parseFloat(row.entryRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'targetRatio', label: 'Target Ratio', headerIcon: <FaBullseye />, width: 'min-w-[130px]', render: (value, row) => (row && row.targetRatio != null && row.targetRatio !== 0) ? parseFloat(row.targetRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'InitialRatio', label: 'Initial Ratio', headerIcon: <MdSwapVerticalCircle />, width: 'min-w-[130px]', render: (value, row) => (row && row.InitialRatio != null && row.InitialRatio !== 0) ? parseFloat(row.InitialRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'ratiorange', label: 'Ratio Range', headerIcon: <MdHorizontalSplit />, width: 'min-w-[130px]', render: (value, row) => (row && row.ratiorange != null && row.ratiorange !== 0) ? parseFloat(row.ratiorange).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'initialmeanratio', label: 'Initial Mean Ratio', headerIcon: <MdAddCircle />, width: 'min-w-[160px]', render: (value, row) => (row && row.initialmeanratio != null && row.initialmeanratio !== 0) ? parseFloat(row.initialmeanratio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    
    // Numerator Trades
    {
      key: 'NumFirstTradeSide',
      label: 'Num First Side',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[140px]',
      render: (value, row) => renderTradeSide(row.NumFirstTradeSide),
    },
    { key: 'NumFirstTradeSymbol', label: 'Num First Symbol', headerIcon: <FaCoins />, width: 'min-w-[160px]' },
    { key: 'NumFirstTradePrice', label: 'Num First Price', headerIcon: <HiCurrencyDollar />, width: 'min-w-[150px]' },
    { key: 'NumFirstTradeQuantity', label: 'Num First Quantity', headerIcon: <MdCalculate />, width: 'min-w-[170px]' },
    { key: 'NumFirstTradeOrderType', label: 'Num First Order Type', headerIcon: <MdCategory />, width: 'min-w-[180px]' },
    { key: 'NumFirstTradeOrderId', label: 'Num First Order ID', headerIcon: <FaIdCard />, width: 'min-w-[200px]' },
    {
      key: 'NumTransactionStatus',
      label: 'Num Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[140px]',
      render: (value, row) => renderTransactionStatus(row.NumTransactionStatus),
    },
    
    {
      key: 'NumSecondTradeSide',
      label: 'Num Second Side',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[150px]',
      render: (value, row) => renderTradeSide(row.NumSecondTradeSide),
    },
    { key: 'NumSecondTradeSymbol', label: 'Num Second Symbol', headerIcon: <FaCoins />, width: 'min-w-[170px]' },
    { key: 'NumSecondTradePrice', label: 'Num Second Price', headerIcon: <HiCurrencyDollar />, width: 'min-w-[160px]' },
    { key: 'NumSecondTradeQuantity', label: 'Num Second Quantity', headerIcon: <MdCalculate />, width: 'min-w-[180px]' },
    { key: 'NumSecondTradeOrderType', label: 'Num Second Order Type', headerIcon: <MdCategory />, width: 'min-w-[190px]' },
    { key: 'NumSecondTradeOrderId', label: 'Num Second Order ID', headerIcon: <FaIdCard />, width: 'min-w-[210px]' },
    {
      key: 'NumSecondTransactionStatus',
      label: 'Num Second Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[160px]',
      render: (value, row) => renderTransactionStatus(row.NumSecondTransactionStatus),
    },

    // Denominator Trades
    {
      key: 'DenFirstTradeSide',
      label: 'Den First Side',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[140px]',
      render: (value, row) => renderTradeSide(row.DenFirstTradeSide),
    },
    { key: 'DenFirstTradeSymbol', label: 'Den First Symbol', headerIcon: <FaCoins />, width: 'min-w-[160px]' },
    { key: 'DenFirstTradePrice', label: 'Den First Price', headerIcon: <HiCurrencyDollar />, width: 'min-w-[150px]' },
    { key: 'DenFirstTradeQuantity', label: 'Den First Quantity', headerIcon: <MdCalculate />, width: 'min-w-[170px]' },
    { key: 'DenFirstTradeOrderType', label: 'Den First Order Type', headerIcon: <MdCategory />, width: 'min-w-[180px]' },
    { key: 'DenFirstTradeOrderId', label: 'Den First Order ID', headerIcon: <FaIdCard />, width: 'min-w-[200px]' },
    {
      key: 'DenTransactionStatus',
      label: 'Den Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[140px]',
      render: (value, row) => renderTransactionStatus(row.DenTransactionStatus),
    },

    {
      key: 'DenSecondTradeSide',
      label: 'Den Second Side',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[150px]',
      render: (value, row) => renderTradeSide(row.DenSecondTradeSide),
    },
    { key: 'DenSecondTradeSymbol', label: 'Den Second Symbol', headerIcon: <FaCoins />, width: 'min-w-[170px]' },
    { key: 'DenSecondTradePrice', label: 'Den Second Price', headerIcon: <HiCurrencyDollar />, width: 'min-w-[160px]' },
    { key: 'DenSecondTradeQuantity', label: 'Den Second Quantity', headerIcon: <MdCalculate />, width: 'min-w-[180px]' },
    { key: 'DenSecondTradeOrderType', label: 'Den Second Order Type', headerIcon: <MdCategory />, width: 'min-w-[190px]' },
    { key: 'DenSecondTradeOrderId', label: 'Den Second Order ID', headerIcon: <FaIdCard />, width: 'min-w-[210px]' },
    {
      key: 'DenSecondTransactionStatus',
      label: 'Den Second Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[160px]',
      render: (value, row) => renderTransactionStatus(row.DenSecondTransactionStatus),
    },

    // Additional Fields
    { key: 'Initialprice', label: 'Initial Price', headerIcon: <HiCurrencyDollar />, width: 'min-w-[130px]' },
    { key: 'pricerange', label: 'Price Range', headerIcon: <MdHorizontalSplit />, width: 'min-w-[130px]', render: (value, row) => (row && row.pricerange != null && row.pricerange !== 0) ? parseFloat(row.pricerange).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'entrytimeStamp', label: 'Entry Timestamp', headerIcon: <MdSchedule />, width: 'min-w-[180px]' },
    
    {
      key: 'createdAt',
      label: 'Created At',
      headerIcon: <MdCreate />,
      width: 'min-w-[180px]',
      render: (value, row) => renderDate(row.createdAt),
    },
    {
      key: 'updatedAt',
      label: 'Updated At',
      headerIcon: <MdUpdate />,
      width: 'min-w-[180px]',
      render: (value, row) => renderDate(row.updatedAt),
    },
  ], [renderTradeSide, renderTransactionStatus, renderDate]);

  /**
   * Dynamic columns based on active tab
   */
  const columns = useMemo(() => {
    return activeTab === 'bots' ? botColumns : transactionColumns;
  }, [activeTab, botColumns, transactionColumns]);

  /* ==================== ✅ CSV EXPORT PREPARATION ==================== */

  const csvColumns = useMemo(() => columns.map(col => ({
    key: col.key,
    label: col.label,
  })), [columns]);

  const botCsvData = useMemo(() => filteredData.map((bot, index) => {
    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      const date = new Date(dateString);
      return `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
    };

    return {
      sno: index + 1,
      Bot_name: bot.Bot_name,
      Bot_status: bot.Bot_status,
      Bot_type: bot.Bot_type,
      InitialRatio: bot.InitialRatio,
      upperLimitRatio: bot.upperLimitRatio,
      lowerLimitRatio: bot.lowerLimitRatio,
      TokenAExchangeName: bot.TokenAExchangeName,
      TokenA: bot.TokenA,
      TokenAQuantity: bot.TokenAQuantity,
      TokenAMaxQuantity: bot.TokenAMaxQuantity,
      NetTokenAQuantity: bot.NetTokenAQuantity,
      TokenBExchangeName: bot.TokenBExchangeName,
      TokenB: bot.TokenB,
      TokenBQuantity: bot.TokenBQuantity,
      TokenBMaxQuantity: bot.TokenBMaxQuantity,
      NetTokenBQuantity: bot.NetTokenBQuantity,
      Ratioavgspread: bot.Ratioavgspread,
      Meanavgspread: bot.Meanavgspread,
      spreadtype: bot.spreadtype,
      Meantype: bot.Meantype,
      TokenAMaker: bot.TokenAMaker,
      TokenBMaker: bot.TokenBMaker,
      TokenATradeAccount: bot.TokenATradeAccount,
      TokenBTradeAccount: bot.TokenBTradeAccount,
      NetocoCount: bot.NetocoCount,
      createdAt: formatDate(bot.createdAt),
      updatedAt: formatDate(bot.updatedAt),
    };
  }), [filteredData]);

  const transactionsCsvData = useMemo(() => filteredTransactions.map((tx, index) => {
    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      const date = new Date(dateString);
      return `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
    };

    return {
      sno: index + 1,
      Bot_name: tx.Bot_name,
      BotType: tx.BotType,
      entryRatio: tx.entryRatio,
      targetRatio: tx.targetRatio,
      InitialRatio: tx.InitialRatio,
      ratiorange: tx.ratiorange,
      initialmeanratio: tx.initialmeanratio,
      NumFirstTradeSide: tx.NumFirstTradeSide,
      NumFirstTradeSymbol: tx.NumFirstTradeSymbol,
      NumFirstTradePrice: tx.NumFirstTradePrice,
      NumFirstTradeQuantity: tx.NumFirstTradeQuantity,
      NumFirstTradeOrderType: tx.NumFirstTradeOrderType,
      NumFirstTradeOrderId: tx.NumFirstTradeOrderId,
      NumTransactionStatus: tx.NumTransactionStatus,
      NumSecondTradeSide: tx.NumSecondTradeSide,
      NumSecondTradeSymbol: tx.NumSecondTradeSymbol,
      NumSecondTradePrice: tx.NumSecondTradePrice,
      NumSecondTradeQuantity: tx.NumSecondTradeQuantity,
      NumSecondTradeOrderType: tx.NumSecondTradeOrderType,
      NumSecondTradeOrderId: tx.NumSecondTradeOrderId,
      NumSecondTransactionStatus: tx.NumSecondTransactionStatus,
      DenFirstTradeSide: tx.DenFirstTradeSide,
      DenFirstTradeSymbol: tx.DenFirstTradeSymbol,
      DenFirstTradePrice: tx.DenFirstTradePrice,
      DenFirstTradeQuantity: tx.DenFirstTradeQuantity,
      DenFirstTradeOrderType: tx.DenFirstTradeOrderType,
      DenFirstTradeOrderId: tx.DenFirstTradeOrderId,
      DenTransactionStatus: tx.DenTransactionStatus,
      DenSecondTradeSide: tx.DenSecondTradeSide,
      DenSecondTradeSymbol: tx.DenSecondTradeSymbol,
      DenSecondTradePrice: tx.DenSecondTradePrice,
      DenSecondTradeQuantity: tx.DenSecondTradeQuantity,
      DenSecondTradeOrderType: tx.DenSecondTradeOrderType,
      DenSecondTradeOrderId: tx.DenSecondTradeOrderId,
      DenSecondTransactionStatus: tx.DenSecondTransactionStatus,
      Initialprice: tx.Initialprice,
      pricerange: tx.pricerange,
      entrytimeStamp: tx.entrytimeStamp,
      createdAt: formatDate(tx.createdAt),
      updatedAt: formatDate(tx.updatedAt),
    };
  }), [filteredTransactions]);

  const csvData = useMemo(() => {
    return activeTab === 'bots' ? botCsvData : transactionsCsvData;
  }, [activeTab, botCsvData, transactionsCsvData]);

  /* ==================== ✅ UI COMPONENTS (MEMOIZED) ==================== */

  const searchBarComponent = useMemo(() => (
    <div className="relative w-full">
      <div 
        className="absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center transition-colors"
        style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
      >
        <MdSearch className="w-3.5 h-3.5" style={{ color: theme.primary }} />
      </div>
      <input
        type="text"
        placeholder={activeTab === 'bots' ? 'Search bots, tokens, accounts...' : 'Search transactions, symbols...'}
        value={searchQuery}
        onChange={handleSearchChange}
        className="w-full h-9 pl-10 pr-9 rounded-full border border-slate-200 bg-white text-sm transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-opacity-50"
        style={{ borderColor: searchQuery ? `rgba(${theme.primaryRgb}, 0.3)` : undefined }}
      />
      {searchQuery && (
        <button
          onClick={() => setSearchQuery('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors"
          aria-label="Clear search"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  ), [searchQuery, handleSearchChange, theme.primary, theme.primaryRgb, activeTab]);

  const dateRangeComponent = useMemo(() => (
    <div className="flex items-center gap-3">
      <button
        onClick={() => {
          if (csvData && csvData.length > 0) {
            const filename = activeTab === 'bots' 
              ? 'spread_num_den_v4_inactive_bots' 
              : 'spread_num_den_v4_transactions';
            exportToCSV(csvData, csvColumns, filename);
          }
        }}
        className="inline-flex items-center gap-2 px-4 bg-gray-100 border-none rounded-full text-sm font-medium text-gray-700 cursor-pointer transition-colors hover:bg-gray-200"
        style={{ height: '36px', boxSizing: 'border-box' }}
      >
        <MdFileDownload className="w-4 h-4" />
        <span>Export CSV</span>
      </button>
      
      <Suspense fallback={<ComponentSkeleton />}>
        <DateRangePicker
          startDate={startDate}
          endDate={endDate}
          onDateChange={handleDateChange}
          onClear={handleClearDates}
          placeholder={{ start: 'Start Date', end: 'End Date' }}
        />
      </Suspense>
    </div>
  ), [csvData, csvColumns, startDate, endDate, handleDateChange, handleClearDates, activeTab]);

  /* ==================== RENDER ==================== */

  if (loading) {
    return (
      <div className="space-y-6">
        <AutoPageHeader icon={MdCancel} />
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div 
              className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 mb-4" 
              style={{ borderTopColor: theme.primary }}
            />
            <p className="text-sm text-zinc-600">Loading bot data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AutoPageHeader icon={MdCancel} />

      {/* Error Banners */}
      {error && (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 mb-1">Error Loading Bot Data</p>
            <p className="text-sm text-red-700">{error}</p>
          </div>
          <button
            onClick={retryFetch}
            className="px-4 py-2 text-sm font-medium text-red-700 hover:text-red-900 border border-red-300 rounded-lg hover:bg-red-100 transition-colors shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {transactionsError && (
        <div className="p-4 rounded-lg border border-yellow-300 bg-yellow-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-yellow-800 mb-1">Error Loading Transaction Data</p>
            <p className="text-sm text-yellow-700">{transactionsError}</p>
          </div>
          <button
            onClick={retryFetch}
            className="px-4 py-2 text-sm font-medium text-yellow-700 hover:text-yellow-900 border border-yellow-300 rounded-lg hover:bg-yellow-100 transition-colors shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex items-center gap-2 border-b border-zinc-200 pb-2">
        <button
          onClick={() => handleTabChange('bots')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'bots'
              ? 'text-white shadow-md'
              : 'text-zinc-600 hover:bg-zinc-100'
          }`}
          style={{
            backgroundColor: activeTab === 'bots' ? theme.primary : 'transparent',
          }}
        >
          <div className="flex items-center gap-2">
            <MdList className="w-4 h-4" />
            <span>Inactive Bots ({allData.length})</span>
          </div>
        </button>
        <button
          onClick={() => handleTabChange('transactions')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'transactions'
              ? 'text-white shadow-md'
              : 'text-zinc-600 hover:bg-zinc-100'
          }`}
          style={{
            backgroundColor: activeTab === 'transactions' ? theme.primary : 'transparent',
          }}
        >
          <div className="flex items-center gap-2">
            <MdSwapHoriz className="w-4 h-4" />
            <span>Transactions ({transactionsData.length})</span>
          </div>
        </button>
      </div>

      {/* Summary Cards with Statistics from Bot Data */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          // Skeleton Loaders
          <>
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : botStats ? (
          <>
              {/* Inactive Bots Card */}
              <div 
                className="group rounded-2xl border bg-white p-5 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.02]"
                style={{
                  borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
                  background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.3)`;
                  e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.1) 0%, #ffffff 100%)`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.15)`;
                  e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`;
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6"
                      style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                    >
                      <MdCancel 
                        className="w-6 h-6 transition-all duration-300 group-hover:scale-125" 
                        style={{ color: theme.primary }} 
                      />
                    </div>
                    <h3 className="text-sm font-medium text-zinc-600">Inactive Bots</h3>
                  </div>
                  <MdOpenInNew 
                    className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                    style={{ color: theme.primary }}
                  />
                </div>
                <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">
                  {botStats.totalBots || 0}
                </p>
              </div>

              {/* Total Net Token A Quantity Card */}
              <div 
                className="group rounded-2xl border bg-white p-5 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.02]"
                style={{
                  borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
                  background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.3)`;
                  e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.1) 0%, #ffffff 100%)`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.15)`;
                  e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`;
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6"
                      style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                    >
                      <MdTrendingUp 
                        className="w-6 h-6 transition-all duration-300 group-hover:scale-125 group-hover:rotate-12" 
                        style={{ color: theme.primary }} 
                      />
                    </div>
                    <h3 className="text-sm font-medium text-zinc-600">Net Token A Qty</h3>
                  </div>
                  <MdOpenInNew 
                    className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                    style={{ color: theme.primary }}
                  />
                </div>
                <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">
                  {botStats.totalNetTokenAQuantity ? parseFloat(botStats.totalNetTokenAQuantity).toFixed(3) : '0.000'}
                </p>
              </div>

              {/* Total Net Token B Quantity Card */}
              <div 
                className="group rounded-2xl border bg-white p-5 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.02]"
                style={{
                  borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
                  background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.3)`;
                  e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.1) 0%, #ffffff 100%)`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.15)`;
                  e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`;
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6"
                      style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                    >
                      <MdTrendingDown 
                        className="w-6 h-6 transition-all duration-300 group-hover:scale-125 group-hover:-rotate-12" 
                        style={{ color: theme.primary }} 
                      />
                    </div>
                    <h3 className="text-sm font-medium text-zinc-600">Net Token B Qty</h3>
                  </div>
                  <MdOpenInNew 
                    className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                    style={{ color: theme.primary }}
                  />
                </div>
                <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">
                  {botStats.totalNetTokenBQuantity ? parseFloat(botStats.totalNetTokenBQuantity).toFixed(3) : '0.000'}
                </p>
              </div>

              {/* Total OCO Count Card */}
              <div 
                className="group rounded-2xl border bg-white p-5 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.02]"
                style={{
                  borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
                  background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.3)`;
                  e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.1) 0%, #ffffff 100%)`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.15)`;
                  e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`;
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6"
                      style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                    >
                      <MdSwapHoriz 
                        className="w-6 h-6 transition-all duration-300 group-hover:scale-125 group-hover:rotate-180" 
                        style={{ color: theme.primary }} 
                      />
                    </div>
                    <h3 className="text-sm font-medium text-zinc-600">Total OCO Count</h3>
                  </div>
                  <MdOpenInNew 
                    className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                    style={{ color: theme.primary }}
                  />
                </div>
                <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">
                  {botStats.totalNetocoCount || 0}
                </p>
              </div>
            </>
          ) : (
            // Empty state when no data is available
            <div className="col-span-4 rounded-2xl border bg-white p-8 text-center">
              <p className="text-sm text-zinc-500">No bot data available</p>
            </div>
          )}
      </div>

      {/* Results Counter */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm text-zinc-600">
          {(searchQuery || startDate || endDate) && (
            <>
              Found <span className="font-semibold" style={{ color: theme.primary }}>
                {activeTab === 'bots' ? filteredData.length : filteredTransactions.length}
              </span> result{(activeTab === 'bots' ? filteredData.length : filteredTransactions.length) !== 1 ? 's' : ''}
              {' '}/
            </>
          )}
          <span className="font-semibold">
            {' '}{activeTab === 'bots' ? allData.length : transactionsData.length}
          </span> total {activeTab === 'bots' ? 'bots' : 'transactions'}
        </div>
      </div>

      {/* Trading Table - ✅ LAZY LOADED */}
      <div className="space-y-4">
        <Suspense fallback={<TableSkeleton />}>
          <TradingTable
            tabs={[{ 
              id: 'all', 
              label: 'All', 
              data: paginatedData 
            }]}
            filters={[]}
            dateRangePicker={dateRangeComponent}
            searchBar={searchBarComponent}
            columns={columns}
            selectable={false}
            showSerialNumber={true}
            startSerialNumber={(currentPage - 1) * itemsPerPage + 1}
            onRowClick={handleRowClick}
          />
        </Suspense>

        {/* Pagination - ✅ LAZY LOADED */}
        <Suspense fallback={<ComponentSkeleton />}>
          <Pagination
            totalItems={activeTab === 'bots' ? filteredData.length : filteredTransactions.length}
            itemsPerPage={itemsPerPage}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleItemsPerPageChange}
            showProgressBar={false}
            showItemRange={true}
            itemsPerPageOptions={[5, 10, 20, 50, 100]}
          />
        </Suspense>
      </div>
    </div>
  );
}
