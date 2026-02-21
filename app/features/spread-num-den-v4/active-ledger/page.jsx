'use client';

/**
 * ============================================
 * SPREAD NUM-DEN V4 ACTIVE LEDGER - HYPER-OPTIMIZED
 * ============================================
 * 
 * Features:
 * ✅ Displays active Num-Den Spread OCO Unwinding bots
 * ✅ Fetches volume data (2PM metrics, RTPS, pairs data)
 * ✅ Fetches bot data with detailed configurations
 * ✅ Click bot to view transactions (fetched from filtered ratio API)
 * ✅ Summary cards with real-time metrics
 * ✅ Date range filtering & search
 * ✅ CSV export functionality
 * ✅ Dynamic theme switching
 * ✅ Code splitting with lazy loading
 * ✅ Deferred data loading for performance
 * 
 * API Endpoints Used:
 * - GET /getactivevolume2pmdata - Volume metrics and pairs data
 * - POST /get_filtered_spreadbots - Bot data (type: numDenSpreadOCOunwinding, status: Active)
 * - POST /get_filtered_ratio_transactions - Transaction data for specific bot
 * 
 * Backend Models:
 * - SpreadRatioDetails (bot data)
 * - TransBinusdtgridDetails (transaction data)
 */

import { useState, useMemo, useEffect, useCallback, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { AutoPageHeader } from '../../../components/ui';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';
import { 
  MdCheckCircle, 
  MdAttachMoney, 
  MdTrendingUp,
  MdTrendingDown,
  MdSearch, 
  MdFileDownload,
  MdSwapHoriz,
  MdList,
  MdOpenInNew,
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
  MdHorizontalSplit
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
  FaHashtag
} from 'react-icons/fa';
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

export default function ActiveSpreadNumDenV4LedgerPage() {
  const { theme } = useTheme();
  const router = useRouter();

  /* ==================== STATE MANAGEMENT ==================== */
  
  // Bot data state
  const [allData, setAllData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Bot statistics (calculated from bot data)
  const [botStats, setBotStats] = useState(null);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Tab state
  const [activeTab, setActiveTab] = useState('bots');

  // Transaction data state
  const [transactionsData, setTransactionsData] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);

  /* ==================== ✅ DATA FETCHING: Priority-based loading ==================== */

  /**
   * Fetch bot data (priority) and volume data (deferred)
   * This ensures the UI renders quickly with bot data first
   */
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      try {
        // ✅ PRIORITY: Load critical bot data first
        let botsArray = [];
        
        try {
          const botResponse = await api.getFilteredSpreadBots('numDenSpreadOCOunwinding', 'Active');
          // Extract bots array from response (API returns {bots: Array})
          botsArray = botResponse?.bots || botResponse;
        } catch (botError) {
          // ✅ Handle 409 (no bots found) gracefully - treat as empty result
          if (botError?.response?.status === 409 || botError?.status === 409) {
            console.log('ℹ️ No active bots found (this is okay)');
            botsArray = [];
          } else {
            // Re-throw other errors
            throw botError;
          }
        }
        
        if (botsArray && Array.isArray(botsArray)) {
          console.log('✅ Loaded', botsArray.length, 'active bots');
          setAllData(botsArray);
          setError(null);
        } else {
          setAllData([]);
        }
        
        setLoading(false);
        // ✅ Stats will be calculated by useEffect when allData is set
        
        // ✅ DEFERRED: Load transactions after bots render (non-blocking)
        setTimeout(async () => {
          setTransactionsLoading(true);
          
          try {
            const transactionResponse = await Promise.allSettled([
              api.getSellingMeanSpreadTransactions()
            ]);
            
            // Handle transaction data
            if (transactionResponse[0].status === 'fulfilled' && transactionResponse[0].value?.transactions) {
              console.log('💰 Loaded', transactionResponse[0].value.transactions.length, 'transactions');
              setTransactionsData(transactionResponse[0].value.transactions);
            }
          } catch (error) {
            console.error('❌ Error fetching transaction data:', error);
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
   * Filter data based on search query and date range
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
   * ✅ Switch data based on active tab
   */
  const currentTabData = useMemo(() => {
    return activeTab === 'bots' ? filteredData : transactionsData;
  }, [activeTab, filteredData, transactionsData]);

  /**
   * Paginated data (based on active tab)
   */
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return currentTabData.slice(startIndex, endIndex);
  }, [currentTabData, currentPage, itemsPerPage]);

  /* ==================== ✅ EVENT HANDLERS (OPTIMIZED with useCallback) ==================== */

  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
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
   * Handle tab change
   */
  const handleTabChange = useCallback((tab) => {
    setActiveTab(tab);
    setCurrentPage(1); // Reset to first page when switching tabs
  }, []);

  /**
   * Navigate to bot-specific transactions page (only on bots tab)
   */
  const handleRowClick = useCallback((row) => {
    // Only navigate on bots tab
    if (activeTab !== 'bots') return;
    
    if (!row || !row.Bot_name) return;
    console.log('Navigate to transactions for:', row.Bot_name);
    router.push(`/features/spread-num-den-v4/transactions/${encodeURIComponent(row.Bot_name)}?from=active`);
  }, [router, activeTab]);

  /**
   * Retry fetch function (parallel fetching)
   */
  const retryFetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const botResponse = await Promise.allSettled([
        api.getFilteredSpreadBots('numDenSpreadOCOunwinding', 'Active'),
      ]);

      // ✅ Handle bot data (with 409 handling)
      let botsArray = [];
      if (botResponse[0].status === 'fulfilled') {
        botsArray = botResponse[0].value?.bots || botResponse[0].value;
      } else if (botResponse[0].reason?.response?.status === 409 || botResponse[0].reason?.status === 409) {
        // 409 means no bots found - treat as empty array
        console.log('ℹ️ No active bots found (this is okay)');
        botsArray = [];
      } else {
        // Other errors
        console.error('Error fetching bots:', botResponse[0].reason);
        const errorMessage = botResponse[0].reason?.message || 'Failed to load bot data';
        setError(`Unable to fetch bot data: ${errorMessage}`);
      }
      
      if (botsArray && Array.isArray(botsArray)) {
        setAllData(botsArray);
        setError(null);
      } else {
        setAllData([]);
      }
      // ✅ Stats will be calculated by useEffect when allData is set
    } catch (error) {
      console.error('Error in retryFetch:', error);
      const errorMessage = error?.apiError?.message || error?.message || 'Failed to load data';
      setError(`Unable to fetch data: ${errorMessage}`);
      setAllData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /* ==================== ✅ TABLE COLUMN DEFINITIONS ==================== */

  // Extracted render functions for performance
  const renderBotName = useCallback((row) => (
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
        {row.Bot_name?.substring(0, 2).toUpperCase() || 'SN'}
      </div>
      <span 
        className="text-base font-semibold group-hover:underline transition-all flex items-center gap-2"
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
  ), [handleRowClick, theme.primary]);

  const renderStatus = useCallback((row) => {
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
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return <span className="text-center block text-zinc-400">--</span>;
      
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
    } catch {
      return <span className="text-center block text-zinc-400">--</span>;
    }
  }, []);

  /**
   * Bot columns definition (memoized)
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
      key: 'Bot_status',
      label: 'Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[110px]',
      render: (value, row) => renderStatus(row),
    },
    { key: 'Bot_type', label: 'Bot Type', headerIcon: <MdCategory />, width: 'min-w-[180px]', render: (value, row) => row?.Bot_type || <span className="text-center block text-zinc-400">--</span> },
    { key: 'InitialRatio', label: 'Initial Ratio', headerIcon: <MdSwapVerticalCircle />, width: 'min-w-[130px]', render: (value, row) => (row && row.InitialRatio != null && row.InitialRatio !== 0) ? parseFloat(row.InitialRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'upperLimitRatio', label: 'Upper Limit', headerIcon: <MdArrowUpward />, width: 'min-w-[130px]', render: (value, row) => (row && row.upperLimitRatio != null && row.upperLimitRatio !== 0) ? parseFloat(row.upperLimitRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'lowerLimitRatio', label: 'Lower Limit', headerIcon: <MdArrowDownward />, width: 'min-w-[130px]', render: (value, row) => (row && row.lowerLimitRatio != null && row.lowerLimitRatio !== 0) ? parseFloat(row.lowerLimitRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenAExchangeName', label: 'Token A Exchange', headerIcon: <FaExchangeAlt />, width: 'min-w-[160px]', render: (value, row) => row?.TokenAExchangeName || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenA', label: 'Token A', headerIcon: <FaCoins />, width: 'min-w-[140px]', render: (value, row) => row?.TokenA || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenAQuantity', label: 'Token A Qty', headerIcon: <MdCalculate />, width: 'min-w-[130px]', render: (value, row) => (row && row.TokenAQuantity != null && row.TokenAQuantity !== 0) ? parseFloat(row.TokenAQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenAMaxQuantity', label: 'Token A Max', headerIcon: <MdTrendingUp />, width: 'min-w-[130px]', render: (value, row) => (row && row.TokenAMaxQuantity != null && row.TokenAMaxQuantity !== 0) ? parseFloat(row.TokenAMaxQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'NetTokenAQuantity', label: 'Net Token A', headerIcon: <MdSwapHoriz />, width: 'min-w-[130px]', render: (value, row) => (row && row.NetTokenAQuantity != null && row.NetTokenAQuantity !== 0) ? parseFloat(row.NetTokenAQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBExchangeName', label: 'Token B Exchange', headerIcon: <FaExchangeAlt />, width: 'min-w-[160px]', render: (value, row) => row?.TokenBExchangeName || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenB', label: 'Token B', headerIcon: <FaCoins />, width: 'min-w-[140px]', render: (value, row) => row?.TokenB || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBQuantity', label: 'Token B Qty', headerIcon: <MdCalculate />, width: 'min-w-[130px]', render: (value, row) => (row && row.TokenBQuantity != null && row.TokenBQuantity !== 0) ? parseFloat(row.TokenBQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBMaxQuantity', label: 'Token B Max', headerIcon: <MdTrendingUp />, width: 'min-w-[130px]', render: (value, row) => (row && row.TokenBMaxQuantity != null && row.TokenBMaxQuantity !== 0) ? parseFloat(row.TokenBMaxQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'NetTokenBQuantity', label: 'Net Token B', headerIcon: <MdSwapHoriz />, width: 'min-w-[130px]', render: (value, row) => (row && row.NetTokenBQuantity != null && row.NetTokenBQuantity !== 0) ? parseFloat(row.NetTokenBQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'Ratioavgspread', label: 'Ratio Avg Spread', headerIcon: <MdBarChart />, width: 'min-w-[150px]', render: (value, row) => (row && row.Ratioavgspread != null && row.Ratioavgspread !== 0) ? parseFloat(row.Ratioavgspread).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'Meanavgspread', label: 'Mean Avg Spread', headerIcon: <MdAddCircle />, width: 'min-w-[150px]', render: (value, row) => (row && row.Meanavgspread != null && row.Meanavgspread !== 0) ? parseFloat(row.Meanavgspread).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'spreadtype', label: 'Spread Type', headerIcon: <MdLocalOffer />, width: 'min-w-[130px]', render: (value, row) => row?.spreadtype || <span className="text-center block text-zinc-400">--</span> },
    { key: 'Meantype', label: 'Mean Type', headerIcon: <MdCategory />, width: 'min-w-[120px]', render: (value, row) => row?.Meantype || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenAMaker', label: 'Token A Maker', headerIcon: <MdSettings />, width: 'min-w-[140px]', render: (value, row) => (row && row.TokenAMaker != null && row.TokenAMaker !== 0) ? parseFloat(row.TokenAMaker).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBMaker', label: 'Token B Maker', headerIcon: <MdSettings />, width: 'min-w-[140px]', render: (value, row) => (row && row.TokenBMaker != null && row.TokenBMaker !== 0) ? parseFloat(row.TokenBMaker).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenATradeAccount', label: 'Token A Account', headerIcon: <FaWallet />, width: 'min-w-[180px]', render: (value, row) => row?.TokenATradeAccount || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBTradeAccount', label: 'Token B Account', headerIcon: <FaWallet />, width: 'min-w-[180px]', render: (value, row) => row?.TokenBTradeAccount || <span className="text-center block text-zinc-400">--</span> },
    { key: 'UpsideClosingTradeAccount', label: 'Upside OCO Account', headerIcon: <MdAccountBalanceWallet />, width: 'min-w-[200px]', render: (value, row) => row?.UpsideClosingTradeAccount || <span className="text-center block text-zinc-400">--</span> },
    { key: 'DownsideClosingTradeAccount', label: 'Downside OCO Account', headerIcon: <MdAccountBalanceWallet />, width: 'min-w-[200px]', render: (value, row) => row?.DownsideClosingTradeAccount || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenAClosingQuantity', label: 'Token A OCO Qty', headerIcon: <MdShoppingCart />, width: 'min-w-[160px]', render: (value, row) => (row && row.TokenAClosingQuantity != null && row.TokenAClosingQuantity !== 0) ? parseFloat(row.TokenAClosingQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBClosingQuantity', label: 'Token B OCO Qty', headerIcon: <MdShoppingCart />, width: 'min-w-[160px]', render: (value, row) => (row && row.TokenBClosingQuantity != null && row.TokenBClosingQuantity !== 0) ? parseFloat(row.TokenBClosingQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'EntryOrderMaxTime', label: 'Entry Timer (s)', headerIcon: <MdSchedule />, width: 'min-w-[150px]', render: (value, row) => row?.EntryOrderMaxTime || <span className="text-center block text-zinc-400">--</span> },
    { key: 'ExitOrderMaxTime', label: 'Max OCO Count', headerIcon: <FaHashtag />, width: 'min-w-[140px]', render: (value, row) => row?.ExitOrderMaxTime || <span className="text-center block text-zinc-400">--</span> },
    { key: 'NetocoCount', label: 'Net OCO Count', headerIcon: <FaHashtag />, width: 'min-w-[140px]', render: (value, row) => (row && row.NetocoCount != null) ? row.NetocoCount : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TargetProfitPercent', label: 'Target Profit $', headerIcon: <FaBullseye />, width: 'min-w-[150px]', render: (value, row) => row?.TargetProfitPercent || <span className="text-center block text-zinc-400">--</span> },
    { key: 'StopLossPercent', label: 'Stop Loss $', headerIcon: <FaShieldAlt />, width: 'min-w-[130px]', render: (value, row) => row?.StopLossPercent || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TargetProfitPercentB', label: 'Target Profit B $', headerIcon: <FaBullseye />, width: 'min-w-[160px]', render: (value, row) => row?.TargetProfitPercentB || <span className="text-center block text-zinc-400">--</span> },
    { key: 'StopLossPercentB', label: 'Stop Loss B $', headerIcon: <FaShieldAlt />, width: 'min-w-[150px]', render: (value, row) => row?.StopLossPercentB || <span className="text-center block text-zinc-400">--</span> },
    { key: 'timeLimitForNextOrder', label: 'Next Order Interval', headerIcon: <MdTimer />, width: 'min-w-[170px]', render: (value, row) => row?.timeLimitForNextOrder || <span className="text-center block text-zinc-400">--</span> },
    { key: 'priceavgspread', label: 'Price Avg Spread', headerIcon: <MdBarChart />, width: 'min-w-[150px]', render: (value, row) => (row && row.priceavgspread != null && row.priceavgspread !== 0) ? parseFloat(row.priceavgspread).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'priceavgspreadB', label: 'Price Avg Spread B', headerIcon: <MdBarChart />, width: 'min-w-[160px]', render: (value, row) => (row && row.priceavgspreadB != null && row.priceavgspreadB !== 0) ? parseFloat(row.priceavgspreadB).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'Priceenabled', label: 'Price Enabled', headerIcon: <FaDollarSign />, width: 'min-w-[130px]', render: (value, row) => row?.Priceenabled || <span className="text-center block text-zinc-400">--</span> },
    { key: 'dexenabled', label: 'DEX Enabled', headerIcon: <FaToggleOn />, width: 'min-w-[130px]', render: (value, row) => row?.dexenabled || <span className="text-center block text-zinc-400">--</span> },
    {
      key: 'createdAt',
      label: 'Created At',
      headerIcon: <MdCreate />,
      width: 'min-w-[180px]',
      render: (value, row) => renderDate(row?.createdAt),
    },
    {
      key: 'updatedAt',
      label: 'Updated At',
      headerIcon: <MdUpdate />,
      width: 'min-w-[180px]',
      render: (value, row) => renderDate(row?.updatedAt),
    },
  ], [renderBotName, renderStatus, renderDate]);

  /**
   * Transaction columns definition (memoized)
   */
  const transactionColumns = useMemo(() => [
    {
      key: 'Bot_name',
      label: 'Bot Name',
      headerIcon: <FaRobot />,
      width: 'min-w-[250px]',
      render: (value, row) => row?.Bot_name || <span className="text-center block text-zinc-400">--</span>,
    },
    { key: 'BotType', label: 'Bot Type', headerIcon: <MdCategory />, width: 'min-w-[200px]', render: (value, row) => row?.BotType || <span className="text-center block text-zinc-400">--</span> },
    { key: 'entryRatio', label: 'Entry Ratio', headerIcon: <MdSwapVerticalCircle />, width: 'min-w-[130px]', render: (value, row) => (row && row.entryRatio != null && row.entryRatio !== 0) ? parseFloat(row.entryRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'targetRatio', label: 'Target Ratio', headerIcon: <FaBullseye />, width: 'min-w-[130px]', render: (value, row) => (row && row.targetRatio != null && row.targetRatio !== 0) ? parseFloat(row.targetRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'InitialRatio', label: 'Initial Ratio', headerIcon: <MdSwapVerticalCircle />, width: 'min-w-[130px]', render: (value, row) => (row && row.InitialRatio != null && row.InitialRatio !== 0) ? parseFloat(row.InitialRatio).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'ratiorange', label: 'Ratio Range', headerIcon: <MdHorizontalSplit />, width: 'min-w-[130px]', render: (value, row) => (row && row.ratiorange != null && row.ratiorange !== 0) ? parseFloat(row.ratiorange).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    {
      key: 'createdAt',
      label: 'Created At',
      headerIcon: <MdCreate />,
      width: 'min-w-[180px]',
      render: (value, row) => row?.createdAt ? renderDate(row.createdAt) : <span className="text-center block text-zinc-400">--</span>,
    },
    {
      key: 'updatedAt',
      label: 'Updated At',
      headerIcon: <MdUpdate />,
      width: 'min-w-[180px]',
      render: (value, row) => row?.updatedAt ? renderDate(row.updatedAt) : <span className="text-center block text-zinc-400">--</span>,
    },
  ], [renderDate]);

  // ✅ Switch columns based on active tab
  const columns = useMemo(() => {
    return activeTab === 'bots' ? botColumns : transactionColumns;
  }, [activeTab, botColumns, transactionColumns]);

  /* ==================== ✅ CSV EXPORT PREPARATION ==================== */

  const csvColumns = useMemo(() => columns.map(col => ({
    key: col.key,
    label: col.label,
  })), [columns]);

  const csvData = useMemo(() => {
    const dataToExport = activeTab === 'bots' ? filteredData : transactionsData;
    return dataToExport.map((bot, index) => {
    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      const date = new Date(dateString);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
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
      UpsideClosingTradeAccount: bot.UpsideClosingTradeAccount,
      DownsideClosingTradeAccount: bot.DownsideClosingTradeAccount,
      TokenAClosingQuantity: bot.TokenAClosingQuantity,
      TokenBClosingQuantity: bot.TokenBClosingQuantity,
      EntryOrderMaxTime: bot.EntryOrderMaxTime,
      ExitOrderMaxTime: bot.ExitOrderMaxTime,
      NetocoCount: bot.NetocoCount,
      TargetProfitPercent: bot.TargetProfitPercent,
      StopLossPercent: bot.StopLossPercent,
      TargetProfitPercentB: bot.TargetProfitPercentB,
      StopLossPercentB: bot.StopLossPercentB,
      timeLimitForNextOrder: bot.timeLimitForNextOrder,
      priceavgspread: bot.priceavgspread,
      priceavgspreadB: bot.priceavgspreadB,
      Priceenabled: bot.Priceenabled,
      dexenabled: bot.dexenabled,
      createdAt: formatDate(bot.createdAt),
      updatedAt: formatDate(bot.updatedAt),
    };
  });
  }, [activeTab, filteredData, transactionsData]);

  /* ==================== ✅ UI COMPONENTS (MEMOIZED) ==================== */

  const filters = useMemo(() => [
    {
      key: 'all',
      label: 'All Agents',
      onClick: () => console.log('Show all'),
    },
    {
      key: 'exchange',
      label: 'Exchange',
      onClick: () => console.log('Filter by exchange'),
    },
    {
      key: 'type',
      label: 'Type',
      onClick: () => console.log('Filter by type'),
    },
  ], []);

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
        placeholder="Search bots, tokens, accounts..."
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
  ), [searchQuery, handleSearchChange, theme.primary, theme.primaryRgb]);

  const dateRangeComponent = useMemo(() => (
    <div className="flex items-center gap-3">
      <button
        onClick={() => {
          if (csvData && csvData.length > 0) {
            exportToCSV(csvData, csvColumns, 'spread_num_den_v4_active_bots');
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
  ), [csvData, csvColumns, startDate, endDate, handleDateChange, handleClearDates]);

  /* ==================== RENDER ==================== */

  if (loading) {
    return (
      <div className="space-y-6">
        <AutoPageHeader icon={MdCheckCircle} />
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
      <AutoPageHeader icon={MdCheckCircle} />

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
            <span>Active Bots ({allData.length})</span>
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
            {transactionsLoading && <span className="ml-1 text-xs">(Loading...)</span>}
          </div>
        </button>
      </div>

      {/* Summary Cards with Statistics from Bot Data */}
      {activeTab === 'bots' && (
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
              {/* Total Active Bots Card */}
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
                      <MdCheckCircle 
                        className="w-6 h-6 transition-all duration-300 group-hover:scale-125" 
                        style={{ color: theme.primary }} 
                      />
                    </div>
                    <h3 className="text-sm font-medium text-zinc-600">Active Bots</h3>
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
      )}

      {/* Transaction Summary Cards */}
      {activeTab === 'transactions' && transactionsData.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Total Transactions */}
          <div 
            className="rounded-2xl border bg-white p-5 shadow-lg"
            style={{
              borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
              background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`,
            }}
          >
            <div className="flex items-center gap-3 mb-3">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
              >
                <MdSwapHoriz className="w-6 h-6" style={{ color: theme.primary }} />
              </div>
              <h3 className="text-sm font-medium text-zinc-600">Total Transactions</h3>
            </div>
            <p className="text-3xl font-extrabold text-zinc-900">
              {transactionsData.length}
            </p>
          </div>

          {/* Unique Bots */}
          <div 
            className="rounded-2xl border bg-white p-5 shadow-lg"
            style={{
              borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
              background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`,
            }}
          >
            <div className="flex items-center gap-3 mb-3">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
              >
                <MdCheckCircle className="w-6 h-6" style={{ color: theme.primary }} />
              </div>
              <h3 className="text-sm font-medium text-zinc-600">Unique Bots</h3>
            </div>
            <p className="text-3xl font-extrabold text-zinc-900">
              {new Set(transactionsData.map(t => t.Bot_name)).size}
            </p>
          </div>

          {/* Avg Entry Ratio */}
          <div 
            className="rounded-2xl border bg-white p-5 shadow-lg"
            style={{
              borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
              background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`,
            }}
          >
            <div className="flex items-center gap-3 mb-3">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
              >
                <MdTrendingUp className="w-6 h-6" style={{ color: theme.primary }} />
              </div>
              <h3 className="text-sm font-medium text-zinc-600">Avg Entry Ratio</h3>
            </div>
            <p className="text-3xl font-extrabold text-zinc-900">
              {(transactionsData.reduce((sum, t) => sum + (parseFloat(t.entryRatio) || 0), 0) / transactionsData.length).toFixed(4)}
            </p>
          </div>

          {/* Avg Target Ratio */}
          <div 
            className="rounded-2xl border bg-white p-5 shadow-lg"
            style={{
              borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
              background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`,
            }}
          >
            <div className="flex items-center gap-3 mb-3">
              <div 
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
              >
                <MdAttachMoney className="w-6 h-6" style={{ color: theme.primary }} />
              </div>
              <h3 className="text-sm font-medium text-zinc-600">Avg Target Ratio</h3>
            </div>
            <p className="text-3xl font-extrabold text-zinc-900">
              {(transactionsData.reduce((sum, t) => sum + (parseFloat(t.targetRatio) || 0), 0) / transactionsData.length).toFixed(4)}
            </p>
          </div>
        </div>
      )}

      {/* Results Counter */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm text-zinc-600">
          {activeTab === 'bots' ? (
            <>
              {(searchQuery || startDate || endDate) && (
                <>
                  Found <span className="font-semibold" style={{ color: theme.primary }}>
                    {filteredData.length}
                  </span> result{filteredData.length !== 1 ? 's' : ''}
                  {' '}/
                </>
              )}
              <span className="font-semibold">
                {' '}{allData.length}
              </span> total bots
            </>
          ) : (
            <>
              <span className="font-semibold" style={{ color: theme.primary }}>
                {transactionsData.length}
              </span> transactions loaded
              {transactionsLoading && <span className="ml-2 text-xs">(Loading...)</span>}
            </>
          )}
        </div>
      </div>

      {/* Empty State - No Bots Found */}
      {!loading && allData.length === 0 && !error && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center">
          <div 
            className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
          >
            <MdCheckCircle className="w-8 h-8" style={{ color: theme.primary }} />
          </div>
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Active Bots Found</h3>
          <p className="text-sm text-zinc-600 mb-4">
            There are currently no active Spread Num-Den V4 bots in the system.
          </p>
          <p className="text-xs text-zinc-500">
            Create a new bot to get started with trading.
          </p>
        </div>
      )}

      {/* Trading Table - ✅ LAZY LOADED */}
      {allData.length > 0 && (
        <div className="space-y-4">
          <Suspense fallback={<TableSkeleton />}>
            <TradingTable
            tabs={[{ 
              id: 'all', 
              label: 'All', 
              data: paginatedData 
            }]}
            filters={filters}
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
            totalItems={currentTabData.length}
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
      )}
    </div>
  );
}
