'use client';

/**
 * OCO Grid Agent Order Book Page
 * 
 * Displays all OCO Grid orders with complete order details including:
 * - Bot configuration (name, exchanges, accounts)
 * - Token details (symbols, quantities, prices)
 * - Order IDs (Entry and OCO)
 * - Trade directions and prices
 * 
 * Features:
 * - Real-time search across all fields
 * - Date range filtering
 * - Pagination with configurable items per page
 * - CSV export functionality
 * - Dynamic theme switching
 * - Error handling with retry
 * - Loading states
 * 
 * API: GET /getorderswithorderid
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { AutoPageHeader } from '../../../components/ui';
import TradingTable from '../../../components/ui/DataTable/TradingTable';
import Pagination from '../../../components/Pagination';
import DateRangePicker from '../../../components/DateRangePicker';
import { MdSearch, MdFileDownload, MdBook } from 'react-icons/md';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import { api } from '@/app/api';
import { exportToCSV } from '../../../components/ExportCSV/exportUtils';

export default function OCOGridAgentOrderBookPage() {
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
   * Fetch order book data from API
   */
  const fetchOrderData = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🔍 Fetching OCO Grid Orders...');
      const response = await api.getOCOGridOrders();
      console.log('✅ Orders response:', response);
      
      if (response) {
        const orders = Array.isArray(response) ? response : (response.orders || response.data || []);
        setAllData(orders);
      }
    } catch (error) {
      console.error('❌ Error fetching orders:', error);
      const errorMessage = error?.apiError?.message || error?.message || 'Failed to load order book data';
      setError(`Unable to fetch order book: ${errorMessage}`);
      showApiError(error);
      setAllData([]);
    } finally {
      setLoading(false);
    }
  }, [showApiError]);

  useEffect(() => {
    fetchOrderData();
  }, [fetchOrderData]);

  /**
   * Retry fetching data
   */
  const retryFetch = () => {
    fetchOrderData();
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
          item.Bot_name?.toLowerCase().includes(query) ||
          item.TokenAExchangeName?.toLowerCase().includes(query) ||
          item.TokenBExchangeName?.toLowerCase().includes(query) ||
          item.priceSource?.toLowerCase().includes(query) ||
          item.secondPriceSource?.toLowerCase().includes(query) ||
          item.TradeAccount?.toLowerCase().includes(query) ||
          item.UpsideocoAccount?.toLowerCase().includes(query) ||
          item.DownsideocoAccount?.toLowerCase().includes(query) ||
          item.uuid?.toLowerCase().includes(query) ||
          item.TradeASymbol?.toLowerCase().includes(query) ||
          item.TradeBSymbol?.toLowerCase().includes(query) ||
          item.Trade_type?.toLowerCase().includes(query) ||
          item.EntryOrderid?.toLowerCase().includes(query) ||
          item.OcoOrderid?.toLowerCase().includes(query) ||
          item.EntryTradeDirection?.toLowerCase().includes(query) ||
          item.OCOTradeDirection?.toLowerCase().includes(query) ||
          item.TokenAQuantity?.toString().includes(query) ||
          item.TokenBQuantity?.toString().includes(query) ||
          item.EntryTradePrice?.toString().includes(query) ||
          item.OCOTradePrice?.toString().includes(query) ||
          item.OCOTriggerPrice?.toString().includes(query) ||
          item.TokenBprice?.toString().includes(query) ||
          item.TokenALabel?.toLowerCase().includes(query) ||
          item.OcoLabel?.toLowerCase().includes(query) ||
          item.orderside?.toLowerCase().includes(query) ||
          item.Tradeside?.toLowerCase().includes(query) ||
          item.OcoFilled?.toString().includes(query)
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

  // ==================== TABLE COLUMNS ====================

  /**
   * Define table columns - ALL fields from backend model (gridocoopenmodel)
   * Includes: TokenALabel, OcoLabel, OCOTriggerPrice, orderside, Tradeside, OcoFilled
   */
  const columns = [
    {
      key: 'Bot_name',
      label: 'Agent Name',
      width: 'min-w-[200px]',
      render: (value, row) => (
        <div className="flex items-center gap-3">
          <div 
            className="w-9 h-9 min-w-[36px] rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm"
            style={{ 
              background: 'linear-gradient(135deg, #3B82F6, #2563EB)',
              aspectRatio: '1/1'
            }}
          >
            {row?.Bot_name?.substring(0, 2).toUpperCase() || 'OB'}
          </div>
          <span className="text-sm font-medium text-zinc-900">{row?.Bot_name || '--'}</span>
        </div>
      ),
    },
    { 
      key: 'TokenALabel', 
      label: 'Token A Label', 
      width: 'min-w-[140px]',
      render: (value, row) => row?.TokenALabel || <span className="text-zinc-400">--</span>
    },
    { 
      key: 'OcoLabel', 
      label: 'OCO Label', 
      width: 'min-w-[140px]',
      render: (value, row) => row?.OcoLabel || <span className="text-zinc-400">--</span>
    },
    { key: 'TokenAExchangeName', label: 'Token A Exchange', width: 'min-w-[150px]', render: (value, row) => row?.TokenAExchangeName || <span className="text-zinc-400">--</span> },
    { key: 'TokenBExchangeName', label: 'Token B Exchange', width: 'min-w-[150px]', render: (value, row) => row?.TokenBExchangeName || <span className="text-zinc-400">--</span> },
    { key: 'priceSource', label: 'Price Source', width: 'min-w-[140px]', render: (value, row) => row?.priceSource || <span className="text-zinc-400">--</span> },
    { key: 'secondPriceSource', label: 'Second Price Source', width: 'min-w-[170px]', render: (value, row) => row?.secondPriceSource || <span className="text-zinc-400">--</span> },
    { key: 'TradeAccount', label: 'Trade Account', width: 'min-w-[150px]', render: (value, row) => row?.TradeAccount || <span className="text-zinc-400">--</span> },
    { key: 'UpsideocoAccount', label: 'Upside OCO Account', width: 'min-w-[160px]', render: (value, row) => row?.UpsideocoAccount || <span className="text-zinc-400">--</span> },
    { key: 'DownsideocoAccount', label: 'Downside OCO Account', width: 'min-w-[170px]', render: (value, row) => row?.DownsideocoAccount || <span className="text-zinc-400">--</span> },
    { key: 'uuid', label: 'UUID', width: 'min-w-[120px]', render: (value, row) => row?.uuid || <span className="text-zinc-400">--</span> },
    { key: 'TradeASymbol', label: 'Trade A Symbol', width: 'min-w-[140px]', render: (value, row) => row?.TradeASymbol || <span className="text-zinc-400">--</span> },
    { key: 'TradeBSymbol', label: 'Trade B Symbol', width: 'min-w-[140px]', render: (value, row) => row?.TradeBSymbol || <span className="text-zinc-400">--</span> },
    { 
      key: 'TokenAQuantity', 
      label: 'Token A Quantity', 
      width: 'min-w-[140px]',
      render: (value, row) => (
        <span className="text-sm font-mono text-zinc-900">
          {row?.TokenAQuantity != null && row.TokenAQuantity !== 0 ? parseFloat(row.TokenAQuantity).toFixed(4) : '0.0000'}
        </span>
      )
    },
    { 
      key: 'TokenBQuantity', 
      label: 'Token B Quantity', 
      width: 'min-w-[140px]',
      render: (value, row) => (
        <span className="text-sm font-mono text-zinc-900">
          {row?.TokenBQuantity != null && row.TokenBQuantity !== 0 ? parseFloat(row.TokenBQuantity).toFixed(4) : '0.0000'}
        </span>
      )
    },
    {
      key: 'Trade_type',
      label: 'Trade Type',
      width: 'min-w-[120px]',
      render: (value, row) => (
        <span 
          className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-700"
        >
          {row?.Trade_type || '--'}
        </span>
      ),
    },
    { key: 'EntryOrderid', label: 'Entry Order ID', width: 'min-w-[200px]', render: (value, row) => row?.EntryOrderid || <span className="text-zinc-400">--</span> },
    { key: 'OcoOrderid', label: 'OCO Order ID', width: 'min-w-[200px]', render: (value, row) => row?.OcoOrderid || <span className="text-zinc-400">--</span> },
    {
      key: 'EntryTradeDirection',
      label: 'Entry Trade Direction',
      width: 'min-w-[160px]',
      render: (value, row) => {
        if (!row?.EntryTradeDirection) return <span className="text-zinc-400">--</span>;
        const isBuy = row.EntryTradeDirection.toUpperCase() === 'BUY';
        return (
          <span 
            className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
              isBuy
                ? 'bg-green-100 text-green-700' 
                : 'bg-red-100 text-red-700'
            }`}
          >
            {row.EntryTradeDirection}
          </span>
        );
      },
    },
    {
      key: 'OCOTradeDirection',
      label: 'OCO Trade Direction',
      width: 'min-w-[160px]',
      render: (value, row) => {
        if (!row?.OCOTradeDirection) return <span className="text-zinc-400">--</span>;
        const isBuy = row.OCOTradeDirection.toUpperCase() === 'BUY';
        return (
          <span 
            className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
              isBuy
                ? 'bg-green-100 text-green-700' 
                : 'bg-red-100 text-red-700'
            }`}
          >
            {row.OCOTradeDirection}
          </span>
        );
      },
    },
    { 
      key: 'EntryTradePrice', 
      label: 'Entry Trade Price', 
      width: 'min-w-[150px]',
      render: (value, row) => (
        <span className="text-sm font-mono text-zinc-900">
          {row?.EntryTradePrice != null && row.EntryTradePrice !== 0 ? parseFloat(row.EntryTradePrice).toFixed(6) : '0.000000'}
        </span>
      )
    },
    { 
      key: 'OCOTradePrice', 
      label: 'OCO Trade Price', 
      width: 'min-w-[150px]',
      render: (value, row) => (
        <span className="text-sm font-mono text-zinc-900">
          {row?.OCOTradePrice != null && row.OCOTradePrice !== 0 ? parseFloat(row.OCOTradePrice).toFixed(6) : '0.000000'}
        </span>
      )
    },
    { 
      key: 'OCOTriggerPrice', 
      label: 'OCO Trigger Price', 
      width: 'min-w-[160px]',
      render: (value, row) => (
        <span className="text-sm font-mono text-zinc-900">
          {row?.OCOTriggerPrice != null && row.OCOTriggerPrice !== 0 ? parseFloat(row.OCOTriggerPrice).toFixed(6) : <span className="text-zinc-400">--</span>}
        </span>
      )
    },
    { 
      key: 'TokenBprice', 
      label: 'Token B Price', 
      width: 'min-w-[140px]',
      render: (value, row) => (
        <span className="text-sm font-mono text-zinc-900">
          {row?.TokenBprice != null && row.TokenBprice !== 0 ? parseFloat(row.TokenBprice).toFixed(6) : '0.000000'}
        </span>
      )
    },
    {
      key: 'orderside',
      label: 'Order Side',
      width: 'min-w-[120px]',
      render: (value, row) => (
        <span 
          className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-purple-100 text-purple-700"
        >
          {row?.orderside || 'entry'}
        </span>
      ),
    },
    {
      key: 'Tradeside',
      label: 'Trade Side',
      width: 'min-w-[120px]',
      render: (value, row) => {
        if (!row?.Tradeside) return <span className="text-zinc-400">--</span>;
        return (
          <span 
            className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-indigo-100 text-indigo-700"
          >
            {row.Tradeside}
          </span>
        );
      },
    },
    {
      key: 'OcoFilled',
      label: 'OCO Filled',
      width: 'min-w-[120px]',
      render: (value, row) => (
        <span 
          className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
            row?.OcoFilled === true || row?.OcoFilled === 'true' || row?.OcoFilled === 1
              ? 'bg-green-100 text-green-700' 
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          {row?.OcoFilled === true || row?.OcoFilled === 'true' || row?.OcoFilled === 1 ? 'Yes' : 'No'}
        </span>
      ),
    },
  ];

  // ==================== CSV EXPORT DATA ====================

  /**
   * Prepare data for CSV export - ALL fields from backend model
   */
  /**
   * ✅ CSV Export: Uses filteredData to export ALL filtered results (not paginated)
   * - Exports all data if no filters: 200 rows = 200, 20000 = 20000
   * - Exports only filtered data if filters applied (date, search, etc.)
   */
  const csvData = filteredData.map((order, index) => ({
    'S.No': index + 1,
    'Bot Name': order.Bot_name || '',
    'Token A Label': order.TokenALabel || '',
    'OCO Label': order.OcoLabel || '',
    'Token A Exchange': order.TokenAExchangeName || '',
    'Token B Exchange': order.TokenBExchangeName || '',
    'Price Source': order.priceSource || '',
    'Second Price Source': order.secondPriceSource || '',
    'Trade Account': order.TradeAccount || '',
    'Upside OCO Account': order.UpsideocoAccount || '',
    'Downside OCO Account': order.DownsideocoAccount || '',
    'UUID': order.uuid || '',
    'Trade A Symbol': order.TradeASymbol || '',
    'Trade B Symbol': order.TradeBSymbol || '',
    'Token A Quantity': order.TokenAQuantity || '0',
    'Token B Quantity': order.TokenBQuantity || '0',
    'Trade Type': order.Trade_type || '',
    'Entry Order ID': order.EntryOrderid || '',
    'OCO Order ID': order.OcoOrderid || '',
    'Entry Trade Direction': order.EntryTradeDirection || '',
    'OCO Trade Direction': order.OCOTradeDirection || '',
    'Entry Trade Price': order.EntryTradePrice || '0',
    'OCO Trade Price': order.OCOTradePrice || '0',
    'OCO Trigger Price': order.OCOTriggerPrice || '',
    'Token B Price': order.TokenBprice || '0',
    'Order Side': order.orderside || 'entry',
    'Trade Side': order.Tradeside || '',
    'OCO Filled': order.OcoFilled === true || order.OcoFilled === 'true' || order.OcoFilled === 1 ? 'Yes' : 'No',
    'User ID': order.Userid || '',
    'Bot ID': order.Botid || '',
    'Created At': order.createdAt ? new Date(order.createdAt).toLocaleString('en-GB') : '',
    'Updated At': order.updatedAt ? new Date(order.updatedAt).toLocaleString('en-GB') : '',
  }));

  const csvColumns = [
    'S.No', 'Agent Name', 'Token A Label', 'OCO Label', 'Token A Exchange', 'Token B Exchange',
    'Price Source', 'Second Price Source', 'Trade Account', 'Upside OCO Account', 'Downside OCO Account',
    'UUID', 'Trade A Symbol', 'Trade B Symbol', 'Token A Quantity', 'Token B Quantity',
    'Trade Type', 'Entry Order ID', 'OCO Order ID', 'Entry Trade Direction', 'OCO Trade Direction',
    'Entry Trade Price', 'OCO Trade Price', 'OCO Trigger Price', 'Token B Price',
    'Order Side', 'Trade Side', 'OCO Filled', 'User ID', 'Bot ID', 'Created At', 'Updated At'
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
        placeholder="Search orders, agents, exchanges, tokens, order IDs..."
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
            exportToCSV(csvData, csvColumns, 'oco_grid_order_book');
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
   * Table rows with serial numbers
   */
  const tableRows = paginatedData;

  // ==================== RENDER ====================

  if (loading) {
    return (
      <div className="space-y-6">
        <AutoPageHeader icon={MdBook} />
        <div className="flex items-center justify-center py-20">
          <div className="text-center">
            <div 
              className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 mb-4" 
              style={{ borderTopColor: theme.primary }}
            />
            <p className="text-sm text-zinc-600">Loading order book...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AutoPageHeader 
        icon={MdBook} 
        customTitle="OCO Grid Order Book"
        customSubtitle="View all OCO Grid orders with complete order details and trade information"
      />

      {/* Error Banner (if any) */}
      {error && (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 mb-1">Error Loading Order Book</p>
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

      {/* Data Table with Filters */}
      <div className="space-y-4">
        <TradingTable
          tabs={[{ id: 'all', label: 'All Orders', data: tableRows }]}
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
    </div>
  );
}
