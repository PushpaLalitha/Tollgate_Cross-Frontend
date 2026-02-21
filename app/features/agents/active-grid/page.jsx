'use client';

/**
 * Active Grid Agents Page
 * 
 * Displays all active OCO Grid bot agents with comprehensive management features:
 * - View all active grid bots in a table
 * - Cancel/stop grid bots with confirmation (using bot ID)
 * - Search and filter by date
 * - Pagination
 * - CSV export
 * 
 * Features:
 * - Dynamic theme switching
 * - Global alert system integration
 * - Loading and error states with exponential backoff retry
 * - Responsive design
 * - Accessibility compliant
 * 
 * API Endpoints:
 * - GET /getbot - Fetch all OCO Grid bots (with optional Trade_type and Bot_status params)
 * - DELETE /cancelbot/:id - Cancel/stop a grid bot by ID
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { AutoPageHeader } from '../../../components/ui';
import TradingTable from '../../../components/ui/DataTable/TradingTable';
import Pagination from '../../../components/Pagination';
import DateRangePicker from '../../../components/DateRangePicker';
import { 
  MdGridOn, 
  MdSearch, 
  MdFileDownload,
  MdStop,
  MdClose,
  MdWarning,
  MdCheckCircle,
  MdRefresh,
  MdCategory,
  MdSettings,
  MdSchedule,
  MdLocalOffer
} from 'react-icons/md';
import { 
  FaRobot,
  FaExchangeAlt
} from 'react-icons/fa';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import { api } from '@/app/api';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';

export default function ActiveGridAgentsPage() {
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
   * Fetch all OCO Grid bots with exponential backoff retry logic
   */
  const fetchGridBots = useCallback(async (currentRetry = 0, maxRetries = 5) => {
    setLoading(true);
    setError(null);
    
    const baseDelay = 1000; // 1 second base delay
    const maxDelay = 30000; // 30 seconds max delay
    
    try {
      console.log(`🔍 Fetching OCO Grid Bots (Attempt ${currentRetry + 1}/${maxRetries + 1})...`);
      const tradeTypes = ['gridocots', 'buyocots', 'sellocots'];
      const botStatus = 'Active';
      const response = await api.getOCOGridBots(tradeTypes, botStatus);
      
      if (response) {
        // The service already returns response.bots || response, so we can use it directly
        const bots = Array.isArray(response) ? response : [];
        // ✅ Filter to display only Active bots
        const activeBots = bots.filter(bot => bot?.Bot_status === 'Active' || bot?.Bot_status === 'active');
        setAllData(activeBots);
        console.log('✅ Total grid bots loaded:', bots.length);
        console.log('✅ Active grid bots filtered:', activeBots.length);
        setRetryCount(0); // Reset retry count on success
      }
    } catch (error) {
      console.error(`❌ Error fetching grid bots (Attempt ${currentRetry + 1}):`, error);
      
      if (currentRetry < maxRetries) {
        // Exponential backoff with jitter
        const delay = Math.min(baseDelay * Math.pow(2, currentRetry) + Math.random() * 1000, maxDelay);
        
        showInfo(
          'Connection Slow',
          `Retrying in ${Math.round(delay / 1000)} seconds... (${currentRetry + 1}/${maxRetries})`
        );
        
        setTimeout(() => {
          setRetryCount(currentRetry + 1);
          fetchGridBots(currentRetry + 1, maxRetries);
        }, delay);
      } else {
        const errorMessage = error?.apiError?.message || error?.message || 'Failed to load active grid agents after multiple attempts';
        setError(`Unable to fetch grid bots: ${errorMessage}`);
        showApiError(error);
        setAllData([]);
      }
    } finally {
      setLoading(false);
    }
  }, [showApiError, showInfo]);

  useEffect(() => {
    fetchGridBots();
  }, [fetchGridBots]);

  /**
   * Retry fetching data
   */
  const retryFetch = () => {
    setRetryCount(0);
    fetchGridBots();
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
          item.Trade_type?.toLowerCase().includes(query) ||
          item.TokenAExchangeName?.toLowerCase().includes(query) ||
          item.TokenBExchangeName?.toLowerCase().includes(query) ||
          item.Bot_status?.toLowerCase().includes(query) ||
          item.Botid?.toString().includes(query)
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
    if (!selectedBot || !selectedBot.Botid) return;

    setModalLoading(true);
    
    try {
      // Cancel grid bot using bot ID (DELETE method)
      await api.cancelBot(selectedBot.Botid);
      
      showSuccess('Success!', `Grid Agent "${selectedBot.Bot_name}" cancelled successfully`);
      setCancelModal(false);
      setSelectedBot(null);
      // Refresh the list after a short delay for backend processing
      setTimeout(() => {
        fetchGridBots();
      }, 500);
    } catch (error) {
      console.error('❌ Error canceling grid bot:', error);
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
   * Bot_name, Trade_type, TokenAExchangeName, TokenBExchangeName, Bot_status, createdAt, action
   * 
   * Visible columns in old project (based on columns array):
   * S.No, Agent name, Token A ExchangeName, Token B ExchangeName, Trade Type, Agent status, Action, Date/Time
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
            {row.Bot_name?.substring(0, 2).toUpperCase() || 'GR'}
          </div>
          <span className="text-base font-semibold text-zinc-900">{row.Bot_name}</span>
        </div>
      ),
    },
    { 
      key: 'TokenAExchangeName', 
      label: 'Token A Exchange',
      headerIcon: <FaExchangeAlt />,
      width: 'min-w-[160px]',
      render: (value, row) => (
        <span className="text-base font-semibold text-zinc-700">{row.TokenAExchangeName || '-'}</span>
      )
    },
    { 
      key: 'TokenBExchangeName', 
      label: 'Token B Exchange',
      headerIcon: <FaExchangeAlt />,
      width: 'min-w-[160px]',
      render: (value, row) => (
        <span className="text-base font-semibold text-zinc-700">{row.TokenBExchangeName || '-'}</span>
      )
    },
    {
      key: 'Trade_type',
      label: 'Trade Type',
      headerIcon: <MdLocalOffer />,
      width: 'min-w-[120px]',
      render: (value, row) => (
        <span 
          className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium"
          style={{ 
            backgroundColor: `rgba(${theme.primaryRgb}, 0.1)`,
            color: theme.primary
          }}
        >
          {row.Trade_type || '-'}
        </span>
      ),
    },
    {
      key: 'Bot_status',
      label: 'Agent Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[120px]',
      render: (value, row) => {
        const isActive = row.Bot_status === 'Active';
        return (
          <span 
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
              isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}
          >
            <span 
              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                isActive ? 'bg-green-600' : 'bg-red-600'
              }`}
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
        <span className="text-base font-mono font-semibold text-zinc-700">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      headerIcon: <MdSettings />,
      width: 'min-w-[100px]',
      render: (value, row) => (
        row.Bot_status === 'Active' ? (
          <button
            onClick={() => handleCancelClick(row)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white transition-colors"
            style={{ backgroundColor: theme.primary }}
            aria-label={`Cancel ${row.Bot_name}`}
          >
            <MdStop className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        ) : (
          <span className="text-xs text-zinc-500">Cancelled</span>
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
    'Token A Exchange': bot.TokenAExchangeName,
    'Token B Exchange': bot.TokenBExchangeName,
    'Trade Type': bot.Trade_type,
    'Agent Status': bot.Bot_status,
    'Date/Time': formatDate(bot.createdAt),
  }));

  const csvColumns = [
    'S.No', 'Agent Name', 'Token A Exchange', 'Token B Exchange', 
    'Trade Type', 'Agent Status', 'Date/Time'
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
        placeholder="Search grid agents by name, exchanges, trade type, status..."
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
            exportToCSV(csvData, csvColumns, 'active_grid_agents');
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
        <AutoPageHeader icon={MdGridOn} />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div 
              className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 mb-4" 
              style={{ borderTopColor: theme.primary }}
            />
            <p className="text-sm text-zinc-600">
              {retryCount > 0 ? `Connecting... (Attempt ${retryCount + 1})` : 'Loading active grid agents...'}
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
        icon={MdGridOn}
        customTitle="All Grid Agents"
        customSubtitle="View and manage all OCO Grid bot agents (Active and Inactive)"
      />

      {/* Error Banner (if any) */}
      {error && (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 mb-1">Error Loading Grid Agents</p>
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
            <MdGridOn className="w-6 h-6" style={{ color: theme.primary }} />
          </div>
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Grid Agents Found</h3>
          <p className="text-sm text-zinc-600">
            There are currently no OCO Grid bot agents available.
        </p>
      </div>
      )}

      {/* Data Table with Filters */}
      {!loading && allData.length > 0 && (
        <div className="space-y-4">
          <TradingTable
            tabs={[{ id: 'all', label: 'All Grid Agents', data: tableRows }]}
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
              <h3 className="text-lg font-semibold text-zinc-900">Confirm Grid Agent Cancellation</h3>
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
                Are you sure you want to stop this grid agent? This will cancel all active orders and stop the bot from trading.
              </p>
              
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 mb-4">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase mb-2">Agent Details</h4>
                <ul className="space-y-1.5 text-sm text-zinc-700">
                  <li><span className="font-medium">Name:</span> {selectedBot.Bot_name}</li>
                  <li><span className="font-medium">Bot ID:</span> {selectedBot.Botid}</li>
                  <li><span className="font-medium">Trade Type:</span> {selectedBot.Trade_type || 'Grid'}</li>
                  <li><span className="font-medium">Token A Exchange:</span> {selectedBot.TokenAExchangeName || 'N/A'}</li>
                  <li><span className="font-medium">Token B Exchange:</span> {selectedBot.TokenBExchangeName || 'N/A'}</li>
                  <li><span className="font-medium">Status:</span> <span className="text-green-600 font-medium">{selectedBot.Bot_status}</span></li>
                </ul>
              </div>

              <div className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <MdWarning className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-800">Warning</p>
                  <p className="text-xs text-yellow-700 mt-1">This will immediately stop the grid agent and cancel all pending orders.</p>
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
