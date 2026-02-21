'use client';

/**
 * Summary Reports View Page
 * 
 * Displays all summary reports with complete CRUD operations:
 * - View all reports in a table
 * - Edit reports via modal
 * - Delete reports with confirmation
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
 * - GET /getsummaryreport
 * - PUT /updatesummaryreport/:id
 * - DELETE /deletesummaryreport/:id
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { AutoPageHeader } from '../../../components/ui';
import TradingTable from '../../../components/ui/DataTable/TradingTable';
import Pagination from '../../../components/Pagination';
import DateRangePicker from '../../../components/DateRangePicker';
import { 
  MdVisibility, 
  MdSearch, 
  MdFileDownload, 
  MdEdit, 
  MdDelete,
  MdAdd,
  MdClose,
  MdSave,
  MdWarning,
  MdSchedule,
  MdBarChart,
  MdCalculate,
  MdAttachMoney,
  MdTrendingUp,
  MdAccountBalanceWallet,
  MdSettings
} from 'react-icons/md';
import { FaCoins } from 'react-icons/fa';
import { HiCurrencyDollar } from 'react-icons/hi';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import { api } from '@/app/api';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';

export default function SummaryReportViewPage() {
  const router = useRouter();
  const { theme } = useTheme();
  const { showSuccess, showError, showApiError } = useAlert();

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
  const [selectedReport, setSelectedReport] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  // Edit form state
  const [editFormData, setEditFormData] = useState({});
  const [editFormErrors, setEditFormErrors] = useState({});

  // ==================== DATA FETCHING ====================

  /**
   * Fetch all summary reports from API
   */
  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🔍 Fetching Summary Reports...');
      const response = await api.getSummaryReport();
      console.log('✅ Reports response:', response);
      
      if (response) {
        // Handle different response formats
        const reports = response.data || response.reports || response || [];
        setAllData(Array.isArray(reports) ? reports : []);
      }
    } catch (error) {
      console.error('❌ Error fetching reports:', error);
      
      // Handle 404 as empty state, not an error
      if (error?.response?.status === 404) {
        setAllData([]);
      } else {
        const errorMessage = error?.apiError?.message || error?.message || 'Failed to load summary reports';
        setError(`Unable to fetch reports: ${errorMessage}`);
        showApiError(error);
        setAllData([]);
      }
    } finally {
      setLoading(false);
    }
  }, [showApiError]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  /**
   * Retry fetching data
   */
  const retryFetch = () => {
    fetchReports();
  };

  // ==================== FILTERING LOGIC ====================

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
          item.Date?.toLowerCase().includes(query) ||
          item.TokenA?.toLowerCase().includes(query) ||
          item.TokenB?.toLowerCase().includes(query) ||
          item.TokenAPS?.toLowerCase().includes(query) ||
          item.TokenBPS?.toLowerCase().includes(query) ||
          item.Rtps?.toString().includes(query) ||
          item.Pnl?.toString().includes(query) ||
          item.NetPnl?.toString().includes(query) ||
          item.Investment?.toString().includes(query) ||
          item.Apy?.toString().includes(query)
        );
      });
    }

    // Date filter (assuming reports have a createdAt or Date field)
    if (startDate || endDate) {
      filtered = filtered.filter((item) => {
        // Try to parse the Date field
        const dateStr = item.Date || item.createdAt;
        if (!dateStr) return false;
        
        const itemDate = new Date(dateStr);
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
  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  }, []);

  /**
   * Handle date range change
   */
  const handleDateChange = useCallback(({ startDate: newStartDate, endDate: newEndDate }) => {
    setStartDate(newStartDate);
    setEndDate(newEndDate);
    setCurrentPage(1);
  }, []);

  /**
   * Handle clear dates
   */
  const handleClearDates = useCallback(() => {
    setStartDate(null);
    setEndDate(null);
    setCurrentPage(1);
  }, []);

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
    setCurrentPage(1);
  }, []);

  /**
   * Handle edit button click
   */
  const handleEditClick = useCallback((report) => {
    setSelectedReport(report);
    setEditFormData({
      Date: report.Date || '',
      Rtps: report.Rtps || '',
      RtpsPerHr: report.RtpsPerHr || '',
      Ocos: report.Ocos || '',
      OrderTime: report.OrderTime || '',
      MaxTime: report.MaxTime || '',
      AvgSpread: report.AvgSpread || '',
      OcoSpread: report.OcoSpread || '',
      PerStep_A: report.PerStep_A || '',
      PerStep_B: report.PerStep_B || '',
      PerRtpnl: report.PerRtpnl || '',
      Pnl: report.Pnl || '',
      Fees: report.Fees || '',
      NetPnl: report.NetPnl || '',
      RunTime: report.RunTime || '',
      Investment: report.Investment || '',
      Apy: report.Apy || '',
      BotResetsNum: report.BotResetsNum || '',
      NoOfDays: report.NoOfDays || '',
    });
    setEditFormErrors({});
    setEditModal(true);
  }, []);

  /**
   * Handle delete button click
   */
  const handleDeleteClick = useCallback((report) => {
    setSelectedReport(report);
    setDeleteModal(true);
  }, []);

  /**
   * Handle edit form input change
   */
  const handleEditFormChange = useCallback((field, value) => {
    setEditFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Clear error for this field
    if (editFormErrors[field]) {
      setEditFormErrors((prev) => ({
        ...prev,
        [field]: '',
      }));
    }
  }, [editFormErrors]);

  /**
   * Validate edit form
   */
  const validateEditForm = useCallback(() => {
    const errors = {};
    const requiredFields = [
      'Date', 'Rtps', 'RtpsPerHr', 'Ocos', 'OrderTime', 'MaxTime',
      'AvgSpread', 'OcoSpread', 'PerStep_A', 'PerStep_B', 'PerRtpnl',
      'Pnl', 'Fees', 'NetPnl', 'RunTime', 'Investment', 'Apy',
      'BotResetsNum', 'NoOfDays'
    ];

    requiredFields.forEach((field) => {
      if (!editFormData[field] || editFormData[field] === '') {
        errors[field] = 'This field is required';
      }
    });

    return errors;
  }, [editFormData]);

  /**
   * Handle edit form submit
   */
  const handleEditSubmit = useCallback(async (e) => {
    e.preventDefault();
    
    const errors = validateEditForm();
    if (Object.keys(errors).length > 0) {
      setEditFormErrors(errors);
      showError('Validation Error', 'Please fill in all required fields');
      return;
    }

    setModalLoading(true);
    
    try {
      // Parse numeric values
      const parsedData = {
        ...editFormData,
        Rtps: parseFloat(editFormData.Rtps),
        RtpsPerHr: parseFloat(editFormData.RtpsPerHr),
        Ocos: parseFloat(editFormData.Ocos),
        OrderTime: parseFloat(editFormData.OrderTime),
        MaxTime: parseFloat(editFormData.MaxTime),
        AvgSpread: parseFloat(editFormData.AvgSpread),
        OcoSpread: parseFloat(editFormData.OcoSpread),
        PerStep_A: parseFloat(editFormData.PerStep_A),
        PerStep_B: parseFloat(editFormData.PerStep_B),
        PerRtpnl: parseFloat(editFormData.PerRtpnl),
        Pnl: parseFloat(editFormData.Pnl),
        Fees: parseFloat(editFormData.Fees),
        NetPnl: parseFloat(editFormData.NetPnl),
        RunTime: parseFloat(editFormData.RunTime),
        Investment: parseFloat(editFormData.Investment),
        Apy: parseFloat(editFormData.Apy),
        BotResetsNum: parseFloat(editFormData.BotResetsNum),
        NoOfDays: parseFloat(editFormData.NoOfDays),
        // Keep original non-editable fields
        TokenA: selectedReport.TokenA,
        TokenB: selectedReport.TokenB,
        TokenAPS: selectedReport.TokenAPS,
        TokenBPS: selectedReport.TokenBPS,
        TokenACurrency: selectedReport.TokenACurrency,
        TokenBCurrency: selectedReport.TokenBCurrency,
      };

      await api.updateSummaryReport(selectedReport.id, parsedData);
      
      showSuccess('Success!', 'Summary report updated successfully');
      setEditModal(false);
      setSelectedReport(null);
      fetchReports();
    } catch (error) {
      console.error('❌ Error updating report:', error);
      showApiError(error);
    } finally {
      setModalLoading(false);
    }
  }, [editFormData, selectedReport, showSuccess, showApiError, validateEditForm, showError, fetchReports]);

  /**
   * Handle delete confirm
   */
  const handleDeleteConfirm = useCallback(async () => {
    setModalLoading(true);
    
    try {
      await api.deleteSummaryReport(selectedReport.id);
      
      showSuccess('Success!', 'Summary report deleted successfully');
      setDeleteModal(false);
      setSelectedReport(null);
      fetchReports();
    } catch (error) {
      console.error('❌ Error deleting report:', error);
      showApiError(error);
    } finally {
      setModalLoading(false);
    }
  }, [selectedReport, showSuccess, showApiError, fetchReports]);

  /**
   * Prevent wheel scroll on number inputs
   */
  const handleWheel = useCallback((e) => {
    e.currentTarget.blur();
  }, []);

  /**
   * Prevent arrow key increment/decrement on number inputs
   */
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
    }
  }, []);

  // ==================== TABLE COLUMNS ====================

  /**
   * Define table columns - ALL fields from old project
   */
  /**
   * Table Columns Definition
   * 
   * Note: All render functions use the signature (value, row) where:
   * - value: The cell value (row[column.key])
   * - row: The complete row object
   * 
   * Memoized to prevent unnecessary re-renders when dependencies haven't changed
   */
  const columns = useMemo(() => [
    { 
      key: 'Date', 
      label: 'Date', 
      width: 'min-w-[120px]',
      headerIcon: <MdSchedule />,
      render: (value, row) => (
        <span className="text-base font-semibold text-zinc-900">{row.Date || '-'}</span>
      )
    },
    { 
      key: 'TokenA', 
      label: 'Token A', 
      width: 'min-w-[100px]',
      headerIcon: <FaCoins />,
      render: (value, row) => (
        <span className="text-base font-semibold text-zinc-900">{row.TokenA || '-'}</span>
      )
    },
    { 
      key: 'TokenB', 
      label: 'Token B', 
      width: 'min-w-[100px]',
      headerIcon: <FaCoins />,
      render: (value, row) => (
        <span className="text-base font-semibold text-zinc-900">{row.TokenB || '-'}</span>
      )
    },
    { 
      key: 'TokenAPS', 
      label: 'Token A PS', 
      width: 'min-w-[120px]',
      headerIcon: <MdBarChart />,
      render: (value, row) => (
        <span className="text-base font-semibold text-zinc-700">{row.TokenAPS || '-'}</span>
      )
    },
    { 
      key: 'TokenBPS', 
      label: 'Token B PS', 
      width: 'min-w-[120px]',
      headerIcon: <MdBarChart />,
      render: (value, row) => (
        <span className="text-base font-semibold text-zinc-700">{row.TokenBPS || '-'}</span>
      )
    },
    { 
      key: 'Rtps', 
      label: 'Rtps', 
      width: 'min-w-[80px]',
      headerIcon: <MdCalculate />,
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row.Rtps ? parseFloat(row.Rtps).toFixed(2) : '-'}
        </span>
      )
    },
    { 
      key: 'Pnl', 
      label: 'Pnl', 
      width: 'min-w-[100px]',
      headerIcon: <HiCurrencyDollar />,
      render: (value, row) => {
        const pnl = row.Pnl ? parseFloat(row.Pnl) : 0;
        return (
          <span 
            className={`text-base font-mono font-semibold ${
              pnl > 0 ? 'text-green-600' : pnl < 0 ? 'text-red-600' : 'text-zinc-900'
            }`}
          >
            {pnl.toFixed(2)}
          </span>
        );
      }
    },
    { 
      key: 'NetPnl', 
      label: 'Net Pnl', 
      width: 'min-w-[100px]',
      headerIcon: <MdAttachMoney />,
      render: (value, row) => {
        const netPnl = row.NetPnl ? parseFloat(row.NetPnl) : 0;
        return (
          <span 
            className={`text-base font-mono font-semibold ${
              netPnl > 0 ? 'text-green-600' : netPnl < 0 ? 'text-red-600' : 'text-zinc-900'
            }`}
          >
            {netPnl.toFixed(2)}
          </span>
        );
      }
    },
    { 
      key: 'Investment', 
      label: 'Investment', 
      width: 'min-w-[100px]',
      headerIcon: <MdAccountBalanceWallet />,
      render: (value, row) => (
        <span className="text-base font-mono font-semibold text-zinc-900">
          {row.Investment ? parseFloat(row.Investment).toFixed(2) : '-'}
        </span>
      )
    },
    { 
      key: 'Apy', 
      label: 'APY', 
      width: 'min-w-[80px]',
      headerIcon: <MdTrendingUp />,
      render: (value, row) => (
        <span className="text-base font-mono font-semibold" style={{ color: theme.primary }}>
          {row.Apy ? `${parseFloat(row.Apy).toFixed(2)}%` : '-'}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      width: 'min-w-[120px]',
      headerIcon: <MdSettings />,
      render: (value, row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleEditClick(row)}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg transition-colors hover:bg-blue-50"
            style={{ color: theme.primary }}
            aria-label="Edit report"
            title="Edit report"
          >
            <MdEdit className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDeleteClick(row)}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-600 transition-colors hover:bg-red-50"
            aria-label="Delete report"
            title="Delete report"
          >
            <MdDelete className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ], [theme, handleEditClick, handleDeleteClick]);

  // ==================== CSV EXPORT DATA ====================

  /**
   * Prepare data for CSV export
   */
  const csvData = filteredData.map((report, index) => ({
    'S.No': index + 1,
    'Date': report.Date,
    'Token A': report.TokenA,
    'Token B': report.TokenB,
    'Token A PS': report.TokenAPS,
    'Token B PS': report.TokenBPS,
    'Rtps': report.Rtps,
    'Pnl': report.Pnl,
    'Net Pnl': report.NetPnl,
    'Investment': report.Investment,
    'APY': report.Apy,
  }));

  const csvColumns = [
    'S.No', 'Date', 'Token A', 'Token B', 'Token A PS', 'Token B PS',
    'Rtps', 'Pnl', 'Net Pnl', 'Investment', 'APY'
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
        placeholder="Search reports by date, tokens, PS, Rtps, Pnl, Investment, APY..."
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
            exportToCSV(csvData, csvColumns, 'summary_reports');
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
        <AutoPageHeader icon={MdVisibility} />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div 
              className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 mb-4" 
              style={{ borderTopColor: theme.primary }}
            />
            <p className="text-sm text-zinc-600">Loading summary reports...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header with Add Button */}
      <div className="flex items-center justify-between">
        <AutoPageHeader 
          icon={MdVisibility}
          customTitle="Summary Reports"
          customSubtitle="View, edit, and manage all your summary reports"
        />
        <button
          onClick={() => router.push('/features/summary-report/add')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors"
          style={{ backgroundColor: theme.primary }}
        >
          <MdAdd className="w-5 h-5" />
          <span>Add New Report</span>
        </button>
      </div>

      {/* Error Banner (if any) */}
      {error && (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 mb-1">Error Loading Reports</p>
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
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 mb-4">
            <MdVisibility className="w-6 h-6 text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Summary Reports Found</h3>
          <p className="text-sm text-zinc-600 mb-4">
            There are no summary reports available. Create your first report using the &ldquo;Add New Report&rdquo; button.
          </p>
          <button
            onClick={() => router.push('/features/summary-report/add')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors"
            style={{ backgroundColor: theme.primary }}
          >
            <MdAdd className="w-5 h-5" />
            <span>Add Summary Report</span>
          </button>
        </div>
      )}

      {/* Data Table with Filters */}
      {!loading && allData.length > 0 && (
        <div className="space-y-4">
          <TradingTable
            tabs={[{ id: 'all', label: 'All Reports', data: tableRows }]}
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
            itemsPerPageOptions={[10, 25, 50, 100]}
          />
        </div>
      )}

      {/* ==================== EDIT MODAL ==================== */}
      {editModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.3)' }}
        >
          <div 
            className="rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden backdrop-blur-xl border"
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
              <h3 className="text-lg font-semibold text-zinc-900">Edit Summary Report</h3>
              <button
                onClick={() => {
                  setEditModal(false);
                  setSelectedReport(null);
                }}
                className="text-zinc-400 hover:text-zinc-600 transition-colors"
                aria-label="Close modal"
              >
                <MdClose className="w-6 h-6" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 140px)' }}>
              <form onSubmit={handleEditSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Date */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Date Range <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={editFormData.Date || ''}
                      onChange={(e) => handleEditFormChange('Date', e.target.value)}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.Date ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter date range"
                    />
                    {editFormErrors.Date && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.Date}</p>
                    )}
                  </div>

                  {/* Token A (Read-only) */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Token A Symbol
                    </label>
                    <div className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm bg-zinc-50 text-zinc-700">
                      {selectedReport?.TokenA || 'N/A'}
                    </div>
                  </div>

                  {/* Token B (Read-only) */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Token B Symbol
                    </label>
                    <div className="w-full px-3 py-2 border border-zinc-200 rounded-lg text-sm bg-zinc-50 text-zinc-700">
                      {selectedReport?.TokenB || 'N/A'}
                    </div>
                  </div>

                  {/* Rtps */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Rtps <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.Rtps || ''}
                      onChange={(e) => handleEditFormChange('Rtps', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.Rtps ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Rtps"
                    />
                    {editFormErrors.Rtps && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.Rtps}</p>
                    )}
                  </div>

                  {/* Rtps Per Hr */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Rtps Per Hr <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.RtpsPerHr || ''}
                      onChange={(e) => handleEditFormChange('RtpsPerHr', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.RtpsPerHr ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Rtps Per Hr"
                    />
                    {editFormErrors.RtpsPerHr && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.RtpsPerHr}</p>
                    )}
                  </div>

                  {/* Ocos */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Ocos <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.Ocos || ''}
                      onChange={(e) => handleEditFormChange('Ocos', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.Ocos ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Ocos"
                    />
                    {editFormErrors.Ocos && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.Ocos}</p>
                    )}
                  </div>

                  {/* Order Time */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Order Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.OrderTime || ''}
                      onChange={(e) => handleEditFormChange('OrderTime', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.OrderTime ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Order Time"
                    />
                    {editFormErrors.OrderTime && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.OrderTime}</p>
                    )}
                  </div>

                  {/* Max Time */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Max Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.MaxTime || ''}
                      onChange={(e) => handleEditFormChange('MaxTime', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.MaxTime ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Max Time"
                    />
                    {editFormErrors.MaxTime && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.MaxTime}</p>
                    )}
                  </div>

                  {/* Avg Spread */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Avg Spread <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.AvgSpread || ''}
                      onChange={(e) => handleEditFormChange('AvgSpread', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.AvgSpread ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Avg Spread"
                    />
                    {editFormErrors.AvgSpread && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.AvgSpread}</p>
                    )}
                  </div>

                  {/* Oco Spread */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Oco Spread <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.OcoSpread || ''}
                      onChange={(e) => handleEditFormChange('OcoSpread', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.OcoSpread ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Oco Spread"
                    />
                    {editFormErrors.OcoSpread && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.OcoSpread}</p>
                    )}
                  </div>

                  {/* Per Step A */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Per Step A <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.PerStep_A || ''}
                      onChange={(e) => handleEditFormChange('PerStep_A', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.PerStep_A ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Per Step A"
                    />
                    {editFormErrors.PerStep_A && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.PerStep_A}</p>
                    )}
                  </div>

                  {/* Per Step B */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Per Step B <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.PerStep_B || ''}
                      onChange={(e) => handleEditFormChange('PerStep_B', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.PerStep_B ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Per Step B"
                    />
                    {editFormErrors.PerStep_B && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.PerStep_B}</p>
                    )}
                  </div>

                  {/* Per Rtpnl */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Per Rtpnl <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.PerRtpnl || ''}
                      onChange={(e) => handleEditFormChange('PerRtpnl', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.PerRtpnl ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Per Rtpnl"
                    />
                    {editFormErrors.PerRtpnl && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.PerRtpnl}</p>
                    )}
                  </div>

                  {/* Pnl */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Pnl <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.Pnl || ''}
                      onChange={(e) => handleEditFormChange('Pnl', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.Pnl ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Pnl"
                    />
                    {editFormErrors.Pnl && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.Pnl}</p>
                    )}
                  </div>

                  {/* Fees */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Fees <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.Fees || ''}
                      onChange={(e) => handleEditFormChange('Fees', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.Fees ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Fees"
                    />
                    {editFormErrors.Fees && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.Fees}</p>
                    )}
                  </div>

                  {/* Net Pnl */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Net Pnl <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.NetPnl || ''}
                      onChange={(e) => handleEditFormChange('NetPnl', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.NetPnl ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Net Pnl"
                    />
                    {editFormErrors.NetPnl && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.NetPnl}</p>
                    )}
                  </div>

                  {/* Run Time */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Run Time <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.RunTime || ''}
                      onChange={(e) => handleEditFormChange('RunTime', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.RunTime ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Run Time"
                    />
                    {editFormErrors.RunTime && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.RunTime}</p>
                    )}
                  </div>

                  {/* Investment */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Investment <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.Investment || ''}
                      onChange={(e) => handleEditFormChange('Investment', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.Investment ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Investment"
                    />
                    {editFormErrors.Investment && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.Investment}</p>
                    )}
                  </div>

                  {/* APY */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      APY <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.Apy || ''}
                      onChange={(e) => handleEditFormChange('Apy', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.Apy ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter APY"
                    />
                    {editFormErrors.Apy && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.Apy}</p>
                    )}
                  </div>

                  {/* Bot Resets Num */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      Bot Resets Num <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.BotResetsNum || ''}
                      onChange={(e) => handleEditFormChange('BotResetsNum', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.BotResetsNum ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter Bot Resets Num"
                    />
                    {editFormErrors.BotResetsNum && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.BotResetsNum}</p>
                    )}
                  </div>

                  {/* No Of Days */}
                  <div>
                    <label className="block text-sm font-medium text-zinc-700 mb-1">
                      No Of Days <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      step="any"
                      value={editFormData.NoOfDays || ''}
                      onChange={(e) => handleEditFormChange('NoOfDays', e.target.value)}
                      onWheel={handleWheel}
                      onKeyDown={handleKeyDown}
                      className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 ${
                        editFormErrors.NoOfDays ? 'border-red-300 focus:ring-red-200' : 'border-zinc-300 focus:ring-blue-200'
                      }`}
                      placeholder="Enter No Of Days"
                    />
                    {editFormErrors.NoOfDays && (
                      <p className="text-xs text-red-600 mt-1">{editFormErrors.NoOfDays}</p>
                    )}
                  </div>
                </div>
              </form>
            </div>

            {/* Modal Footer */}
            <div 
              className="px-6 py-4 border-t flex items-center justify-end gap-3"
              style={{ borderColor: `rgba(${theme.primaryRgb}, 0.1)` }}
            >
              <button
                onClick={() => {
                  setEditModal(false);
                  setSelectedReport(null);
                }}
                disabled={modalLoading}
                className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button
                onClick={handleEditSubmit}
                disabled={modalLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: theme.primary }}
              >
                {modalLoading ? (
                  <>
                    <div 
                      className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" 
                    />
                    <span>Updating...</span>
                  </>
                ) : (
                  <>
                    <MdSave className="w-4 h-4" />
                    <span>Update Report</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== DELETE MODAL ==================== */}
      {deleteModal && (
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
              <h3 className="text-lg font-semibold text-zinc-900">Confirm Delete</h3>
              <button
                onClick={() => {
                  setDeleteModal(false);
                  setSelectedReport(null);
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
                Are you sure you want to delete this summary report? This action cannot be undone.
              </p>
              
              {selectedReport && (
                <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 mb-4">
                  <h4 className="text-xs font-semibold text-zinc-500 uppercase mb-2">Report Details</h4>
                  <ul className="space-y-1 text-sm text-zinc-700">
                    <li><span className="font-medium">Date:</span> {selectedReport.Date}</li>
                    <li><span className="font-medium">Token A:</span> {selectedReport.TokenA}</li>
                    <li><span className="font-medium">Token B:</span> {selectedReport.TokenB}</li>
                    <li><span className="font-medium">Investment:</span> {selectedReport.Investment}</li>
                  </ul>
                </div>
              )}

              <div className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <MdWarning className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-800">Warning</p>
                  <p className="text-xs text-yellow-700 mt-1">This action cannot be undone.</p>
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
                  setSelectedReport(null);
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
                    <MdDelete className="w-4 h-4" />
                    <span>Delete</span>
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
