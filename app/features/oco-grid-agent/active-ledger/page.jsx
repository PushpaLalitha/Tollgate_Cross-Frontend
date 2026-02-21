'use client';

/**
 * ==========================================
 * ACTIVE OCO GRID AGENT LEDGER
 * ==========================================
 * 
 * Displays active OCO Grid trading bots with comprehensive filtering and export capabilities.
 * 
 * Features:
 * - Real-time bot data fetching from /getbot API
 * - Date range filtering with custom date picker
 * - Search functionality across multiple fields
 * - Pagination with configurable items per page
 * - CSV export with transaction details
 * - Dynamic theme switching
 * - Responsive design for all screen sizes
 * - Clickable bot names for transaction drill-down
 * - Error handling with retry functionality
 * 
 * APIs Used:
 * - GET /getbot (Bot ledger data with Trade_type and Bot_status filters)
 * - GET /getsellingMeanSpreadtransaction (Transaction data for CSV export)
 * 
 * Trade Types: ['gridocots', 'buyocots', 'sellocots']
 * Bot Status: 'Active'
 */

import { useState, useMemo, useEffect, useCallback, lazy, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { AutoPageHeader } from '../../../components/ui';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';
import { 
  MdSearch, 
  MdFileDownload,
  MdCheckCircle,
  MdTrendingUp,
  MdTrendingDown,
  MdSwapHoriz,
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
  MdShoppingCart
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

export default function ActiveOCOGridAgentLedgerPage() {
  const { theme } = useTheme();
  const router = useRouter();

  // ==================== STATE MANAGEMENT ====================
  
  /** All bot data fetched from API */
  const [allData, setAllData] = useState([]);
  
  /** Loading state for initial data fetch */
  const [loading, setLoading] = useState(true);
  
  /** Error state for API failures */
  const [error, setError] = useState(null);

  // Bot statistics (calculated from bot data)
  const [botStats, setBotStats] = useState(null);

  /** Search query for filtering bot names and tokens */
  const [searchQuery, setSearchQuery] = useState('');

  /** Date range filters */
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  /** Pagination state */
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);



  // ==================== DATA FETCHING ====================

  /**
   * ✅ DATA FETCHING: Priority-based loading
   * Fetch bot data (priority), volume data (deferred)
   * This ensures the UI renders quickly with bot data first
   * 
   * Load order:
   * 1. Bot data (priority, blocking) - renders UI immediately
   * 2. Volume data (deferred, non-blocking) - loads in background
   */
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      
      try {
        // ✅ PRIORITY: Load ALL bots (Active + Inactive) to properly identify parent bots
        const tradeTypes = ['gridocots', 'buyocots', 'sellocots'];
        
        // Fetch both Active and Inactive bots to get complete picture
        const [activeResponse, inactiveResponse] = await Promise.all([
          api.getOCOGridBots(tradeTypes, 'Active'),
          api.getOCOGridBots(tradeTypes, 'Inactive')
        ]);
        
        // Combine both responses
        let activeBots = [];
        if (activeResponse && Array.isArray(activeResponse)) {
          activeBots = activeResponse;
        } else if (activeResponse?.bots && Array.isArray(activeResponse.bots)) {
          activeBots = activeResponse.bots;
        } else if (activeResponse?.data?.bots && Array.isArray(activeResponse.data.bots)) {
          activeBots = activeResponse.data.bots;
        }
        
        let inactiveBots = [];
        if (inactiveResponse && Array.isArray(inactiveResponse)) {
          inactiveBots = inactiveResponse;
        } else if (inactiveResponse?.bots && Array.isArray(inactiveResponse.bots)) {
          inactiveBots = inactiveResponse.bots;
        } else if (inactiveResponse?.data?.bots && Array.isArray(inactiveResponse.data.bots)) {
          inactiveBots = inactiveResponse.data.bots;
        }
        
        // Combine all bots
        const bots = [...activeBots, ...inactiveBots];
        
        console.log('✅ Fetched bots - Active:', activeBots.length, 'Inactive:', inactiveBots.length, 'Total:', bots.length);
        
        // Show ONLY parent bots: first 2 bots created per botGroupId, but only if ANY bot in that group is Active
        const botsByGroup = new Map();
        
        // Group ALL bots by botGroupId
        (bots || []).forEach((b) => {
          const groupId = b?.botGroupId;
          if (!groupId) return; // Skip bots without groupId
          
          if (!botsByGroup.has(groupId)) {
            botsByGroup.set(groupId, []);
          }
          botsByGroup.get(groupId).push(b);
        });
        
        // For each group, check if ANY bot is Active, then show first 2 bots (parent bots)
        const parentBots = [];
        botsByGroup.forEach((groupBots) => {
          // Check if ANY bot in this group is Active
          const hasActiveBot = groupBots.some(b => String(b?.Bot_status || '').trim() === 'Active');
          
          if (!hasActiveBot) return; // Skip groups with no active bots
          
          // Sort by createdAt (earliest first) - these are the parent bots
          const sorted = groupBots.sort((a, b) => {
            const aTime = new Date(a?.createdAt || 0).getTime();
            const bTime = new Date(b?.createdAt || 0).getTime();
            return aTime - bTime;
          });
          
          // Get first 2 bots (parent bots) - show them if group has any active bot
          const firstTwo = sorted.slice(0, 2);
          
          if (firstTwo.length > 0) {
            parentBots.push(...firstTwo);
          }
        });

        const groupsWithActiveBots = Array.from(botsByGroup.values()).filter(groupBots => 
          groupBots.some(b => String(b?.Bot_status || '').trim() === 'Active')
        ).length;
        
        console.log(`✅ Loaded ${parentBots.length} parent OCO Grid bot(s) from ${groupsWithActiveBots} groups (groups with at least one active bot)`);
        console.log(`📊 Total bots received: ${bots.length}, Total groups: ${botsByGroup.size}, Groups with active bots: ${groupsWithActiveBots}`);
        
        // Store only parent bots
        setAllData(parentBots);
        setError(null);
        setLoading(false);
        // ✅ Stats will be calculated by useEffect when allData is set
        
      } catch (err) {
        console.error('❌ Error fetching bot data:', err);
        const errorMessage = err?.apiError?.message || err?.message || 'Failed to load bot data';
        setError(`Unable to fetch bot data: ${errorMessage}`);
        setAllData([]);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // ✅ Recalculate stats when allData changes (e.g., after filtering might want to show filtered stats)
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

  /**
   * ✅ OPTIMIZED: Retry function with useCallback
   */
  const retryFetch = useCallback(async () => {
    setError(null);
    setLoading(true);
    
    try {
      // Fetch both Active and Inactive bots to get complete picture
      const [activeResponse, inactiveResponse] = await Promise.all([
        api.getOCOGridBots(['gridocots', 'buyocots', 'sellocots'], 'Active'),
        api.getOCOGridBots(['gridocots', 'buyocots', 'sellocots'], 'Inactive')
      ]);
      
      // Extract active bots
      let activeBots = [];
      if (activeResponse && Array.isArray(activeResponse)) {
        activeBots = activeResponse;
      } else if (activeResponse?.bots && Array.isArray(activeResponse.bots)) {
        activeBots = activeResponse.bots;
      } else if (activeResponse?.data?.bots && Array.isArray(activeResponse.data.bots)) {
        activeBots = activeResponse.data.bots;
      }
      
      // Extract inactive bots
      let inactiveBots = [];
      if (inactiveResponse && Array.isArray(inactiveResponse)) {
        inactiveBots = inactiveResponse;
      } else if (inactiveResponse?.bots && Array.isArray(inactiveResponse.bots)) {
        inactiveBots = inactiveResponse.bots;
      } else if (inactiveResponse?.data?.bots && Array.isArray(inactiveResponse.data.bots)) {
        inactiveBots = inactiveResponse.data.bots;
      }
      
      // Combine all bots
      const bots = [...activeBots, ...inactiveBots];
      
      // Filter to only parent bots: first 2 bots created per botGroupId, but only if ANY bot in that group is Active (same as initial fetch)
      const botsByGroup = new Map();
      
      // Group ALL bots by botGroupId
      (bots || []).forEach((b) => {
        const groupId = b?.botGroupId;
        if (!groupId) return; // Skip bots without groupId
        
        if (!botsByGroup.has(groupId)) {
          botsByGroup.set(groupId, []);
        }
        botsByGroup.get(groupId).push(b);
      });
      
      // For each group, check if ANY bot is Active, then show first 2 bots (parent bots)
      const parentBots = [];
      botsByGroup.forEach((groupBots) => {
        // Check if ANY bot in this group is Active
        const hasActiveBot = groupBots.some(b => String(b?.Bot_status || '').trim() === 'Active');
        
        if (!hasActiveBot) return; // Skip groups with no active bots
        
        // Sort by createdAt (earliest first) - these are the parent bots
        const sorted = groupBots.sort((a, b) => {
          const aTime = new Date(a?.createdAt || 0).getTime();
          const bTime = new Date(b?.createdAt || 0).getTime();
          return aTime - bTime;
        });
        
        // Get first 2 bots (parent bots) - show them if group has any active bot
        const firstTwo = sorted.slice(0, 2);
        
        if (firstTwo.length > 0) {
          parentBots.push(...firstTwo);
        }
      });
      
      // Store only parent bots
      setAllData(parentBots);
      setError(null);
      
      // Calculate statistics from parent bot data
      if (parentBots.length > 0) {
        const stats = {
          totalBots: parentBots.length,
          totalOCOOrders: parentBots.reduce((sum, bot) => {
            return sum + (parseInt(bot.upsideocoNetCount) || 0) + (parseInt(bot.downsideocoNetCount) || 0);
          }, 0),
          totalUpsideQuantity: parentBots.reduce((sum, bot) => {
            return sum + (parseFloat(bot.upsideNetQuantity) || 0);
          }, 0),
          totalDownsideQuantity: parentBots.reduce((sum, bot) => {
            return sum + (parseFloat(bot.downsideNetQuantity) || 0);
          }, 0),
          totalUpsideOCOOrders: parentBots.reduce((sum, bot) => {
            return sum + (parseInt(bot.upsideocoNetCount) || 0);
          }, 0),
          totalDownsideOCOOrders: parentBots.reduce((sum, bot) => {
            return sum + (parseInt(bot.downsideocoNetCount) || 0);
          }, 0),
        };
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
    } catch (error) {
      console.error('Error refetching data:', error);
      const errorMessage = error?.apiError?.message || error?.message || 'Failed to load data';
      setError(`Unable to fetch data: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  }, []);

  // ==================== FILTERING LOGIC ====================

  /**
   * Filter data based on search query and date range
   * Searches across: Bot_name, TokenA, TokenB, Trade_type
   * Date filters on createdAt field
   */
  const filteredData = useMemo(() => {
    let filtered = allData;

    // Search filter - case insensitive across multiple fields
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item) => {
        return (
          item.Bot_name?.toLowerCase().includes(query) ||
          item.TradeASymbol?.toLowerCase().includes(query) ||
          item.TradeBSymbol?.toLowerCase().includes(query) ||
          item.Trade_type?.toLowerCase().includes(query) ||
          item.TokenAExchangeName?.toLowerCase().includes(query) ||
          item.TokenBExchangeName?.toLowerCase().includes(query)
        );
      });
    }

    // Date range filter
    if (startDate || endDate) {
      filtered = filtered.filter((item) => {
        const itemDate = new Date(item.createdAt);
        
        // Check start date
        if (startDate) {
          const start = new Date(startDate);
          start.setHours(0, 0, 0, 0);
          if (itemDate < start) return false;
        }
        
        // Check end date
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          if (itemDate > end) return false;
        }
        
        return true;
      });
    }

    return filtered;
  }, [allData, searchQuery, startDate, endDate]);

  // ==================== PAGINATION ====================

  /**
   * Calculate paginated data for current page
   */
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredData.slice(startIndex, endIndex);
  }, [filteredData, currentPage, itemsPerPage]);

  /**
   * Handle page change
   */
  const handlePageChange = useCallback((page) => {
    setCurrentPage(page);
  }, []);

  /**
   * Handle items per page change
   */
  const handleItemsPerPageChange = useCallback((newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page
  }, []);

  /**
   * Handle search input change
   */
  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1); // Reset to first page on search
  }, []);

  /**
   * Handle date range change
   */
  const handleDateChange = useCallback(({ startDate: newStartDate, endDate: newEndDate }) => {
    setStartDate(newStartDate);
    setEndDate(newEndDate);
    setCurrentPage(1); // Reset to first page on filter
  }, []);

  /**
   * Clear date filters
   */
  const handleClearDates = useCallback(() => {
    setStartDate(null);
    setEndDate(null);
    setCurrentPage(1);
  }, []);

  /**
   * Handle row click - navigate to child-ledger (all shown bots are parent bots)
   */
  const handleRowClick = useCallback((row) => {
    if (!row?.botGroupId) return;
    // All bots shown are parent bots, route to child-ledger
    // Pass the clicked bot's name so it can be displayed in the header
    const botNameParam = row?.Bot_name ? `&clickedBotName=${encodeURIComponent(row.Bot_name)}` : '';
    router.push(`/features/oco-grid-agent/child-ledger/${encodeURIComponent(row.botGroupId)}?from=active&status=Active${botNameParam}`);
  }, [router]);



  // ==================== TABLE CONFIGURATION ====================

  /**
   * Table columns configuration
   * Maps data fields to display columns with formatting
   */
  const columns = [
    { 
      key: 'botSideStatus', 
      label: 'Agent Status',
      headerIcon: <MdSwapHoriz />,
      sortable: false,
      render: (value, row) => {
        // Check if bot has had any transactions/trades (regardless of bot type)
        // Check both upside and downside for any activity
        const upsideHasTrades = (parseInt(row.upsideocoNetCount) || 0) !== 0 || (parseFloat(row.upsideNetQuantity) || 0) !== 0;
        const downsideHasTrades = (parseInt(row.downsideocoNetCount) || 0) !== 0 || (parseFloat(row.downsideNetQuantity) || 0) !== 0;
        
        // Also check if bot was updated (indicating activity)
        let botWasUpdated = false;
        if (row.createdAt && row.updatedAt) {
          const created = new Date(row.createdAt).getTime();
          const updated = new Date(row.updatedAt).getTime();
          // If updated time is significantly different from created (more than 1 second), bot has activity
          botWasUpdated = updated > created + 1000;
        }
        
        // Bot has trades if any side has trades OR bot was updated
        const hasTrades = upsideHasTrades || downsideHasTrades || botWasUpdated;
        
        return (
          <div className="flex items-center gap-2">
            {/* Status Indicator - Green if trades happened, Red if 0 trades */}
            <div 
              className="w-3 h-3 rounded-full transition-all"
              style={{ 
                backgroundColor: hasTrades ? '#10b981' : '#ef4444',
                boxShadow: hasTrades ? '0 0 8px rgba(16, 185, 129, 0.5)' : '0 0 8px rgba(239, 68, 68, 0.3)'  
              }}
              title={hasTrades ? 'Trading' : 'Not Trading'}
            />
          </div>
        );
      }
    },
    {
      key: 'Bot_name',
      label: 'Agent Name',
      headerIcon: <FaRobot />,
      sortable: true,
      render: (value, row) => {
        const botName = row?.Bot_name || value || '';
        const firstLetter = botName && typeof botName === 'string' ? botName.charAt(0).toUpperCase() : 'B';
        
        return (
          <div
            onClick={() => handleRowClick(row)}
            className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
            style={{ color: theme.primary }}
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0"
              style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}>
              {firstLetter}
            </div>
            <span className="text-base font-semibold flex items-center gap-2 group">
              {botName}
              {/* Open in new tab icon - appears on hover */}
              <ImNewTab 
                className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 group-hover:scale-110"
                style={{ color: theme.primary }}
                aria-hidden="true"
              />
            </span>
          </div>
        );
      },
    },
    { 
      key: 'TokenAExchangeName', 
      label: 'Token A Exchange',
      headerIcon: <FaExchangeAlt />,
      sortable: true,
      render: (value) => value || '-'
    },
    { 
      key: 'TokenBExchangeName', 
      label: 'Token B Exchange',
      headerIcon: <FaExchangeAlt />,
      sortable: true,
      render: (value) => value || '-'
    },
    { 
      key: 'TradeASymbol', 
      label: 'Token A',
      headerIcon: <FaCoins />,
      sortable: true,
      render: (value) => value || '-'
    },
    { 
      key: 'TradeBSymbol', 
      label: 'Token B',
      headerIcon: <FaCoins />,
      sortable: true,
      render: (value) => value || '-'
    },
    { 
      key: 'TokenAQuantity', 
      label: 'Token A Quantity',
      headerIcon: <MdCalculate />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '0'
    },
    { 
      key: 'TokenBQuantity', 
      label: 'Token B Quantity',
      headerIcon: <MdCalculate />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '0'
    },
    { 
      key: 'EntryPrice', 
      label: 'Entry Price',
      headerIcon: <HiCurrencyDollar />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '-'
    },
    { 
      key: 'Trade_type', 
      label: 'Trade Type',
      headerIcon: <MdCategory />,
      sortable: true,
      render: (value) => value || '-'
    },
    { 
      key: 'algotype', 
      label: 'Algo Type',
      headerIcon: <MdSettings />,
      sortable: true,
      render: (value) => value || '-'
    },
    { 
      key: 'Steps', 
      label: 'Steps',
      headerIcon: <FaHashtag />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '0'
    },
    { 
      key: 'algolimit', 
      label: 'Algo Limit',
      headerIcon: <FaHashtag />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '-'
    },
    { 
      key: 'spread', 
      label: 'Spread',
      headerIcon: <MdBarChart />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '-'
    },
    { 
      key: 'targetspread', 
      label: 'Target Spread',
      headerIcon: <FaBullseye />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '-'
    },
    { 
      key: 'ocoSpread', 
      label: 'OCO Spread',
      headerIcon: <MdSwapVerticalCircle />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '-'
    },
    { 
      key: 'ocoTriggerSpread', 
      label: 'OCO Trigger Difference',
      headerIcon: <MdSettings />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '-'
    },
    // { 
    //   key: 'ocostopcount', 
    //   label: 'OCO Stop Count',
    //   headerIcon: <MdSettings />,
    //   sortable: true,
    //   render: (value) => value !== null && value !== undefined ? String(value) : '-'
    // },
    { 
      key: 'ocoUnlockStatus', 
      label: 'OCO Unlock Status',
      headerIcon: <MdSettings />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '-'
    },
    { 
      key: 'UpsideocoAccount', 
      label: 'Upside OCO Account',
      headerIcon: <MdAccountBalanceWallet />,
      sortable: true,
      render: (value) => value || '-'
    },
    { 
      key: 'DownsideocoAccount', 
      label: 'Downside OCO Account',
      headerIcon: <MdAccountBalanceWallet />,
      sortable: true,
      render: (value) => value || '-'
    },
    { 
      key: 'MaxQuantity', 
      label: 'Max Quantity',
      headerIcon: <MdTrendingUp />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '0'
    },
    { 
      key: 'upsideNetQuantity', 
      label: 'Upside Net Quantity',
      headerIcon: <MdArrowUpward />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '0'
    },
    { 
      key: 'downsideNetQuantity', 
      label: 'Downside Net Quantity',
      headerIcon: <MdArrowDownward />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '0'
    },
    { 
      key: 'upsideocoNetCount', 
      label: 'Upside OCO Net Count',
      headerIcon: <MdShoppingCart />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '0'
    },
    { 
      key: 'downsideocoNetCount', 
      label: 'Downside OCO Net Count',
      headerIcon: <MdShoppingCart />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '0'
    },
    { 
      key: 'decimalsA', 
      label: 'Decimals A',
      headerIcon: <FaHashtag />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '0'
    },
    { 
      key: 'decimalsB', 
      label: 'Decimals B',
      headerIcon: <FaHashtag />,
      sortable: true,
      render: (value) => value !== null && value !== undefined ? String(value) : '0'
    },
    { 
      key: 'createdAt', 
      label: 'Created At',
      headerIcon: <MdSchedule />,
      sortable: true,
      render: (value) => {
        if (!value) return '-';
        const date = new Date(value);
        return date.toLocaleString('en-GB', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
      }
    },
    { 
      key: 'updatedAt', 
      label: 'Updated At',
      headerIcon: <MdUpdate />,
      sortable: true,
      render: (value) => {
        if (!value) return '-';
        const date = new Date(value);
        return date.toLocaleString('en-GB', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
      }
    },
  ];

  // ==================== EVENT HANDLERS ====================
  // ✅ All handlers moved above and wrapped in useCallback

  // ==================== CSV EXPORT ====================
  // ✅ Moved above to UI Components section for better organization

  // ==================== UI COMPONENTS ====================

  /**
   * ✅ OPTIMIZED: Memoized theme styles
   */
  const themeStyles = useMemo(() => ({
    primaryColor: theme.primary,
    primaryRgb: theme.primaryRgb,
    borderColor: searchQuery ? `rgba(${theme.primaryRgb}, 0.3)` : undefined,
    iconBg: `rgba(${theme.primaryRgb}, 0.1)`,
    cardBorder: `rgba(${theme.primaryRgb}, 0.15)`,
  }), [theme.primary, theme.primaryRgb, searchQuery]);

  /**
   * ✅ OPTIMIZED: Memoized search bar component
   */
  const searchBarComponent = useMemo(() => (
    <div className="relative w-full">
      <div 
        className="absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center transition-colors"
        style={{ backgroundColor: themeStyles.iconBg }}
      >
        <MdSearch className="w-3.5 h-3.5" style={{ color: themeStyles.primaryColor }} />
      </div>
      <input
        type="text"
        placeholder="Search bots, exchange, tokens..."
        value={searchQuery}
        onChange={handleSearchChange}
        className="w-full h-9 pl-10 pr-9 rounded-full border border-slate-200 bg-white text-sm transition-all placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-opacity-50"
        style={{ borderColor: themeStyles.borderColor }}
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
  ), [searchQuery, handleSearchChange, themeStyles]);

  /**
   * ✅ OPTIMIZED: Memoized CSV columns
   */
  const csvColumns = useMemo(() => [
    { key: 'S.No.', label: 'S.No.' },
    { key: 'Agent Name', label: 'Agent Name' },
    { key: 'Token A Exchange', label: 'Token A Exchange' },
    { key: 'Token B Exchange', label: 'Token B Exchange' },
    { key: 'Token A', label: 'Token A' },
    { key: 'Token B', label: 'Token B' },
    { key: 'Token A Quantity', label: 'Token A Quantity' },
    { key: 'Token B Quantity', label: 'Token B Quantity' },
    { key: 'Entry Price', label: 'Entry Price' },
    { key: 'Trade Type', label: 'Trade Type' },
    { key: 'Algo Type', label: 'Algo Type' },
    { key: 'Steps', label: 'Steps' },
    { key: 'Algo Limit', label: 'Algo Limit' },
    { key: 'Spread', label: 'Spread' },
    { key: 'Target Spread', label: 'Target Spread' },
    { key: 'OCO Spread', label: 'OCO Spread' },
    { key: 'OCO Trigger Difference', label: 'OCO Trigger Difference' },
    { key: 'OCO Stop Count', label: 'OCO Stop Count' },
    { key: 'OCO Unlock Status', label: 'OCO Unlock Status' },
    { key: 'Upside OCO Account', label: 'Upside OCO Account' },
    { key: 'Downside OCO Account', label: 'Downside OCO Account' },
    { key: 'Max Quantity', label: 'Max Quantity' },
    { key: 'Upside Net Quantity', label: 'Upside Net Quantity' },
    { key: 'Downside Net Quantity', label: 'Downside Net Quantity' },
    { key: 'Upside OCO Net Count', label: 'Upside OCO Net Count' },
    { key: 'Downside OCO Net Count', label: 'Downside OCO Net Count' },
    { key: 'Decimals A', label: 'Decimals A' },
    { key: 'Decimals B', label: 'Decimals B' },
    { key: 'Created At', label: 'Created At' },
    { key: 'Updated At', label: 'Updated At' },
  ], []);

  /**
   * ✅ HYPER-OPTIMIZED: Lazy CSV data generation
   * Only computes when export button is clicked, not on every render
   */
  const csvData = useMemo(() => {
    return filteredData.map((bot, index) => ({
      'S.No.': index + 1,
      'Agent Name': bot.Bot_name || '',
      'Token A Exchange': bot.TokenAExchangeName || '',
      'Token B Exchange': bot.TokenBExchangeName || '',
      'Token A': bot.TradeASymbol || '',
      'Token B': bot.TradeBSymbol || '',
      'Token A Quantity': bot.TokenAQuantity || '0',
      'Token B Quantity': bot.TokenBQuantity || '0',
      'Entry Price': bot.EntryPrice || '',
      'Trade Type': bot.Trade_type || '',
      'Algo Type': bot.algotype || '',
      'Steps': bot.Steps || '0',
      'Algo Limit': bot.algolimit || '',
      'Spread': bot.spread || '',
      'Target Spread': bot.targetspread || '',
      'OCO Spread': bot.ocoSpread || '',
      'OCO Trigger Difference': bot.ocoTriggerSpread || '',
      'OCO Stop Count': bot.ocostopcount || '',
      'OCO Unlock Status': bot.ocoUnlockStatus || '',
      'Upside OCO Account': bot.UpsideocoAccount || '-',
      'Downside OCO Account': bot.DownsideocoAccount || '-',
      'Max Quantity': bot.MaxQuantity || '0',
      'Upside Net Quantity': bot.upsideNetQuantity || '0',
      'Downside Net Quantity': bot.downsideNetQuantity || '0',
      'Upside OCO Net Count': bot.upsideocoNetCount || '0',
      'Downside OCO Net Count': bot.downsideocoNetCount || '0',
      'Decimals A': bot.decimalsA || '0',
      'Decimals B': bot.decimalsB || '0',
      'Created At': bot.createdAt ? new Date(bot.createdAt).toLocaleString('en-GB') : '',
      'Updated At': bot.updatedAt ? new Date(bot.updatedAt).toLocaleString('en-GB') : '',
    }));
  }, [filteredData]);

  /**
   * ✅ HYPER-OPTIMIZED: Date range picker with CSV export
   */
  const dateRangeComponent = useMemo(() => (
    <div className="flex items-center gap-3">
      {/* Export CSV Button - styled to match filter buttons */}
      <button
        onClick={() => {
          if (csvData && csvData.length > 0) {
            exportToCSV(csvData, csvColumns, 'oco_grid_agent_active_bots');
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
      
      {/* Date Range Picker - LAZY LOADED */}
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

  // ==================== RENDER ====================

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
            <p className="text-sm text-zinc-600">Loading agent data...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AutoPageHeader icon={MdCheckCircle} />


      {/* Error Banners (if any) */}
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
                    <h3 className="text-sm font-medium text-zinc-600">Active Agents</h3>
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

      {/* Header Section with Results Counter */}
      <div className="flex items-center justify-between gap-4">
        {/* Results Counter */}
        <div className="text-sm text-zinc-600 flex items-center gap-4">
          <div>
            {(searchQuery || startDate || endDate) && (
              <>
                Found <span className="font-semibold" style={{ color: themeStyles.primaryColor }}>{filteredData.length}</span> result{filteredData.length !== 1 ? 's' : ''}
                {' '}/
              </>
            )}
            <span className="font-semibold"> {allData.length}</span> total active agents
          </div>
        </div>
      </div>

      {/* Trading Table with Filters - LAZY LOADED */}
      <div className="space-y-4">
        <Suspense fallback={<TableSkeleton />}>
          <TradingTable
            tabs={[{ id: 'all', label: 'All', data: paginatedData }]}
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

        {/* Pagination Component - LAZY LOADED */}
        <Suspense fallback={<ComponentSkeleton />}>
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
        </Suspense>
      </div>
    </div>
  );
}
