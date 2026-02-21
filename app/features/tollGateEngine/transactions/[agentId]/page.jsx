'use client';

/**
 * ============================================
 * TOLL GATE ENGINE - TRANSACTION HISTORY
 * ============================================
 * 
 * Transaction history with:
 * - Exchange-like table design
 * - Real-time status indicators
 * - Advanced filtering and sorting
 */

import { useState, useEffect, useCallback, useMemo, use } from 'react';
import { useRouter } from 'next/navigation';
import { 
  MdHistory,
  MdRefresh,
  MdArrowUpward,
  MdArrowDownward,
  MdSearch,
  MdTrendingUp,
  MdTrendingDown,
  MdCheckCircle,
  MdCancel,
  MdSchedule,
  MdArrowBack,
  MdSwapVert
} from 'react-icons/md';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';

export default function TransactionsPage({ params }) {
  // Unwrap params using React.use()
  const resolvedParams = use(params);
  const agentId = resolvedParams.agentId;
  
  const { theme } = useTheme();
  const { showApiError } = useAlert();
  const router = useRouter();

  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [directionFilter, setDirectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'updatedAt', direction: 'desc' });
  const [agentInfo, setAgentInfo] = useState(null);
  const [agentReportSummary, setAgentReportSummary] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  /* -------------------------- FETCH TRANSACTIONS -------------------------- */
  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.getTollGateTransactions(agentId);
      // Filter to ensure only transactions for this agent are included
      const agentTransactions = (res?.Agenttranscations || []).filter(tx => {
        const txAgentId = tx.Agentid ? parseInt(tx.Agentid, 10) : null;
        const currentAgentId = agentId ? parseInt(agentId, 10) : null;
        return txAgentId === currentAgentId;
      });
      setTransactions(agentTransactions);
      
      // Get agent info
      if (agentTransactions.length > 0) {
        const tx = agentTransactions[0];
        setAgentInfo({
          name: tx.Agent_name,
          symbolA: tx.TradeASymbol,
          symbolB: tx.TradeBSymbol,
        });
      }
    } catch (err) {
      console.error('Error fetching transactions:', err);
      showApiError(err);
    } finally {
      setIsLoading(false);
    }
  }, [agentId, showApiError]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  /* -------------------------- FETCH AGENT TRADE SUMMARY (get_Agent_report stats) -------------------------- */
  const fetchAgentReportSummary = useCallback(async () => {
    if (!agentId) return;
    setReportLoading(true);
    try {
      const res = await api.getAgentTradeSummary(agentId);
      const summary = res?.tradeSummary ?? null;
      setAgentReportSummary(summary ? { ...summary, agentName: res?.agentName } : null);
    } catch (err) {
      setAgentReportSummary(null);
    } finally {
      setReportLoading(false);
    }
  }, [agentId]);

  useEffect(() => {
    fetchAgentReportSummary();
  }, [fetchAgentReportSummary]);

  /* -------------------------- SORTING -------------------------- */
  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  /* -------------------------- FILTERED & SORTED TRANSACTIONS -------------------------- */
  const filteredTransactions = useMemo(() => {
    let filtered = transactions.filter(tx => {
      const matchesSearch = !searchTerm || 
        tx.EntryOrderid?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.TradeASymbol?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tx.TradeBSymbol?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesDirection = directionFilter === 'all' || 
        tx.EntryTradeDirection?.toLowerCase() === directionFilter.toLowerCase();
      
      const matchesStatus = statusFilter === 'all' || 
        tx.EntryOrderStatus?.toLowerCase() === statusFilter.toLowerCase();
      
      return matchesSearch && matchesDirection && matchesStatus;
    });

    // Sort
    filtered.sort((a, b) => {
      let aVal = a[sortConfig.key];
      let bVal = b[sortConfig.key];

      // Handle dates
      if (sortConfig.key === 'createdAt' || sortConfig.key === 'updatedAt') {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }

      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();

      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [transactions, searchTerm, directionFilter, statusFilter, sortConfig]);

  /* -------------------------- STATS -------------------------- */
  const stats = useMemo(() => {
    const buys = transactions.filter(t =>
      t.EntryTradeDirection?.toLowerCase() === 'buy' ||
      t.TargetTradeDirection?.toLowerCase() === 'buy'
    );
    const sells = transactions.filter(t =>
      t.EntryTradeDirection?.toLowerCase() === 'sell' ||
      t.TargetTradeDirection?.toLowerCase() === 'sell'
    );
    const filled = transactions.filter(t =>
      t.EntryOrderStatus?.toLowerCase() === 'filled' ||
      t.TargetOrderStatus?.toLowerCase() === 'filled'
    );
    
    return {
      total: transactions.length,
      buys: buys.length,
      sells: sells.length,
      filled: filled.length,
      avgBuyPrice: buys.length > 0 ? buys.reduce((sum, t) => sum + (t.FilledEntryPrice || 0), 0) / buys.length : 0,
      avgSellPrice: sells.length > 0 ? sells.reduce((sum, t) => sum + (t.FilledEntryPrice || 0), 0) / sells.length : 0,
    };
  }, [transactions]);

  const SortIcon = ({ column }) => {
    if (sortConfig.key !== column) return <MdSwapVert className="w-3 h-3 inline ml-1 opacity-30" />;
    return sortConfig.direction === 'asc' 
      ? <MdArrowUpward className="w-3 h-3 inline ml-1" style={{ color: theme.primary }} />
      : <MdArrowDownward className="w-3 h-3 inline ml-1" style={{ color: theme.primary }} />;
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'filled':
        return <MdCheckCircle className="w-4 h-4 text-emerald-600" />;
      case 'canceled':
      case 'cancelled':
        return <MdCancel className="w-4 h-4 text-red-600" />;
      case 'open':
        return <MdSchedule className="w-4 h-4 text-amber-600" />;
      default:
        return <MdSchedule className="w-4 h-4 text-zinc-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'filled':
        return 'bg-emerald-100 text-emerald-700';
      case 'canceled':
      case 'cancelled':
        return 'bg-red-100 text-red-700';
      case 'open':
        return 'bg-amber-100 text-amber-700';
      default:
        return 'bg-zinc-100 text-zinc-600';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/features/tollGateEngine/transactions')}
              className="p-2 rounded-lg bg-white border border-slate-200 text-zinc-600 hover:bg-slate-50 transition-all shadow-sm"
            >
              <MdArrowBack className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <MdHistory className="w-6 h-6 text-green-600" />
                <h1 className="text-2xl font-bold text-zinc-800">Transaction History</h1>
              </div>
              {(agentInfo || agentReportSummary) && (
                <p className="text-sm text-zinc-500 mt-1">
                  {agentInfo
                    ? `${agentInfo.name} • ${agentInfo.symbolA} / ${agentInfo.symbolB}`
                    : agentReportSummary?.agentName || ''}
                  {agentReportSummary?.createdAt && (
                    <span className="text-zinc-400">
                      {' • '}Created: {new Date(agentReportSummary.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={fetchTransactions}
            className="h-10 px-4 rounded-lg bg-white border border-slate-200 text-zinc-600 hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
          >
            <MdRefresh className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Agent Stats: Duration, RTPs/hr, Volume */}
        {agentReportSummary && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100 shadow-sm">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Duration</p>
              <p className="text-xl font-bold text-indigo-700 mt-1">{agentReportSummary.duration ?? '-'}</p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 shadow-sm">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">RTPs/hr</p>
              <p className="text-xl font-bold text-emerald-700 font-mono mt-1">
                {agentReportSummary.rtpsPerHour != null ? Math.round(agentReportSummary.rtpsPerHour) : '-'}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-purple-50 border border-purple-100 shadow-sm">
              <p className="text-xs text-zinc-500 uppercase tracking-wider">Volume</p>
              <p className="text-xl font-bold text-purple-700 font-mono mt-1">
                {agentReportSummary.volume != null
                  ? `$${Number(agentReportSummary.volume).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : '-'}
              </p>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">Total</p>
            <p className="text-2xl font-bold text-zinc-800 mt-1">{stats.total}</p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">Buys</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{stats.buys}</p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">Sells</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{stats.sells}</p>
          </div>
          {/* <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">Filled</p>
            <p className="text-2xl font-bold mt-1" style={{ color: theme.primary }}>{stats.filled}</p>
          </div> 
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">Avg Buy</p>
            <p className="text-lg font-bold text-emerald-600 mt-1">
              {stats.avgBuyPrice > 0 ? `$${stats.avgBuyPrice.toFixed(2)}` : '-'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase tracking-wider">Avg Sell</p>
            <p className="text-lg font-bold text-red-600 mt-1">
              {stats.avgSellPrice > 0 ? `$${stats.avgSellPrice.toFixed(2)}` : '-'}
            </p>
          </div>  */}
        </div>

        {/* Agent Report Trade Summary (from get_Agent_report) */}
        <div className="mb-6 rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
          <h3 className="text-lg font-bold text-zinc-800 mb-4">Trade Summary</h3>
          {reportLoading ? (
            <div className="text-sm text-zinc-500">Loading...</div>
          ) : agentReportSummary ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-sm text-zinc-500">Round Trips</div>
                <div className="text-xl font-bold text-zinc-800 font-mono">{agentReportSummary.roundTripCount ?? '-'}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-sm text-zinc-500">Total PnL</div>
                <div className={`text-xl font-bold font-mono ${(agentReportSummary.totalPnl ?? 0) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {Number(agentReportSummary.totalPnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-sm text-zinc-500">RTP Sell Avg</div>
                <div className="text-base font-bold text-red-600 font-mono">
                  {agentReportSummary.roundTripSellAvgPrice != null ? Number(agentReportSummary.roundTripSellAvgPrice).toFixed(4) : '-'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-sm text-zinc-500">RTP Buy Avg</div>
                <div className="text-base font-bold text-blue-600 font-mono">
                  {agentReportSummary.roundTripBuyAvgPrice != null ? Number(agentReportSummary.roundTripBuyAvgPrice).toFixed(4) : '-'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-sm text-zinc-500">Entry Sells</div>
                <div className="text-xl font-bold text-red-600 font-mono">{agentReportSummary.entrySellsCount ?? '-'}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-sm text-zinc-500">Entry Buys</div>
                <div className="text-xl font-bold text-blue-600 font-mono">{agentReportSummary.entryBuysCount ?? '-'}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-sm text-zinc-500">Entry Sell Avg</div>
                <div className="text-base font-bold text-red-600 font-mono">
                  {agentReportSummary.entrySellAvgPrice != null ? Number(agentReportSummary.entrySellAvgPrice).toFixed(4) : '-'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50">
                <div className="text-sm text-zinc-500">Entry Buy Avg</div>
                <div className="text-base font-bold text-blue-600 font-mono">
                  {agentReportSummary.entryBuyAvgPrice != null ? Number(agentReportSummary.entryBuyAvgPrice).toFixed(4) : '-'}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-sm text-zinc-500">No report data for this agent.</div>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <MdSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search by order ID or symbol..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-12 pl-12 pr-4 rounded-xl bg-white border border-slate-200 text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all shadow-sm"
            />
          </div>
          <div className="flex gap-2">
            <select
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value)}
              className="h-12 px-4 rounded-xl bg-white border border-slate-200 text-zinc-800 focus:outline-none focus:border-blue-500 cursor-pointer shadow-sm"
            >
              <option value="all">All Directions</option>
              <option value="buy">Buy Only</option>
              <option value="sell">Sell Only</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-12 px-4 rounded-xl bg-white border border-slate-200 text-zinc-800 focus:outline-none focus:border-blue-500 cursor-pointer shadow-sm"
            >
              <option value="all">All Status</option>
              <option value="filled">Filled</option>
              <option value="open">Open</option>
              <option value="canceled">Canceled</option>
            </select>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div 
                  className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-slate-200 mb-4"
                  style={{ borderTopColor: theme.primary }}
                />
                <p className="text-sm text-zinc-500">Loading transactions...</p>
              </div>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64">
              <MdHistory className="w-16 h-16 text-zinc-300 mb-4" />
              <p className="text-lg text-zinc-500">No transactions found</p>
              <p className="text-sm text-zinc-400 mt-1">Transactions will appear here after the agent executes trades</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th 
                      className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('createdAt')}
                    >
                      Time <SortIcon column="createdAt" />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Symbols</th>
                    <th 
                      className="px-4 py-3 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('EntryTradeDirection')}
                    >
                      Entry <SortIcon column="EntryTradeDirection" />
                    </th>
                    <th 
                      className="px-4 py-3 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('EntryOrderType')}
                    >
                      Type <SortIcon column="EntryOrderType" />
                    </th>
                    <th 
                      className="px-4 py-3 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('TokenBQuantity')}
                    >
                      Quantity <SortIcon column="TokenBQuantity" />
                    </th>
                    <th 
                      className="px-4 py-3 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('EntryTradePrice')}
                    >
                      Order Price <SortIcon column="EntryTradePrice" />
                    </th>
                    <th 
                      className="px-4 py-3 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('FilledEntryPrice')}
                    >
                      Filled Price <SortIcon column="FilledEntryPrice" />
                    </th>
                    <th 
                      className="px-4 py-3 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer hover:text-blue-600 transition-colors"
                      onClick={() => handleSort('EntryOrderStatus')}
                    >
                      Status <SortIcon column="EntryOrderStatus" />
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Order ID</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wider">Target</th>
                    {/* <th className="px-4 py-3 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wider">Target Type</th> */}
                    <th className="px-4 py-3 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Target Order Price</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Target Filled Price</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wider">Target Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Target Order ID</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTransactions.map((tx, index) => (
                    <tr 
                      key={tx.id || index} 
                      className={`border-b border-slate-100 transition-all hover:bg-slate-50 group ${
                        index % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <span className="text-xs text-zinc-500">{formatDate(tx.createdAt)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium" style={{ color: theme.primary }}>{tx.TradeASymbol}</span>
                          <span className="text-zinc-400">/</span>
                          <span className="text-sm text-emerald-600 font-medium">{tx.TradeBSymbol}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                          tx.EntryTradeDirection?.toLowerCase() === 'buy'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {tx.EntryTradeDirection?.toLowerCase() === 'buy' ? (
                            <MdTrendingUp className="w-3 h-3" />
                          ) : (
                            <MdTrendingDown className="w-3 h-3" />
                          )}
                          {tx.EntryTradeDirection}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="text-xs text-zinc-500 bg-slate-100 px-2 py-1 rounded uppercase">
                          {tx.EntryOrderType || 'limit'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {tx.TokenBQuantity?.toFixed(4) || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-mono text-sm text-zinc-600">
                          ${tx.EntryTradePrice?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) || '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-mono text-sm font-bold ${
                          tx.FilledEntryPrice ? 'text-zinc-800' : 'text-zinc-400'
                        }`}>
                          {tx.FilledEntryPrice 
                            ? `$${tx.FilledEntryPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`
                            : '-'
                          }
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(tx.EntryOrderStatus)}`}>
                          {getStatusIcon(tx.EntryOrderStatus)}
                          {tx.EntryOrderStatus || 'unknown'}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-zinc-500 bg-slate-100 px-2 py-1 rounded group-hover:text-zinc-600 transition-colors cursor-pointer" title={tx.EntryOrderid}>
                          {tx.EntryOrderid?.slice(0, 16)}...
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {tx.TargetTradeDirection != null ? (
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                            tx.TargetTradeDirection?.toLowerCase() === 'buy'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {tx.TargetTradeDirection?.toLowerCase() === 'buy' ? (
                              <MdTrendingUp className="w-3 h-3" />
                            ) : (
                              <MdTrendingDown className="w-3 h-3" />
                            )}
                            {tx.TargetTradeDirection}
                          </span>
                        ) : (
                          <span className="text-zinc-400 text-xs">-</span>
                        )}
                      </td>
                      {/* <td className="px-4 py-3 text-center">
                        <span className="text-xs text-zinc-500 bg-slate-100 px-2 py-1 rounded uppercase">
                          {tx.TargetOrderType || '-'}
                        </span>
                      </td> */}
                      <td className="px-4 py-3 text-right">
                        <span className="font-mono text-sm text-zinc-600">
                          {tx.TargetTradePrice != null
                            ? `$${Number(tx.TargetTradePrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`
                            : '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className={`font-mono text-sm font-bold ${
                          tx.FilledtargetPrice ? 'text-zinc-800' : 'text-zinc-400' 
                        }`}>
                          {tx.FilledtargetPrice
                            ? `$${Number(tx.FilledtargetPrice).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}`
                            : '-'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {tx.TargetOrderStatus != null ? (
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${getStatusColor(tx.TargetOrderStatus)}`}>
                            {getStatusIcon(tx.TargetOrderStatus)}
                            {tx.TargetOrderStatus}
                          </span>
                        ) : (
                          <span className="text-zinc-400 text-xs">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {tx.TargetOrderid ? (
                          <span className="font-mono text-xs text-zinc-500 bg-slate-100 px-2 py-1 rounded group-hover:text-zinc-600 transition-colors cursor-pointer" title={tx.TargetOrderid}>
                            {tx.TargetOrderid?.slice(0, 16)}...
                          </span>
                        ) : (
                          <span className="text-zinc-400 text-xs">-</span>
                        )}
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
          <span>Showing {filteredTransactions.length} of {transactions.length} transactions</span>
          <span className="text-xs">Agent ID: {agentId}</span>
        </div>
      </div>
    </div>
  );
}
