'use client';

/**
 * ============================================
 * OCO GRID AGENT TRANSACTIONS - COMPLETE IMPLEMENTATION
 * ============================================
 * 
 * Displays detailed transaction history for a specific OCO Grid trading bot.
 * Shows Entry, Target, and OCO order details with comprehensive statistics.
 * 
 * Features:
 * ✅ Bot-specific transaction data with Entry/Target/OCO order structure
 * ✅ Statistics dashboard (RTPs, OCOs, Entry/Target counts, PnL)
 * ✅ Calculated averages (Entry-Only Avg Price, OCO Avg Price)
 * ✅ Complex PnL calculations based on price source and currency
 * ✅ Search functionality across multiple fields
 * ✅ Date range filtering with custom date picker
 * ✅ Pagination with configurable items per page
 * ✅ CSV export of all transaction details
 * ✅ Breadcrumb navigation with source detection
 * ✅ Dynamic theme switching
 * ✅ Error handling with retry functionality
 * ✅ Code splitting with lazy loading
 * 
 * APIs Used:
 * - GET /getbottransactions/:botId (Bot-specific transactions with full details)
 * - GET /getbot (Bot configuration for PnL calculations)
 * 
 * Route: /features/oco-grid-agent/transactions/[botId]/[botName]
 * 
 * Backend Models:
 * - gridocoDetails (bot data)
 * - gridocoOrderHistoryModel (transaction data)
 * 
 * Data Structure (from API):
 * - Entry Order: EntryOrderid, EntryTradeDirection, EntryTradePrice, EntryOrderStatus, EntryOrderType, FilledEntryPrice
 * - Target Order: TargetOrderid, TargetTradeDirection, TargetTradePrice, TargetOrderStatus, TargetOrderType, FilledtargetPrice
 * - OCO Order: OcoOrderid, OCOTradeDirection, OCOTradePrice, OCOOrderStatus, OCOOrderType, FilledocoPrice
 * - Token Details: TradeASymbol, TradeBSymbol, TokenAQuantity, TokenBQuantity, TokenBprice
 * - Exchange Details: TokenAExchangeName, TokenBExchangeName, priceSource, secondPriceSource
 * - Account Details: TradeAccount, ocoAccount
 */

import { useState, useMemo, useEffect, useCallback, lazy, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { PageHeader, Breadcrumb } from '../../../../../components/ui';
import { exportToCSV } from '../../../../../components/ExportCSV/exportUtils';
import { 
  MdTrendingUp, 
  MdSearch, 
  MdFileDownload,
  MdArrowBack,
  MdSwapHoriz,
  MdAttachMoney,
  MdCheckCircle,
  MdDashboard,
  MdBarChart,
  MdAccountBalanceWallet,
  MdSchedule,
  MdUpdate,
  MdCategory,
  MdCalculate,
  MdSwapVerticalCircle,
  MdPriceCheck,
  MdOpenInNew,
  MdTableChart,
  MdTimeline
} from 'react-icons/md';
import { 
  FaRobot,
  FaExchangeAlt,
  FaCoins,
  FaIdCard
} from 'react-icons/fa';
import { 
  HiCurrencyDollar
} from 'react-icons/hi';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import { api } from '@/app/api';
import { getFeatureIcon } from '@/app/utils/featureIcons';

// ✅ LAZY LOAD HEAVY COMPONENTS - Split code, faster initial load
const TradingTable = lazy(() => import('../../../../../components/ui/DataTable/TradingTable'));
const Pagination = lazy(() => import('../../../../../components/Pagination'));
const DateRangePicker = lazy(() => import('../../../../../components/DateRangePicker'));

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

function OCOGridAgentTransactionsPageContent() {
  const { theme } = useTheme();
  const { showError, showApiError } = useAlert();
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Extract bot ID and name from URL params
  const botId = params?.botId ? decodeURIComponent(params.botId) : null;
  const botName = params?.botName ? decodeURIComponent(params.botName) : null;
  
  // ✅ Detect source page (active or inactive ledger)
  const sourceFrom = searchParams.get('from') || 'inactive'; // default to inactive for backwards compatibility
  const status = searchParams.get('status') || undefined; // Active / Inactive
  const botGroupId = searchParams.get('botGroupId') || undefined; // For routing back to child-ledger

  /* ==================== STATE MANAGEMENT ==================== */
  
  /** All transaction data for this bot */
  const [allTransactions, setAllTransactions] = useState([]);
  
  /** Bot details (from API summary) */
  const [botDetails, setBotDetails] = useState(null);
  
  /** Loading state */
  const [loading, setLoading] = useState(true);
  
  /** Error state */
  const [error, setError] = useState(null);

  /** Search query */
  const [searchQuery, setSearchQuery] = useState('');

  /** Date range filters */
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  /** Pagination state */
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  /** Statistics from API */
  const [statistics, setStatistics] = useState({
    totalTransactions: 0,
    roundTripsCompleted: 0,
    ocoOrdersCompleted: 0,
    totalEntryBuyOrders: 0,
    totalEntrySellOrders: 0,
    totalTargetBuyOrders: 0,
    totalTargetSellOrders: 0,
    totalPnL: 0,
  });

  /** Calculated average prices */
  const [entrySellAvgPrice, setEntrySellAvgPrice] = useState(0);
  const [ocoBuyEntryAvgPrice, setOcoBuyEntryAvgPrice] = useState(0);

  /** Calculated quantities */
  const [entryOnlyQuantity, setEntryOnlyQuantity] = useState(0);
  const [ocoQuantity, setOcoQuantity] = useState(0);

  /* ==================== ✅ BREADCRUMBS ==================== */
  
  /**
   * Custom breadcrumbs to avoid 404 on "Transactions" link
   * Dynamically set ledger label and href based on source page
   * Handles routing from active/inactive ledger or child-ledger page
   */
  const customBreadcrumbs = useMemo(() => {
    let ledgerLabel, ledgerHref, ledgerIcon;
    
    // Determine parent ledger (Active or Inactive)
    if (sourceFrom === 'child' || sourceFrom === 'analysis') {
      // Both child-ledger and analysis come from active/inactive ledger, so use status
      ledgerLabel = status === 'Active' ? 'Active Ledger' : 'Inactive Ledger';
      ledgerHref = status === 'Active' 
        ? '/features/oco-grid-agent/active-ledger' 
        : '/features/oco-grid-agent/inactive-ledger';
      ledgerIcon = status === 'Active' 
        ? getFeatureIcon('active-ledger') 
        : getFeatureIcon('inactive-ledger');
    } else {
      // Direct routing from active/inactive ledger
      ledgerLabel = sourceFrom === 'active' ? 'Active Ledger' : 'Inactive Ledger';
      ledgerHref = sourceFrom === 'active' 
        ? '/features/oco-grid-agent/active-ledger' 
        : '/features/oco-grid-agent/inactive-ledger';
      ledgerIcon = sourceFrom === 'active' 
        ? getFeatureIcon('active-ledger') 
        : getFeatureIcon('inactive-ledger');
    }
    
    const breadcrumbs = [
      { 
        label: 'Dashboard', 
        href: '/dashboard', 
        icon: MdDashboard 
      },
      { 
        label: 'OCO Grid Agent', 
        href: '/features/oco-grid-agent', 
        icon: getFeatureIcon('oco-grid-agent')
      },
      { 
        label: ledgerLabel, 
        href: ledgerHref, 
        icon: ledgerIcon
      }
    ];
    
    // If coming from child-ledger or analysis, add Child Ledger breadcrumb
    if ((sourceFrom === 'child' || sourceFrom === 'analysis') && botGroupId) {
      // Determine the original 'from' value based on status
      const originalFrom = status === 'Active' ? 'active' : 'inactive';
      const statusParam = status ? `&status=${status}` : '';
      breadcrumbs.push({
        label: 'Child Ledger',
        href: `/features/oco-grid-agent/child-ledger/${encodeURIComponent(botGroupId)}?from=${originalFrom}${statusParam}`,
        icon: MdTableChart
      });
      
      // If coming from analysis, also add Visual Analysis breadcrumb
      if (sourceFrom === 'analysis') {
        breadcrumbs.push({
          label: 'Visual Analysis',
          href: `/features/oco-grid-agent/bot-group-analysis/${encodeURIComponent(botGroupId)}?from=${originalFrom}${statusParam}`,
          icon: MdTimeline
        });
      }
    }
    
    breadcrumbs.push({
      label: botName || 'Transactions', 
      href: `/features/oco-grid-agent/transactions/${encodeURIComponent(botId)}/${encodeURIComponent(botName)}?from=${sourceFrom}${botGroupId ? `&botGroupId=${encodeURIComponent(botGroupId)}` : ''}${status ? `&status=${status}` : ''}`, 
      icon: MdTrendingUp
    });
    
    return breadcrumbs;
  }, [botId, botName, sourceFrom, status, botGroupId]);

  /* ==================== ✅ DATA FETCHING ==================== */

  /**
   * Fetch bot-specific transaction data
   * Uses /getbottransactions/:botId endpoint
   */
  useEffect(() => {
    if (!botId || !botName) {
      showError('Invalid Request', 'Bot ID and name are required');
      setError('Bot ID and name are required');
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // Fetch bot-specific transactions using botId
        const response = await api.getBotTransactions(botId);
        
        console.log('Bot Transactions Response:', response);
        
        // ✅ Extract transactions (can be empty array)
        if (response?.allTransactions && Array.isArray(response.allTransactions)) {
          setAllTransactions(response.allTransactions);
        } else if (Array.isArray(response)) {
          setAllTransactions(response);
        } else {
          setAllTransactions([]);
        }
        
        // ✅ Extract statistics from API response (even if transactions are empty)
        if (response?.summary?.statistics) {
          const stats = response.summary.statistics;
          setStatistics({
            totalTransactions: response.summary?.totalTransactions || response.totalRecords || response.allTransactions?.length || 0,
            roundTripsCompleted: stats.roundTripsCompleted || 0,
            ocoOrdersCompleted: stats.ocoOrdersCompleted || 0,
            totalEntryBuyOrders: stats.totalEntryBuyOrders || 0,
            totalEntrySellOrders: stats.totalEntrySellOrders || 0,
            totalTargetBuyOrders: stats.totalTargetBuyOrders || 0,
            totalTargetSellOrders: stats.totalTargetSellOrders || 0,
            totalPnL: stats.totalPnL || 0,
          });
        }
        
        // ✅ Extract bot details from API response (even if transactions are empty)
        if (response?.summary?.botDetails) {
          setBotDetails(response.summary.botDetails);
          console.log('✅ Bot details extracted:', response.summary.botDetails);
        }
      } catch (err) {
        console.error('❌ Error fetching transaction data:', err);
        const errorMessage = err?.apiError?.message || err?.message || 'Failed to load transaction data';
        setError(`Unable to fetch transaction data: ${errorMessage}`);
        showApiError(err);
        setAllTransactions([]);
        setBotDetails(null);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [botId, botName, showError, showApiError]);

  /**
   * Retry fetching data after error
   */
  const retryFetch = useCallback(async () => {
    setError(null);
    setLoading(true);
    
    try {
      const response = await api.getBotTransactions(botId);
      
      // ✅ Extract transactions (can be empty array)
      if (response?.allTransactions && Array.isArray(response.allTransactions)) {
        setAllTransactions(response.allTransactions);
      } else if (Array.isArray(response)) {
        setAllTransactions(response);
      } else {
        setAllTransactions([]);
      }
      
      // ✅ Extract statistics from API response (even if transactions are empty)
      if (response?.summary?.statistics) {
        const stats = response.summary.statistics;
        setStatistics({
          totalTransactions: response.summary?.totalTransactions || response.totalRecords || response.allTransactions?.length || 0,
          roundTripsCompleted: stats.roundTripsCompleted || 0,
          ocoOrdersCompleted: stats.ocoOrdersCompleted || 0,
          totalEntryBuyOrders: stats.totalEntryBuyOrders || 0,
          totalEntrySellOrders: stats.totalEntrySellOrders || 0,
          totalTargetBuyOrders: stats.totalTargetBuyOrders || 0,
          totalTargetSellOrders: stats.totalTargetSellOrders || 0,
          totalPnL: stats.totalPnL || 0,
        });
      }
      
      // ✅ Extract bot details from API response (even if transactions are empty)
      if (response?.summary?.botDetails) {
        setBotDetails(response.summary.botDetails);
      }
      
      setError(null);
    } catch (err) {
      console.error('Retry error:', err);
      const errorMessage = err?.apiError?.message || err?.message || 'Failed to load transaction data';
      setError(`Unable to fetch transaction data: ${errorMessage}`);
      showApiError(err);
    } finally {
      setLoading(false);
    }
  }, [botId, showApiError]);

  /* ==================== ✅ AVERAGE PRICE CALCULATIONS ==================== */

  /**
   * Calculate Entry-Only Avg Price, OCO Avg Price, Entry-Only Quantity, and OCO Quantity
   * Based on logic from transactionsOCOGridAgentLedger.js
   */
  useEffect(() => {
    let filledSLCount = 0;
    let filledSLCancelledCount = 0;
    let entrySellTotalPrice = 0;
    let OcoBuyTotalPrice = 0;
    let entryOnlyTotalQuantity = 0;
    let ocoTotalQuantity = 0;

    allTransactions.forEach((transaction) => {
      // Entry-Only Avg Price and Quantity: Entry filled AND (OCO filled OR Target not filled)
      if (
        transaction.EntryOrderStatus === "filled" && 
        (transaction.OCOOrderStatus === "filled" || !transaction.TargetOrderStatus)
      ) {
        filledSLCancelledCount++;
        if (transaction.FilledEntryPrice != null && transaction.FilledEntryPrice !== 0) {
          entrySellTotalPrice += parseFloat(transaction.FilledEntryPrice);
        }
        if (transaction.TokenAQuantity != null && transaction.TokenAQuantity !== 0) {
          entryOnlyTotalQuantity += parseFloat(transaction.TokenAQuantity);
        }
      }

      // OCO Avg Price and Quantity: OCO order filled
      if (transaction.OCOOrderStatus === "filled") {
        filledSLCount++;
        if (transaction.FilledocoPrice != null && transaction.FilledocoPrice !== 0) {
          OcoBuyTotalPrice += parseFloat(transaction.FilledocoPrice);
        }
        if (transaction.TokenBQuantity != null && transaction.TokenBQuantity !== 0) {
          ocoTotalQuantity += parseFloat(transaction.TokenBQuantity);
        }
      }
    });

    // Calculate averages
    const entryAvg = filledSLCancelledCount > 0 
      ? (entrySellTotalPrice / filledSLCancelledCount).toFixed(4) 
      : 0;
    const ocoAvg = filledSLCount > 0 
      ? (OcoBuyTotalPrice / filledSLCount).toFixed(4) 
      : 0;

    setEntrySellAvgPrice(parseFloat(entryAvg));
    setOcoBuyEntryAvgPrice(parseFloat(ocoAvg));
    
    // Set quantities (total sum, not average)
    setEntryOnlyQuantity(entryOnlyTotalQuantity);
    setOcoQuantity(ocoTotalQuantity);
  }, [allTransactions]);

  /* ==================== ✅ FILTERING LOGIC ==================== */

  /**
   * Filter transactions based on search query and date range
   */
  const filteredData = useMemo(() => {
    let filtered = [...allTransactions];

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item) => {
        return (
          item.Bot_name?.toLowerCase().includes(query) ||
          item.TradeASymbol?.toLowerCase().includes(query) ||
          item.TradeBSymbol?.toLowerCase().includes(query) ||
          item.EntryTradeDirection?.toLowerCase().includes(query) ||
          item.TargetTradeDirection?.toLowerCase().includes(query) ||
          item.OCOTradeDirection?.toLowerCase().includes(query) ||
          item.EntryOrderStatus?.toLowerCase().includes(query) ||
          item.TargetOrderStatus?.toLowerCase().includes(query) ||
          item.OCOOrderStatus?.toLowerCase().includes(query) ||
          item.EntryOrderid?.toString().includes(query) ||
          item.TargetOrderid?.toString().includes(query) ||
          item.OcoOrderid?.toString().includes(query) ||
          item.TradeAccount?.toLowerCase().includes(query) ||
          item.ocoAccount?.toLowerCase().includes(query) ||
          item.TokenAExchangeName?.toLowerCase().includes(query) ||
          item.TokenBExchangeName?.toLowerCase().includes(query)
        );
      });
    }

    // Date range filter
    if (startDate || endDate) {
      filtered = filtered.filter((item) => {
        if (!item.createdAt) return false;
        
        const itemDate = new Date(item.createdAt);
        if (isNaN(itemDate.getTime())) return false;

        const startOfDay = startDate ? new Date(new Date(startDate).setHours(0, 0, 0, 0)) : null;
        const endOfDay = endDate ? new Date(new Date(endDate).setHours(23, 59, 59, 999)) : null;

        const isAfterStart = startDate ? itemDate >= startOfDay : true;
        const isBeforeEnd = endDate ? itemDate <= endOfDay : true;

        return isAfterStart && isBeforeEnd;
      });
    }

    return filtered;
  }, [allTransactions, searchQuery, startDate, endDate]);

  /**
   * Calculate paginated data
   */
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredData.slice(startIndex, endIndex);
  }, [filteredData, currentPage, itemsPerPage]);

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
   * Handle back navigation - returns to the source ledger page
   * Handles routing from active/inactive ledger or child-ledger page
   */
  const handleBackClick = useCallback(() => {
    // If coming from analysis (visual analysis page), route back to child-ledger
    if (sourceFrom === 'analysis' && botGroupId) {
      // Determine the original 'from' value based on status
      const originalFrom = status === 'Active' ? 'active' : 'inactive';
      const statusParam = status ? `&status=${status}` : '';
      router.push(`/features/oco-grid-agent/child-ledger/${encodeURIComponent(botGroupId)}?from=${originalFrom}${statusParam}`);
    }
    // If coming from child-ledger, route back to child-ledger page
    else if (sourceFrom === 'child' && botGroupId) {
      // Determine the original 'from' value based on status
      const originalFrom = status === 'Active' ? 'active' : 'inactive';
      const statusParam = status ? `&status=${status}` : '';
      router.push(`/features/oco-grid-agent/child-ledger/${encodeURIComponent(botGroupId)}?from=${originalFrom}${statusParam}`);
    } else if (sourceFrom === 'child') {
      // Fallback: if no botGroupId, use status to determine ledger
      const backPath = status === 'Active' 
        ? '/features/oco-grid-agent/active-ledger' 
        : '/features/oco-grid-agent/inactive-ledger';
      router.push(backPath);
    } else {
      // Direct routing from active/inactive ledger
      const backPath = sourceFrom === 'active' 
        ? '/features/oco-grid-agent/active-ledger' 
        : '/features/oco-grid-agent/inactive-ledger';
      router.push(backPath);
    }
  }, [sourceFrom, status, botGroupId, router]);

  /* ==================== ✅ RENDER FUNCTIONS (EXTRACTED) ==================== */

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

  const renderOrderStatus = useCallback((status) => {
    if (!status) return <span className="text-center block text-zinc-400">--</span>;
    
    const statusLower = status.toLowerCase();
    let colorClass = 'bg-zinc-100 text-zinc-700';
    
    if (statusLower === 'filled') colorClass = 'bg-green-100 text-green-700';
    else if (statusLower === 'pending' || statusLower === 'open') colorClass = 'bg-yellow-100 text-yellow-700';
    else if (statusLower === 'failed' || statusLower === 'cancelled' || statusLower === 'canceled') colorClass = 'bg-red-100 text-red-700';
    
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${colorClass}`}>
        {status}
      </span>
    );
  }, []);

  const renderTradeDirection = useCallback((direction) => {
    if (!direction) return <span className="text-center block text-zinc-400">--</span>;
    
    const isBuy = direction.toUpperCase() === 'BUY';
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
        isBuy ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
      }`}>
        {direction.toUpperCase()}
      </span>
    );
  }, []);

  const renderBotName = useCallback((row) => {
    if (!row || !row.Bot_name) return <span className="text-center block text-zinc-400">--</span>;
    return (
      <div className="flex items-center gap-3">
        <div 
          className="w-9 h-9 min-w-[36px] rounded-full bg-linear-to-br from-red-500/20 to-orange-500/40 flex items-center justify-center text-sm font-bold text-red-600 shadow-sm transition-shadow"
          style={{ aspectRatio: '1/1', borderRadius: '50%', overflow: 'hidden' }}
        >
          {row.Bot_name.substring(0, 2).toUpperCase()}
        </div>
        <span 
          className="text-sm font-medium text-zinc-900 transition-all"
          style={{ color: theme.primary }}
        >
          {row.Bot_name}
        </span>
      </div>
    );
  }, [theme.primary]);

  /* ==================== ✅ TABLE COLUMN DEFINITIONS ==================== */

  /**
   * Table columns with all fields from backend model (gridocoOrderHistoryModel)
   */
  const columns = useMemo(() => [
    { key: 'Bot_name', label: 'Bot Name', headerIcon: <FaRobot />, width: 'min-w-[200px]', render: (value, row) => renderBotName(row) },
    { key: 'TokenAExchangeName', label: 'Token A Exchange', headerIcon: <FaExchangeAlt />, width: 'min-w-[160px]', render: (value, row) => row?.TokenAExchangeName || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBExchangeName', label: 'Token B Exchange', headerIcon: <FaExchangeAlt />, width: 'min-w-[160px]', render: (value, row) => row?.TokenBExchangeName || <span className="text-center block text-zinc-400">--</span> },
    { key: 'priceSource', label: 'Price Source', headerIcon: <MdBarChart />, width: 'min-w-[140px]', render: (value, row) => row?.priceSource || <span className="text-center block text-zinc-400">--</span> },
    { key: 'secondPriceSource', label: 'Second Price Source', headerIcon: <MdBarChart />, width: 'min-w-[170px]', render: (value, row) => row?.secondPriceSource || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TradeAccount', label: 'Trade Account', headerIcon: <MdAccountBalanceWallet />, width: 'min-w-[180px]', render: (value, row) => row?.TradeAccount || <span className="text-center block text-zinc-400">--</span> },
    { key: 'ocoAccount', label: 'OCO Account', headerIcon: <MdAccountBalanceWallet />, width: 'min-w-[180px]', render: (value, row) => row?.ocoAccount || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TradeASymbol', label: 'Trade A Symbol', headerIcon: <FaCoins />, width: 'min-w-[150px]', render: (value, row) => row?.TradeASymbol || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TradeBSymbol', label: 'Trade B Symbol', headerIcon: <FaCoins />, width: 'min-w-[150px]', render: (value, row) => row?.TradeBSymbol || <span className="text-center block text-zinc-400">--</span> },
    { 
      key: 'TokenAQuantity', 
      label: 'Token A Quantity',
      headerIcon: <MdCalculate />,
      width: 'min-w-[150px]',
      render: (value, row) => (row && row.TokenAQuantity != null && row.TokenAQuantity !== 0) ? parseFloat(row.TokenAQuantity).toFixed(4) : <span className="text-center block text-zinc-400">--</span>
    },
    { 
      key: 'TokenBQuantity', 
      label: 'Token B Quantity',
      headerIcon: <MdCalculate />,
      width: 'min-w-[150px]',
      render: (value, row) => (row && row.TokenBQuantity != null && row.TokenBQuantity !== 0) ? parseFloat(row.TokenBQuantity).toFixed(4) : <span className="text-center block text-zinc-400">--</span>
    },
    // Entry Order Fields
    { key: 'EntryOrderid', label: 'Entry Order ID', headerIcon: <FaIdCard />, width: 'min-w-[150px]', render: (value, row) => row?.EntryOrderid || <span className="text-center block text-zinc-400">--</span> },
    { 
      key: 'EntryTradeDirection', 
      label: 'Entry Trade Direction',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[170px]',
      render: (value, row) => renderTradeDirection(row?.EntryTradeDirection)
    },
    { 
      key: 'EntryTradePrice', 
      label: 'Entry Trade Price',
      headerIcon: <HiCurrencyDollar />,
      width: 'min-w-[150px]',
      render: (value, row) => (row && row.EntryTradePrice != null && row.EntryTradePrice !== 0) ? parseFloat(row.EntryTradePrice).toFixed(4) : <span className="text-center block text-zinc-400">--</span>
    },
    { 
      key: 'EntryOrderStatus', 
      label: 'Entry Order Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[150px]',
      render: (value, row) => renderOrderStatus(row?.EntryOrderStatus)
    },
    { key: 'EntryOrderType', label: 'Entry Order Type', headerIcon: <MdCategory />, width: 'min-w-[150px]', render: (value, row) => row?.EntryOrderType || <span className="text-center block text-zinc-400">--</span> },
    { 
      key: 'FilledEntryPrice', 
      label: 'Filled Entry Price',
      headerIcon: <MdPriceCheck />,
      width: 'min-w-[160px]',
      render: (value, row) => (row && row.FilledEntryPrice != null && row.FilledEntryPrice !== 0) ? parseFloat(row.FilledEntryPrice).toFixed(4) : <span className="text-center block text-zinc-400">--</span>
    },
    // Target Order Fields
    { key: 'TargetOrderid', label: 'Target Order ID', headerIcon: <FaIdCard />, width: 'min-w-[150px]', render: (value, row) => row?.TargetOrderid || <span className="text-center block text-zinc-400">--</span> },
    { 
      key: 'TargetTradeDirection', 
      label: 'Target Trade Direction',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[170px]',
      render: (value, row) => renderTradeDirection(row?.TargetTradeDirection)
    },
    { 
      key: 'TargetTradePrice', 
      label: 'Target Trade Price',
      headerIcon: <HiCurrencyDollar />,
      width: 'min-w-[150px]',
      render: (value, row) => (row && row.TargetTradePrice != null && row.TargetTradePrice !== 0) ? parseFloat(row.TargetTradePrice).toFixed(4) : <span className="text-center block text-zinc-400">--</span>
    },
    { 
      key: 'TargetOrderStatus', 
      label: 'Target Order Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[150px]',
      render: (value, row) => renderOrderStatus(row?.TargetOrderStatus)
    },
    { key: 'TargetOrderType', label: 'Target Order Type', headerIcon: <MdCategory />, width: 'min-w-[150px]', render: (value, row) => row?.TargetOrderType || <span className="text-center block text-zinc-400">--</span> },
    { 
      key: 'FilledtargetPrice', 
      label: 'Filled Target Price',
      headerIcon: <MdPriceCheck />,
      width: 'min-w-[160px]',
      render: (value, row) => (row && row.FilledtargetPrice != null && row.FilledtargetPrice !== 0) ? parseFloat(row.FilledtargetPrice).toFixed(4) : <span className="text-center block text-zinc-400">--</span>
    },
    // OCO Order Fields
    { key: 'OcoOrderid', label: 'OCO Order ID', headerIcon: <FaIdCard />, width: 'min-w-[150px]', render: (value, row) => row?.OcoOrderid || <span className="text-center block text-zinc-400">--</span> },
    { 
      key: 'OCOTradeDirection', 
      label: 'OCO Trade Direction',
      headerIcon: <MdSwapVerticalCircle />,
      width: 'min-w-[170px]',
      render: (value, row) => renderTradeDirection(row?.OCOTradeDirection)
    },
    { 
      key: 'OCOTradePrice', 
      label: 'OCO Trade Price',
      headerIcon: <HiCurrencyDollar />,
      width: 'min-w-[150px]',
      render: (value, row) => (row && row.OCOTradePrice != null && row.OCOTradePrice !== 0) ? parseFloat(row.OCOTradePrice).toFixed(4) : <span className="text-center block text-zinc-400">--</span>
    },
    { 
      key: 'TokenBprice', 
      label: 'Token B Price',
      headerIcon: <HiCurrencyDollar />,
      width: 'min-w-[140px]',
      render: (value, row) => (row && row.TokenBprice != null && row.TokenBprice !== 0) ? parseFloat(row.TokenBprice).toFixed(4) : <span className="text-center block text-zinc-400">--</span>
    },
    { 
      key: 'FilledocoPrice', 
      label: 'Filled OCO Price',
      headerIcon: <MdPriceCheck />,
      width: 'min-w-[160px]',
      render: (value, row) => (row && row.FilledocoPrice != null && row.FilledocoPrice !== 0) ? parseFloat(row.FilledocoPrice).toFixed(4) : <span className="text-center block text-zinc-400">--</span>
    },
    { 
      key: 'OCOOrderStatus', 
      label: 'OCO Order Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[150px]',
      render: (value, row) => renderOrderStatus(row?.OCOOrderStatus)
    },
    { key: 'OCOOrderType', label: 'OCO Order Type', headerIcon: <MdCategory />, width: 'min-w-[150px]', render: (value, row) => row?.OCOOrderType || <span className="text-center block text-zinc-400">--</span> },
    // Timestamps
    {
      key: 'createdAt',
      label: 'Created At',
      headerIcon: <MdSchedule />,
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
  ], [renderDate, renderOrderStatus, renderTradeDirection, renderBotName]);

  /* ==================== ✅ CSV EXPORT PREPARATION ==================== */

  const csvColumns = useMemo(() => columns.map(col => ({
    key: col.key,
    label: col.label,
  })), [columns]);

  const csvData = useMemo(() => {
    return filteredData.map((transaction, index) => {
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
        Bot_name: transaction.Bot_name || '',
        TokenAExchangeName: transaction.TokenAExchangeName || '',
        TokenBExchangeName: transaction.TokenBExchangeName || '',
        priceSource: transaction.priceSource || '',
        secondPriceSource: transaction.secondPriceSource || '',
        TradeAccount: transaction.TradeAccount || '',
        ocoAccount: transaction.ocoAccount || '',
        TradeASymbol: transaction.TradeASymbol || '',
        TradeBSymbol: transaction.TradeBSymbol || '',
        TokenAQuantity: transaction.TokenAQuantity || '0',
        TokenBQuantity: transaction.TokenBQuantity || '0',
        EntryOrderid: transaction.EntryOrderid || '',
        EntryTradeDirection: transaction.EntryTradeDirection || '',
        EntryTradePrice: transaction.EntryTradePrice || '',
        EntryOrderStatus: transaction.EntryOrderStatus || '',
        EntryOrderType: transaction.EntryOrderType || '',
        FilledEntryPrice: transaction.FilledEntryPrice || '',
        TargetOrderid: transaction.TargetOrderid || '',
        TargetTradeDirection: transaction.TargetTradeDirection || '',
        TargetTradePrice: transaction.TargetTradePrice || '',
        TargetOrderStatus: transaction.TargetOrderStatus || '',
        TargetOrderType: transaction.TargetOrderType || '',
        FilledtargetPrice: transaction.FilledtargetPrice || '',
        OcoOrderid: transaction.OcoOrderid || '',
        OCOTradeDirection: transaction.OCOTradeDirection || '',
        OCOTradePrice: transaction.OCOTradePrice || '',
        TokenBprice: transaction.TokenBprice || '',
        FilledocoPrice: transaction.FilledocoPrice || '',
        OCOOrderStatus: transaction.OCOOrderStatus || '',
        OCOOrderType: transaction.OCOOrderType || '',
        createdAt: formatDate(transaction.createdAt),
        updatedAt: formatDate(transaction.updatedAt),
      };
    });
  }, [filteredData]);

  /* ==================== ✅ UI COMPONENTS (MEMOIZED) ==================== */

  const filters = useMemo(() => [], []);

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
        placeholder="Search orders, tokens, accounts, statuses..."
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
            exportToCSV(csvData, csvColumns, `${botName}_transactions`);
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
  ), [csvData, csvColumns, botName, startDate, endDate, handleDateChange, handleClearDates]);

  /* ==================== RENDER ==================== */

  if (loading) {
    return (
      <div className="space-y-6">
        <Breadcrumb items={customBreadcrumbs} />
        <PageHeader 
          title={botName || 'Transactions'} 
          subtitle="Loading transaction data..."
          icon={MdTrendingUp}
          breadcrumbs={[]}
        />
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div 
              className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 mb-4" 
              style={{ borderTopColor: theme.primary }}
            />
            <p className="text-sm text-zinc-600">Loading transaction data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Custom Breadcrumbs */}
      <Breadcrumb items={customBreadcrumbs} />
      
      {/* Page Header with Back Button on Right */}
      <div className="flex items-center justify-between gap-4">
        <PageHeader 
          title={botName || 'Transactions'} 
          subtitle="View and manage transaction history"
          icon={MdTrendingUp}
          breadcrumbs={[]} // Empty to prevent auto-generation since we rendered custom above
        />
        <button
          onClick={handleBackClick}
          className="flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors text-sm font-medium text-zinc-700 shrink-0"
        >
          <MdArrowBack className="w-4 h-4" />
          Back to Ledger
        </button>
      </div>

      {/* Error Banner (if any) */}
      {error && (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 mb-1">Error Loading Transactions</p>
            <p className="text-sm text-red-700">{error}</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={retryFetch}
              className="px-4 py-2 text-sm font-medium text-red-700 hover:text-red-900 border border-red-300 rounded-lg hover:bg-red-100 transition-colors"
            >
              Retry
            </button>
            <button
              onClick={handleBackClick}
              className="px-4 py-2 text-sm font-medium text-zinc-700 hover:text-zinc-900 border border-zinc-300 rounded-lg hover:bg-zinc-100 transition-colors"
            >
              Go Back
            </button>
          </div>
        </div>
      )}

      {/* Bot Information Card */}
      {botDetails && (
        <div 
          className="rounded-2xl border bg-white p-6 shadow-lg"
          style={{
            borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
            background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`,
          }}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div 
                className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg"
                style={{ 
                  background: `linear-gradient(135deg, ${theme.primary} 0%, rgba(${theme.primaryRgb}, 0.7) 100%)`,
                }}
              >
                <span className="text-2xl font-bold text-white">
                  {botDetails.botName?.substring(0, 2).toUpperCase() || botName?.substring(0, 2).toUpperCase() || 'TX'}
                </span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-zinc-900 mb-1">{botDetails.botName || botName}</h2>
                <div className="flex items-center gap-3 text-sm text-zinc-600">
                  <span className="flex items-center gap-1">
                    <span className="font-medium">Type:</span> 
                    {botDetails.tradeType || <span className="text-zinc-400">--</span>}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-zinc-400"></span>
                  <span className="flex items-center gap-1">
                    <span className="font-medium">Status:</span> 
                    {botDetails.botStatus ? (
                      <span className={`font-semibold ${botDetails.botStatus === 'Active' ? 'text-green-600' : 'text-red-600'}`}>
                        {botDetails.botStatus}
                      </span>
                    ) : (
                      <span className="text-zinc-400">--</span>
                    )}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-zinc-400"></span>
                  <span className="flex items-center gap-1">
                    <span className="font-medium">Symbol:</span> 
                    {botDetails.tradeASymbol ? (
                      <span>{botDetails.tradeASymbol} / {botDetails.tradeBSymbol || '--'}</span>
                    ) : (
                      <span className="text-zinc-400">--</span>
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Statistics Cards */}
      {!loading && !error && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Total Transactions */}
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
                <h3 className="text-sm font-medium text-zinc-600">Total Transactions</h3>
              </div>
              <MdOpenInNew 
                className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                style={{ color: theme.primary }}
              />
            </div>
            <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">{statistics.totalTransactions}</p>
          </div>

          {/* Round Trips */}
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
                    className="w-6 h-6 transition-all duration-300 group-hover:scale-125" 
                    style={{ color: theme.primary }} 
                  />
                </div>
                <h3 className="text-sm font-medium text-zinc-600">Round Trips</h3>
              </div>
              <MdOpenInNew 
                className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                style={{ color: theme.primary }}
              />
            </div>
            <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">{statistics.roundTripsCompleted}</p>
          </div>

          {/* OCO Orders */}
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
                <h3 className="text-sm font-medium text-zinc-600">OCO Orders</h3>
              </div>
              <MdOpenInNew 
                className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                style={{ color: theme.primary }}
              />
            </div>
            <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">{statistics.ocoOrdersCompleted}</p>
          </div>

          {/* Total PnL */}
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
                  <MdAttachMoney 
                    className="w-6 h-6 transition-all duration-300 group-hover:scale-125" 
                    style={{ color: theme.primary }} 
                  />
                </div>
                <h3 className="text-sm font-medium text-zinc-600">Total PnL</h3>
              </div>
              <MdOpenInNew 
                className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                style={{ color: theme.primary }}
              />
            </div>
            <p 
              className={`text-3xl font-extrabold transition-all duration-300 group-hover:scale-105 ${
                statistics.totalPnL > 0 
                  ? 'text-green-600' 
                  : statistics.totalPnL < 0 
                  ? 'text-red-600' 
                  : 'text-zinc-600'
              }`}
            >
              {statistics.totalPnL.toFixed(4)}
            </p>
          </div>
        </div>
      )}

      {/* Detailed Statistics Cards */}
      {!loading && !error && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Entry Orders Statistics */}
          <div 
            className="group rounded-2xl border bg-white p-6 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.02]"
            style={{ 
              borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
              background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.03) 0%, #ffffff 100%)`
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.3)`;
              e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.1) 0%, #ffffff 100%)`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.15)`;
              e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.03) 0%, #ffffff 100%)`;
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div 
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6"
                  style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                >
                  <MdTrendingUp 
                    className="w-6 h-6 transition-all duration-300 group-hover:scale-125" 
                    style={{ color: theme.primary }} 
                  />
                </div>
                <h3 className="text-lg font-semibold text-zinc-800">Entry Orders</h3>
              </div>
              <MdOpenInNew 
                className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                style={{ color: theme.primary }}
              />
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-blue-50 rounded-lg p-3 transition-all duration-300 group-hover:scale-105">
                <p className="text-zinc-600 text-xs mb-1">Entry Buys</p>
                <p className="text-2xl font-extrabold text-blue-900">{statistics.totalEntryBuyOrders}</p>
              </div>
              <div className="bg-orange-50 rounded-lg p-3 transition-all duration-300 group-hover:scale-105">
                <p className="text-zinc-600 text-xs mb-1">Entry Sells</p>
                <p className="text-2xl font-extrabold text-orange-900">{statistics.totalEntrySellOrders}</p>
              </div>
            </div>
          </div>

          {/* Target Orders Statistics */}
          <div 
            className="group rounded-2xl border bg-white p-6 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.02]"
            style={{ 
              borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
              background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.03) 0%, #ffffff 100%)`
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.3)`;
              e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.1) 0%, #ffffff 100%)`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = `rgba(${theme.primaryRgb}, 0.15)`;
              e.currentTarget.style.background = `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.03) 0%, #ffffff 100%)`;
            }}
          >
            <div className="flex items-center justify-between mb-4">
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
                <h3 className="text-lg font-semibold text-zinc-800">Target Orders</h3>
              </div>
              <MdOpenInNew 
                className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                style={{ color: theme.primary }}
              />
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="bg-green-50 rounded-lg p-3 transition-all duration-300 group-hover:scale-105">
                <p className="text-zinc-600 text-xs mb-1">Target Buys</p>
                <p className="text-2xl font-extrabold text-green-900">{statistics.totalTargetBuyOrders}</p>
              </div>
              <div className="bg-red-50 rounded-lg p-3 transition-all duration-300 group-hover:scale-105">
                <p className="text-zinc-600 text-xs mb-1">Target Sells</p>
                <p className="text-2xl font-extrabold text-red-900">{statistics.totalTargetSellOrders}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Average Prices & Quantities Display */}
      {!loading && !error && (entrySellAvgPrice > 0 || ocoBuyEntryAvgPrice > 0 || entryOnlyQuantity > 0 || ocoQuantity > 0) && (
        <div 
          className="rounded-2xl border bg-white p-6 shadow-lg"
          style={{ 
            borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
            background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.03) 0%, #ffffff 100%)`
          }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Average Prices Section */}
            {(entrySellAvgPrice > 0 || ocoBuyEntryAvgPrice > 0) && (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                  >
                    <MdPriceCheck 
                      className="w-6 h-6" 
                      style={{ color: theme.primary }} 
                    />
                  </div>
                  <h3 className="text-lg font-semibold text-zinc-800">Average Prices</h3>
                </div>
                <div className="flex flex-col gap-3">
                  {entrySellAvgPrice > 0 && (
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-zinc-600">Entry-Only Avg Price:</span>
                      <span 
                        className="text-lg font-bold"
                        style={{ color: theme.primary }}
                      >
                        {entrySellAvgPrice.toFixed(4)}
                      </span>
                    </div>
                  )}
                  {ocoBuyEntryAvgPrice > 0 && (
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-zinc-600">OCO Avg Price:</span>
                      <span 
                        className="text-lg font-bold"
                        style={{ color: theme.primary }}
                      >
                        {ocoBuyEntryAvgPrice.toFixed(4)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Quantities Section */}
            {(entryOnlyQuantity > 0 || ocoQuantity > 0) && (
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                  >
                    <MdCalculate 
                      className="w-6 h-6" 
                      style={{ color: theme.primary }} 
                    />
                  </div>
                  <h3 className="text-lg font-semibold text-zinc-800">Total Quantities</h3>
                </div>
                <div className="flex flex-col gap-3">
                  {entryOnlyQuantity > 0 && (
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-zinc-600">Entry-Only Quantity:</span>
                      <span 
                        className="text-lg font-bold"
                        style={{ color: theme.primary }}
                      >
                        {entryOnlyQuantity.toFixed(4)}
                      </span>
                    </div>
                  )}
                  {ocoQuantity > 0 && (
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-zinc-600">OCO Quantity:</span>
                      <span 
                        className="text-lg font-bold"
                        style={{ color: theme.primary }}
                      >
                        {ocoQuantity.toFixed(4)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Results Counter */}
      <div className="text-sm text-zinc-600">
        {(searchQuery || startDate || endDate) && (
          <>
            Found <span className="font-semibold" style={{ color: theme.primary }}>{filteredData.length}</span> result{filteredData.length !== 1 ? 's' : ''}
            {' '}/
          </>
        )}
        <span className="font-semibold"> {allTransactions.length}</span> total transactions
      </div>

      {/* Empty State */}
      {!loading && !error && allTransactions.length === 0 && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center">
          <div 
            className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
          >
            <MdSwapHoriz className="w-8 h-8" style={{ color: theme.primary }} />
          </div>
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Transactions Found</h3>
          <p className="text-sm text-zinc-600 mb-4">
            There are no transactions for this bot yet.
          </p>
          <button
            onClick={handleBackClick}
            className="px-6 py-2 rounded-lg text-sm font-medium text-white transition-all"
            style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}
          >
            Go Back to Ledger
          </button>
        </div>
      )}

      {/* Trading Table - ✅ LAZY LOADED */}
      {allTransactions.length > 0 && (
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
            />
          </Suspense>

          {/* Pagination - ✅ LAZY LOADED */}
          <Suspense fallback={<ComponentSkeleton />}>
            <Pagination
              totalItems={filteredData.length}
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

export default function OCOGridAgentTransactionsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-600">Loading...</p>
        </div>
      </div>
    }>
      <OCOGridAgentTransactionsPageContent />
    </Suspense>
  );
}

