'use client';

/**
 * ============================================
 * QUOTING ENGINE - ORDER BOOK
 * ============================================
 * 
 * Display open orders with clean UI
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  MdShowChart,
  MdRefresh,
  MdArrowUpward,
  MdArrowDownward,
  MdSearch,
  MdTrendingUp,
  MdTrendingDown,
  MdAutoGraph
} from 'react-icons/md';
import { AutoPageHeader } from '../../../components/ui';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';

export default function OrderBookPage() {
  const { theme } = useTheme();
  const { showApiError } = useAlert();

  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'updatedAt', direction: 'desc' });
  const [lastUpdate, setLastUpdate] = useState(null);

  /* -------------------------- FETCH ORDERS -------------------------- */
  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.getQuotingOpenOrders();
      setOrders(res?.OpenOrders || []);
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Error fetching orders:', err);
      showApiError(err);
    } finally {
      setIsLoading(false);
    }
  }, [showApiError]);

  useEffect(() => {
    fetchOrders();
    // Auto-refresh every 5 seconds
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  /* -------------------------- SORTING -------------------------- */
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  /* -------------------------- FILTERED & SORTED ORDERS -------------------------- */
  const filteredOrders = useMemo(() => {
    let filtered = orders.filter(order => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      return (
        order.Agent_name?.toLowerCase().includes(term) ||
        order.TradeASymbol?.toLowerCase().includes(term) ||
        order.TradeBSymbol?.toLowerCase().includes(term) ||
        order.EntryOrderid?.toLowerCase().includes(term)
      );
    });

    // Sort
    filtered.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [orders, searchTerm, sortConfig]);

  /* -------------------------- STATS -------------------------- */
  const stats = useMemo(() => ({
    total: orders.length,
    buys: orders.filter(o => o.EntryTradeDirection?.toLowerCase() === 'buy').length,
    sells: orders.filter(o => o.EntryTradeDirection?.toLowerCase() === 'sell').length,
  }), [orders]);

  const SortIcon = ({ column }) => {
    if (sortConfig.key !== column) return null;
    return sortConfig.direction === 'asc' 
      ? <MdArrowUpward className="w-4 h-4 inline ml-1" />
      : <MdArrowDownward className="w-4 h-4 inline ml-1" />;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <AutoPageHeader
            title="Order Book"
            subtitle="Real-time view of all open orders"
            icon={MdShowChart}
          />
          <div className="flex items-center gap-3">
            {lastUpdate && (
              <span className="text-xs text-zinc-500">
                Last update: {lastUpdate.toLocaleTimeString()}
              </span>
            )}
            <button
              onClick={fetchOrders}
              className="h-10 px-4 rounded-lg bg-white border border-slate-200 text-zinc-600 hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
            >
              <MdRefresh className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-zinc-500">Total Orders</p>
                <p className="text-3xl font-bold text-zinc-800 mt-1">{stats.total}</p>
              </div>
              <div 
                className="p-3 rounded-xl"
                style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
              >
                <MdShowChart className="w-6 h-6" style={{ color: theme.primary }} />
              </div>
            </div>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-zinc-500">Buy Orders</p>
                <p className="text-3xl font-bold text-emerald-600 mt-1">{stats.buys}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50">
                <MdTrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-zinc-500">Sell Orders</p>
                <p className="text-3xl font-bold text-red-600 mt-1">{stats.sells}</p>
              </div>
              <div className="p-3 rounded-xl bg-red-50">
                <MdTrendingDown className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <MdSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search by agent, symbol, or order ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-12 pl-12 pr-4 rounded-xl bg-white border border-slate-200 text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all shadow-sm"
            />
          </div>
        </div>

        {/* Orders Table */}
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          {isLoading && orders.length === 0 ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div 
                  className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-slate-200 mb-4"
                  style={{ borderTopColor: theme.primary }}
                />
                <p className="text-sm text-zinc-500">Loading orders...</p>
              </div>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64">
              <MdShowChart className="w-16 h-16 text-zinc-300 mb-4" />
              <p className="text-lg text-zinc-500">No open orders</p>
              <p className="text-sm text-zinc-400 mt-1">Orders will appear here when agents place them</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th 
                      className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('Agent_name')}
                    >
                      Agent <SortIcon column="Agent_name" />
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Exchange A</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Exchange B</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Account</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Symbol A</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Symbol B</th>
                    <th 
                      className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('TokenBQuantity')}
                    >
                      Quantity <SortIcon column="TokenBQuantity" />
                    </th>
                    <th 
                      className="px-6 py-4 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('EntryTradeDirection')}
                    >
                      Direction <SortIcon column="EntryTradeDirection" />
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Order ID</th>
                    <th 
                      className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('EntryTradePrice')}
                    >
                      Price <SortIcon column="EntryTradePrice" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order, index) => (
                    <tr 
                      key={order.id || index} 
                      className={`border-b border-slate-100 transition-all hover:bg-slate-50 ${
                        index % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div 
                            className="p-1.5 rounded-lg"
                            style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                          >
                            <MdAutoGraph className="w-4 h-4" style={{ color: theme.primary }} />
                          </div>
                          <span className="font-medium text-zinc-800">{order.Agent_name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-zinc-600">{order.TokenAExchangeName || '-'}</td>
                      <td className="px-6 py-4 text-sm text-zinc-600">{order.TokenBExchangeName || '-'}</td>
                      <td className="px-6 py-4 text-sm text-zinc-600">{order.TradeAccount || '-'}</td>
                      <td className="px-6 py-4">
                        <span 
                          className="px-2 py-1 rounded text-sm font-medium"
                          style={{ 
                            backgroundColor: `rgba(${theme.primaryRgb}, 0.1)`,
                            color: theme.primary
                          }}
                        >
                          {order.TradeASymbol}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-600 text-sm font-medium">
                          {order.TradeBSymbol}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-zinc-800">
                          {order.TokenBQuantity?.toFixed(4) || '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold uppercase ${
                          order.EntryTradeDirection?.toLowerCase() === 'buy'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {order.EntryTradeDirection?.toLowerCase() === 'buy' ? (
                            <MdTrendingUp className="w-3 h-3" />
                          ) : (
                            <MdTrendingDown className="w-3 h-3" />
                          )}
                          {order.EntryTradeDirection}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs text-zinc-500 bg-slate-100 px-2 py-1 rounded">
                          {order.EntryOrderid?.slice(0, 12)}...
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-lg font-bold text-zinc-800">
                          ${order.EntryTradePrice?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) || '-'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-between text-sm text-zinc-500">
          <span>Showing {filteredOrders.length} of {orders.length} orders</span>
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Auto-refreshing every 5 seconds
          </span>
        </div>
      </div>
    </div>
  );
}
