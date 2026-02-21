'use client';

/**
 * ============================================
 * OCO GRID AGENT INACTIVE LEDGER - HYPER-OPTIMIZED
 * ============================================
 * 
 * Features:
 * ✅ Displays inactive OCO Grid bots
 * ✅ Fetches bot data with detailed configurations
 * ✅ Click bot to view transactions
 * ✅ Summary cards with real-time metrics
 * ✅ Date range filtering & search
 * ✅ CSV export functionality
 * ✅ Dynamic theme switching
 * ✅ Code splitting with lazy loading
 * ✅ Deferred data loading for performance
 * 
 * API Endpoints Used:
 * - GET /getbot - Bot data (Trade_type: gridocots/buyocots/sellocots, Bot_status: Inactive)
 * 
 * Backend Models:
 * - OCO Grid Bot Details
 */

import { useState, useMemo, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { AutoPageHeader } from '../../../components/ui';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';
import { 
  MdCancel, 
  MdSearch, 
  MdFileDownload,
  MdEdit,
  MdTrendingUp,
  MdTrendingDown,
  MdSwapHoriz,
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
  MdTableChart,
  MdTimeline,
  MdClose
} from 'react-icons/md';
import { 
  FaRobot,
  FaExchangeAlt,
  FaCoins,
  FaHashtag,
  FaBullseye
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

export default function InactiveOCOGridAgentLedgerPage() {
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

  /** Row action modal state */
  const [menuRow, setMenuRow] = useState(null);
  const menuRef = useRef(null);

  // Close modal when clicking outside or pressing ESC
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuRow(null);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setMenuRow(null);
      }
    };
    if (menuRow) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleEscape);
      };
    }
  }, [menuRow]);

  /* ==================== ✅ DATA FETCHING: Priority-based loading ==================== */

  /**
   * Fetch bot data (priority)
   * This ensures the UI renders quickly with bot data first
   */
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      try {
        // ✅ PRIORITY: Load critical bot data first
        const tradeTypes = ['gridocots', 'buyocots', 'sellocots'];
        const botStatus = 'Inactive';
        
        const botResponse = await api.getOCOGridBots(tradeTypes, botStatus);
        console.log('Inactive OCO Grid Bots Response:', botResponse);
        
        // Extract bots array from response (API returns array or {bots: Array})
        let botsArray = [];
        if (botResponse && Array.isArray(botResponse)) {
          botsArray = botResponse;
        } else if (botResponse?.bots && Array.isArray(botResponse.bots)) {
          botsArray = botResponse.bots;
        } else if (botResponse?.data?.bots && Array.isArray(botResponse.data.bots)) {
          botsArray = botResponse.data.bots;
        }
        
        if (botsArray && Array.isArray(botsArray)) {
          // Also fetch active bots to check if all bots in a group are inactive
          const activeBotsResponse = await api.getOCOGridBots(['gridocots', 'buyocots', 'sellocots'], 'Active');
          let activeBotsArray = [];
          if (activeBotsResponse && Array.isArray(activeBotsResponse)) {
            activeBotsArray = activeBotsResponse;
          } else if (activeBotsResponse?.bots && Array.isArray(activeBotsResponse.bots)) {
            activeBotsArray = activeBotsResponse.bots;
          } else if (activeBotsResponse?.data?.bots && Array.isArray(activeBotsResponse.data.bots)) {
            activeBotsArray = activeBotsResponse.data.bots;
          }
          
          // Create a set of botGroupIds that have active bots
          const activeGroupIds = new Set(
            (activeBotsArray || [])
              .map(b => b?.botGroupId)
              .filter(Boolean)
          );
          
          // Group inactive bots by botGroupId
          const botsByGroup = new Map();
          (botsArray || []).forEach((b) => {
            const groupId = b?.botGroupId;
            if (!groupId) return;
            if (!botsByGroup.has(groupId)) {
              botsByGroup.set(groupId, []);
            }
            botsByGroup.get(groupId).push(b);
          });
          
          // Only keep groups where ALL bots are inactive (no active bots in the group)
          const fullyInactiveGroups = Array.from(botsByGroup.entries())
            .filter(([groupId]) => !activeGroupIds.has(groupId));
          
          // For each fully inactive group, get first 2 bots sorted by createdAt
          const parentBots = [];
          fullyInactiveGroups.forEach(([, groupBots]) => {
            // Sort by createdAt (earliest first)
            const sorted = groupBots.sort((a, b) => {
              const aTime = new Date(a?.createdAt || 0).getTime();
              const bTime = new Date(b?.createdAt || 0).getTime();
              return aTime - bTime;
            });
            
            // Take first 2 bots
            parentBots.push(...sorted.slice(0, 2));
          });
          
          console.log('✅ Loaded', parentBots.length, 'inactive parent OCO Grid bots (first 2 per group, all bots in group are inactive)');
          setAllData(parentBots);
          setError(null);
        } else {
          console.warn('⚠️ No bots data received or invalid format');
          setAllData([]);
        }
        
        setLoading(false);
        // ✅ Stats will be calculated by useEffect when allData is set
        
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
        totalOCOOrders: allData.reduce((sum, bot) => {
          return sum + (parseInt(bot.upsideocoNetCount) || 0) + (parseInt(bot.downsideocoNetCount) || 0);
        }, 0),
        totalUpsideQuantity: allData.reduce((sum, bot) => {
          return sum + (parseFloat(bot.upsideNetQuantity) || 0);
        }, 0),
        totalDownsideQuantity: allData.reduce((sum, bot) => {
          return sum + (parseFloat(bot.downsideNetQuantity) || 0);
        }, 0),
        totalUpsideOCOOrders: allData.reduce((sum, bot) => {
          return sum + (parseInt(bot.upsideocoNetCount) || 0);
        }, 0),
        totalDownsideOCOOrders: allData.reduce((sum, bot) => {
          return sum + (parseInt(bot.downsideocoNetCount) || 0);
        }, 0),
      };
      console.log('📊 Calculated bot statistics:', stats);
      setBotStats(stats);
        } else {
      setBotStats({
        totalBots: 0,
        totalOCOOrders: 0,
        totalUpsideQuantity: 0,
        totalDownsideQuantity: 0,
        totalUpsideOCOOrders: 0,
        totalDownsideOCOOrders: 0,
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
          item.TradeASymbol?.toLowerCase().includes(query) ||
          item.TradeBSymbol?.toLowerCase().includes(query) ||
          item.Trade_type?.toLowerCase().includes(query) ||
          item.TokenAExchangeName?.toLowerCase().includes(query) ||
          item.TokenBExchangeName?.toLowerCase().includes(query) ||
          item.TradeAccount?.toLowerCase().includes(query) ||
          item.UpsideocoAccount?.toLowerCase().includes(query) ||
          item.DownsideocoAccount?.toLowerCase().includes(query)
        );
      });
    }

    // Date range filter
    if (startDate && endDate) {
      filtered = filtered.filter((item) => {
        if (!item.createdAt) return false;
        const itemDate = new Date(item.createdAt);
        if (isNaN(itemDate.getTime())) return false;
        return itemDate >= startDate && itemDate <= endDate;
      });
    }

    return filtered;
  }, [allData, searchQuery, startDate, endDate]);

  /**
   * Paginated data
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
   * Navigate to bot-specific transactions page
   */
  const handleRowClick = useCallback((row) => {
    if (!row?.botGroupId) return;
    setMenuRow(row);
  }, []);

  const handleMenuClose = useCallback(() => {
    setMenuRow(null);
  }, []);

  const navigateToChildLedger = useCallback(() => {
    if (menuRow?.botGroupId) {
      // Pass the clicked bot's name so it can be displayed in the header
      const botNameParam = menuRow?.Bot_name ? `&clickedBotName=${encodeURIComponent(menuRow.Bot_name)}` : '';
      router.push(`/features/oco-grid-agent/child-ledger/${encodeURIComponent(menuRow.botGroupId)}?from=inactive&status=Inactive${botNameParam}`);
    }
    setMenuRow(null);
  }, [menuRow, router]);

  const navigateToBotAnalysis = useCallback(() => {
    if (menuRow?.botGroupId) {
      router.push(`/features/oco-grid-agent/bot-group-analysis/${encodeURIComponent(menuRow.botGroupId)}?from=inactive&status=Inactive`);
    }
    setMenuRow(null);
  }, [menuRow, router]);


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
      router.push('/features/oco-grid-agent/add?replicate=true');
      
      console.log('✅ Bot data stored in sessionStorage, navigating to add page');
    } catch (error) {
      console.error('❌ Error replicating bot:', error);
      // Fallback: Clear potentially corrupted data
      sessionStorage.removeItem('replicateBotData');
    }
  }, [router]);

  /**
   * Retry fetch function
   */
  const retryFetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const tradeTypes = ['gridocots', 'buyocots', 'sellocots'];
      const botStatus = 'Inactive';
      const botResponse = await api.getOCOGridBots(tradeTypes, botStatus);

      // Extract bots array from response
      let botsArray = [];
      if (botResponse && Array.isArray(botResponse)) {
        botsArray = botResponse;
      } else if (botResponse?.bots && Array.isArray(botResponse.bots)) {
        botsArray = botResponse.bots;
      } else if (botResponse?.data?.bots && Array.isArray(botResponse.data.bots)) {
        botsArray = botResponse.data.bots;
      }
      
      if (botsArray && Array.isArray(botsArray)) {
        // Also fetch active bots to check if all bots in a group are inactive
        const activeBotsResponse = await api.getOCOGridBots(['gridocots', 'buyocots', 'sellocots'], 'Active');
        let activeBotsArray = [];
        if (activeBotsResponse && Array.isArray(activeBotsResponse)) {
          activeBotsArray = activeBotsResponse;
        } else if (activeBotsResponse?.bots && Array.isArray(activeBotsResponse.bots)) {
          activeBotsArray = activeBotsResponse.bots;
        } else if (activeBotsResponse?.data?.bots && Array.isArray(activeBotsResponse.data.bots)) {
          activeBotsArray = activeBotsResponse.data.bots;
        }
        
        // Create a set of botGroupIds that have active bots
        const activeGroupIds = new Set(
          (activeBotsArray || [])
            .map(b => b?.botGroupId)
            .filter(Boolean)
        );
        
        // Group inactive bots by botGroupId
        const botsByGroup = new Map();
        (botsArray || []).forEach((b) => {
          const groupId = b?.botGroupId;
          if (!groupId) return;
          if (!botsByGroup.has(groupId)) {
            botsByGroup.set(groupId, []);
          }
          botsByGroup.get(groupId).push(b);
        });
        
        // Only keep groups where ALL bots are inactive (no active bots in the group)
        const fullyInactiveGroups = Array.from(botsByGroup.entries())
          .filter(([groupId]) => !activeGroupIds.has(groupId));
        
        // For each fully inactive group, get first 2 bots sorted by createdAt
        const parentBots = [];
        fullyInactiveGroups.forEach(([, groupBots]) => {
          // Sort by createdAt (earliest first)
          const sorted = groupBots.sort((a, b) => {
            const aTime = new Date(a?.createdAt || 0).getTime();
            const bTime = new Date(b?.createdAt || 0).getTime();
            return aTime - bTime;
          });
          
          // Take first 2 bots
          parentBots.push(...sorted.slice(0, 2));
        });
        setAllData(parentBots);
        setError(null);
      } else {
        setAllData([]);
      }
    } catch (error) {
      console.error('Error in retryFetch:', error);
      const errorMessage = error?.apiError?.message || error?.message || 'Failed to load data';
      setError(`Unable to fetch data: ${errorMessage}`);
      setAllData([]);
    } finally {
      setLoading(false);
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

  /* ==================== ✅ TABLE COLUMN DEFINITIONS ==================== */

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
            aria-label="Edit bot configuration"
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
      render: (value, row) => renderStatus(row),
    },
    { key: 'Trade_type', label: 'Trade Type', headerIcon: <MdCategory />, width: 'min-w-[130px]', render: (value, row) => row?.Trade_type || <span className="text-center block text-zinc-400">--</span> },
    { key: 'algotype', label: 'Algo Type', headerIcon: <MdSettings />, width: 'min-w-[130px]', render: (value, row) => row?.algotype || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenAExchangeName', label: 'Token A Exchange', headerIcon: <FaExchangeAlt />, width: 'min-w-[160px]', render: (value, row) => row?.TokenAExchangeName || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TradeASymbol', label: 'Token A', headerIcon: <FaCoins />, width: 'min-w-[140px]', render: (value, row) => row?.TradeASymbol || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenAQuantity', label: 'Token A Qty', headerIcon: <MdCalculate />, width: 'min-w-[130px]', render: (value, row) => (row && row.TokenAQuantity != null && row.TokenAQuantity !== 0) ? parseFloat(row.TokenAQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBExchangeName', label: 'Token B Exchange', headerIcon: <FaExchangeAlt />, width: 'min-w-[160px]', render: (value, row) => row?.TokenBExchangeName || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TradeBSymbol', label: 'Token B', headerIcon: <FaCoins />, width: 'min-w-[140px]', render: (value, row) => row?.TradeBSymbol || <span className="text-center block text-zinc-400">--</span> },
    { key: 'TokenBQuantity', label: 'Token B Qty', headerIcon: <MdCalculate />, width: 'min-w-[130px]', render: (value, row) => (row && row.TokenBQuantity != null && row.TokenBQuantity !== 0) ? parseFloat(row.TokenBQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'EntryPrice', label: 'Entry Price', headerIcon: <HiCurrencyDollar />, width: 'min-w-[130px]', render: (value, row) => (row && row.EntryPrice != null && row.EntryPrice !== 0) ? parseFloat(row.EntryPrice).toFixed(4) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'MaxQuantity', label: 'Max Quantity', headerIcon: <MdTrendingUp />, width: 'min-w-[130px]', render: (value, row) => (row && row.MaxQuantity != null && row.MaxQuantity !== 0) ? parseFloat(row.MaxQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'Steps', label: 'Steps', headerIcon: <FaHashtag />, width: 'min-w-[100px]', render: (value, row) => (row && row.Steps != null) ? row.Steps : <span className="text-center block text-zinc-400">--</span> },
    { key: 'algolimit', label: 'Algo Limit', headerIcon: <FaHashtag />, width: 'min-w-[130px]', render: (value, row) => (row && row.algolimit != null) ? row.algolimit : <span className="text-center block text-zinc-400">--</span> },
    { key: 'spread', label: 'Spread', headerIcon: <MdBarChart />, width: 'min-w-[120px]', render: (value, row) => (row && row.spread != null && row.spread !== 0) ? parseFloat(row.spread).toFixed(6) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'targetspread', label: 'Target Spread', headerIcon: <FaBullseye />, width: 'min-w-[140px]', render: (value, row) => (row && row.targetspread != null && row.targetspread !== 0) ? parseFloat(row.targetspread).toFixed(6) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'ocoSpread', label: 'OCO Spread', headerIcon: <MdSwapVerticalCircle />, width: 'min-w-[130px]', render: (value, row) => (row && row.ocoSpread != null && row.ocoSpread !== 0) ? parseFloat(row.ocoSpread).toFixed(6) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'ocoTriggerSpread', label: 'OCO Trigger Spread', headerIcon: <MdSettings />, width: 'min-w-[160px]', render: (value, row) => (row && row.ocoTriggerSpread != null && row.ocoTriggerSpread !== 0) ? parseFloat(row.ocoTriggerSpread).toFixed(6) : <span className="text-center block text-zinc-400">--</span> },
    // { key: 'ocostopcount', label: 'OCO Stop Count', headerIcon: <MdSettings />, width: 'min-w-[140px]', render: (value, row) => (row && row.ocostopcount != null) ? row.ocostopcount : <span className="text-center block text-zinc-400">--</span> },
    { key: 'ocoUnlockStatus', label: 'OCO Unlock Status', headerIcon: <MdSettings />, width: 'min-w-[140px]', render: (value, row) => (row && row.ocoUnlockStatus != null) ? row.ocoUnlockStatus : <span className="text-center block text-zinc-400">--</span> },
    { key: 'TradeAccount', label: 'Trade Account', headerIcon: <MdAccountBalanceWallet />, width: 'min-w-[180px]', render: (value, row) => row?.TradeAccount || <span className="text-center block text-zinc-400">--</span> },
    { key: 'UpsideocoAccount', label: 'Upside OCO Account', headerIcon: <MdAccountBalanceWallet />, width: 'min-w-[180px]', render: (value, row) => row?.UpsideocoAccount || <span className="text-center block text-zinc-400">--</span> },
    { key: 'DownsideocoAccount', label: 'Downside OCO Account', headerIcon: <MdAccountBalanceWallet />, width: 'min-w-[190px]', render: (value, row) => row?.DownsideocoAccount || <span className="text-center block text-zinc-400">--</span> },
    { key: 'upsideNetQuantity', label: 'Upside Net Qty', headerIcon: <MdArrowUpward />, width: 'min-w-[150px]', render: (value, row) => (row && row.upsideNetQuantity != null && row.upsideNetQuantity !== 0) ? parseFloat(row.upsideNetQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'downsideNetQuantity', label: 'Downside Net Qty', headerIcon: <MdArrowDownward />, width: 'min-w-[160px]', render: (value, row) => (row && row.downsideNetQuantity != null && row.downsideNetQuantity !== 0) ? parseFloat(row.downsideNetQuantity).toFixed(3) : <span className="text-center block text-zinc-400">--</span> },
    { key: 'upsideocoNetCount', label: 'Upside OCO Count', headerIcon: <MdShoppingCart />, width: 'min-w-[160px]', render: (value, row) => (row && row.upsideocoNetCount != null) ? row.upsideocoNetCount : <span className="text-center block text-zinc-400">--</span> },
    { key: 'downsideocoNetCount', label: 'Downside OCO Count', headerIcon: <MdShoppingCart />, width: 'min-w-[170px]', render: (value, row) => (row && row.downsideocoNetCount != null) ? row.downsideocoNetCount : <span className="text-center block text-zinc-400">--</span> },
    { key: 'decimalsA', label: 'Decimals A', headerIcon: <FaHashtag />, width: 'min-w-[120px]', render: (value, row) => (row && row.decimalsA != null) ? row.decimalsA : <span className="text-center block text-zinc-400">--</span> },
    { key: 'decimalsB', label: 'Decimals B', headerIcon: <FaHashtag />, width: 'min-w-[120px]', render: (value, row) => (row && row.decimalsB != null) ? row.decimalsB : <span className="text-center block text-zinc-400">--</span> },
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
  ], [renderBotName, renderStatus, renderDate, handleReplicateBot, theme.primary]);

  // ✅ Switch columns based on active tab
  const columns = useMemo(() => {
    return botColumns;
  }, [botColumns]);

  /* ==================== ✅ CSV EXPORT PREPARATION ==================== */

  const csvColumns = useMemo(() => columns.map(col => ({
    key: col.key,
    label: col.label,
  })), [columns]);

  /**
   * ✅ CSV Export: Uses filteredData to export ALL filtered results (not paginated)
   * - Exports all data if no filters: 200 rows = 200, 20000 = 20000
   * - Exports only filtered data if filters applied (date, search, etc.)
   */
  const csvData = useMemo(() => {
    return filteredData.map((bot, index) => {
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
        Trade_type: bot.Trade_type,
        TokenAExchangeName: bot.TokenAExchangeName,
        TradeASymbol: bot.TradeASymbol,
        TokenAQuantity: bot.TokenAQuantity,
        TokenBExchangeName: bot.TokenBExchangeName,
        TradeBSymbol: bot.TradeBSymbol,
        TokenBQuantity: bot.TokenBQuantity,
        EntryPrice: bot.EntryPrice,
        MaxQuantity: bot.MaxQuantity,
        algotype: bot.algotype,
        Steps: bot.Steps,
        algolimit: bot.algolimit,
        spread: bot.spread,
        targetspread: bot.targetspread,
        ocoSpread: bot.ocoSpread,
        ocoTriggerSpread: bot.ocoTriggerSpread,
        // ocostopcount: bot.ocostopcount,
        ocoUnlockStatus: bot.ocoUnlockStatus,
        TradeAccount: bot.TradeAccount,
        UpsideocoAccount: bot.UpsideocoAccount,
        DownsideocoAccount: bot.DownsideocoAccount,
        upsideNetQuantity: bot.upsideNetQuantity,
        downsideNetQuantity: bot.downsideNetQuantity,
        upsideocoNetCount: bot.upsideocoNetCount,
        downsideocoNetCount: bot.downsideocoNetCount,
        decimalsA: bot.decimalsA,
        decimalsB: bot.decimalsB,
        createdAt: formatDate(bot.createdAt),
        updatedAt: formatDate(bot.updatedAt),
      };
    });
  }, [filteredData]);

  /* ==================== ✅ UI COMPONENTS (MEMOIZED) ==================== */

  // Filters removed - no filter buttons in table header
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
            exportToCSV(csvData, csvColumns, 'oco_grid_agent_inactive_bots');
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

      {/* Bot Group Action Modal */}
      {menuRow && (
        <>
          {/* Backdrop with blur */}
          <div 
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={handleMenuClose}
          />
          
          {/* Centered Modal */}
          <div 
            ref={menuRef}
            className="fixed z-50 left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[90%] max-w-md"
          >
            <div 
              className="relative overflow-hidden rounded-3xl border border-white/20 shadow-2xl"
              style={{ 
                background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.85) 100%)',
                backdropFilter: 'blur(20px)',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255,255,255,0.1) inset'
              }}
            >
              {/* Decorative gradient orbs */}
              <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full opacity-60" 
                style={{ background: `radial-gradient(circle, ${theme.primary}40 0%, transparent 70%)` }} />
              <div className="absolute -bottom-16 -left-16 w-32 h-32 rounded-full opacity-40" 
                style={{ background: `radial-gradient(circle, ${theme.secondary}50 0%, transparent 70%)` }} />

              {/* Header */}
              <div className="relative px-6 pt-6 pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div 
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg shadow-lg"
                      style={{ 
                        background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                        boxShadow: `0 8px 24px ${theme.primary}40`
                      }}
                    >
                      {menuRow?.Bot_name?.substring(0, 2).toUpperCase() || 'BG'}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-zinc-900">{menuRow?.Bot_name || 'Agent Group'}</h3>
                      <p className="text-sm text-zinc-500">
                        {String(menuRow?.Trade_type).toLowerCase() === 'sellocots' ? 'Sell Agent' : 'Buy Agent'} · Inactive
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleMenuClose}
                    className="p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 transition-all duration-200 hover:rotate-90"
                  >
                    <MdClose className="w-5 h-5 text-zinc-600" />
                  </button>
                </div>
              </div>

              {/* Divider with gradient */}
              <div className="h-px mx-6" style={{ background: `linear-gradient(90deg, transparent, ${theme.primary}30, transparent)` }} />

              {/* Options */}
              <div className="relative p-4 space-y-3">
                <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider px-2 mb-3">Choose View</p>
                
                {/* Child Ledger Option */}
                <button
                  onClick={navigateToChildLedger}
                  className="w-full group relative overflow-hidden rounded-2xl p-4 text-left transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                  style={{ 
                    background: 'linear-gradient(135deg, #dbeafe 0%, #eff6ff 100%)',
                    boxShadow: '0 4px 12px rgba(59, 130, 246, 0.15)'
                  }}
                >
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ background: 'linear-gradient(135deg, #bfdbfe 0%, #dbeafe 100%)' }} />
                  <div className="relative flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-blue-500 text-white shadow-lg group-hover:shadow-xl transition-shadow">
                      <MdTableChart className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <div className="text-base font-semibold text-blue-900">Agent Ledger</div>
                      <div className="text-sm text-blue-600/80">View master & autotrading agents with transactions</div>
                    </div>
                    <div className="p-2 rounded-full bg-blue-100 group-hover:bg-blue-200 transition-colors">
                      <svg className="w-5 h-5 text-blue-600 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </button>

                {/* Visual Analysis Option */}
                <button
                  onClick={navigateToBotAnalysis}
                  className="w-full group relative overflow-hidden rounded-2xl p-4 text-left transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                  style={{ 
                    background: 'linear-gradient(135deg, #ede9fe 0%, #f5f3ff 100%)',
                    boxShadow: '0 4px 12px rgba(139, 92, 246, 0.15)'
                  }}
                >
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{ background: 'linear-gradient(135deg, #ddd6fe 0%, #ede9fe 100%)' }} />
                  <div className="relative flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-violet-500 text-white shadow-lg group-hover:shadow-xl transition-shadow">
                      <MdTimeline className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <div className="text-base font-semibold text-violet-900">Agent Analysis</div>
                      <div className="text-sm text-violet-600/80">Timeline view with metrics & charts</div>
                    </div>
                    <div className="p-2 rounded-full bg-violet-100 group-hover:bg-violet-200 transition-colors">
                      <svg className="w-5 h-5 text-violet-600 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </button>
              </div>

              {/* Footer */}
              <div className="relative px-6 py-4 bg-zinc-50/50">
                <p className="text-xs text-center text-zinc-400">
                  Press <kbd className="px-1.5 py-0.5 rounded bg-zinc-200 text-zinc-600 font-mono text-[10px]">ESC</kbd> to close
                </p>
              </div>
            </div>
          </div>

        </>
      )}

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
                    <h3 className="text-sm font-medium text-zinc-600">Inactive Agents</h3>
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

              {/* Total OCO Orders Card */}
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
                    <h3 className="text-sm font-medium text-zinc-600">Total OCO Orders</h3>
                  </div>
                  <MdOpenInNew 
                    className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                    style={{ color: theme.primary }}
                  />
                </div>
                <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">
                  {botStats.totalOCOOrders || 0}
                </p>
              </div>

              {/* Total Upside Net Quantity Card */}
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
                    <h3 className="text-sm font-medium text-zinc-600">Upside Net Qty</h3>
                  </div>
                  <MdOpenInNew 
                    className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                    style={{ color: theme.primary }}
                  />
                </div>
                <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">
                  {botStats.totalUpsideQuantity ? parseFloat(botStats.totalUpsideQuantity).toFixed(3) : '0.000'}
                </p>
              </div>

              {/* Total Downside Net Quantity Card */}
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
                    <h3 className="text-sm font-medium text-zinc-600">Downside Net Qty</h3>
                  </div>
                  <MdOpenInNew 
                    className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
                    style={{ color: theme.primary }}
                  />
                </div>
                <p className="text-3xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105">
                  {botStats.totalDownsideQuantity ? parseFloat(botStats.totalDownsideQuantity).toFixed(3) : '0.000'}
                </p>
              </div>
            </>
          ) : (
            // Empty state when no data is available
            <div className="col-span-4 rounded-2xl border bg-white p-8 text-center">
              <p className="text-sm text-zinc-500">No agent data available</p>
            </div>
          )}
      </div>

      {/* Results Counter */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm text-zinc-600">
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
          </span> total agents
        </div>
      </div>

      {/* Empty State - No Bots Found */}
      {!loading && allData.length === 0 && !error && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center">
          <div 
            className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
          >
            <MdCancel className="w-8 h-8" style={{ color: theme.primary }} />
          </div>
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Inactive Agents Found</h3>
          <p className="text-sm text-zinc-600 mb-4">
            There are currently no inactive OCO Grid bots in the system.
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
