'use client';

/**
 * OCO Num Spread V3 Transactions Page
 * 
 * Displays detailed transaction history for a specific bot.
 * Accessed via bot name click from active/inactive ledger.
 * 
 * Features:
 * - Bot-specific transaction filtering
 * - Upside/Downside PnL calculations
 * - Real-time statistics (RTPs, OCO counts, cumulative PnL)
 * - Date range filtering
 * - Search functionality
 * - CSV export
 * - Pagination
 * - Dynamic theme switching
 * 
 * APIs Used:
 * - POST /get_filtered_ratio_transactions (Transaction data)
 * - POST /get_filtered_spreadbotsByname (Bot details)
 */

import { useState, useMemo, useEffect, useCallback, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { PageHeader, Breadcrumb } from '../../../../components/ui';
import TradingTable from '../../../../components/ui/DataTable/TradingTable';
import Pagination from '../../../../components/Pagination';
import DateRangePicker from '../../../../components/DateRangePicker';
import { exportToCSV } from '../../../../components/ExportCSV/exportUtils';
import { 
  MdTrendingUp, 
  MdAttachMoney, 
  MdSearch, 
  MdSwapHoriz,
  MdArrowBack,
  MdFileDownload,
  MdDashboard,
  MdOpenInNew,
  MdCheckCircle,
  MdCalculate,
  MdSwapVerticalCircle,
  MdUpdate,
  MdCreate
} from 'react-icons/md';
import { 
  FaRobot, FaBullseye, FaShieldAlt, FaCoins
} from 'react-icons/fa';
import { 
  HiCurrencyDollar
} from 'react-icons/hi';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import { api } from '@/app/api';
import { getFeatureIcon } from '@/app/utils/featureIcons';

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

// ✅ Detailed Card Skeleton Loader - For detailed statistics cards
const DetailedCardSkeleton = () => (
  <div className="rounded-2xl border bg-white p-6 shadow-lg animate-pulse">
    <div className="flex items-center gap-3 mb-4">
      <div className="w-10 h-10 rounded-xl bg-zinc-200"></div>
      <div className="h-5 w-40 bg-zinc-200 rounded"></div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div className="h-20 bg-zinc-100 rounded-lg"></div>
      <div className="h-20 bg-zinc-100 rounded-lg"></div>
      <div className="h-20 bg-zinc-100 rounded-lg"></div>
      <div className="h-20 bg-zinc-100 rounded-lg"></div>
    </div>
  </div>
);

function OcoNumSpreadV3TransactionsPageContent() {
  const { theme } = useTheme();
  const { showError, showApiError } = useAlert();
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const botName = decodeURIComponent(params.botName || '');
  
  // ✅ Detect source page (active or inactive ledger)
  const sourceFrom = searchParams.get('from') || 'inactive'; // default to inactive for backwards compatibility

  // ==================== STATE MANAGEMENT ====================
  const [allTransactions, setAllTransactions] = useState([]);
  const [botDetails, setBotDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Date filter state
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // ✅ FIX: Custom breadcrumbs to avoid 404 on "Transactions" link
  // Since /transactions is a dynamic route folder, not a page, we skip it in breadcrumbs
  // Dynamically set ledger label and href based on source page
  // Defined early to comply with hooks rules (before conditional returns)
  const customBreadcrumbs = useMemo(() => {
    const ledgerLabel = sourceFrom === 'active' ? 'Active Ledger' : 'Inactive Ledger';
    const ledgerHref = sourceFrom === 'active' 
      ? '/features/oco-num-spread-v3/active-ledger' 
      : '/features/oco-num-spread-v3/inactive-ledger';
    const ledgerIcon = sourceFrom === 'active' 
      ? getFeatureIcon('active-ledger') 
      : getFeatureIcon('inactive-ledger');
    
    return [
      { 
        label: 'Dashboard', 
        href: '/dashboard', 
        icon: MdDashboard 
      },
      { 
        label: 'Single Spread Agent', 
        href: '/features/single-spread-agent', 
        icon: getFeatureIcon('single-spread-agent')
      },
      { 
        label: 'OCO Num Spread v3', 
        href: '/features/oco-num-spread-v3', 
        icon: getFeatureIcon('oco-num-spread-v3')
      },
      { 
        label: ledgerLabel, 
        href: ledgerHref, 
        icon: ledgerIcon
      },
      { 
        label: botName, 
        href: `/features/oco-num-spread-v3/transactions/${encodeURIComponent(botName)}?from=${sourceFrom}`, 
        icon: MdTrendingUp
      }
    ];
  }, [botName, sourceFrom]);

  // ==================== DATA FETCHING ====================

  /**
   * Fetch bot details and transactions
   */
  useEffect(() => {
    if (!botName) {
      showError('Invalid Request', 'Bot name is required');
      setError('Bot name is required');
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch bot details and transactions in parallel
        const [botResponse, transactionsResponse] = await Promise.all([
          api.getFilteredSpreadBotsByName(botName),
          api.getFilteredRatioTransactions(botName)
        ]);

        console.log('Bot details response:', botResponse);
        console.log('Transactions response:', transactionsResponse);

        // ✅ FIX: Handle bot details response - extract from nested structure if needed
        if (botResponse) {
          // Handle different response formats:
          // 1. {bots: [{...}]} - nested in bots array
          // 2. [{...}] - direct array
          // 3. {...} - direct object
          let botData;
          if (botResponse.bots && Array.isArray(botResponse.bots)) {
            botData = botResponse.bots[0];
          } else if (Array.isArray(botResponse)) {
            botData = botResponse[0];
          } else {
            botData = botResponse;
          }
          
          console.log('Extracted bot data:', botData);
          setBotDetails(botData);
        }

        // Handle transactions response
        if (transactionsResponse) {
          const transactions = transactionsResponse.transactions || 
                              transactionsResponse || 
                              [];
          setAllTransactions(Array.isArray(transactions) ? transactions : []);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        const errorMessage = error?.apiError?.message || error?.message || 'Failed to load transaction data';
        setError(`Unable to fetch transaction data: ${errorMessage}`);
        showApiError(error);
        // Don't stop - set empty data and allow page to render
        setAllTransactions([]);
        setBotDetails(null);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [botName, showError, showApiError]);

  // ==================== FILTERING LOGIC ====================

  /**
   * Filter data based on search query and date range
   */
  const filteredData = useMemo(() => {
    let filtered = allTransactions;

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item) => {
        return (
          item.Bot_name?.toLowerCase().includes(query) ||
          item.side?.toLowerCase().includes(query) ||
          item.NumFirstTradeSymbol?.toLowerCase().includes(query) ||
          item.NumSecondTradeSymbol?.toLowerCase().includes(query) ||
          item.NumTransactionStatus?.toLowerCase().includes(query) ||
          item.NumSecondTransactionStatus?.toLowerCase().includes(query) ||
          item.entryRatio?.toString().includes(query)
        );
      });
    }

    // Date filter
    if (startDate || endDate) {
      filtered = filtered.filter((item) => {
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

  // ==================== PNL CALCULATIONS ====================

  /**
   * Calculate PnL based on bot configuration
   */
  const calculatePnL = useCallback((entryPrice, exitPrice, quantity, symbol, side, bot) => {
    if (!entryPrice || !exitPrice || !quantity || !bot) return 0;

    const priceDiff = side === 'upside' 
      ? (entryPrice - exitPrice) 
      : (exitPrice - entryPrice);

    // Handle different price sources
    if (bot.priceSource !== 'binanceCoinm' && !bot.TokenACurrency) {
      return priceDiff * quantity;
    }

    if (bot.TokenACurrency && (bot.TokenACurrency === 'USDT' || bot.TokenACurrency === 'USDC')) {
      return priceDiff * quantity;
    }

    if (bot.priceSource === 'deribit') {
      if (bot.TokenA.includes('_USDT') || bot.TokenA.includes('_USDC')) {
        return priceDiff * quantity;
      }
      return priceDiff * (quantity / ((entryPrice + exitPrice) / 2));
    }

    // BinanceCoinM calculation
    if (symbol.includes('BTC')) {
      return priceDiff * ((quantity * 100) / ((entryPrice + exitPrice) / 2));
    }

    if (bot.TokenACurrency && (bot.TokenACurrency !== 'USDT' && bot.TokenACurrency !== 'USDC')) {
      return priceDiff * (quantity / ((entryPrice + exitPrice) / 2));
    }

    return priceDiff * ((quantity * 10) / ((entryPrice + exitPrice) / 2));
  }, []);

  /**
   * Calculate comprehensive statistics for upside and downside
   */
  const statistics = useMemo(() => {
    if (!botDetails || filteredData.length === 0) {
      return {
        upside: { cumPnl: 0, entrySells: 0, exitBuys: 0, rtps: 0, ocoBuys: 0, avgSpreadLock: 0, avgStopLossPrice: 0, avgFirstTradePrice: 0 },
        downside: { cumPnl: 0, entryBuys: 0, exitSells: 0, rtps: 0, ocoSells: 0, avgSpreadLock: 0, avgStopLossPrice: 0, avgFirstTradePrice: 0 }
      };
    }

    let upside = {
      cumPnl: 0,
      tokenAPnl: 0,
      entrySells: 0,
      exitBuys: 0,
      ocoBuys: 0,
      firstTradePriceTotal: 0,
      stopLossPriceTotal: 0,
      filledCount: 0
    };

    let downside = {
      cumPnl: 0,
      tokenAPnl: 0,
      entryBuys: 0,
      exitSells: 0,
      ocoSells: 0,
      firstTradePriceTotal: 0,
      stopLossPriceTotal: 0,
      filledCount: 0
    };

    filteredData.forEach((transaction) => {
      const {
        side,
        NumTransactionStatus,
        NumSecondTransactionStatus,
        NumFirstTradePrice,
        NumSecondTradePrice,
        NumFirstTradeQuantity,
        NumStopLossPrice,
        NumFirstTradeSymbol
      } = transaction;

      if (side === 'upside') {
        // Entry sells
        if (NumTransactionStatus === 'Filled') {
          upside.entrySells++;
        }

        // Exit buys and OCO
        if (NumSecondTransactionStatus === 'Filled' || NumSecondTransactionStatus === 'Filled-SL') {
          upside.exitBuys++;
        }
        if (NumSecondTransactionStatus === 'Filled-SL') {
          upside.ocoBuys++;
        }

        // PnL calculation
        if (NumTransactionStatus === 'Filled' && NumSecondTransactionStatus === 'Filled') {
          const pnl = calculatePnL(
            NumFirstTradePrice,
            NumSecondTradePrice,
            NumFirstTradeQuantity,
            NumFirstTradeSymbol,
            'upside',
            botDetails
          );
          upside.tokenAPnl += pnl;
          upside.cumPnl += pnl;
        }

        // Spread lock calculation
        if (NumTransactionStatus === 'Filled' && NumSecondTransactionStatus === 'Filled-SL') {
          upside.firstTradePriceTotal += NumFirstTradePrice;
          upside.stopLossPriceTotal += NumStopLossPrice;
          upside.filledCount++;
        }
      } else if (side === 'downside') {
        // Entry buys
        if (NumTransactionStatus === 'Filled') {
          downside.entryBuys++;
        }

        // Exit sells and OCO
        if (NumSecondTransactionStatus === 'Filled' || NumSecondTransactionStatus === 'Filled-SL') {
          downside.exitSells++;
        }
        if (NumSecondTransactionStatus === 'Filled-SL') {
          downside.ocoSells++;
        }

        // PnL calculation
        if (NumTransactionStatus === 'Filled' && NumSecondTransactionStatus === 'Filled') {
          const pnl = calculatePnL(
            NumFirstTradePrice,
            NumSecondTradePrice,
            NumFirstTradeQuantity,
            NumFirstTradeSymbol,
            'downside',
            botDetails
          );
          downside.tokenAPnl += pnl;
          downside.cumPnl += pnl;
        }

        // Spread lock calculation
        if (NumTransactionStatus === 'Filled' && NumSecondTransactionStatus === 'Filled-SL') {
          downside.firstTradePriceTotal += NumFirstTradePrice;
          downside.stopLossPriceTotal += NumStopLossPrice;
          downside.filledCount++;
        }
      }
    });

    return {
      upside: {
        cumPnl: parseFloat(upside.cumPnl.toFixed(4)),
        entrySells: upside.entrySells,
        exitBuys: upside.exitBuys,
        rtps: Math.max(0, upside.exitBuys - upside.ocoBuys),
        ocoBuys: upside.ocoBuys,
        avgSpreadLock: upside.filledCount > 0 
          ? parseFloat(((upside.stopLossPriceTotal / upside.filledCount) - (upside.firstTradePriceTotal / upside.filledCount)).toFixed(7))
          : 0,
        avgStopLossPrice: upside.filledCount > 0 
          ? parseFloat((upside.stopLossPriceTotal / upside.filledCount).toFixed(7))
          : 0,
        avgFirstTradePrice: upside.filledCount > 0 
          ? parseFloat((upside.firstTradePriceTotal / upside.filledCount).toFixed(7))
          : 0
      },
      downside: {
        cumPnl: parseFloat(downside.cumPnl.toFixed(4)),
        entryBuys: downside.entryBuys,
        exitSells: downside.exitSells,
        rtps: Math.max(0, downside.exitSells - downside.ocoSells),
        ocoSells: downside.ocoSells,
        avgSpreadLock: downside.filledCount > 0 
          ? parseFloat((((downside.stopLossPriceTotal / downside.filledCount)) - ((downside.firstTradePriceTotal / downside.filledCount))).toFixed(7))
          : 0,
        avgStopLossPrice: downside.filledCount > 0 
          ? parseFloat((downside.stopLossPriceTotal / downside.filledCount).toFixed(7))
          : 0,
        avgFirstTradePrice: downside.filledCount > 0 
          ? parseFloat((downside.firstTradePriceTotal / downside.filledCount).toFixed(7))
          : 0
      }
    };
  }, [filteredData, botDetails, calculatePnL]);

  /**
   * Calculate paginated data
   */
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredData.slice(startIndex, endIndex);
  }, [filteredData, currentPage, itemsPerPage]);

  // ==================== EVENT HANDLERS ====================

  /**
   * Handle search change
   */
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  /**
   * Handle date range change
   */
  const handleDateChange = (start, end) => {
    setStartDate(start);
    setEndDate(end);
    setCurrentPage(1);
  };

  /**
   * Handle clear dates
   */
  const handleClearDates = () => {
    setStartDate(null);
    setEndDate(null);
    setCurrentPage(1);
  };

  /**
   * Handle items per page change
   */
  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  /**
   * Handle back navigation - returns to the source ledger page
   */
  const handleBackClick = () => {
    const backPath = sourceFrom === 'active' 
      ? '/features/oco-num-spread-v3/active-ledger' 
      : '/features/oco-num-spread-v3/inactive-ledger';
    router.push(backPath);
  };

  // ==================== FILTER BUTTONS ====================

  const filters = [];

  // ==================== TABLE COLUMNS ====================

  // Check if targetRatio exists in any transaction
  const hasTargetRatio = filteredData.some(
    (item) => item.targetRatio !== undefined && item.targetRatio !== null && item.targetRatio !== ''
  );

  /**
   * Column definitions for the table
   */
  const columns = [
    {
      key: 'Bot_name',
      label: 'Bot Name',
      headerIcon: <FaRobot />,
      width: 'min-w-[250px]',
      render: (value, row) => {
        if (!row) return <span className="text-center block text-zinc-400">--</span>;
        return (
          <div className="flex items-center gap-3">
            <div 
              className="w-9 h-9 min-w-[36px] rounded-full bg-linear-to-br from-purple-500/20 to-pink-500/40 flex items-center justify-center text-sm font-bold text-purple-600 shadow-sm"
              style={{ aspectRatio: '1/1', borderRadius: '50%', overflow: 'hidden' }}
            >
              {row.Bot_name?.substring(0, 2).toUpperCase() || 'TX'}
            </div>
            <span className="text-base font-semibold text-zinc-900">{row.Bot_name}</span>
          </div>
        );
      },
    },
    { 
      key: 'entryRatio', 
      label: 'Entry Ratio', 
      headerIcon: <MdSwapVerticalCircle />,
      width: 'min-w-[120px]',
      render: (value, row) => {
        if (!row || row.entryRatio == null || row.entryRatio === 0) return <span className="text-center block text-zinc-400">--</span>;
        return parseFloat(row.entryRatio).toFixed(4);
      }
    },
    ...(hasTargetRatio ? [{ 
      key: 'targetRatio', 
      label: 'Target Ratio', 
      headerIcon: <FaBullseye />,
      width: 'min-w-[120px]',
      render: (value, row) => {
        if (!row || row.targetRatio == null || row.targetRatio === 0) return <span className="text-center block text-zinc-400">--</span>;
        return parseFloat(row.targetRatio).toFixed(4);
      }
    }] : []),
    {
      key: 'side',
      label: 'Side',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[100px]',
      render: (value, row) => {
        if (!row || !row.side) return <span className="text-center block text-zinc-400">--</span>;
        return (
          <span 
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
              row.side === 'upside' 
                ? 'bg-blue-100 text-blue-700' 
                : 'bg-orange-100 text-orange-700'
            }`}
          >
            {row.side}
          </span>
        );
      },
    },
    { 
      key: 'NumFirstTradeSymbol', 
      label: 'Token A', 
      headerIcon: <FaCoins />,
      width: 'min-w-[120px]',
      render: (value, row) => {
        if (!row || !row.NumFirstTradeSymbol) return <span className="text-center block text-zinc-400">--</span>;
        return row.NumFirstTradeSymbol;
      }
    },
    { 
      key: 'TokenBEnteredPrice', 
      label: 'Token B Price', 
      headerIcon: <HiCurrencyDollar />,
      width: 'min-w-[130px]',
      render: (value, row) => {
        if (!row || row.TokenBEnteredPrice == null || row.TokenBEnteredPrice === 0) return <span className="text-center block text-zinc-400">--</span>;
        return parseFloat(row.TokenBEnteredPrice).toFixed(4);
      }
    },
    { 
      key: 'NumFirstTradePrice', 
      label: 'Token A Entry Price', 
      headerIcon: <MdTrendingUp />,
      width: 'min-w-[160px]',
      render: (value, row) => {
        if (!row || row.NumFirstTradePrice == null || row.NumFirstTradePrice === 0) return <span className="text-center block text-zinc-400">--</span>;
        return parseFloat(row.NumFirstTradePrice).toFixed(4);
      }
    },
    { 
      key: 'NumSecondTradePrice', 
      label: 'Token A Target Price', 
      headerIcon: <FaBullseye />,
      width: 'min-w-[170px]',
      render: (value, row) => {
        if (!row || row.NumSecondTradePrice == null || row.NumSecondTradePrice === 0) return <span className="text-center block text-zinc-400">--</span>;
        return parseFloat(row.NumSecondTradePrice).toFixed(4);
      }
    },
    { 
      key: 'NumStopLossPrice', 
      label: 'OCO Price', 
      headerIcon: <FaShieldAlt />,
      width: 'min-w-[120px]',
      render: (value, row) => {
        if (!row || row.NumStopLossPrice == null || row.NumStopLossPrice === 0) return <span className="text-center block text-zinc-400">--</span>;
        return parseFloat(row.NumStopLossPrice).toFixed(4);
      }
    },
    { 
      key: 'NumFirstTradeQuantity', 
      label: 'Token A Quantity', 
      headerIcon: <MdCalculate />,
      width: 'min-w-[150px]',
      render: (value, row) => {
        if (!row || row.NumFirstTradeQuantity == null || row.NumFirstTradeQuantity === 0) return <span className="text-center block text-zinc-400">--</span>;
        return parseFloat(row.NumFirstTradeQuantity).toFixed(4);
      }
    },
    {
      key: 'NumTransactionStatus',
      label: 'Num Entry Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[150px]',
      render: (value, row) => {
        if (!row || !row.NumTransactionStatus) return <span className="text-center block text-zinc-400">--</span>;
        return (
          <span 
            className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
              row.NumTransactionStatus === 'Filled' 
                ? 'bg-green-100 text-green-700' 
                : row.NumTransactionStatus === 'Pending'
                ? 'bg-yellow-100 text-yellow-700'
                : 'bg-zinc-100 text-zinc-700'
            }`}
          >
            {row.NumTransactionStatus}
          </span>
        );
      },
    },
    {
      key: 'NumSecondTransactionStatus',
      label: 'Num Exit Status',
      headerIcon: <MdUpdate />,
      width: 'min-w-[150px]',
      render: (value, row) => {
        if (!row || !row.NumSecondTransactionStatus) return <span className="text-center block text-zinc-400">--</span>;
        return (
          <span 
            className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
              row.NumSecondTransactionStatus === 'Filled' 
                ? 'bg-green-100 text-green-700' 
                : row.NumSecondTransactionStatus === 'Filled-SL'
                ? 'bg-red-100 text-red-700'
                : row.NumSecondTransactionStatus === 'Pending'
                ? 'bg-yellow-100 text-yellow-700'
                : 'bg-zinc-100 text-zinc-700'
            }`}
          >
            {row.NumSecondTransactionStatus}
          </span>
        );
      },
    },
    {
      key: 'PnL',
      label: 'PnL',
      headerIcon: <MdAttachMoney />,
      width: 'min-w-[120px]',
      render: (value, row) => {
        if (!row) return <span className="text-center block text-zinc-400">--</span>;
        
        const pnl = (row.NumTransactionStatus === 'Filled' && 
                     row.NumSecondTransactionStatus === 'Filled' && 
                     botDetails)
          ? calculatePnL(
              row.NumFirstTradePrice,
              row.NumSecondTradePrice,
              row.NumFirstTradeQuantity,
              row.NumFirstTradeSymbol,
              row.side,
              botDetails
            )
          : 0;
        
        return (
          <span 
            className={`font-semibold ${
              pnl > 0 
                ? 'text-green-600' 
                : pnl < 0 
                ? 'text-red-600' 
                : 'text-zinc-600'
            }`}
          >
            {pnl.toFixed(4)}
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      label: 'Created At',
      headerIcon: <MdCreate />,
      width: 'min-w-[180px]',
      render: (value, row) => {
        if (!row || !row.createdAt) return <span className="text-center block text-zinc-400">--</span>;
        const date = new Date(row.createdAt);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
      },
    },
    {
      key: 'updatedAt',
      label: 'Updated At',
      width: 'min-w-[180px]',
      render: (value, row) => {
        if (!row || !row.updatedAt) return <span className="text-center block text-zinc-400">--</span>;
        const date = new Date(row.updatedAt);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
      },
    },
  ];

  /**
   * Prepare CSV export data with PnL calculations
   */
  const csvData = filteredData.map((transaction, index) => {
    const formatDate = (dateString) => {
      const date = new Date(dateString);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
    };

    const pnl = (transaction.NumTransactionStatus === 'Filled' && 
                 transaction.NumSecondTransactionStatus === 'Filled' && 
                 botDetails)
      ? calculatePnL(
          transaction.NumFirstTradePrice,
          transaction.NumSecondTradePrice,
          transaction.NumFirstTradeQuantity,
          transaction.NumFirstTradeSymbol,
          transaction.side,
          botDetails
        )
      : 0;

    return {
      sno: index + 1,
      Bot_name: transaction.Bot_name,
      entryRatio: transaction.entryRatio,
      targetRatio: transaction.targetRatio || '',
      side: transaction.side,
      NumFirstTradeSymbol: transaction.NumFirstTradeSymbol,
      TokenBEnteredPrice: transaction.DenFirstTradePrice,
      NumFirstTradePrice: transaction.NumFirstTradePrice,
      NumSecondTradePrice: transaction.NumSecondTradePrice,
      NumStopLossPrice: transaction.NumStopLossPrice,
      NumFirstTradeQuantity: transaction.NumFirstTradeQuantity,
      NumTransactionStatus: transaction.NumTransactionStatus,
      NumSecondTransactionStatus: transaction.NumSecondTransactionStatus,
      PnL: parseFloat(pnl.toFixed(4)),
      createdAt: formatDate(transaction.createdAt),
      updatedAt: formatDate(transaction.updatedAt),
    };
  });

  const csvColumns = [
    { key: 'sno', label: 'S.No.' },
    { key: 'Bot_name', label: 'Bot Name' },
    { key: 'entryRatio', label: 'Entry Ratio' },
    ...(hasTargetRatio ? [{ key: 'targetRatio', label: 'Target Ratio' }] : []),
    { key: 'side', label: 'Side' },
    { key: 'NumFirstTradeSymbol', label: 'Token A' },
    { key: 'TokenBEnteredPrice', label: 'Token B Price' },
    { key: 'NumFirstTradePrice', label: 'Token A Entry Price' },
    { key: 'NumSecondTradePrice', label: 'Token A Target Price' },
    { key: 'NumStopLossPrice', label: 'OCO Price' },
    { key: 'NumFirstTradeQuantity', label: 'Token A Quantity' },
    { key: 'NumTransactionStatus', label: 'Num Entry Status' },
    { key: 'NumSecondTransactionStatus', label: 'Num Exit Status' },
    { key: 'PnL', label: 'PnL' },
    { key: 'createdAt', label: 'Created At' },
    { key: 'updatedAt', label: 'Updated At' },
  ];

  // ==================== COMPONENTS ====================

  /**
   * Search bar component
   */
  const searchBarComponent = (
    <div className="relative w-full">
      <div 
        className="absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center transition-colors"
        style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
      >
        <MdSearch className="w-3.5 h-3.5" style={{ color: theme.primary }} />
      </div>
      <input
        type="text"
        placeholder="Search transactions, side, status..."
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
  );

  /**
   * Date range picker component with integrated CSV export
   */
  const dateRangeComponent = (
    <div className="flex items-center gap-3">
      {/* Export CSV Button */}
      <button
        onClick={() => {
          if (csvData && csvData.length > 0) {
            const filename = `${botName}_transactions`;
            exportToCSV(csvData, csvColumns, filename);
          }
        }}
        className="inline-flex items-center gap-2 px-4 bg-gray-100 border-none rounded-full text-sm font-medium text-gray-700 cursor-pointer transition-colors hover:bg-gray-200"
        style={{ 
          height: '36px',
          boxSizing: 'border-box'
        }}
      >
        <MdFileDownload className="w-4 h-4" />
        <span>Export CSV</span>
      </button>

      {/* Date Range Picker */}
      <DateRangePicker
        startDate={startDate}
        endDate={endDate}
        onDateChange={handleDateChange}
        onClear={handleClearDates}
        placeholder={{ start: 'Start Date', end: 'End Date' }}
      />
    </div>
  );

  // ==================== RENDER ====================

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

  // Helper function to retry data fetching
  const retryFetch = () => {
    setError(null);
    setLoading(true);
    const fetchData = async () => {
      try {
        const botResponse = await api.getFilteredSpreadBotsByName(botName);
        
        // ✅ FIX: Handle bot details response - extract from nested structure if needed
        if (botResponse) {
          let botData;
          if (botResponse.bots && Array.isArray(botResponse.bots)) {
            botData = botResponse.bots[0];
          } else if (Array.isArray(botResponse)) {
            botData = botResponse[0];
          } else {
            botData = botResponse;
          }
          console.log('Retry - Extracted bot data:', botData);
          setBotDetails(botData);
        }

        const transactionsResponse = await api.getFilteredRatioTransactions(botName);
        if (transactionsResponse) {
          const transactions = transactionsResponse.transactions || 
                              transactionsResponse || 
                              [];
          setAllTransactions(Array.isArray(transactions) ? transactions : []);
          setError(null);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        const errorMessage = error?.apiError?.message || error?.message || 'Failed to load transaction data';
        setError(`Unable to fetch transaction data: ${errorMessage}`);
        showApiError(error);
        setAllTransactions([]);
        setBotDetails(null);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  };

  return (
    <div className="space-y-6">
      {/* Custom Breadcrumbs */}
      <Breadcrumb items={customBreadcrumbs} />
      
      {/* Page Header with Back Button on Right */}
      <div className="flex items-center justify-between gap-4">
        <PageHeader 
          title={botName} 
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
                <span className="text-3xl font-extrabold text-white">
                  {botDetails.Bot_name?.substring(0, 2).toUpperCase() || 'TX'}
                </span>
              </div>
              <div>
                <h2 className="text-2xl font-extrabold text-zinc-900 mb-1">{botDetails.Bot_name || botName}</h2>
                <div className="flex items-center gap-3 text-sm text-zinc-600">
                  <span className="flex items-center gap-1">
                    <span className="font-medium">Type:</span> 
                    {botDetails.Bot_type || <span className="text-zinc-400">--</span>}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-zinc-400"></span>
                  <span className="flex items-center gap-1">
                    <span className="font-medium">Status:</span> 
                    {botDetails.Bot_status ? (
                      <span className={`font-semibold ${botDetails.Bot_status === 'Active' ? 'text-green-600' : 'text-red-600'}`}>
                        {botDetails.Bot_status}
                      </span>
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

      {/* Statistics Cards with Skeleton Loaders and Hover Effects */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          // Skeleton Loaders
          <>
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </>
        ) : (
          <>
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
              <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">{allTransactions.length}</p>
            </div>

            {/* Upside RTPs */}
            <div 
              className="group rounded-2xl border bg-white p-5 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.02]"
              style={{
                borderColor: 'rgba(59, 130, 246, 0.15)',
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, #ffffff 100%)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.3)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, #ffffff 100%)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.15)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, #ffffff 100%)';
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6"
                    style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
                  >
                    <MdTrendingUp 
                      className="w-6 h-6 text-blue-600 transition-all duration-300 group-hover:scale-125 group-hover:rotate-12" 
                    />
                  </div>
                  <h3 className="text-sm font-medium text-zinc-600">Upside RTPs</h3>
                </div>
                <MdOpenInNew 
                  className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1 text-blue-600"
                />
              </div>
              <p className="text-3xl font-extrabold text-blue-600 transition-all duration-300 group-hover:scale-105">{statistics.upside.rtps}</p>
              <p className="text-xs text-zinc-500 mt-1">OCO: {statistics.upside.ocoBuys}</p>
            </div>

            {/* Downside RTPs */}
            <div 
              className="group rounded-2xl border bg-white p-5 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.02]"
              style={{
                borderColor: 'rgba(249, 115, 22, 0.15)',
                background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.05) 0%, #ffffff 100%)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(249, 115, 22, 0.3)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(249, 115, 22, 0.1) 0%, #ffffff 100%)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(249, 115, 22, 0.15)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(249, 115, 22, 0.05) 0%, #ffffff 100%)';
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6"
                    style={{ backgroundColor: 'rgba(249, 115, 22, 0.1)' }}
                  >
                    <MdTrendingUp 
                      className="w-6 h-6 text-orange-600 transition-all duration-300 group-hover:scale-125" 
                      style={{ transform: 'rotate(180deg)' }} 
                    />
                  </div>
                  <h3 className="text-sm font-medium text-zinc-600">Downside RTPs</h3>
                </div>
                <MdOpenInNew 
                  className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1 text-orange-600"
                />
              </div>
              <p className="text-3xl font-extrabold text-orange-600 transition-all duration-300 group-hover:scale-105">{statistics.downside.rtps}</p>
              <p className="text-xs text-zinc-500 mt-1">OCO: {statistics.downside.ocoSells}</p>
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
                  (statistics.upside.cumPnl + statistics.downside.cumPnl) > 0 
                    ? 'text-green-600' 
                    : (statistics.upside.cumPnl + statistics.downside.cumPnl) < 0 
                    ? 'text-red-600' 
                    : 'text-zinc-600'
                }`}
              >
                {(statistics.upside.cumPnl + statistics.downside.cumPnl).toFixed(4)}
              </p>
              <div className="flex items-center gap-2 mt-1 text-xs text-zinc-500">
                <span className="text-blue-600">↑ {statistics.upside.cumPnl.toFixed(2)}</span>
                <span>|</span>
                <span className="text-orange-600">↓ {statistics.downside.cumPnl.toFixed(2)}</span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Detailed Statistics - Expandable Cards with Hover Effects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {loading ? (
          // Skeleton Loaders for Detailed Cards
          <>
            <DetailedCardSkeleton />
            <DetailedCardSkeleton />
          </>
        ) : (
          <>
            {/* Upside Statistics */}
            <div 
              className="group rounded-2xl border bg-white p-6 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.01]"
              style={{ 
                borderColor: 'rgba(59, 130, 246, 0.15)',
                background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.03) 0%, #ffffff 100%)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.3)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, #ffffff 100%)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.15)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(59, 130, 246, 0.03) 0%, #ffffff 100%)';
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6"
                    style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
                  >
                    <MdTrendingUp 
                      className="w-6 h-6 text-blue-600 transition-all duration-300 group-hover:scale-125 group-hover:rotate-12" 
                    />
                  </div>
                  <h3 className="text-lg font-semibold text-zinc-800">Upside Statistics</h3>
                </div>
                <MdOpenInNew 
                  className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1 text-blue-600"
                />
              </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="bg-blue-50 rounded-lg p-3">
              <p className="text-zinc-600 text-xs mb-1">Entry Num Sells</p>
              <p className="text-2xl font-extrabold text-blue-900">{statistics.upside.entrySells}</p>
            </div>
            <div className="bg-blue-50 rounded-lg p-3">
              <p className="text-zinc-600 text-xs mb-1">Exit Num Buys</p>
              <p className="text-2xl font-extrabold text-blue-900">{statistics.upside.exitBuys}</p>
            </div>
            <div className="bg-green-50 rounded-lg p-3">
              <p className="text-zinc-600 text-xs mb-1">RTPs</p>
              <p className="text-2xl font-extrabold text-green-700">{statistics.upside.rtps}</p>
            </div>
            <div className="bg-red-50 rounded-lg p-3">
              <p className="text-zinc-600 text-xs mb-1">OCO Buys</p>
              <p className="text-2xl font-extrabold text-red-700">{statistics.upside.ocoBuys}</p>
            </div>
            <div className="col-span-2 bg-linear-to-br from-blue-50 to-blue-100 rounded-lg p-4">
              <p className="text-zinc-600 text-xs mb-1">Cumulative PnL</p>
              <p 
                className={`text-4xl font-extrabold ${
                  statistics.upside.cumPnl > 0 
                    ? 'text-green-600' 
                    : statistics.upside.cumPnl < 0 
                    ? 'text-red-600' 
                    : 'text-zinc-600'
                }`}
              >
                {statistics.upside.cumPnl}
              </p>
            </div>
            {statistics.upside.avgSpreadLock !== 0 && (
              <>
                <div className="bg-blue-50 rounded-lg p-3">
                  <p className="text-zinc-600 text-xs mb-1">Spread Lock</p>
                  <p className="text-lg font-semibold text-blue-700">{statistics.upside.avgSpreadLock}</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-3">
                  <p className="text-zinc-600 text-xs mb-1">{botDetails?.TokenB} Buy Avg</p>
                  <p className="text-lg font-semibold text-blue-700">{statistics.upside.avgStopLossPrice}</p>
                </div>
                <div className="col-span-2 bg-blue-50 rounded-lg p-3">
                  <p className="text-zinc-600 text-xs mb-1">{botDetails?.TokenA} Sell Avg</p>
                  <p className="text-lg font-semibold text-blue-700">{statistics.upside.avgFirstTradePrice}</p>
                </div>
              </>
            )}
              </div>
            </div>

            {/* Downside Statistics */}
            <div 
              className="group rounded-2xl border bg-white p-6 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.01]"
              style={{ 
                borderColor: 'rgba(249, 115, 22, 0.15)',
                background: 'linear-gradient(135deg, rgba(249, 115, 22, 0.03) 0%, #ffffff 100%)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(249, 115, 22, 0.3)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(249, 115, 22, 0.08) 0%, #ffffff 100%)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'rgba(249, 115, 22, 0.15)';
                e.currentTarget.style.background = 'linear-gradient(135deg, rgba(249, 115, 22, 0.03) 0%, #ffffff 100%)';
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6"
                    style={{ backgroundColor: 'rgba(249, 115, 22, 0.1)' }}
                  >
                    <MdTrendingUp 
                      className="w-6 h-6 text-orange-600 transition-all duration-300 group-hover:scale-125" 
                      style={{ transform: 'rotate(180deg)' }} 
                    />
                  </div>
                  <h3 className="text-lg font-semibold text-zinc-800">Downside Statistics</h3>
                </div>
                <MdOpenInNew 
                  className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1 text-orange-600"
                />
              </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="bg-orange-50 rounded-lg p-3">
              <p className="text-zinc-600 text-xs mb-1">Entry Num Buys</p>
              <p className="text-2xl font-extrabold text-orange-900">{statistics.downside.entryBuys}</p>
            </div>
            <div className="bg-orange-50 rounded-lg p-3">
              <p className="text-zinc-600 text-xs mb-1">Exit Num Sells</p>
              <p className="text-2xl font-extrabold text-orange-900">{statistics.downside.exitSells}</p>
            </div>
            <div className="bg-green-50 rounded-lg p-3">
              <p className="text-zinc-600 text-xs mb-1">RTPs</p>
              <p className="text-2xl font-extrabold text-green-700">{statistics.downside.rtps}</p>
            </div>
            <div className="bg-red-50 rounded-lg p-3">
              <p className="text-zinc-600 text-xs mb-1">OCO Sells</p>
              <p className="text-2xl font-extrabold text-red-700">{statistics.downside.ocoSells}</p>
            </div>
            <div className="col-span-2 bg-linear-to-br from-orange-50 to-orange-100 rounded-lg p-4">
              <p className="text-zinc-600 text-xs mb-1">Cumulative PnL</p>
              <p 
                className={`text-4xl font-extrabold ${
                  statistics.downside.cumPnl > 0 
                    ? 'text-green-600' 
                    : statistics.downside.cumPnl < 0 
                    ? 'text-red-600' 
                    : 'text-zinc-600'
                }`}
              >
                {statistics.downside.cumPnl}
              </p>
            </div>
            {statistics.downside.avgSpreadLock !== 0 && (
              <>
                <div className="bg-orange-50 rounded-lg p-3">
                  <p className="text-zinc-600 text-xs mb-1">Spread Lock</p>
                  <p className="text-lg font-semibold text-orange-700">{statistics.downside.avgSpreadLock}</p>
                </div>
                <div className="bg-orange-50 rounded-lg p-3">
                  <p className="text-zinc-600 text-xs mb-1">{botDetails?.TokenB} Sell Avg</p>
                  <p className="text-lg font-semibold text-orange-700">{statistics.downside.avgStopLossPrice}</p>
                </div>
                <div className="col-span-2 bg-orange-50 rounded-lg p-3">
                  <p className="text-zinc-600 text-xs mb-1">{botDetails?.TokenA} Buy Avg</p>
                  <p className="text-lg font-semibold text-orange-700">{statistics.downside.avgFirstTradePrice}</p>
                </div>
              </>
            )}
          </div>
            </div>
          </>
        )}
      </div>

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

      {/* Trading Table with Filters */}
      <div className="space-y-4">
        <TradingTable
          tabs={[{ id: 'all', label: 'All', data: paginatedData }]}
          filters={filters}
          dateRangePicker={dateRangeComponent}
          searchBar={searchBarComponent}
          columns={columns}
          selectable={false}
          showSerialNumber={true}
          startSerialNumber={(currentPage - 1) * itemsPerPage + 1}
        />

        {/* Pagination Component */}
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
      </div>
    </div>
  );
}

export default function OcoNumSpreadV3TransactionsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-600">Loading...</p>
        </div>
      </div>
    }>
      <OcoNumSpreadV3TransactionsPageContent />
    </Suspense>
  );
}

