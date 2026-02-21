'use client';

/**
 * Active Agents Ledger Page (Other Ledger)
 * 
 * Displays all active bot agents in a comprehensive ledger view:
 * - View all active bots with detailed information
 * - Search across multiple fields
 * - Filter by date range
 * - Pagination controls
 * - CSV export functionality
 * - Dynamic theme switching
 * 
 * This component is part of the "Other Ledger" section and focuses on
 * displaying active agents (Bot_status === 'Active').
 * 
 * API Endpoints:
 * - GET /getbots - Fetch all bots (filtered for active status on frontend)
 * 
 * Data Fields (from old project mapping):
 * All 14 fields preserved: sno, bot_name, Bot_status, TokenA, TokenAExchangeName,
 * TokenAQuantity, TokenB, TokenBExchangeName, TokenBQuantity, upperLimitRatio,
 * lowerLimitRatio, changeRatioThreshold, orderType, createdAt
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { AutoPageHeader } from '../../../components/ui';
import TradingTable from '../../../components/ui/DataTable/TradingTable';
import Pagination from '../../../components/Pagination';
import DateRangePicker from '../../../components/DateRangePicker';
import { 
  MdDescription, 
  MdSearch, 
  MdFileDownload,
  MdCheckCircle,
  MdSchedule
} from 'react-icons/md';
import { 
  FaRobot
} from 'react-icons/fa';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import { api } from '@/app/api';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';

export default function ActiveAgentLedgerPage() {
  const { theme } = useTheme();
  const { showApiError } = useAlert();

  // ==================== STATE MANAGEMENT ====================
  const [allData, setAllData] = useState([]);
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

  // ==================== DATA FETCHING ====================

  /**
   * Fetch all bots and filter for active status
   * 
   * Based on old project logic:
   * - Calls getBotLedger() which uses GET /getbots
   * - Filters for bots where Bot_status === 'Active' (this is the active ledger)
   */
  const fetchBots = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🔍 Fetching Active Agents Ledger...');
      const response = await api.getBots();
      console.log('✅ Bots response:', response);
      
      if (response) {
        // Handle different response formats
        const bots = response.bots || response.data?.bots || response.data || response || [];
        // ✅ Display ALL bots (both Active and Inactive) - filter can be done via UI later if needed
        const allBots = Array.isArray(bots) ? bots : [];
        setAllData(allBots);
        console.log('✅ Total bots loaded:', allBots.length);
      }
    } catch (error) {
      console.error('❌ Error fetching bots:', error);
      const errorMessage = error?.apiError?.message || error?.message || 'Failed to load active agents';
      setError(`Unable to fetch agents: ${errorMessage}`);
      showApiError(error);
      setAllData([]);
    } finally {
      setLoading(false);
    }
  }, [showApiError]);

  useEffect(() => {
    fetchBots();
  }, [fetchBots]);

  /**
   * Retry fetching data
   */
  const retryFetch = () => {
    fetchBots();
  };

  // ==================== FILTERING LOGIC ====================

  /**
   * Filter data based on search query and date range
   * 
   * Search covers all 14 fields from old project mapping:
   * bot_name, Bot_status, TokenA, TokenAExchangeName, TokenAQuantity,
   * TokenB, TokenBExchangeName, TokenBQuantity, upperLimitRatio,
   * lowerLimitRatio, changeRatioThreshold, orderType, createdAt
   */
  const filteredData = useMemo(() => {
    let filtered = allData;

    // Search filter - searches across ALL 14 fields from old project mapping
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item) => {
        return (
          item.Bot_name?.toLowerCase().includes(query) ||
          item.Bot_status?.toLowerCase().includes(query) ||
          item.Bot_type?.toLowerCase().includes(query) ||
          item.Email?.toLowerCase().includes(query) ||
          item.TokenA?.toLowerCase().includes(query) ||
          item.TokenB?.toLowerCase().includes(query) ||
          item.TokenAExchangeName?.toLowerCase().includes(query) ||
          item.TokenBExchangeName?.toLowerCase().includes(query) ||
          item.priceSource?.toLowerCase().includes(query) ||
          item.secondPriceSource?.toLowerCase().includes(query) ||
          item.TokenATradeAccount?.toLowerCase().includes(query) ||
          item.TokenBTradeAccount?.toLowerCase().includes(query) ||
          item.Bot_Ran_Once?.toLowerCase().includes(query) ||
          item.orderType?.toLowerCase().includes(query) ||
          item.secondOrderType?.toLowerCase().includes(query) ||
          item.TokenAQuantity?.toString().includes(query) ||
          item.TokenBQuantity?.toString().includes(query) ||
          item.NetTokenAQuantity?.toString().includes(query) ||
          item.NetTokenBQuantity?.toString().includes(query) ||
          item.TokenAMaxQuantity?.toString().includes(query) ||
          item.TokenBMaxQuantity?.toString().includes(query) ||
          item.upperLimitRatio?.toString().includes(query) ||
          item.lowerLimitRatio?.toString().includes(query) ||
          item.changeRatioThreshold?.toString().includes(query) ||
          item.StartedInitialRatio?.toString().includes(query) ||
          item.StoredInitialRatio?.toString().includes(query)
        );
      });
    }

    // Date filter (filters by createdAt field as per old project)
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
   * Format date for display (DD-MM-YYYY HH:mm:ss)
   * Matches old project format using moment
   */
  const formatDate = (dateString) => {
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
  };

  // ==================== TABLE COLUMNS ====================

  /**
   * Define table columns
   * 
   * Based on old project visible columns:
   * - S.No. (auto-generated)
   * - Agent name (bot_name)
   * - Agent status (Bot_status)
   * - createdAt (formatted as DD-MM-YYYY HH:mm:ss)
   * 
   * All other fields are preserved in the data mapping for CSV export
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
            {row?.Bot_name?.substring(0, 2).toUpperCase() || 'AG'}
          </div>
          <span className="text-sm font-medium text-zinc-900">{row?.Bot_name || '--'}</span>
        </div>
      ),
    },
    {
      key: 'Bot_status',
      label: 'Agent Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[140px]',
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
      headerIcon: <MdSchedule />,
      width: 'min-w-[200px]',
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-700">
          {formatDate(row?.createdAt)}
        </span>
      ),
    },
  ];

  // ==================== CSV EXPORT DATA ====================

  /**
   * Prepare data for CSV export - includes ALL fields from API response
   */
  const csvData = filteredData.map((bot, index) => ({
    'S.No': index + 1,
    'Agent Name': bot.Bot_name || '',
    'Bot Status': bot.Bot_status || '',
    'Bot Type': bot.Bot_type || '',
    'Email': bot.Email || '',
    'Bot Ran Once': bot.Bot_Ran_Once || 'No',
    'Token A': bot.TokenA || '',
    'Token B': bot.TokenB || '',
    'Token A Exchange': bot.TokenAExchangeName || '',
    'Token B Exchange': bot.TokenBExchangeName || '',
    'Price Source': bot.priceSource || '',
    'Second Price Source': bot.secondPriceSource || '',
    'Token A Trade Account': bot.TokenATradeAccount || '',
    'Token B Trade Account': bot.TokenBTradeAccount || '',
    'Token A Quantity': bot.TokenAQuantity || '0',
    'Token B Quantity': bot.TokenBQuantity || '0',
    'Net Token A Quantity': bot.NetTokenAQuantity || '0',
    'Net Token B Quantity': bot.NetTokenBQuantity || '0',
    'Token A Max Quantity': bot.TokenAMaxQuantity || '0',
    'Token B Max Quantity': bot.TokenBMaxQuantity || '0',
    'Token A Buy Quantity': bot.TokenABuyQuantity || '0',
    'Token A Sell Quantity': bot.TokenASellQuantity || '0',
    'Token B Buy Quantity': bot.TokenBBuyQuantity || '0',
    'Token B Sell Quantity': bot.TokenBSellQuantity || '0',
    'Change Ratio Threshold': bot.changeRatioThreshold || '',
    'Lower Limit Ratio': bot.lowerLimitRatio || '',
    'Upper Limit Ratio': bot.upperLimitRatio || '',
    'Started Initial Ratio': bot.StartedInitialRatio || '',
    'Stored Initial Ratio': bot.StoredInitialRatio || '',
    'Order Type': bot.orderType || '',
    'Second Order Type': bot.secondOrderType || '',
    'Token A Maker': bot.TokenAMaker || '',
    'Created At': formatDate(bot.createdAt),
    'Updated At': formatDate(bot.updatedAt),
  }));

  const csvColumns = [
    'S.No', 'Agent Name', 'Bot Status', 'Bot Type', 'Email', 'Bot Ran Once',
    'Token A', 'Token B', 'Token A Exchange', 'Token B Exchange',
    'Price Source', 'Second Price Source',
    'Token A Trade Account', 'Token B Trade Account',
    'Token A Quantity', 'Token B Quantity',
    'Net Token A Quantity', 'Net Token B Quantity',
    'Token A Max Quantity', 'Token B Max Quantity',
    'Token A Buy Quantity', 'Token A Sell Quantity',
    'Token B Buy Quantity', 'Token B Sell Quantity',
    'Change Ratio Threshold', 'Lower Limit Ratio', 'Upper Limit Ratio',
    'Started Initial Ratio', 'Stored Initial Ratio',
    'Order Type', 'Second Order Type', 'Token A Maker',
    'Created At', 'Updated At'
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
        placeholder="Search agents by name, status, tokens, exchanges, ratios..."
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
          if (csvData && csvData.length > 0) {
            exportToCSV(csvData, csvColumns, 'active_agents_ledger');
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
        <AutoPageHeader icon={MdDescription} customTitle="Active Agents Ledger" />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div 
              className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 mb-4" 
              style={{ borderTopColor: theme.primary }}
            />
            <p className="text-sm text-zinc-600">Loading active agents ledger...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AutoPageHeader 
        icon={MdDescription}
        customTitle="All Agents Ledger"
        customSubtitle="View all bot agents (Active and Inactive) with detailed information"
      />

      {/* Error Banner (if any) */}
      {error && (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 mb-1">Error Loading Active Agents</p>
            <p className="text-sm text-red-700">{error}</p>
          </div>
          <button
            onClick={retryFetch}
            className="px-4 py-2 text-sm font-medium text-red-700 hover:text-red-900 border border-red-300 rounded-lg hover:bg-red-100 transition-colors"
          >
            Retry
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
            <MdDescription className="w-6 h-6" style={{ color: theme.primary }} />
          </div>
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Agents Found</h3>
          <p className="text-sm text-zinc-600">
            There are currently no bot agents in the ledger.
          </p>
        </div>
      )}

      {/* Data Table with Filters */}
      {!loading && allData.length > 0 && (
        <div className="space-y-4">
          <TradingTable
            tabs={[{ id: 'all', label: 'All Agents', data: tableRows }]}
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

    </div>
  );
}

