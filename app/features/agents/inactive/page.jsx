'use client';

/**
 * Inactive Agents Page
 * 
 * Displays all inactive bot agents with comprehensive management features:
 * - View all inactive bots in a table
 * - Activate/reactivate bots with confirmation
 * - Search and filter by date
 * - Pagination
 * - CSV export
 * 
 * Features:
 * - Dynamic theme switching
 * - Global alert system integration
 * - Loading and error states
 * - Responsive design
 * - Accessibility compliant
 * 
 * API Endpoints:
 * - GET /getbots - Fetch all bots
 * - POST /editbot - Activate a bot (updates Bot_status to "Active")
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
  MdPlayArrow,
  MdClose,
  MdWarning,
  MdCheckCircle,
  MdAccountBalanceWallet,
  MdSettings,
  MdSchedule
} from 'react-icons/md';
import { 
  FaRobot
} from 'react-icons/fa';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import { api } from '@/app/api';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';

export default function InactiveAgentsPage() {
  const { theme } = useTheme();
  const { showSuccess, showApiError } = useAlert();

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

  // Modal states
  const [activateModal, setActivateModal] = useState(false);
  const [selectedBot, setSelectedBot] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // ==================== DATA FETCHING ====================

  /**
   * Fetch all bots and filter for inactive status
   */
  const fetchBots = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🔍 Fetching Bots...');
      const response = await api.getBots();
      console.log('✅ Bots response in inactive agents page:', response);
      
      if (response) {
        // Handle different response formats
        const bots = response.bots || response.data?.bots || response.data || response || [];
        const inactiveBots = Array.isArray(bots) ? bots.filter(bot => bot.Bot_status === 'Inactive') : [];
        setAllData(inactiveBots);
      }
    } catch (error) {
      console.error('❌ Error fetching bots:', error);
      const errorMessage = error?.apiError?.message || error?.message || 'Failed to load inactive bots';
      setError(`Unable to fetch bots: ${errorMessage}`);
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
          item.orderType?.toLowerCase().includes(query) ||
          item.secondOrderType?.toLowerCase().includes(query) ||
          item.Bot_status?.toLowerCase().includes(query) ||
          item.Bot_type?.toLowerCase().includes(query) ||
          item.Quantity_type?.toLowerCase().includes(query) ||
          item.TokenAQuantity?.toString().includes(query) ||
          item.TokenBQuantity?.toString().includes(query) ||
          item.changeRatioThreshold?.toString().includes(query) ||
          item.upperLimitRatio?.toString().includes(query) ||
          item.lowerLimitRatio?.toString().includes(query) ||
          item.Minimum_range?.toString().includes(query) ||
          item.Maximum_range?.toString().includes(query)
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
   * Handle activate button click
   */
  const handleActivateClick = (bot) => {
    setSelectedBot(bot);
    setActivateModal(true);
  };

  /**
   * Handle activate confirm
   */
  const handleActivateConfirm = async () => {
    if (!selectedBot) return;

    setModalLoading(true);
    
    try {
      // Prepare activate data as per old project API
      const activateData = {
        Bot_name: selectedBot.Bot_name,
        Bot_status: "Active"
      };

      await api.activateBot(activateData);
      
      showSuccess('Success!', `Agent "${selectedBot.Bot_name}" activated successfully`);
      setActivateModal(false);
      setSelectedBot(null);
      // Refresh the list after a short delay for backend processing
      setTimeout(() => {
        fetchBots();
      }, 500);
    } catch (error) {
      console.error('❌ Error activating bot:', error);
      showApiError(error);
    } finally {
      setModalLoading(false);
    }
  };

  /**
   * Format date for display (DD-MM-YYYY HH:mm:ss)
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
   * Define table columns - ALL fields from old project mapping
   * 
   * Fields in rows mapping from old project:
   * Bot_name, priceSource, secondPriceSource, TokenAExchangeName, TokenBExchangeName,
   * TokenA, Email, TokenB, TokenAQuantity, TokenBQuantity, changeRatioThreshold,
   * orderType, secondOrderType, upperLimitRatio, lowerLimitRatio, Bot_status,
   * TokenATradeAccount, TokenBTradeAccount, Quantity_type, Minimum_range, Maximum_range,
   * createdAt
   * 
   * Visible columns in old project (based on columns array):
   * S.No, Agent name, Token A TradeAccount, Token B TradeAccount, Agent status, Date/Time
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
            {row.Bot_name?.substring(0, 2).toUpperCase() || 'AG'}
          </div>
          <span className="text-base font-semibold text-zinc-900">{row.Bot_name}</span>
        </div>
      ),
    },
    { 
      key: 'TokenATradeAccount', 
      label: 'Token A Trade Account',
      headerIcon: <MdAccountBalanceWallet />,
      width: 'min-w-[180px]',
      render: (value, row) => (
        <span className="text-base font-semibold text-zinc-700">{row.TokenATradeAccount || '-'}</span>
      )
    },
    { 
      key: 'TokenBTradeAccount', 
      label: 'Token B Trade Account',
      headerIcon: <MdAccountBalanceWallet />,
      width: 'min-w-[180px]',
      render: (value, row) => (
        <span className="text-base font-semibold text-zinc-700">{row.TokenBTradeAccount || '-'}</span>
      )
    },
    {
      key: 'Bot_status',
      label: 'Agent Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[120px]',
      render: (value, row) => {
        /**
         * Conditional Status Badge Styling
         * 
         * Dynamically applies color based on agent status for visual clarity:
         * - Active agents: Green color scheme (success state)
         * - Inactive agents: Red color scheme (warning/stopped state)
         * 
         * Color choices ensure WCAG AA accessibility compliance with sufficient
         * contrast ratios for both light and dark modes.
         */
        const isActive = row.Bot_status?.toLowerCase() === 'active';
        
        // Define status-specific colors
        const statusColors = {
          active: {
            background: 'rgba(34, 197, 94, 0.1)',  // Light green background
            text: '#16a34a',                        // Green-600 text
            dot: '#16a34a'                          // Green-600 dot
          },
          inactive: {
            background: 'rgba(239, 68, 68, 0.1)',  // Light red background
            text: '#dc2626',                        // Red-600 text  
            dot: '#dc2626'                          // Red-600 dot
          }
        };
        
        const colors = isActive ? statusColors.active : statusColors.inactive;
        
        return (
          <span 
            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium"
            style={{
              backgroundColor: colors.background,
              color: colors.text
            }}
            role="status"
            aria-label={`Agent status: ${row.Bot_status}`}
          >
            {/* Status indicator dot - provides additional visual cue */}
            <span 
              className="w-1.5 h-1.5 rounded-full mr-1.5"
              style={{ backgroundColor: colors.dot }}
              aria-hidden="true"
            ></span>
            {row.Bot_status}
          </span>
        );
      },
    },
    {
      key: 'createdAt',
      label: 'Date/Time',
      headerIcon: <MdSchedule />,
      width: 'min-w-[180px]',
      render: (value, row) => (
        <span className="text-sm font-mono text-zinc-700">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      headerIcon: <MdSettings />,
      width: 'min-w-[120px]',
      render: (value, row) => (
        row.Bot_status === 'Inactive' ? (
          <button
            onClick={() => handleActivateClick(row)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white transition-colors"
            style={{ backgroundColor: theme.primary }}
            aria-label={`Activate ${row.Bot_name}`}
          >
            <MdPlayArrow className="w-3.5 h-3.5" />
            <span>Activate</span>
          </button>
        ) : (
          <span className="text-xs text-zinc-500">Active</span>
        )
      ),
    },
  ];

  // ==================== CSV EXPORT DATA ====================

  /**
   * Prepare data for CSV export - includes ALL fields from old project
   */
  const csvData = filteredData.map((bot, index) => ({
    'S.No': index + 1,
    'Agent Name': bot.Bot_name,
    'Price Source': bot.priceSource,
    'Second Price Source': bot.secondPriceSource,
    'Token A Exchange Name': bot.TokenAExchangeName,
    'Token B Exchange Name': bot.TokenBExchangeName,
    'Token A': bot.TokenA,
    'Email': bot.Email,
    'Token B': bot.TokenB,
    'Token A Quantity': bot.TokenAQuantity,
    'Token B Quantity': bot.TokenBQuantity,
    'Change Ratio Threshold': bot.changeRatioThreshold,
    'Order Type': bot.orderType,
    'Second Order Type': bot.secondOrderType,
    'Upper Limit Ratio': bot.upperLimitRatio,
    'Lower Limit Ratio': bot.lowerLimitRatio,
    'Agent Status': bot.Bot_status,
    'Token A Trade Account': bot.TokenATradeAccount,
    'Token B Trade Account': bot.TokenBTradeAccount,
    'Quantity Type': bot.Quantity_type,
    'Minimum Range': bot.Minimum_range,
    'Maximum Range': bot.Maximum_range,
    'Date/Time': formatDate(bot.createdAt),
  }));

  const csvColumns = [
    'S.No', 'Agent Name', 'Price Source', 'Second Price Source', 
    'Token A Exchange Name', 'Token B Exchange Name', 'Token A', 'Email', 'Token B',
    'Token A Quantity', 'Token B Quantity', 'Change Ratio Threshold', 
    'Order Type', 'Second Order Type', 'Upper Limit Ratio', 'Lower Limit Ratio',
    'Agent Status', 'Token A Trade Account', 'Token B Trade Account', 
    'Quantity Type', 'Minimum Range', 'Maximum Range', 'Date/Time'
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
        placeholder="Search inactive agents by name, accounts, tokens, status..."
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
            exportToCSV(csvData, csvColumns, 'inactive_agents');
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
            <p className="text-sm text-zinc-600">Loading inactive agents...</p>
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
        customTitle="Inactive Agents"
        customSubtitle="View and manage all inactive bot agents"
      />

      {/* Error Banner (if any) */}
      {error && (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 mb-1">Error Loading Inactive Agents</p>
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
            <MdPeople className="w-6 h-6" style={{ color: theme.primary }} />
          </div>
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Inactive Agents Found</h3>
          <p className="text-sm text-zinc-600">
            There are currently no inactive bot agents.
        </p>
      </div>
      )}

      {/* Data Table with Filters */}
      {!loading && allData.length > 0 && (
        <div className="space-y-4">
          <TradingTable
            tabs={[{ id: 'all', label: 'All Inactive Agents', data: tableRows }]}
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
            itemsPerPageOptions={[10, 20, 50, 100]}
          />
        </div>
      )}

      {/* ==================== ACTIVATE CONFIRMATION MODAL ==================== */}
      {activateModal && selectedBot && (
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
              <h3 className="text-lg font-semibold text-zinc-900">Confirm Agent Activation</h3>
              <button
                onClick={() => {
                  setActivateModal(false);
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
                Are you sure you want to activate this agent? This will resume all trading activities for this bot.
              </p>
              
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 mb-4">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase mb-2">Agent Details</h4>
                <ul className="space-y-1.5 text-sm text-zinc-700">
                  <li><span className="font-medium">Name:</span> {selectedBot.Bot_name}</li>
                  <li><span className="font-medium">Token A:</span> {selectedBot.TokenA || 'N/A'}</li>
                  <li><span className="font-medium">Token B:</span> {selectedBot.TokenB || 'N/A'}</li>
                  <li><span className="font-medium">Bot Type:</span> {selectedBot.Bot_type || 'N/A'}</li>
                  <li><span className="font-medium">Status:</span> <span className="text-gray-600 font-medium">{selectedBot.Bot_status}</span></li>
                </ul>
              </div>

              <div className="flex items-start gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <MdWarning className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-blue-800">Information</p>
                  <p className="text-xs text-blue-700 mt-1">This agent will start trading immediately after activation.</p>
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
                  setActivateModal(false);
                  setSelectedBot(null);
                }}
                disabled={modalLoading}
                className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleActivateConfirm}
                disabled={modalLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: theme.primary }}
              >
                {modalLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Activating...</span>
                  </>
                ) : (
                  <>
                    <MdCheckCircle className="w-4 h-4" />
                    <span>Yes, Activate Agent</span>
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
