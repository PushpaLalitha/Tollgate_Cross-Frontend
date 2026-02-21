'use client';

/**
 * Active Dual Agents (Spread Bot Ledger) Page
 * 
 * Displays all active spread bot agents with comprehensive management features:
 * - View all active spread bots in a table
 * - Cancel/stop spread bots with confirmation
 * - Search and filter by date
 * - Pagination
 * - CSV export
 * 
 * Features:
 * - Dynamic theme switching
 * - Global alert system integration
 * - Loading and error states with retry mechanism
 * - Responsive design
 * - Accessibility compliant
 * 
 * API Endpoints:
 * - GET /getspreadbots - Fetch all spread bots
 * - POST /cancelspreadbot - Cancel/stop a spread bot
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { AutoPageHeader } from '../../../components/ui';
import TradingTable from '../../../components/ui/DataTable/TradingTable';
import Pagination from '../../../components/Pagination';
import DateRangePicker from '../../../components/DateRangePicker';
import { 
  MdPeople, 
  MdSearch, 
  MdFileDownload,
  MdStop,
  MdClose,
  MdWarning,
  MdCheckCircle,
  MdRefresh,
  MdCategory,
  MdEmail,
  MdSwapHoriz,
  MdAccountBalanceWallet,
  MdDashboard,
  MdCalculate,
  MdSettings,
  MdCreate,
  MdUpdate,
  MdBarChart,
  MdHorizontalSplit,
  MdLocalOffer
} from 'react-icons/md';
import { 
  FaRobot,
  FaCoins,
  FaExchangeAlt
} from 'react-icons/fa';
import { 
  HiCurrencyDollar
} from 'react-icons/hi';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import { api } from '@/app/api';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';

export default function ActiveDualAgentsPage() {
  const { theme } = useTheme();
  const { showSuccess, showApiError, showInfo } = useAlert();

  // ==================== STATE MANAGEMENT ====================
  const [allData, setAllData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Date filter state
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modal states
  const [cancelModal, setCancelModal] = useState(false);
  const [selectedBot, setSelectedBot] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // ==================== DATA FETCHING ====================

  /**
   * Fetch all spread bots with exponential backoff retry logic
   */
  const fetchSpreadBots = useCallback(async (currentRetry = 0, maxRetries = 5) => {
    setLoading(true);
    setError(null);
    
    const baseDelay = 1000; // 1 second base delay
    const maxDelay = 30000; // 30 seconds max delay
    
    try {
      console.log(`🔍 Fetching Spread Bots (Attempt ${currentRetry + 1}/${maxRetries + 1})...`);
      const response = await api.getSpreadBots();
      console.log('✅ Spread Bots response:', response);
      
      if (response) {
        // Handle different response formats
        const bots = response.bots || response.data?.bots || response.data || response || [];
        // ✅ Filter to display only Active bots
        const allBots = Array.isArray(bots) ? bots : [];
        const activeBots = allBots.filter(bot => bot?.Bot_status === 'Active' || bot?.Bot_status === 'active');
        setAllData(activeBots);
        console.log('✅ Total spread bots loaded:', allBots.length);
        console.log('✅ Active spread bots filtered:', activeBots.length);
        setRetryCount(0); // Reset retry count on success
      }
    } catch (error) {
      console.error(`❌ Error fetching spread bots (Attempt ${currentRetry + 1}):`, error);
      
      if (currentRetry < maxRetries) {
        // Exponential backoff with jitter
        const delay = Math.min(baseDelay * Math.pow(2, currentRetry) + Math.random() * 1000, maxDelay);
        
        showInfo(
          'Connection Slow',
          `Retrying in ${Math.round(delay / 1000)} seconds... (${currentRetry + 1}/${maxRetries})`
        );
        
        setTimeout(() => {
          setRetryCount(currentRetry + 1);
          fetchSpreadBots(currentRetry + 1, maxRetries);
        }, delay);
      } else {
        const errorMessage = error?.apiError?.message || error?.message || 'Failed to load active dual agents after multiple attempts';
        setError(`Unable to fetch spread bots: ${errorMessage}`);
        showApiError(error);
        setAllData([]);
      }
    } finally {
      setLoading(false);
    }
  }, [showApiError, showInfo]);

  useEffect(() => {
    fetchSpreadBots();
  }, [fetchSpreadBots]);

  /**
   * Retry fetching data
   */
  const retryFetch = () => {
    setRetryCount(0);
    fetchSpreadBots();
  };

  // ==================== FILTERING LOGIC ====================

  /**
   * Filter data based on search query and date range
   */
  const filteredData = useMemo(() => {
    let filtered = allData;

    // Search filter - searches across ALL fields from old project mapping
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item) => {
        return (
          item.Bot_name?.toLowerCase().includes(query) ||
          item.priceSource?.toLowerCase().includes(query) ||
          item.secondPriceSource?.toLowerCase().includes(query) ||
          item.TokenAExchangeName?.toLowerCase().includes(query) ||
          item.TokenBExchangeName?.toLowerCase().includes(query) ||
          item.TokenA?.toLowerCase().includes(query) ||
          item.TokenB?.toLowerCase().includes(query) ||
          item.Email?.toLowerCase().includes(query) ||
          item.TokenATradeAccount?.toLowerCase().includes(query) ||
          item.TokenBTradeAccount?.toLowerCase().includes(query) ||
          item.UpsideClosingTradeAccount?.toLowerCase().includes(query) ||
          item.DownsideClosingTradeAccount?.toLowerCase().includes(query) ||
          item.Bot_type?.toLowerCase().includes(query) ||
          item.Algo_type?.toLowerCase().includes(query) ||
          item.spreadtype?.toLowerCase().includes(query) ||
          item.Bot_Ran_Once?.toLowerCase().includes(query) ||
          item.priceSource?.toLowerCase().includes(query) ||
          item.secondPriceSource?.toLowerCase().includes(query) ||
          item.TokenAQuantity?.toString().includes(query) ||
          item.TokenBQuantity?.toString().includes(query) ||
          item.NetTokenAQuantity?.toString().includes(query) ||
          item.NetTokenBQuantity?.toString().includes(query) ||
          item.TokenAMaxQuantity?.toString().includes(query) ||
          item.InitialRatio?.toString().includes(query) ||
          item.upperLimitRatio?.toString().includes(query) ||
          item.lowerLimitRatio?.toString().includes(query) ||
          item.Ratioavgspread?.toString().includes(query) ||
          item.priceavgspread?.toString().includes(query) ||
          item.Bot_status?.toLowerCase().includes(query)
        );
      });
    }

    // Date filter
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
  }, [allData, searchQuery, startDate, endDate]);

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
   * Handle search query change
   */
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  };

  /**
   * Handle date range change
   */
  const handleDateChange = ({ startDate: newStartDate, endDate: newEndDate }) => {
    setStartDate(newStartDate);
    setEndDate(newEndDate);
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
   * Handle page change
   */
  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  /**
   * Handle items per page change
   */
  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  /**
   * Handle cancel/stop button click
   */
  const handleCancelClick = (bot) => {
    setSelectedBot(bot);
    setCancelModal(true);
  };

  /**
   * Handle cancel confirm
   */
  const handleCancelConfirm = async () => {
    if (!selectedBot) return;

    setModalLoading(true);
    
    try {
      // Prepare cancel data as per old project API
      const cancelData = {
        bot_name: selectedBot.Bot_name,
        Token_A: selectedBot.TokenA,
        Token_B: selectedBot.TokenB,
        Bot_type: selectedBot.Bot_type
      };

      await api.cancelSpreadBot(cancelData);
      
      showSuccess('Success!', `Spread Agent "${selectedBot.Bot_name}" cancelled successfully`);
      setCancelModal(false);
      setSelectedBot(null);
      // Refresh the list after a short delay for backend processing
      setTimeout(() => {
        fetchSpreadBots();
      }, 500);
    } catch (error) {
      console.error('❌ Error canceling spread bot:', error);
      showApiError(error);
    } finally {
      setModalLoading(false);
    }
  };

  /**
   * Format date for display (DD-MM-YYYY HH:mm:ss)
   * ✅ Wrapped in useCallback to prevent unnecessary re-renders
   */
  const formatDate = useCallback((dateString) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');
      const seconds = String(date.getSeconds()).padStart(2, '0');
      return `${day}-${month}-${year} ${hours}:${minutes}:${seconds}`;
    } catch {
      return dateString;
    }
  }, []);

  // ==================== TABLE COLUMNS ====================

  /**
   * Define table columns - ALL fields from API response
   * Based on spread bot data structure with comprehensive field coverage
   */
  const columns = [
    { 
      key: 'Bot_name', 
      label: 'Agent Name',
      headerIcon: <FaRobot />,
      width: 'min-w-[250px]',
      render: (value, row) => (
        <div className="flex items-center gap-3">
          <div 
            className="w-9 h-9 min-w-[36px] rounded-full flex items-center justify-center text-sm font-bold shadow-sm"
            style={{ 
              aspectRatio: '1/1',
              borderRadius: '50%',
              overflow: 'hidden',
              backgroundColor: `rgba(${theme.primaryRgb}, 0.15)`,
              color: theme.primary
            }}
          >
            {row?.Bot_name?.substring(0, 2).toUpperCase() || 'SP'}
          </div>
          <span className="text-sm font-medium text-zinc-900">{row?.Bot_name || '--'}</span>
        </div>
      ),
    },
    {
      key: 'Bot_type',
      label: 'Bot Type',
      headerIcon: <MdCategory />,
      width: 'min-w-[180px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.Bot_type || '--'}</span>
      ),
    },
    { 
      key: 'Email', 
      label: 'Email',
      headerIcon: <MdEmail />,
      width: 'min-w-[200px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.Email || '--'}</span>
      )
    },
    { 
      key: 'TokenA', 
      label: 'Token A',
      headerIcon: <FaCoins />,
      width: 'min-w-[120px]',
      render: (value, row) => (
        <span className="text-sm font-medium text-zinc-900">{row?.TokenA || '--'}</span>
      )
    },
    { 
      key: 'TokenB', 
      label: 'Token B',
      headerIcon: <FaCoins />,
      width: 'min-w-[120px]',
      render: (value, row) => (
        <span className="text-sm font-medium text-zinc-900">{row?.TokenB || '--'}</span>
      )
    },
    { 
      key: 'TokenAExchangeName', 
      label: 'Token A Exchange',
      headerIcon: <FaExchangeAlt />,
      width: 'min-w-[150px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.TokenAExchangeName || '--'}</span>
      )
    },
    { 
      key: 'TokenBExchangeName', 
      label: 'Token B Exchange',
      headerIcon: <FaExchangeAlt />,
      width: 'min-w-[150px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.TokenBExchangeName || '--'}</span>
      )
    },
    { 
      key: 'priceSource', 
      label: 'Price Source',
      headerIcon: <MdDashboard />,
      width: 'min-w-[140px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.priceSource || '--'}</span>
      )
    },
    { 
      key: 'secondPriceSource', 
      label: 'Second Price Source',
      headerIcon: <MdBarChart />,
      width: 'min-w-[170px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.secondPriceSource || '--'}</span>
      )
    },
    { 
      key: 'TokenATradeAccount', 
      label: 'Token A Trade Account',
      headerIcon: <MdAccountBalanceWallet />,
      width: 'min-w-[180px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.TokenATradeAccount || '--'}</span>
      )
    },
    { 
      key: 'TokenBTradeAccount', 
      label: 'Token B Trade Account',
      headerIcon: <MdAccountBalanceWallet />,
      width: 'min-w-[180px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.TokenBTradeAccount || '--'}</span>
      )
    },
    { 
      key: 'UpsideClosingTradeAccount', 
      label: 'Upside Closing Account',
      headerIcon: <MdAccountBalanceWallet />,
      width: 'min-w-[180px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.UpsideClosingTradeAccount || '--'}</span>
      )
    },
    { 
      key: 'DownsideClosingTradeAccount', 
      label: 'Downside Closing Account',
      headerIcon: <MdAccountBalanceWallet />,
      width: 'min-w-[190px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.DownsideClosingTradeAccount || '--'}</span>
      )
    },
    { 
      key: 'TokenAQuantity', 
      label: 'Token A Quantity',
      headerIcon: <MdCalculate />,
      width: 'min-w-[140px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row?.TokenAQuantity != null ? parseFloat(row.TokenAQuantity).toFixed(4) : '0.0000'}
        </span>
      )
    },
    { 
      key: 'TokenBQuantity', 
      label: 'Token B Quantity',
      headerIcon: <MdCalculate />,
      width: 'min-w-[140px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row?.TokenBQuantity != null ? parseFloat(row.TokenBQuantity).toFixed(4) : '0.0000'}
        </span>
      )
    },
    { 
      key: 'NetTokenAQuantity', 
      label: 'Net Token A Qty',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[140px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row?.NetTokenAQuantity != null ? parseFloat(row.NetTokenAQuantity).toFixed(4) : '0.0000'}
        </span>
      )
    },
    { 
      key: 'NetTokenBQuantity', 
      label: 'Net Token B Qty',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[140px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row?.NetTokenBQuantity != null ? parseFloat(row.NetTokenBQuantity).toFixed(4) : '0.0000'}
        </span>
      )
    },
    { 
      key: 'TokenAMaxQuantity', 
      label: 'Token A Max Qty',
      headerIcon: <MdHorizontalSplit />,
      width: 'min-w-[140px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row?.TokenAMaxQuantity != null ? parseFloat(row.TokenAMaxQuantity).toFixed(4) : '0.0000'}
        </span>
      )
    },
    { 
      key: 'InitialRatio', 
      label: 'Initial Ratio',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[140px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row?.InitialRatio != null ? parseFloat(row.InitialRatio).toFixed(8) : '--'}
        </span>
      )
    },
    { 
      key: 'lowerLimitRatio', 
      label: 'Lower Limit Ratio',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[150px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row?.lowerLimitRatio != null ? parseFloat(row.lowerLimitRatio).toFixed(4) : '--'}
        </span>
      )
    },
    { 
      key: 'upperLimitRatio', 
      label: 'Upper Limit Ratio',
      headerIcon: <MdSwapHoriz />,
      width: 'min-w-[150px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row?.upperLimitRatio != null ? parseFloat(row.upperLimitRatio).toFixed(4) : '--'}
        </span>
      )
    },
    { 
      key: 'Ratioavgspread', 
      label: 'Ratio Avg Spread',
      headerIcon: <MdBarChart />,
      width: 'min-w-[150px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row?.Ratioavgspread != null ? parseFloat(row.Ratioavgspread).toFixed(6) : '--'}
        </span>
      )
    },
    { 
      key: 'priceavgspread', 
      label: 'Price Avg Spread',
      headerIcon: <HiCurrencyDollar />,
      width: 'min-w-[150px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row?.priceavgspread != null ? parseFloat(row.priceavgspread).toFixed(6) : '--'}
        </span>
      )
    },
    { 
      key: 'Algo_type', 
      label: 'Algo Type',
      headerIcon: <MdCategory />,
      width: 'min-w-[120px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.Algo_type || '--'}</span>
      )
    },
    { 
      key: 'spreadtype', 
      label: 'Spread Type',
      headerIcon: <MdLocalOffer />,
      width: 'min-w-[120px]',
      render: (value, row) => (
        <span className="text-sm text-zinc-700">{row?.spreadtype || '--'}</span>
      )
    },
    { 
      key: 'Bot_Ran_Once', 
      label: 'Bot Ran Once',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[130px]',
      render: (value, row) => (
        <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
          row?.Bot_Ran_Once === 'Yes' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
        }`}>
          {row?.Bot_Ran_Once || 'No'}
        </span>
      )
    },
    {
      key: 'Bot_status',
      label: 'Agent Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[120px]',
      render: (value, row) => {
        if (!row?.Bot_status) return <span className="text-center block text-zinc-400">--</span>;
        
        const status = row.Bot_status.toLowerCase();
        let colorClass = 'bg-zinc-100 text-zinc-700';
        let dotColor = 'bg-zinc-600';
        
        if (status === 'active') {
          colorClass = 'bg-green-100 text-green-700';
          dotColor = 'bg-green-600';
        } else if (status === 'inactive') {
          colorClass = 'bg-red-100 text-red-700';
          dotColor = 'bg-red-600';
        }
        
        return (
          <span 
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${colorClass}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${dotColor}`}></span>
            {row.Bot_status}
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      label: 'Created At',
      headerIcon: <MdCreate />,
      width: 'min-w-[180px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-700">
          {formatDate(row?.createdAt)}
        </span>
      ),
    },
    {
      key: 'updatedAt',
      label: 'Updated At',
      headerIcon: <MdUpdate />,
      width: 'min-w-[180px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-700">
          {formatDate(row?.updatedAt)}
        </span>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      headerIcon: <MdSettings />,
      width: 'min-w-[100px]',
      render: (value, row) => (
        row?.Bot_status === 'Active' ? (
          <button
            onClick={() => handleCancelClick(row)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white transition-colors"
            style={{ backgroundColor: theme.primary }}
            aria-label={`Cancel ${row?.Bot_name}`}
          >
            <MdStop className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        ) : (
          <span className="text-xs text-zinc-500">Inactive</span>
        )
      ),
    },
  ];

  // ==================== CSV EXPORT DATA ====================

  /**
   * Prepare data for CSV export - includes ALL fields from API response
   * 
   * ✅ IMPORTANT: Uses filteredData (not paginatedData) to export ALL filtered results
   * - If no filters applied: exports all data (200 rows = 200, 20000 rows = 20000)
   * - If filters applied (date, search, etc.): exports only filtered data
   * ✅ Memoized to ensure data is available when export button is clicked
   */
  const csvData = useMemo(() => {
    if (!filteredData || filteredData.length === 0) {
      return [];
    }
    return filteredData.map((bot, index) => ({
    'S.No': index + 1,
    'Agent Name': bot.Bot_name || '',
    'Bot Status': bot.Bot_status || '',
    'Bot Type': bot.Bot_type || '',
    'Email': bot.Email || '',
    'Bot Ran Once': bot.Bot_Ran_Once || 'No',
    'Algo Type': bot.Algo_type || '',
    'Spread Type': bot.spreadtype || '',
    'Bot Direction': bot.BotDirection || '',
    'Token A': bot.TokenA || '',
    'Token B': bot.TokenB || '',
    'Token A Exchange': bot.TokenAExchangeName || '',
    'Token B Exchange': bot.TokenBExchangeName || '',
    'Price Source': bot.priceSource || '',
    'Second Price Source': bot.secondPriceSource || '',
    'Token A Trade Account': bot.TokenATradeAccount || '',
    'Token B Trade Account': bot.TokenBTradeAccount || '',
    'Upside Closing Account': bot.UpsideClosingTradeAccount || '',
    'Downside Closing Account': bot.DownsideClosingTradeAccount || '',
    'Token A Quantity': bot.TokenAQuantity || '0',
    'Token B Quantity': bot.TokenBQuantity || '0',
    'Net Token A Quantity': bot.NetTokenAQuantity || '0',
    'Net Token B Quantity': bot.NetTokenBQuantity || '0',
    'Net Token A Quantity DN': bot.NetTokenAQuantitydn || '0',
    'Token A Max Quantity': bot.TokenAMaxQuantity || '0',
    'Token B Max Quantity': bot.TokenBMaxQuantity || '',
    'Initial Ratio': bot.InitialRatio || '',
    'Lower Limit Ratio': bot.lowerLimitRatio || '',
    'Upper Limit Ratio': bot.upperLimitRatio || '',
    'Ratio Avg Spread': bot.Ratioavgspread || '0',
    'Price Avg Spread': bot.priceavgspread || '0',
    'Price Avg Spread B': bot.priceavgspreadB || '',
    'Ratio Target Spread': bot.RatiotargetSpread || '',
    'Target Price Spread': bot.targetpricespread || '',
    'Ratio Steps': bot.RatioSteps || '0',
    'Price Steps': bot.priceSteps || '',
    'Token A Maker': bot.TokenAMaker || '',
    'Token B Maker': bot.TokenBMaker || '',
    'Token A Currency': bot.TokenACurrency || '',
    'Token B Currency': bot.TokenBCurrency || '',
    'Token A Closing Quantity': bot.TokenAClosingQuantity || '',
    'Token B Closing Quantity': bot.TokenBClosingQuantity || '',
    'Token A Trade Type': bot.TokenATradeType || '',
    'Token B Trade Type': bot.TokenBTradeType || '',
    'Started Initial Mean Ratio': bot.StartedInitialMeanRatio || '',
    'Stored Initial Mean Ratio': bot.StoredInitialMeanRatio || '',
    'Stored Initial Price': bot.StoredInitialPrice || '',
    'Token A Price': bot.tokenAprice || '',
    'Token B Price': bot.tokenBprice || '',
    'Stop Loss Percent': bot.StopLossPercent || '0',
    'Stop Loss Percent B': bot.StopLossPercentB || '',
    'Target Profit Percent': bot.TargetProfitPercent || '0',
    'Target Profit Percent B': bot.TargetProfitPercentB || '',
    'Min Token A PnL': bot.MinTokenApnl || '0',
    'Min Token B PnL': bot.MinTokenBpnl || '0',
    'Net OCO Count': bot.NetocoCount || '0',
    'Entry Order Max Time': bot.EntryOrderMaxTime || '0',
    'Exit Order Max Time': bot.ExitOrderMaxTime || '0',
    'Time Limit For Next Order': bot.timeLimitForNextOrder || '0',
    'Mean Interval': bot.MeanInterval || '',
    'Mean Steps': bot.MeanSteps || '',
    'Mean Avg Spread': bot.Meanavgspread || '',
    'Mean Period': bot.Meanperiod || '',
    'Mean Target Spread': bot.MeantargetSpread || '',
    'Mean Type': bot.Meantype || '',
    'Price Enabled': bot.Priceenabled || 'no',
    'Slippage': bot.slippage || '',
    'DEX Enabled': bot.dexenabled || 'no',
    'DEX Exchange': bot.dexexchange || '',
    'Swap Type': bot.swaptype || '',
    'Swap Network': bot.swapnetwork || '',
    'Swap Wallet Type': bot.swapwallettype || '',
    'Swap Bot Count': bot.swapbotcount || '',
    'Swap Bot Buy Count': bot.swapbotbuycount || '',
    'Swap Buy Amount': bot.swapbuyamount || '',
    'Swap Sell Amount': bot.swapsellamount || '',
    'Swap Fee': bot.swapfee || '',
    'Pair': bot.pair || '',
    'Wallet Group': bot.walletgroup || '',
    'Wallet Name': bot.walletname || '',
    'Created At': formatDate(bot.createdAt),
    'Updated At': formatDate(bot.updatedAt),
    }));
  }, [filteredData, formatDate]);

  const csvColumns = useMemo(() => [
    'S.No', 'Agent Name', 'Bot Status', 'Bot Type', 'Email', 'Bot Ran Once',
    'Algo Type', 'Spread Type', 'Bot Direction',
    'Token A', 'Token B', 'Token A Exchange', 'Token B Exchange',
    'Price Source', 'Second Price Source',
    'Token A Trade Account', 'Token B Trade Account',
    'Upside Closing Account', 'Downside Closing Account',
    'Token A Quantity', 'Token B Quantity',
    'Net Token A Quantity', 'Net Token B Quantity', 'Net Token A Quantity DN',
    'Token A Max Quantity', 'Token B Max Quantity',
    'Initial Ratio', 'Lower Limit Ratio', 'Upper Limit Ratio',
    'Ratio Avg Spread', 'Price Avg Spread', 'Price Avg Spread B',
    'Ratio Target Spread', 'Target Price Spread',
    'Ratio Steps', 'Price Steps',
    'Token A Maker', 'Token B Maker',
    'Token A Currency', 'Token B Currency',
    'Token A Closing Quantity', 'Token B Closing Quantity',
    'Token A Trade Type', 'Token B Trade Type',
    'Started Initial Mean Ratio', 'Stored Initial Mean Ratio', 'Stored Initial Price',
    'Token A Price', 'Token B Price',
    'Stop Loss Percent', 'Stop Loss Percent B',
    'Target Profit Percent', 'Target Profit Percent B',
    'Min Token A PnL', 'Min Token B PnL',
    'Net OCO Count',
    'Entry Order Max Time', 'Exit Order Max Time', 'Time Limit For Next Order',
    'Mean Interval', 'Mean Steps', 'Mean Avg Spread', 'Mean Period', 'Mean Target Spread', 'Mean Type',
    'Price Enabled', 'Slippage',
    'DEX Enabled', 'DEX Exchange', 'Swap Type', 'Swap Network', 'Swap Wallet Type',
    'Swap Bot Count', 'Swap Bot Buy Count', 'Swap Buy Amount', 'Swap Sell Amount', 'Swap Fee',
    'Pair', 'Wallet Group', 'Wallet Name',
    'Created At', 'Updated At'
  ], []);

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
        placeholder="Search dual agents by name, accounts, tokens, status..."
        value={searchQuery}
        onChange={handleSearchChange}
        className="w-full h-9 pl-10 pr-9 rounded-full border border-slate-200 bg-white text-sm transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-opacity-50"
        style={{ borderColor: searchQuery ? `rgba(${theme.primaryRgb}, 0.3)` : undefined }}
      />
      {searchQuery && (
        <button
          onClick={() => {
            setSearchQuery('');
            setCurrentPage(1);
          }}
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
   * Date range picker with Export CSV button
   */
  const dateRangeComponent = (
    <div className="flex items-center gap-3">
      <button
        onClick={() => {
          console.log('📊 Export CSV clicked. Filtered data length:', filteredData.length);
          console.log('📊 CSV data length:', csvData?.length || 0);
          
          if (!csvData || csvData.length === 0) {
            console.warn('⚠️ No data to export. Filtered data:', filteredData.length);
            alert('No data available to export. Please ensure data is loaded.');
            return;
          }
          
          try {
            exportToCSV(csvData, csvColumns, 'active_dual_agents');
            console.log('✅ CSV export initiated successfully');
          } catch (error) {
            console.error('❌ Error exporting CSV:', error);
            alert('Failed to export CSV. Please try again.');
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

      <DateRangePicker
        startDate={startDate}
        endDate={endDate}
        onDateChange={handleDateChange}
        onClear={handleClearDates}
        placeholder={{ start: 'Start Date', end: 'End Date' }}
      />
    </div>
  );

  /**
   * Table rows
   */
  const tableRows = paginatedData;

  // ==================== RENDER ====================

  if (loading) {
    return (
      <div className="space-y-6">
        <AutoPageHeader icon={MdPeople} />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div 
              className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 mb-4" 
              style={{ borderTopColor: theme.primary }}
            />
            <p className="text-sm text-zinc-600">
              {retryCount > 0 ? `Connecting... (Attempt ${retryCount + 1})` : 'Loading active dual agents...'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AutoPageHeader 
        icon={MdPeople}
        customTitle="All Dual Agents"
        customSubtitle="View and manage all spread bot agents (Active and Inactive)"
      />

      {/* Error Banner (if any) */}
      {error && (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 mb-1">Error Loading Active Dual Agents</p>
            <p className="text-sm text-red-700">{error}</p>
          </div>
          <button
            onClick={retryFetch}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 hover:text-red-900 border border-red-300 rounded-lg hover:bg-red-100 transition-colors"
          >
            <MdRefresh className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && allData.length === 0 && (
        <div 
          className="rounded-lg p-6 text-center border"
          style={{ 
            backgroundColor: `rgba(${theme.primaryRgb}, 0.05)`,
            borderColor: `rgba(${theme.primaryRgb}, 0.2)`
          }}
        >
          <div 
            className="inline-flex items-center justify-center w-12 h-12 rounded-full mb-4"
            style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
          >
            <MdPeople className="w-6 h-6" style={{ color: theme.primary }} />
          </div>
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Dual Agents Found</h3>
          <p className="text-sm text-zinc-600">
            There are currently no spread bot agents in the system.
        </p>
      </div>
      )}

      {/* Data Table with Filters */}
      {!loading && allData.length > 0 && (
        <div className="space-y-4">
          <TradingTable
            tabs={[{ id: 'all', label: 'All Dual Agents', data: tableRows }]}
            filters={[]}
            dateRangePicker={dateRangeComponent}
            searchBar={searchBarComponent}
            columns={columns}
            selectable={false}
            showSerialNumber={true}
            startSerialNumber={(currentPage - 1) * itemsPerPage + 1}
          />

          {/* Pagination */}
          <Pagination
            totalItems={filteredData.length}
            itemsPerPage={itemsPerPage}
            currentPage={currentPage}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
            showProgressBar={false}
            showItemRange={true}
            itemsPerPageOptions={[5, 10, 20, 50, 100]}
          />
        </div>
      )}

      {/* ==================== CANCEL CONFIRMATION MODAL ==================== */}
      {cancelModal && selectedBot && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.3)' }}
        >
          <div 
            className="rounded-xl shadow-2xl max-w-md w-full backdrop-blur-xl border"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.85)',
              borderColor: 'rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)'
            }}
          >
            {/* Modal Header */}
            <div 
              className="px-6 py-4 border-b flex items-center justify-between"
              style={{ borderColor: `rgba(${theme.primaryRgb}, 0.1)` }}
            >
              <h3 className="text-lg font-semibold text-zinc-900">Confirm Spread Agent Cancellation</h3>
              <button
                onClick={() => {
                  setCancelModal(false);
                  setSelectedBot(null);
                }}
                className="text-zinc-400 hover:text-zinc-600 transition-colors"
                aria-label="Close modal"
              >
                <MdClose className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              <p className="text-sm text-zinc-700 mb-4">
                Are you sure you want to stop this spread agent? This will cancel all active orders and stop the bot from trading.
              </p>
              
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 mb-4">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase mb-2">Agent Details</h4>
                <ul className="space-y-1.5 text-sm text-zinc-700">
                  <li><span className="font-medium">Name:</span> {selectedBot.Bot_name}</li>
                  <li><span className="font-medium">Token A:</span> {selectedBot.TokenA}</li>
                  <li><span className="font-medium">Token B:</span> {selectedBot.TokenB}</li>
                  <li><span className="font-medium">Bot Type:</span> {selectedBot.Bot_type || 'Spread'}</li>
                  <li><span className="font-medium">Status:</span> <span className="text-green-600 font-medium">{selectedBot.Bot_status}</span></li>
                </ul>
              </div>

              <div className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <MdWarning className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-800">Warning</p>
                  <p className="text-xs text-yellow-700 mt-1">This will immediately stop the spread agent and cancel all pending orders.</p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div 
              className="px-6 py-4 border-t flex items-center justify-end gap-3"
              style={{ borderColor: `rgba(${theme.primaryRgb}, 0.1)` }}
            >
              <button
                onClick={() => {
                  setCancelModal(false);
                  setSelectedBot(null);
                }}
                disabled={modalLoading}
                className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                No, Keep Running
              </button>
              <button
                onClick={handleCancelConfirm}
                disabled={modalLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: theme.primary }}
              >
                {modalLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Stopping...</span>
                  </>
                ) : (
                  <>
                    <MdCheckCircle className="w-4 h-4" />
                    <span>Yes, Stop Agent</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
