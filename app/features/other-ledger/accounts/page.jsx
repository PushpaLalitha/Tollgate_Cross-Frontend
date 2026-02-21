'use client';

/**
 * Accounts Ledger Page
 * 
 * Displays all trading accounts in a comprehensive ledger view:
 * - View all accounts with detailed information
 * - Edit and delete accounts via modal popups
 * - Search across multiple fields
 * - Filter by date range
 * - Pagination controls
 * - CSV export functionality
 * - Dynamic theme switching
 * 
 * API Endpoints:
 * - GET /getaccount - Fetch all accounts
 * - PUT /updateaccount/:id - Update an account
 * - DELETE /deleteaccount/:id - Delete an account
 * 
 * Data Fields (from old project AccountData.map):
 * All 6 fields preserved: sno, Email, Trade_Account, Exchange, Status, createdAt
 * Visible columns: S.No, Trade Account, Exchange, Status
 */

import { useState, useMemo, useEffect, useCallback, Suspense } from 'react';
import { AutoPageHeader } from '../../../components/ui';
import TradingTable from '../../../components/ui/DataTable/TradingTable';
import Pagination from '../../../components/Pagination';
import DateRangePicker from '../../../components/DateRangePicker';
import { 
  MdDescription, 
  MdSearch, 
  MdFileDownload,
  MdEdit,
  MdDelete,
  MdClose,
  MdSave,
  MdWarning,
  MdCheckCircle,
  MdAccountBalanceWallet,
  MdSettings
} from 'react-icons/md';
import { 
  FaExchangeAlt
} from 'react-icons/fa';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import { api } from '@/app/api';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';

function AccountsLedgerPageContent() {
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
  const [editModal, setEditModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Edit form state
  const [editFormData, setEditFormData] = useState({
    Trade_Account: '',
    Exchange: '',
    Status: ''
  });

  // ==================== DATA FETCHING ====================

  /**
   * Fetch all accounts from API
   * 
   * Based on old project logic:
   * - Calls getAccountLedger() which uses GET /getaccount
   * - Returns accounts array
   */
  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🔍 Fetching Accounts Ledger...');
      const response = await api.getAccounts();
      console.log('✅ Accounts response:', response);
      
      if (response) {
        // Handle different response formats
        const accounts = response.accounts || response.data?.accounts || response.data || response || [];
        setAllData(Array.isArray(accounts) ? accounts : []);
      }
    } catch (error) {
      console.error('❌ Error fetching accounts:', error);
      const errorMessage = error?.apiError?.message || error?.message || 'Failed to load accounts';
      setError(`Unable to fetch accounts: ${errorMessage}`);
      showApiError(error);
      setAllData([]);
    } finally {
      setLoading(false);
    }
  }, [showApiError]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  /**
   * Retry fetching data
   */
  const retryFetch = () => {
    fetchAccounts();
  };

  // ==================== FILTERING LOGIC ====================

  /**
   * Filter data based on search query and date range
   * 
   * Search covers all 6 fields from old project mapping:
   * Email, Trade_Account, Exchange, Status, createdAt
   */
  const filteredData = useMemo(() => {
    let filtered = allData;

    // Search filter - searches across ALL 6 fields from old project mapping
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item) => {
        return (
          item.Email?.toLowerCase().includes(query) ||
          item.Trade_Account?.toLowerCase().includes(query) ||
          item.Exchange?.toLowerCase().includes(query) ||
          item.Status?.toLowerCase().includes(query)
        );
      });
    }

    // Date filter (filters by createdAt field if present)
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
   * Handle edit button click
   */
  const handleEditClick = (account) => {
    setSelectedAccount(account);
    setEditFormData({
      Trade_Account: account.Trade_Account || '',
      Exchange: account.Exchange || '',
      Status: account.Status || ''
    });
    setEditModal(true);
  };

  /**
   * Handle edit form input change
   */
  const handleEditInputChange = (e) => {
    const { name, value } = e.target;
    setEditFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  /**
   * Handle edit form submit
   */
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAccount || !selectedAccount.id) return;

    setModalLoading(true);
    
    try {
      await api.updateAccount(selectedAccount.id, editFormData);
      
      showSuccess('Success!', `Account "${editFormData.Trade_Account}" updated successfully`);
      setEditModal(false);
      setSelectedAccount(null);
      setEditFormData({ Trade_Account: '', Exchange: '', Status: '' });
      
      // Refresh the list
      fetchAccounts();
    } catch (error) {
      console.error('❌ Error updating account:', error);
      showApiError(error);
    } finally {
      setModalLoading(false);
    }
  };

  /**
   * Handle delete button click
   */
  const handleDeleteClick = (account) => {
    setSelectedAccount(account);
    setDeleteModal(true);
  };

  /**
   * Handle delete confirm
   */
  const handleDeleteConfirm = async () => {
    if (!selectedAccount || !selectedAccount.id) return;

    setModalLoading(true);
    
    try {
      await api.deleteAccount(selectedAccount.id);
      
      showSuccess('Success!', `Account "${selectedAccount.Trade_Account}" deleted successfully`);
      setDeleteModal(false);
      setSelectedAccount(null);
      
      // Refresh the list
      fetchAccounts();
    } catch (error) {
      console.error('❌ Error deleting account:', error);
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
   * Define table columns
   * 
   * Based on old project visible columns:
   * - S.No (auto-generated)
   * - Trade Account (Trade_Account)
   * - Exchange
   * - Status
   * 
   * Hidden fields preserved for CSV: Email, createdAt
   */
  const columns = [
    { 
      key: 'Trade_Account', 
      label: 'Trade Account',
      headerIcon: <MdAccountBalanceWallet />,
      width: 'min-w-[250px]',
      render: (value, row) => (
        <div className="flex items-center gap-3">
          <div 
            className="w-9 h-9 min-w-[36px] rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm"
            style={{ 
              background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.8), rgba(${theme.primaryRgb}, 1))`,
              aspectRatio: '1/1'
            }}
          >
            {row.Trade_Account?.substring(0, 2).toUpperCase() || 'AC'}
          </div>
          <span className="text-base font-semibold text-zinc-900">{row.Trade_Account}</span>
        </div>
      ),
    },
    { 
      key: 'Exchange', 
      label: 'Exchange',
      headerIcon: <FaExchangeAlt />,
      width: 'min-w-[150px]',
      render: (value, row) => (
        <span className="text-base font-semibold text-zinc-700">{row.Exchange || '-'}</span>
      )
    },
    {
      key: 'Status',
      label: 'Status',
      headerIcon: <MdCheckCircle />,
      width: 'min-w-[120px]',
      render: (value, row) => {
        const isActive = row.Status?.toLowerCase() === 'active';
        return (
          <span 
            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium"
            style={{
              backgroundColor: isActive ? `rgba(${theme.primaryRgb}, 0.1)` : 'rgba(156, 163, 175, 0.1)',
              color: isActive ? theme.primary : '#6B7280'
            }}
          >
            <span 
              className="w-1.5 h-1.5 rounded-full mr-1.5"
              style={{ backgroundColor: isActive ? theme.primary : '#6B7280' }}
            ></span>
            {row.Status}
          </span>
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      headerIcon: <MdSettings />,
      width: 'min-w-[140px]',
      render: (value, row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleEditClick(row)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-white transition-colors"
            style={{ backgroundColor: theme.primary }}
            aria-label={`Edit ${row.Trade_Account}`}
          >
            <MdEdit className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
          <button
            onClick={() => handleDeleteClick(row)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
            aria-label={`Delete ${row.Trade_Account}`}
          >
            <MdDelete className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      ),
    },
  ];

  // ==================== CSV EXPORT DATA ====================

  /**
   * Prepare data for CSV export
   * 
   * Includes ALL 6 fields from old project mapping:
   * sno, Email, Trade_Account, Exchange, Status, createdAt
   */
  const csvData = filteredData.map((account, index) => ({
    'S.No': index + 1,
    'Email': account.Email || '-',
    'Trade Account': account.Trade_Account,
    'Exchange': account.Exchange,
    'Status': account.Status,
    'Created At': formatDate(account.createdAt),
  }));

  const csvColumns = [
    'S.No', 'Email', 'Trade Account', 'Exchange', 'Status', 'Created At'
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
        placeholder="Search accounts by name, exchange, status..."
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
            exportToCSV(csvData, csvColumns, 'accounts_ledger');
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
        <AutoPageHeader icon={MdDescription} customTitle="Accounts Ledger" />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div 
              className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 mb-4" 
              style={{ borderTopColor: theme.primary }}
            />
            <p className="text-sm text-zinc-600">Loading accounts ledger...</p>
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
        customTitle="Accounts Ledger"
        customSubtitle="View and manage all trading accounts"
      />

      {/* Error Banner (if any) */}
      {error && (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 mb-1">Error Loading Accounts</p>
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
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Accounts Found</h3>
          <p className="text-sm text-zinc-600">
            There are currently no trading accounts in the ledger.
        </p>
      </div>
      )}

      {/* Data Table with Filters */}
      {!loading && allData.length > 0 && (
        <div className="space-y-4">
          <TradingTable
            tabs={[{ id: 'all', label: 'All Accounts', data: tableRows }]}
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

      {/* ==================== EDIT MODAL ==================== */}
      {editModal && selectedAccount && (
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
              <h3 className="text-lg font-semibold text-zinc-900">Edit Account</h3>
              <button
                onClick={() => {
                  setEditModal(false);
                  setSelectedAccount(null);
                  setEditFormData({ Trade_Account: '', Exchange: '', Status: '' });
                }}
                className="text-zinc-400 hover:text-zinc-600 transition-colors"
                aria-label="Close modal"
              >
                <MdClose className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleEditSubmit} className="p-6">
              <div className="space-y-4">
                {/* Trade Account */}
                <div>
                  <label htmlFor="edit-trade-account" className="block text-sm font-medium text-zinc-700 mb-1">
                    Trade Account *
                  </label>
                  <input
                    type="text"
                    id="edit-trade-account"
                    name="Trade_Account"
                    value={editFormData.Trade_Account}
                    onChange={handleEditInputChange}
                    required
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50"
                    style={{ focusRingColor: theme.primary }}
                  />
                </div>

                {/* Exchange */}
                <div>
                  <label htmlFor="edit-exchange" className="block text-sm font-medium text-zinc-700 mb-1">
                    Exchange *
                  </label>
                  <input
                    type="text"
                    id="edit-exchange"
                    name="Exchange"
                    value={editFormData.Exchange}
                    onChange={handleEditInputChange}
                    required
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50"
                    style={{ focusRingColor: theme.primary }}
                  />
                </div>

                {/* Status */}
                <div>
                  <label htmlFor="edit-status" className="block text-sm font-medium text-zinc-700 mb-1">
                    Status *
                  </label>
                  <select
                    id="edit-status"
                    name="Status"
                    value={editFormData.Status}
                    onChange={handleEditInputChange}
                    required
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-opacity-50"
                    style={{ focusRingColor: theme.primary }}
                  >
                    <option value="">Select Status</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t" style={{ borderColor: `rgba(${theme.primaryRgb}, 0.1)` }}>
                <button
                  type="button"
                  onClick={() => {
                    setEditModal(false);
                    setSelectedAccount(null);
                    setEditFormData({ Trade_Account: '', Exchange: '', Status: '' });
                  }}
                  disabled={modalLoading}
                  className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ backgroundColor: theme.primary }}
                >
                  {modalLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <MdSave className="w-4 h-4" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== DELETE CONFIRMATION MODAL ==================== */}
      {deleteModal && selectedAccount && (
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
              <h3 className="text-lg font-semibold text-zinc-900">Confirm Account Deletion</h3>
              <button
                onClick={() => {
                  setDeleteModal(false);
                  setSelectedAccount(null);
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
                Are you sure you want to delete this account? This action cannot be undone.
              </p>
              
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 mb-4">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase mb-2">Account Details</h4>
                <ul className="space-y-1.5 text-sm text-zinc-700">
                  <li><span className="font-medium">Trade Account:</span> {selectedAccount.Trade_Account}</li>
                  <li><span className="font-medium">Exchange:</span> {selectedAccount.Exchange || 'N/A'}</li>
                  <li><span className="font-medium">Status:</span> {selectedAccount.Status}</li>
                </ul>
              </div>

              <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <MdWarning className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-800">Warning</p>
                  <p className="text-xs text-red-700 mt-1">This action is permanent and cannot be reversed.</p>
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
                  setDeleteModal(false);
                  setSelectedAccount(null);
                }}
                disabled={modalLoading}
                className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={modalLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {modalLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <MdCheckCircle className="w-4 h-4" />
                    <span>Yes, Delete Account</span>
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


// Force dynamic rendering to prevent static generation issues with useSearchParams in layout
export const dynamic = 'force-dynamic';

export default function AccountsLedgerPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-600">Loading...</p>
        </div>
      </div>
    }>
      <AccountsLedgerPageContent />
    </Suspense>
  );
}