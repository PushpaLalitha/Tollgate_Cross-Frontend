'use client';

/**
 * ============================================
 * QUOTING ENGINE - LIVE BOOK
 * ============================================
 * 
 * Real-time orderbook visualization with:
 * - List of active agents to select
 * - Live bids and asks 
 * - Simulated bids and asks
 * - Transaction history with pagination
 */

import { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  MdShowChart,
  MdRefresh,
  MdPlayArrow,
  MdPause,
  MdAutoGraph,
  MdSpeed,
  MdArrowBack,
  MdHistory,
  MdChevronLeft,
  MdChevronRight,
  MdFirstPage,
  MdLastPage,
  MdCalculate,
  MdSearch,
  MdTrendingUp,
  MdTrendingDown,
  MdCheckCircle,
  MdCancel,
  MdSchedule,
  MdSwapVert,
  MdArrowUpward,
  MdArrowDownward
} from 'react-icons/md';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';

/* -------------------------------------------------------------------------- */
/*  TRANSACTION SUMMARY COMPONENT                                              */
/* -------------------------------------------------------------------------- */
const TransactionSummary = ({ snapshot, selectedAgent }) => {
  const [tradeSummary, setTradeSummary] = useState(null);
  const [agentReportSummary, setAgentReportSummary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [tradeRefreshInterval] = useState(15000);

  const fetchTradeSummary = useCallback(async () => {
    if (!selectedAgent) return;
    setLoading(true);
    const agentName = selectedAgent.Agent_name;
    try {
      const res = await api.getTradeSummary(agentName);
      setTradeSummary(res || null);
    } catch (err) {
      setTradeSummary(null);
    } finally {
      setLoading(false);
    }
  }, [selectedAgent]);

  const fetchAgentReportSummary = useCallback(async () => {
    if (!selectedAgent?.Agentid) return;
    setLoadingReport(true);
    try {
      const res = await api.getAgentTradeSummary(String(selectedAgent.Agentid));
      setAgentReportSummary(res?.tradeSummary ?? null);
    } catch (err) {
      setAgentReportSummary(null);
    } finally {
      setLoadingReport(false);
    }
  }, [selectedAgent]);

  useEffect(() => {
    if (!selectedAgent) {
      setTradeSummary(null);
      setAgentReportSummary(null);
      return;
    }
    fetchTradeSummary();
    fetchAgentReportSummary();
  }, [selectedAgent, fetchTradeSummary, fetchAgentReportSummary]);

  useEffect(() => {
    if (!selectedAgent) return;
    const id = setInterval(() => {
      fetchTradeSummary();
      fetchAgentReportSummary();
    }, tradeRefreshInterval);
    return () => clearInterval(id);
  }, [selectedAgent, tradeRefreshInterval, fetchTradeSummary, fetchAgentReportSummary]);

  const formatNum = (v, digits = 2) => {
    if (v === null || v === undefined) return '-';
    const n = Number(v);
    if (isNaN(n)) return '-';
    return n.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  };

  const report = agentReportSummary;

  return (
    <div className="mt-6 rounded-2xl bg-white border border-slate-200 shadow-sm p-6">
      {/* Trade Summary (Agent Report) - Highlighted, prominent */}
      <div className="mb-6">
        <h3 className="text-lg font-bold text-zinc-800 mb-4">Trade Summary</h3>
        {/* <p className="text-xs text-zinc-500 mb-4">Round-trips (entry + target filled), PnL, and open entry stats.</p> */}
        {loadingReport ? (
          <div className="text-sm text-zinc-500">Loading...</div>
        ) : report ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-sm text-zinc-500">Round Trips</div>
              <div className="text-xl font-bold text-zinc-800 font-mono">{report.roundTripCount ?? '-'}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-sm text-zinc-500">Total PnL</div>
              <div className={`text-xl font-bold font-mono ${(report.totalPnl ?? 0) >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {report.totalPnl != null ? Number(report.totalPnl).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 }) : '-'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-sm text-zinc-500">RTP Sell Avg</div>
              <div className="text-base font-bold text-red-600 font-mono">
                {report.roundTripSellAvgPrice != null ? Number(report.roundTripSellAvgPrice).toFixed(4) : '-'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-sm text-zinc-500">RTP Buy Avg</div>
              <div className="text-base font-bold text-blue-600 font-mono">
                {report.roundTripBuyAvgPrice != null ? Number(report.roundTripBuyAvgPrice).toFixed(4) : '-'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-sm text-zinc-500">Entry Sells</div>
              <div className="text-xl font-bold text-red-600 font-mono">{report.entrySellsCount ?? '-'}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-sm text-zinc-500">Entry Buys</div>
              <div className="text-xl font-bold text-blue-600 font-mono">{report.entryBuysCount ?? '-'}</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-sm text-zinc-500">Entry Sell Avg</div>
              <div className="text-base font-bold text-red-600 font-mono">
                {report.entrySellAvgPrice != null ? Number(report.entrySellAvgPrice).toFixed(4) : '-'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-sm text-zinc-500">Entry Buy Avg</div>
              <div className="text-base font-bold text-blue-600 font-mono">
                {report.entryBuyAvgPrice != null ? Number(report.entryBuyAvgPrice).toFixed(4) : '-'}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-sm text-zinc-500">No report data for this agent.</div>
        )}
      </div>

      {/* Average Prices, Entry Price and Total Quantities - small boxes, subdued */}
      <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-4">
        <div className="flex items-center gap-2 p-2 rounded-lg bg-blue-50/70 border border-slate-100">
          <MdShowChart className="w-4 h-4 text-blue-600" />
          <div className="text-xs">
            <div className="text-zinc-500 font-large">Average Prices</div>
            {loading ? (
              <div className="text-zinc-400">Loading...</div>
            ) : (
              <div className="flex gap-3 mt-0.5 font-mono">
                <span className="text-blue-600 font-large">Buy VWAP : {formatNum(tradeSummary?.buyVWAP, 4)}</span>
                <span className="text-red-600 font-large">Sell VWAP : {formatNum(tradeSummary?.sellVWAP, 4)}</span>
              </div>
            )}
          </div>
        </div>
        {snapshot?.entryPrice != null && (
          <div className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50/70 border border-slate-100">
            <MdShowChart className="w-4 h-4 text-emerald-600" />
            <div className="text-xs">
              <div className="text-zinc-500 font-medium">Entry Price</div>
              <div className="font-mono font-bold text-emerald-700 mt-0.5">
                {formatNum(snapshot.entryPrice, 6)}
              </div>
            </div>
          </div>
        )}
        <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-50/70 border border-slate-100">
          <MdCalculate className="w-4 h-4 text-amber-600" />
          <div className="text-xs">
            <div className="text-zinc-500 font-medium">Total Quantities</div>
            {loading ? (
              <div className="text-zinc-400">Loading...</div>
            ) : (
              <div className="flex gap-3 mt-0.5 font-mono">
                <span className="text-emerald-600 font-medium">Buy Qty {formatNum(tradeSummary?.buyQty, 2)}</span>
                <span className="text-red-600 font-medium">Sell Qty {formatNum(tradeSummary?.sellQty, 2)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  EXCHANGE-STYLE ORDER BOOK COMPONENT                                        */
/* -------------------------------------------------------------------------- */
const formatExchangeName = (name) => {
  if (!name) return '';
  const n = String(name).toLowerCase();
  if (n === 'hyperliquid') return 'Hyperliquid';
  if (n === 'binance' || n === 'binancefut' || n === 'binancecoinm') return 'Binance';
  if (n === 'deribit') return 'Deribit';
  if (n === 'apexperp') return 'Apex';
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
};

const ExchangeOrderBook = ({ title, symbol, exchangeName, bids = [], asks = [], mid, spread, isSimulated = false }) => {
  const processedAsks = useMemo(() => {
    const parsed = asks.slice(0, 15).map(item => {
      if (Array.isArray(item)) {
        return { price: parseFloat(item[0]), qty: parseFloat(item[1]) };
      }
      return { 
        price: parseFloat(item.price || item.px || 0), 
        qty: parseFloat(item.qty || item.size || item.sz || 0) 
      };
    });
    return parsed.sort((a, b) => b.price - a.price);
  }, [asks]);

  const processedBids = useMemo(() => {
    const parsed = bids.slice(0, 15).map(item => {
      if (Array.isArray(item)) {
        return { price: parseFloat(item[0]), qty: parseFloat(item[1]) };
      }
      return { 
        price: parseFloat(item.price || item.px || 0), 
        qty: parseFloat(item.qty || item.size || item.sz || 0) 
      };
    });
    return parsed.sort((a, b) => b.price - a.price);
  }, [bids]);

  const maxQty = useMemo(() => {
    const allQtys = [...processedAsks, ...processedBids].map(o => o.qty);
    return Math.max(...allQtys, 1);
  }, [processedAsks, processedBids]);

  const formatPrice = (price) => {
    const num = parseFloat(price);
    if (price === null || price === undefined || isNaN(num)) return '-';
    if (num >= 1000) return num.toFixed(2);
    if (num >= 1) return num.toFixed(4);
    return num.toFixed(6);
  };

  const formatQty = (qty) => {
    const num = parseFloat(qty);
    if (qty === null || qty === undefined || isNaN(num)) return '-';
    if (num >= 1000) return num.toFixed(2);
    return num.toFixed(4);
  };

  const headerBg = isSimulated ? 'bg-purple-50' : 'bg-blue-50';
  const headerBorder = isSimulated ? 'border-purple-100' : 'border-blue-100';
  const midBg = isSimulated ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700';

  return (
    <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-lg">
      <div className={`px-5 py-4 ${headerBg} border-b ${headerBorder}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {isSimulated ? (
              <MdSpeed className="w-6 h-6 text-purple-400" />
            ) : (
              <MdShowChart className="w-6 h-6 text-blue-600" />
            )}
            <div>
              <h3 className="text-md font-bold text-zinc-500 uppercase tracking-wide">{title}</h3>
              <p className="text-base font-bold text-zinc-800 mt-0.5">
                {exchangeName && symbol
                  ? <><span className="text-zinc-900">{formatExchangeName(exchangeName)}</span> <span className="text-zinc-700 font-normal">•</span> <span className="text-zinc-900 font-mono">{symbol}</span></>
                  : exchangeName
                    ? <span className="text-zinc-900">{formatExchangeName(exchangeName)}</span>
                    : symbol ? <span className="text-zinc-700 font-mono">{symbol}</span> : ''
                }
              </p>
            </div>
          </div>
          <div className={`px-4 py-2 rounded-lg font-mono font-bold ${midBg}`}>
            {isSimulated ? 'Fair' : 'Mid'}: {formatPrice(mid)}
          </div>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        <div className="grid grid-cols-2 px-5 py-2 bg-slate-50 text-xs font-bold uppercase tracking-wider text-zinc-500">
          <span className="text-center">Price</span>
          <span className="text-right">Qty</span>
        </div>

        <div className="divide-y divide-slate-50">
          {processedAsks.length > 0 ? (
            processedAsks.map((order, index) => {
              const depthPercent = (order.qty / maxQty) * 100;
              return (
                <div 
                  key={`ask-${index}`} 
                  className="relative grid grid-cols-2 px-5 py-2.5 hover:bg-red-50/50 transition-colors"
                >
                  <div 
                    className="absolute right-0 top-0 bottom-0 bg-red-100/60 transition-all duration-300"
                    style={{ width: `${Math.min(depthPercent, 100)}%` }}
                  />
                  <span className="relative z-10 font-mono text-sm font-semibold text-red-600 text-center">
                    {formatPrice(order.price)}
                  </span>
                  <span className="relative z-10 font-mono text-sm text-zinc-700 text-right">
                    {formatQty(order.qty)}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="px-5 py-4 text-center text-zinc-400 text-sm">No asks</div>
          )}
        </div>

        <div className="px-5 py-3 bg-gradient-to-r from-slate-50 via-white to-slate-50 flex items-center justify-center gap-4">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
          <span className="text-xs font-medium text-zinc-500">
            Mid: <span className="font-mono font-bold text-zinc-700">{formatPrice(mid)}</span>
            {/* {spread !== null && spread !== undefined && (
              <> | spread: <span className="font-mono font-bold text-amber-600">{formatPrice(spread)}</span></>
            )} */}
          </span>
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300 to-transparent" />
        </div>

        <div className="divide-y divide-slate-50">
          {processedBids.length > 0 ? (
            processedBids.map((order, index) => {
              const depthPercent = (order.qty / maxQty) * 100;
              return (
                <div 
                  key={`bid-${index}`} 
                  className="relative grid grid-cols-2 px-5 py-2.5 hover:bg-emerald-50/50 transition-colors"
                >
                  <div 
                    className="absolute right-0 top-0 bottom-0 bg-emerald-100/60 transition-all duration-300"
                    style={{ width: `${Math.min(depthPercent, 100)}%` }}
                  />
                  <span className="relative z-10 font-mono text-sm font-semibold text-emerald-600 text-center">
                    {formatPrice(order.price)}
                  </span>
                  <span className="relative z-10 font-mono text-sm text-zinc-700 text-right">
                    {formatQty(order.qty)}
                  </span>
                </div>
              );
            })
          ) : (
            <div className="px-5 py-4 text-center text-zinc-400 text-sm">No bids</div>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  ACTIVE AGENTS GRID                                                         */
/* -------------------------------------------------------------------------- */
const ActiveAgentsGrid = ({ agents, onSelectAgent, theme }) => {
  const activeAgents = useMemo(() => 
    agents.filter(a => a.Agent_status === 'Active'), 
    [agents]
  );

  if (activeAgents.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4">
        <div className="p-6 rounded-full bg-slate-100 mb-6">
          <MdAutoGraph className="w-16 h-16 text-zinc-300" />
        </div>
        <h3 className="text-xl font-semibold text-zinc-700 mb-2">No Active Agents</h3>
        <p className="text-zinc-500 text-center max-w-md">
          There are no active toll gate agents at the moment. Start an agent to view live order book data.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {activeAgents.map((agent) => (
        <button
          key={agent.Agentid}
          onClick={() => onSelectAgent(agent)}
          className="group p-5 rounded-2xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all text-left"
        >
          <div className="flex items-start justify-between mb-4">
            <div 
              className="p-3 rounded-xl transition-colors"
              style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
            >
              <MdAutoGraph className="w-6 h-6" style={{ color: theme.primary }} />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-medium text-emerald-600">Active</span>
            </div>
          </div>
          
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-bold text-lg text-zinc-800 group-hover:text-blue-600 transition-colors">
              {agent.Agent_name}
            </h3>
            <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
              (agent.Agent_type).toLowerCase() === 'static' 
                ? 'bg-amber-100 text-amber-700' 
                : (agent.Agent_type) === 'dynamicV2' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
            }`}>
              {(agent.Agent_type) === 'static' ? 'Standard' : (agent.Agent_type) === 'dynamicV2' ? 'Dynamic V2' : 'Dynamic'}
            </span>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500">Token A</span>
              <span className="font-medium" style={{ color: theme.primary }}>{agent.TradeASymbol}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500">Token B</span>
              <span className="font-medium text-emerald-600">{agent.TradeBSymbol}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-500">Account</span>
              <span className="font-medium text-zinc-700">{agent.TradeAccount}</span>
            </div>
            {(agent.asktargetspread != null || agent.bidtargetspread != null) && (
              <>
                {agent.asktargetspread != null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Ask Target Spread</span>
                    <span className="font-medium text-zinc-700 font-mono">{Number(agent.asktargetspread).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</span>
                  </div>
                )}
                {agent.bidtargetspread != null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Bid Target Spread</span>
                    <span className="font-medium text-zinc-700 font-mono">{Number(agent.bidtargetspread).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</span>
                  </div>
                )}
              </>
            )}
            {(agent.revbidDirection != null || agent.revaskDirection != null || agent.RevBidtickspace != null || agent.RevAsktickspace != null) && (
              <>
                {agent.revbidDirection != null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Rev Bid Direction</span>
                    <span className="font-medium text-zinc-700 capitalize">{agent.revbidDirection}</span>
                  </div>
                )}
                {agent.revaskDirection != null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Rev Ask Direction</span>
                    <span className="font-medium text-zinc-700 capitalize">{agent.revaskDirection}</span>
                  </div>
                )}
                {agent.RevBidtickspace != null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Rev Bid Tick Space</span>
                    <span className="font-medium text-zinc-700 font-mono">{Number(agent.RevBidtickspace).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</span>
                  </div>
                )}
                {agent.RevAsktickspace != null && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Rev Ask Tick Space</span>
                    <span className="font-medium text-zinc-700 font-mono">{Number(agent.RevAsktickspace).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })}</span>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-zinc-400">
              {agent.TokenAExchangeName} → {agent.TokenBExchangeName}
            </span>
            <span 
              className="text-xs font-medium px-2 py-1 rounded-full"
              style={{ 
                backgroundColor: `rgba(${theme.primaryRgb}, 0.1)`,
                color: theme.primary
              }}
            >
              View Live Book →
            </span>
          </div>
        </button>
      ))}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  TRANSACTIONS SECTION (reuse Transactions page layout)                      */
/* -------------------------------------------------------------------------- */
const TransactionsSection = ({ agentId, theme }) => {
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [directionFilter, setDirectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'updatedAt', direction: 'desc' });
  const [agentInfo, setAgentInfo] = useState(null);

  /* Fetch transactions for agent (same shape as transactions page) */
  const fetchTransactions = useCallback(async () => {
    if (!agentId) return;
    setIsLoading(true);
    try {
      const res = await api.getTollGateTransactions(agentId);
      console.debug('getTollGateTransactions response for', agentId, res);
      // Combine possible response shapes to ensure we include all returned transactions
      // Filter to ensure only transactions for this agent are included
      const combined = [
        ...(res?.Agenttranscations || []),
        ...(res?.transactions || []),
      ].filter(Boolean).filter(tx => {
        // Ensure transaction belongs to the selected agent
        const txAgentId = tx.Agentid ? parseInt(tx.Agentid, 10) : null;
        const currentAgentId = agentId ? parseInt(agentId, 10) : null;
        return txAgentId === currentAgentId;
      });
      setTransactions(combined);
      if (res?.Agenttranscations?.length > 0) {
        const tx = res.Agenttranscations[0];
        setAgentInfo({
          name: tx.Agent_name,
          symbolA: tx.TradeASymbol,
          symbolB: tx.TradeBSymbol,
        });
      }
    } catch (err) {
      console.error('Error fetching transactions:', err);
    } finally {
      setIsLoading(false);
    }
  }, [agentId]);

  // Initial fetch when agent changes
  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!agentId) return;
    
    const interval = setInterval(() => {
      fetchTransactions();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [agentId, fetchTransactions]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const filteredTransactions = useMemo(() => {
    // First, ensure we only show transactions for the selected agent
    let filtered = transactions.filter(tx => {
      // Filter by Agentid to ensure only this agent's transactions are shown
      const txAgentId = tx.Agentid ? parseInt(tx.Agentid, 10) : null;
      const currentAgentId = agentId ? parseInt(agentId, 10) : null;
      if (txAgentId !== currentAgentId) {
        return false;
      }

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

  // Pagination state for transactions table
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedTransactions = filteredTransactions.slice(startIndex, startIndex + itemsPerPage);

  useEffect(() => {
    // Reset to first page when filters or transactions change
    setCurrentPage(1);
  }, [transactions, searchTerm, directionFilter, statusFilter]);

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

  if (isLoading) {
    return (
      <div className="mt-8 p-8 rounded-2xl bg-white border border-slate-200 shadow-sm">
        <div className="flex items-center justify-center py-8">
          <div
            className="animate-spin rounded-full h-8 w-8 border-4 border-slate-200"
            style={{ borderTopColor: theme.primary }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-8 rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-100">
              <MdHistory className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-zinc-800">Transaction History</h3>
              <p className="text-xs text-zinc-500">{transactions.length} total transactions</p>
            </div>
          </div>
        </div>
      </div>

      {/* If no transactions */}
      {transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12">
          <MdHistory className="w-12 h-12 text-zinc-300 mb-3" />
          <p className="text-zinc-500">No transactions yet</p>
        </div>
      ) : (
        <div>
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 p-6">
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
            </div> */}
          </div>

          {/* Filters */}
          <div className="px-6 pb-4">
            <div className="flex flex-col md:flex-row gap-4 mb-4">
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
          </div>

          {/* Transactions Table */}
          <div className="overflow-x-auto px-6 pb-6">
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
                {paginatedTransactions.map((tx, index) => (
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
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <div className="text-sm text-zinc-500">
                Showing {Math.min(startIndex + 1, filteredTransactions.length)} - {Math.min(startIndex + itemsPerPage, filteredTransactions.length)} of {filteredTransactions.length}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <MdFirstPage className="w-5 h-5 text-zinc-600" />
                </button>
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <MdChevronLeft className="w-5 h-5 text-zinc-600" />
                </button>

                {/* Page Numbers (1,2,3,...) */}
                <div className="flex items-center gap-1 mx-2">
                  {(
                    totalPages <= 20
                      ? Array.from({ length: totalPages }, (_, i) => i + 1)
                      : // fallback to adaptive when too many pages
                        Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          return pageNum;
                        })
                  ).map((pageNum) => (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-9 h-9 rounded-lg text-sm font-medium transition-all ${
                        currentPage === pageNum 
                          ? 'text-white shadow-sm' 
                          : 'text-zinc-600 hover:bg-white border border-transparent hover:border-slate-200'
                      }`}
                      style={currentPage === pageNum ? { backgroundColor: theme.primary } : {}}
                    >
                      {pageNum}
                    </button>
                  ))}
                  {totalPages > 20 && <span className="text-sm text-zinc-400 px-2">...</span>}
                </div>

                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <MdChevronRight className="w-5 h-5 text-zinc-600" />
                </button>
                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg hover:bg-white border border-transparent hover:border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                >
                  <MdLastPage className="w-5 h-5 text-zinc-600" />
                </button>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="mt-6 px-6 pb-6 flex items-center justify-between text-sm text-zinc-500">
            <span>Showing {filteredTransactions.length} of {transactions.length} transactions</span>
            <span className="text-xs">Agent ID: {agentId}</span>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  MAIN CONTENT COMPONENT                                                    */
/* -------------------------------------------------------------------------- */
function LiveBookContent() {
  const { theme } = useTheme();
  const searchParams = useSearchParams();
  
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [snapshot, setSnapshot] = useState(null);
  const [agentStats, setAgentStats] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  // Refresh every 3 seconds (Refresh option commented out)
  const refreshInterval = 3000;
  const [isAgentsLoading, setIsAgentsLoading] = useState(true);

  /* -------------------------- FETCH AGENTS LIST -------------------------- */
  useEffect(() => {
    const fetchAgents = async () => {
      setIsAgentsLoading(true);
      try {
        const res = await api.getTollGateAgents();
        const agentsList = res?.Agents || [];
        setAgents(agentsList);
        
        // Check if agent is specified in URL
        const agentFromUrl = searchParams.get('agent');
        if (agentFromUrl) {
          const foundAgent = agentsList.find(a => a.Agent_name === agentFromUrl);
          if (foundAgent) {
            setSelectedAgent(foundAgent);
          }
        }
      } catch (err) {
        console.error('Error fetching agents:', err);
      } finally {
        setIsAgentsLoading(false);
      }
    };
    fetchAgents();
  }, [searchParams]);

  /* -------------------------- FETCH SNAPSHOT -------------------------- */
  const fetchSnapshot = useCallback(async () => {
    if (!selectedAgent || isPaused) return;
    
    try {
      const res = await api.getTollGateSnapshot(selectedAgent.Agent_name);
      setSnapshot(res);
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Error fetching snapshot:', err);
    } finally {
      setIsLoading(false);
    }
  }, [selectedAgent, isPaused]);

  // Initial load
  useEffect(() => {
    if (selectedAgent) {
      setIsLoading(true);
      fetchSnapshot();
    }
  }, [selectedAgent, fetchSnapshot]);

  // Auto-refresh
  useEffect(() => {
    if (!selectedAgent || isPaused) return;
    
    const interval = setInterval(fetchSnapshot, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchSnapshot, refreshInterval, selectedAgent, isPaused]);

  /* -------------------------- FETCH AGENT STATS (duration, createdAt, rtpsPerHour, volume) -------------------------- */
  useEffect(() => {
    if (!selectedAgent?.Agentid) {
      setAgentStats(null);
      return;
    }
    const fetchStats = async () => {
      try {
        const res = await api.getAgentTradeSummary(String(selectedAgent.Agentid));
        setAgentStats(res?.tradeSummary ?? null);
      } catch {
        setAgentStats(null);
      }
    };
    fetchStats();
    const interval = setInterval(fetchStats, 15000);
    return () => clearInterval(interval);
  }, [selectedAgent?.Agentid]);

  // Build title
  const pageTitle = useMemo(() => {
    if (!snapshot?.livesymbol && !snapshot?.simsymbol) return 'Live Order Book';
    return `${snapshot?.livesymbol || ''} Vs ${snapshot?.simsymbol || ''} Toll Gate Engine`;
  }, [snapshot]);

  /* -------------------------- RENDER AGENTS LIST -------------------------- */
  if (!selectedAgent) {
    return (
      <div className="p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-zinc-800">Live Order Book</h1>
          <p className="text-zinc-500 mt-1">Select an active agent to view real-time order book data</p>
        </div>

        {isAgentsLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="text-center">
              <div 
                className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-200 mb-4"
                style={{ borderTopColor: theme.primary }}
              />
              <p className="text-sm text-zinc-500">Loading agents...</p>
            </div>
          </div>
        ) : (
          <ActiveAgentsGrid 
            agents={agents} 
            onSelectAgent={setSelectedAgent}
            theme={theme}
          />
        )}
      </div>
    );
  }

  /* -------------------------- RENDER ORDER BOOK VIEW -------------------------- */
  return (
    <div className="flex flex-col gap-6">
      <div className="p-6">
        {/* Back Button & Title */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => {
              setSelectedAgent(null);
              setSnapshot(null);
            }}
            className="p-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <MdArrowBack className="w-5 h-5 text-zinc-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-zinc-800">{pageTitle}</h1>
            <p className="text-sm text-zinc-500">
              {selectedAgent.Agent_name}
              {agentStats?.createdAt && (
                <span className="text-zinc-400"> • Created: {new Date(agentStats.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
              )}
            </p>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4">
            {/* Agent Info */}
            <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-slate-50 border border-slate-200">
              <MdAutoGraph className="w-5 h-5" style={{ color: theme.primary }} />
              <div>
                <p className="text-xs text-zinc-500">Agent</p>
                <p className="font-semibold text-zinc-800">{selectedAgent.Agent_name}</p>
              </div>
            </div>

            {/* Agent Stats: Duration, RTPs/hr, Volume */}
            {agentStats && (
              <>
                <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-indigo-50 border border-indigo-100">
                  <MdSchedule className="w-5 h-5 text-indigo-600" />
                  <div>
                    <p className="text-xs text-zinc-500">Duration</p>
                    <p className="font-semibold text-indigo-700">{agentStats.duration || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-emerald-50 border border-emerald-100">
                  <MdSpeed className="w-5 h-5 text-emerald-600" />
                  <div>
                    <p className="text-xs text-zinc-500">RTPs/hr</p>
                    <p className="font-semibold text-emerald-700 font-mono">
                      {agentStats.rtpsPerHour != null ? Math.round(agentStats.rtpsPerHour) : '-'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-purple-50 border border-purple-100">
                  <MdTrendingUp className="w-5 h-5 text-purple-600" />
                  <div>
                    <p className="text-xs text-zinc-500">Volume</p>
                    <p className="font-semibold text-purple-700 font-mono">
                      {agentStats.volume != null
                        ? `$${Number(agentStats.volume).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : '-'}
                    </p>
                  </div>
                </div>
              </>
            )}

            {/* Refresh Interval - commented out, fixed at 3 seconds
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-zinc-600">Refresh:</label>
              <select
                value={refreshInterval}
                onChange={(e) => setRefreshInterval(parseInt(e.target.value))}
                className="h-10 px-3 rounded-lg bg-slate-50 border border-slate-200 text-zinc-800 focus:outline-none focus:border-blue-500 cursor-pointer text-sm"
              >
                <option value="500">500ms</option>
                <option value="1000">1s</option>
                <option value="2000">2s</option>
                <option value="3000">3s</option>
                <option value="5000">5s</option>
              </select>
            </div>
            */}
          </div>

          <div className="flex items-center gap-3">
            {/* Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100">
              <span className={`w-2 h-2 rounded-full ${!isPaused ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'}`} />
              <span className="text-xs font-medium text-zinc-600">
                {isPaused ? 'Paused' : 'Live'}
              </span>
            </div>

            {lastUpdate && (
              <span className="text-xs text-zinc-500">
                Updated: {lastUpdate.toLocaleTimeString()}
              </span>
            )}

            {/* Pause/Play */}
            <button
              onClick={() => setIsPaused(!isPaused)}
              className={`h-9 px-4 rounded-lg border transition-all flex items-center gap-2 text-sm font-medium ${
                isPaused 
                  ? 'bg-emerald-500 border-emerald-500 text-white hover:bg-emerald-600' 
                  : 'bg-white border-slate-200 text-zinc-600 hover:bg-slate-50'
              }`}
            >
              {isPaused ? <MdPlayArrow className="w-4 h-4" /> : <MdPause className="w-4 h-4" />}
              {isPaused ? 'Resume' : 'Pause'}
            </button>

            {/* Manual Refresh */}
            <button
              onClick={fetchSnapshot}
              className="h-9 w-9 rounded-lg bg-white border border-slate-200 text-zinc-600 hover:bg-slate-50 transition-all flex items-center justify-center"
            >
              <MdRefresh className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && !snapshot ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div 
                className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-200 mb-4"
                style={{ borderTopColor: theme.primary }}
              />
              <p className="text-sm text-zinc-500">Loading order book...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Order Books Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Source Order Book */}
              <ExchangeOrderBook
                title="Source OrderBook"
                symbol={snapshot?.livesymbol}
                exchangeName={snapshot?.sourceExchange}
                bids={snapshot?.livebids || []}
                asks={snapshot?.liveasks || []}
                mid={snapshot?.mid}
                spread={snapshot?.livespread}
                isSimulated={false}
              />

              {/* Target Exchange Order Book */}
              <ExchangeOrderBook
                title="Target Exchange OrderBook"
                symbol={snapshot?.simsymbol}
                exchangeName={snapshot?.targetExchange}
                bids={snapshot?.simbids || []}
                asks={snapshot?.simasks || []}
                mid={snapshot?.xFair}
                spread={snapshot?.spread}
                isSimulated={true}
              />
            </div>

            {/* Transaction Summary (Buy vs Sell) */}
            <TransactionSummary snapshot={snapshot} selectedAgent={selectedAgent} />

            {/* Legend */}
            <div className="mt-6 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center gap-8">
              <div className="flex items-center gap-2">
                <div className="w-4 h-3 bg-emerald-200 rounded" />
                <span className="text-xs text-zinc-600 font-medium">Bids (Buy)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-3 bg-red-200 rounded" />
                <span className="text-xs text-zinc-600 font-medium">Asks (Sell)</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs text-zinc-600 font-medium">Live Updates</span>
              </div>
            </div>

            {/* Transactions Section */}
            <TransactionsSection agentId={selectedAgent.Agentid} theme={theme} />
          </>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  MAIN EXPORT WITH SUSPENSE                                                 */
/* -------------------------------------------------------------------------- */
export default function LiveBookPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-slate-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-500">Loading live book...</p>
        </div>
      </div>
    }>
      <LiveBookContent />
    </Suspense>
  );
}
