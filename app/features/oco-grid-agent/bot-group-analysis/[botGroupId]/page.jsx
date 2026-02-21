'use client';

/**
 * ============================================
 * BOT GROUP ANALYSIS - VISUAL TIMELINE DASHBOARD
 * ============================================
 * 
 * Comprehensive visual analysis of parent → child bot lifecycle
 * with timeline, wave indicators, RTP/OCO/PnL metrics
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams, useParams } from 'next/navigation';
import { useTheme } from '@/app/contexts/ThemeContext';
import { api } from '@/app/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MdArrowBack,
  MdTrendingUp,
  MdTrendingDown,
  MdTimeline,
  MdCallSplit,
  MdCallMerge,
  MdShowChart,
  MdAccountTree,
  MdSwapVert,
  MdCheckCircle,
  MdCancel,
  MdPlayArrow,
  MdStop,
  MdRefresh,
} from 'react-icons/md';
import { FaRobot, FaArrowDown, FaArrowUp, FaExchangeAlt } from 'react-icons/fa';
import { HiLightningBolt, HiCurrencyDollar, HiTrendingUp, HiTrendingDown } from 'react-icons/hi';

// Wave tag color mapping
const getWaveTagColor = (tag) => {
  if (!tag) return { bg: '#e5e7eb', text: '#6b7280', border: '#d1d5db' };
  const t = String(tag).toLowerCase();
  if (t === 'entrybase') return { bg: '#dbeafe', text: '#1e40af', border: '#93c5fd' };
  if (t.startsWith('head')) return { bg: '#dcfce7', text: '#166534', border: '#86efac' };
  if (t.startsWith('tail')) return { bg: '#fef3c7', text: '#92400e', border: '#fcd34d' };
  return { bg: '#f3e8ff', text: '#7c3aed', border: '#c4b5fd' };
};

// Bot status color mapping
const getStatusColor = (status) => {
  const s = String(status).toLowerCase();
  if (s === 'active') return { bg: '#dcfce7', text: '#166534', dot: '#22c55e' };
  if (s === 'inactive') return { bg: '#fee2e2', text: '#991b1b', dot: '#ef4444' };
  return { bg: '#f3f4f6', text: '#6b7280', dot: '#9ca3af' };
};

// Trade type styling
const getTradeTypeStyle = (type) => {
  const t = String(type).toLowerCase();
  if (t === 'buyocots') return { bg: '#dcfce7', text: '#166534', icon: <FaArrowUp /> };
  if (t === 'sellocots') return { bg: '#fef3c7', text: '#92400e', icon: <FaArrowDown /> };
  return { bg: '#e5e7eb', text: '#6b7280', icon: <FaExchangeAlt /> };
};

// Format number with appropriate decimals
const formatNum = (n, decimals = 4) => {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return Number(n).toFixed(decimals);
};

// Format date nicely
const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
};

// Relative time (e.g., "2 hours ago")
const getRelativeTime = (dateStr) => {
  if (!dateStr) return '';
  const now = new Date();
  const d = new Date(dateStr);
  const diffMs = now - d;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays > 0) return `${diffDays}d ago`;
  if (diffHrs > 0) return `${diffHrs}h ago`;
  if (diffMins > 0) return `${diffMins}m ago`;
  return 'Just now';
};

export default function BotGroupAnalysisPage({ params }) {
  const routeParams = useParams();
  const botGroupId = params?.botGroupId || routeParams?.botGroupId;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { theme } = useTheme();

  const status = searchParams.get('status') || undefined;
  const fromPage = searchParams.get('from') || 'active';

  const [allBots, setAllBots] = useState([]);
  const [net, setNet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedBot, setSelectedBot] = useState(null);
  const [viewMode, setViewMode] = useState('timeline'); // timeline | cards | table

  // Separate parent and child bots - use same logic as active/inactive ledger: first 2 bots by createdAt
  const { parentBots, childBots } = useMemo(() => {
    if (!allBots || allBots.length === 0) {
      return { parentBots: [], childBots: [] };
    }
    
    // Sort all bots by createdAt (earliest first)
    const sorted = [...allBots].sort((a, b) => {
      const aTime = new Date(a?.createdAt || 0).getTime();
      const bTime = new Date(b?.createdAt || 0).getTime();
      return aTime - bTime;
    });
    
    // First 2 bots are parent bots
    const parents = sorted.slice(0, 2);
    const parentIds = new Set(parents.map((b) => b?.Botid));
    
    // All others are child bots
    const children = sorted.filter((b) => !parentIds.has(b?.Botid));
    
    return { parentBots: parents, childBots: children };
  }, [allBots]);

  // Get parent bot name for display
  const parentBotName = useMemo(() => {
    if (parentBots.length === 0) return null;
    const sellBot = parentBots.find(b => String(b?.Trade_type).toLowerCase() === 'sellocots');
    const buyBot = parentBots.find(b => String(b?.Trade_type).toLowerCase() === 'buyocots');
    return sellBot?.Bot_name || buyBot?.Bot_name || parentBots[0]?.Bot_name || null;
  }, [parentBots]);

  // Timeline events - paired by waveTag (sell + buy side by side)
  const pairedTimelineEvents = useMemo(() => {
    const pairs = [];
    
    // Pair parent bots (sell + buy) - EntryBase
    const parentSell = parentBots.find(b => String(b?.Trade_type).toLowerCase() === 'sellocots');
    const parentBuy = parentBots.find(b => String(b?.Trade_type).toLowerCase() === 'buyocots');
    
    if (parentSell || parentBuy) {
      pairs.push({
        id: 'parent-pair',
        type: 'parent',
        waveTag: 'EntryBase',
        timestamp: new Date(parentSell?.createdAt || parentBuy?.createdAt),
        sellBot: parentSell || null,
        buyBot: parentBuy || null,
      });
    }

    // Group child bots by waveTag to create pairs
    const childByWaveTag = new Map();
    childBots.forEach((b) => {
      const tag = b.entryWaveTag || 'Unknown';
      if (!childByWaveTag.has(tag)) {
        childByWaveTag.set(tag, { sells: [], buys: [], timestamp: new Date(b.createdAt) });
      }
      const entry = childByWaveTag.get(tag);
      if (String(b?.Trade_type).toLowerCase() === 'sellocots') {
        entry.sells.push(b);
      } else if (String(b?.Trade_type).toLowerCase() === 'buyocots') {
        entry.buys.push(b);
      }
      // Use earliest timestamp
      const bTime = new Date(b.createdAt);
      if (bTime < entry.timestamp) entry.timestamp = bTime;
    });

    // Convert to pairs - handle multiple bots with same waveTag
    childByWaveTag.forEach((value, tag) => {
      const maxLen = Math.max(value.sells.length, value.buys.length);
      for (let i = 0; i < maxLen; i++) {
        pairs.push({
          id: `child-pair-${tag}-${i}`,
          type: 'child',
          waveTag: tag,
          timestamp: value.sells[i]?.createdAt || value.buys[i]?.createdAt || value.timestamp,
          sellBot: value.sells[i] || null,
          buyBot: value.buys[i] || null,
        });
      }
    });

    // Sort by timestamp
    pairs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    return pairs;
  }, [parentBots, childBots]);

  // Keep flat timelineEvents for counting
  const timelineEvents = useMemo(() => {
    const events = [];
    parentBots.forEach((b) => events.push({ id: `parent-${b.Botid}`, bot: b }));
    childBots.forEach((b) => events.push({ id: `child-${b.Botid}`, bot: b }));
    return events;
  }, [parentBots, childBots]);

  // Summary statistics
  const stats = useMemo(() => {
    const all = [...parentBots, ...childBots];
    
    let totalRtps = 0;
    let totalOcos = 0;
    let totalPnl = 0;
    let activeBots = 0;
    let inactiveBots = 0;
    
    all.forEach((b) => {
      totalRtps += parseInt(b.rtps) || 0;
      totalOcos += (parseInt(b.upsideocoNetCount) || 0) + (parseInt(b.downsideocoNetCount) || 0);
      totalPnl += parseFloat(b.totalpnl) || 0;
      if (String(b.Bot_status).toLowerCase() === 'active') activeBots++;
      else inactiveBots++;
    });

    // Count wave tags (divide by 2 to count sell+buy pairs as 1)
    const waveCounts = {};
    childBots.forEach((b) => {
      const tag = b.entryWaveTag || 'Unknown';
      waveCounts[tag] = (waveCounts[tag] || 0) + 1;
    });
    
    // Divide by 2 to count pairs (sell+buy) as 1 event
    Object.keys(waveCounts).forEach((tag) => {
      waveCounts[tag] = Math.round(waveCounts[tag] / 2);
    });

    return {
      totalBots: all.length,
      parentCount: parentBots.length,
      childCount: childBots.length,
      totalRtps,
      totalOcos,
      totalPnl,
      activeBots,
      inactiveBots,
      waveCounts,
    };
  }, [parentBots, childBots]);

  const fetchData = useCallback(async () => {
    if (!botGroupId) return;
    setLoading(true);
    setError(null);
    try {
      // Fetch ALL bots (Active + Inactive) to properly identify parent bots
      const [activeBotsResp, inactiveBotsResp, netResp] = await Promise.all([
        api.getOCOGridBotsByGroup(botGroupId, 'Active'),
        api.getOCOGridBotsByGroup(botGroupId, 'Inactive'),
        api.getOCONetAvgPricesByGroup(botGroupId),
      ]);

      // Extract and combine all bots
      const activeBots = activeBotsResp?.bots || activeBotsResp || [];
      const inactiveBots = inactiveBotsResp?.bots || inactiveBotsResp || [];
      const allBotsCombined = [...activeBots, ...inactiveBots];
      
      setAllBots(allBotsCombined);
      setNet(netResp || null);
    } catch (err) {
      setError(err?.apiError?.message || err?.message || 'Failed to load data');
      setAllBots([]);
      setNet(null);
    } finally {
      setLoading(false);
    }
  }, [botGroupId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleBotClick = (bot) => {
    setSelectedBot(selectedBot?.Botid === bot.Botid ? null : bot);
  };

  const navigateToTransactions = (bot) => {
    // Pass botGroupId and status so transactions page can route back to child-ledger
    const statusParam = status ? `&status=${status}` : '';
    router.push(`/features/oco-grid-agent/transactions/${encodeURIComponent(bot.Botid)}/${encodeURIComponent(bot.Bot_name)}?from=analysis&botGroupId=${encodeURIComponent(botGroupId)}${statusParam}`);
  };

  if (!botGroupId) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-2xl shadow-lg">
          <MdCancel className="w-16 h-16 mx-auto mb-4 text-red-400" />
          <h2 className="text-xl font-bold text-zinc-800">Missing Bot Group ID</h2>
          <p className="text-zinc-500 mt-2">Please select a bot group from the ledger.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-12" style={{ background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.03) 0%, #fafafa 50%, rgba(${theme.primaryRgb}, 0.02) 100%)` }}>
      
      {/* Header */}
      <div className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 border-b border-zinc-200/50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="p-2 rounded-xl bg-white border border-zinc-200 hover:border-zinc-300 transition-all hover:shadow-md"
              >
                <MdArrowBack className="w-5 h-5 text-zinc-600" />
              </button>
              <div>
                <h1 className="text-xl font-bold text-zinc-900 flex items-center gap-2">
                  <MdAccountTree style={{ color: theme.primary }} />
                  {parentBotName || 'Bot Group Analysis'}
                </h1>
                <p className="text-sm text-zinc-500 mt-0.5">
                  {status && <span className="capitalize">{status}</span>}
                  {status && ' · '}
                  {stats.totalBots} bots in group
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {/* View mode toggle */}
              <div className="flex bg-zinc-100 rounded-xl p-1">
                {[
                  { id: 'timeline', icon: <MdTimeline />, label: 'Timeline' },
                  { id: 'cards', icon: <MdShowChart />, label: 'Cards' },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => setViewMode(mode.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      viewMode === mode.id
                        ? 'bg-white shadow-sm text-zinc-900'
                        : 'text-zinc-500 hover:text-zinc-700'
                    }`}
                  >
                    {mode.icon}
                    <span className="hidden sm:inline">{mode.label}</span>
                  </button>
                ))}
              </div>
              
              <button
                onClick={fetchData}
                className="p-2 rounded-xl bg-white border border-zinc-200 hover:border-zinc-300 transition-all hover:shadow-md"
                title="Refresh"
              >
                <MdRefresh className={`w-5 h-5 text-zinc-600 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        
        {/* Error State */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-2xl border border-red-200 bg-red-50 text-red-700"
          >
            <div className="flex items-center gap-2">
              <MdCancel className="w-5 h-5" />
              <span className="font-medium">Error:</span> {error}
            </div>
          </motion.div>
        )}

        {/* Summary Cards */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
          {/* Net Sell Avg */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/50 p-5"
          >
            <div className="absolute top-0 right-0 w-24 h-24 transform translate-x-8 -translate-y-8">
              <div className="w-full h-full rounded-full bg-amber-200/30" />
            </div>
            <div className="relative">
              <div className="flex items-center gap-2 text-amber-700 mb-2">
                <MdTrendingDown className="w-5 h-5" />
                <span className="text-sm font-medium">Net Sell Avg</span>
              </div>
              <div className="text-2xl font-black text-amber-900">
                {formatNum(net?.netSellAvgPrice, 4)}
              </div>
            </div>
          </motion.div>

          {/* Net Buy Avg */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-50 to-green-50 border border-emerald-200/50 p-5"
          >
            <div className="absolute top-0 right-0 w-24 h-24 transform translate-x-8 -translate-y-8">
              <div className="w-full h-full rounded-full bg-emerald-200/30" />
            </div>
            <div className="relative">
              <div className="flex items-center gap-2 text-emerald-700 mb-2">
                <MdTrendingUp className="w-5 h-5" />
                <span className="text-sm font-medium">Net Buy Avg</span>
              </div>
              <div className="text-2xl font-black text-emerald-900">
                {formatNum(net?.netBuyAvgPrice, 4)}
              </div>
            </div>
          </motion.div>

          {/* Total PnL */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className={`relative overflow-hidden rounded-2xl border p-5 ${
              stats.totalPnl >= 0 
                ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-green-200/50' 
                : 'bg-gradient-to-br from-red-50 to-rose-50 border-red-200/50'
            }`}
          >
            <div className="absolute top-0 right-0 w-24 h-24 transform translate-x-8 -translate-y-8">
              <div className={`w-full h-full rounded-full ${stats.totalPnl >= 0 ? 'bg-green-200/30' : 'bg-red-200/30'}`} />
            </div>
            <div className="relative">
              <div className={`flex items-center gap-2 mb-2 ${stats.totalPnl >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                <HiCurrencyDollar className="w-5 h-5" />
                <span className="text-sm font-medium">Total PnL</span>
              </div>
              <div className={`text-2xl font-black ${stats.totalPnl >= 0 ? 'text-green-900' : 'text-red-900'}`}>
                {stats.totalPnl >= 0 ? '+' : ''}{formatNum(stats.totalPnl, 4)}
              </div>
            </div>
          </motion.div>

          {/* RTPs & OCOs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-200/50 p-5"
          >
            <div className="absolute top-0 right-0 w-24 h-24 transform translate-x-8 -translate-y-8">
              <div className="w-full h-full rounded-full bg-violet-200/30" />
            </div>
            <div className="relative">
              <div className="flex items-center gap-2 text-violet-700 mb-2">
                <MdSwapVert className="w-5 h-5" />
                <span className="text-sm font-medium">RTPs / OCOs</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-violet-900">{stats.totalRtps}</span>
                <span className="text-lg text-violet-600">/</span>
                <span className="text-xl font-bold text-violet-700">{stats.totalOcos}</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Wave Tags Distribution */}
        {Object.keys(stats.waveCounts).length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="rounded-2xl bg-white border border-zinc-200 p-5 shadow-sm"
          >
            <div className="flex items-center gap-2 text-zinc-700 mb-4">
              <HiLightningBolt className="w-5 h-5" style={{ color: theme.primary }} />
              <span className="font-semibold">Wave Distribution</span>
            </div>
            <div className="flex flex-wrap gap-3">
              {Object.entries(stats.waveCounts).map(([tag, count]) => {
                const colors = getWaveTagColor(tag);
                return (
                  <div
                    key={tag}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl border"
                    style={{ backgroundColor: colors.bg, borderColor: colors.border }}
                  >
                    <span className="font-semibold" style={{ color: colors.text }}>{tag}</span>
                    <span className="px-2 py-0.5 rounded-full bg-white/50 text-sm font-bold" style={{ color: colors.text }}>
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Master Agents Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="rounded-2xl bg-white border border-zinc-200 overflow-hidden shadow-sm"
        >
          <div className="px-5 py-4 bg-gradient-to-r from-zinc-50 to-white border-b border-zinc-100">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg" style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}>
                <FaRobot className="w-4 h-4" style={{ color: theme.primary }} />
              </div>
              <div>
                <h3 className="font-semibold text-zinc-800">Master Agents</h3>
                <p className="text-xs text-zinc-500">{parentBots.length} manually created agents</p>
              </div>
            </div>
          </div>
          
          <div className="p-5">
            {loading ? (
              <div className="text-center py-8 text-zinc-500">Loading...</div>
            ) : parentBots.length === 0 ? (
              <div className="text-center py-8 text-zinc-500">No master agents found</div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {parentBots.map((bot) => {
                  const tradeStyle = getTradeTypeStyle(bot.Trade_type);
                  const statusColors = getStatusColor(bot.Bot_status);
                  return (
                    <motion.div
                      key={bot.Botid}
                      whileHover={{ scale: 1.02 }}
                      onClick={() => handleBotClick(bot)}
                      className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                        selectedBot?.Botid === bot.Botid
                          ? 'border-blue-400 shadow-lg bg-blue-50/30'
                          : 'border-zinc-200 hover:border-zinc-300 hover:shadow-md bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div
                            className="p-2 rounded-lg"
                            style={{ backgroundColor: tradeStyle.bg, color: tradeStyle.text }}
                          >
                            {tradeStyle.icon}
                          </div>
                          <div>
                            <div className="font-semibold text-zinc-900 text-sm">{bot.Bot_name}</div>
                            <div className="text-xs text-zinc-500">{bot.Trade_type === 'buyocots' ? 'BUY' : 'SELL'} Bot</div>
                          </div>
                        </div>
                        <div
                          className="flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium"
                          style={{ backgroundColor: statusColors.bg, color: statusColors.text }}
                        >
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: statusColors.dot }} />
                          {bot.Bot_status}
                        </div>
                      </div>

                      {/* Basic Stats Row */}
                      <div className="flex items-center gap-3 mb-3">
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-blue-50 border border-blue-200">
                          <span className="text-xs text-blue-600">RTPs</span>
                          <span className="text-sm font-bold text-blue-700">{bot.rtps || 0}</span>
                        </div>
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-violet-50 border border-violet-200">
                          <span className="text-xs text-violet-600">OCOs</span>
                          <span className="text-sm font-bold text-violet-700">{(parseInt(bot.upsideocoNetCount) || 0) + (parseInt(bot.downsideocoNetCount) || 0)}</span>
                        </div>
                        <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg ${(bot.totalpnl || 0) >= 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                          <span className={`text-xs ${(bot.totalpnl || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>PnL</span>
                          <span className={`text-sm font-bold ${(bot.totalpnl || 0) >= 0 ? 'text-green-700' : 'text-red-700'}`}>{formatNum(bot.totalpnl, 4)}</span>
                        </div>
                      </div>

                      {/* Entry Price */}
                      <div className="flex items-center justify-between mb-3 px-2 py-1.5 rounded-lg bg-zinc-50">
                        <span className="text-xs text-zinc-500">Entry Price</span>
                        <span className="text-sm font-semibold" style={{ color: theme.primary }}>{formatNum(bot.EntryPrice, 4)}</span>
                      </div>

                      {/* Accounts - Player 1 and Player 2 */}
                      <div className="grid grid-cols-2 gap-2 mb-3">
                        <div className="px-2 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200">
                          <div className="text-[12px] text-indigo-600 font-medium">Player 1</div>
                          <div className="text-xs font-semibold text-indigo-800 truncate">{bot.TradeAccount || 'N/A'}</div>
                          <div className={`text-xs font-bold mt-1`}>
                            MM Loss: {bot.mmloss != null ? Math.abs(formatNum(bot.mmloss, 4)) : '0'}
                          </div>
                        </div>
                        <div className="px-2 py-1.5 rounded-lg bg-purple-50 border border-purple-200">
                          <div className="text-[12px] text-purple-600 font-medium">Player 2</div>
                          <div className="text-xs font-semibold text-purple-800 truncate">
                            {bot.Trade_type === 'sellocots' ? (bot.UpsideocoAccount || 'N/A') : (bot.DownsideocoAccount || 'N/A')}
                          </div>
                          <div className={`text-xs font-bold mt-1`}>
                            OCO Gain: {bot.ocogain != null ? Math.abs(formatNum(bot.ocogain, 4)) : '0'}
                          </div>
                        </div>
                      </div>

                      {/* Trade-specific stats based on bot type */}
                      {bot.Trade_type === 'sellocots' ? (
                        /* SELL Bot Stats: entrysells, enrtysellavg, buyocos, buyocoavg */
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2 rounded-lg bg-amber-50 border border-amber-200">
                            <div className="text-xs font-semibold text-amber-700 mb-1">Entry Sells: {bot.entrysells || 0}</div>
                            <div className="text-sm font-bold text-amber-800">Avg Entry Sell Price: {formatNum(bot.enrtysellavg, 4)}</div>
                          </div>
                          <div className="p-2 rounded-lg bg-green-50 border border-green-200">
                            <div className="text-xs font-semibold text-green-700 mb-1">
                              Buy OCOs: {bot.buyocos || 0}
                              {bot.untriggeredOcoCount > 0 && (
                                <span className="ml-2 text-green-600">(Untriggered: {bot.untriggeredOcoCount})</span>
                              )}
                            </div>
                            <div className="text-sm font-bold text-green-800">Avg OCO Buy Price: {formatNum(bot.buyocoavg, 4)}</div>
                          </div>
                        </div>
                      ) : (
                        /* BUY Bot Stats: entrybuys, entrybuyavg, sellocos, sellocoavg */
                        <div className="grid grid-cols-2 gap-2">
                          <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                            <div className="text-xs font-semibold text-emerald-700 mb-1">Entry Buys: {bot.entrybuys || 0}</div>
                            <div className="text-sm font-bold text-emerald-800">Avg Entry Buy Price: {formatNum(bot.entrybuyavg, 4)}</div>
                          </div>
                          <div className="p-2 rounded-lg bg-rose-50 border border-rose-200">
                            <div className="text-xs font-semibold text-rose-700 mb-1">
                              Sell OCOs: {bot.sellocos || 0}
                              {bot.untriggeredOcoCount > 0 && (
                                <span className="ml-2 text-rose-600">(Untriggered: {bot.untriggeredOcoCount})</span>
                              )}
                            </div>
                            <div className="text-sm font-bold text-rose-800">Avg OCO Sell Price: {formatNum(bot.sellocoavg, 4)}</div>
                          </div>
                        </div>
                      )}

                      <div className="mt-3 pt-3 border-t border-zinc-100 text-xs text-zinc-400">
                        Created: {formatDate(bot.createdAt)}
                      </div>

                      {selectedBot?.Botid === bot.Botid && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="mt-3 pt-3 border-t border-blue-200"
                        >
                          <button
                            onClick={(e) => { e.stopPropagation(); navigateToTransactions(bot); }}
                            className="w-full py-2 px-4 rounded-lg bg-blue-500 text-white font-medium text-sm hover:bg-blue-600 transition-colors"
                          >
                            View Transactions →
                          </button>
                        </motion.div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>

        {/* Timeline View */}
        {viewMode === 'timeline' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="rounded-2xl bg-white border border-zinc-200 overflow-hidden shadow-sm"
          >
            <div className="px-5 py-4 bg-gradient-to-r from-zinc-50 to-white border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg" style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}>
                  <MdTimeline className="w-4 h-4" style={{ color: theme.primary }} />
                </div>
                <div>
                  <h3 className="font-semibold text-zinc-800">Agent Timeline</h3>
                  <p className="text-xs text-zinc-500">{pairedTimelineEvents.length} wave events · {timelineEvents.length} bots</p>
                </div>
              </div>
            </div>

            <div className="p-5">
              {pairedTimelineEvents.length === 0 ? (
                <div className="text-center py-8 text-zinc-500">No events to display</div>
              ) : (
                <div className="relative">
                  {/* Timeline line */}
                  <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-300 via-violet-300 to-amber-300" />
                  
                  <div className="space-y-4">
                    {pairedTimelineEvents.map((pair, index) => {
                      const isParent = pair.type === 'parent';
                      const waveColors = getWaveTagColor(pair.waveTag);
                      
                      // Helper to render a single bot card
                      const renderBotCard = (bot, isSell) => {
                        if (!bot) return (
                          <div className="flex-1 p-4 rounded-xl border-2 border-dashed border-zinc-200 bg-zinc-50/50 flex items-center justify-center min-h-[280px]">
                            <span className="text-xs text-zinc-400">No {isSell ? 'Sell' : 'Buy'} Bot</span>
                          </div>
                        );
                        
                        const tradeStyle = getTradeTypeStyle(bot?.Trade_type);
                        const statusColors = getStatusColor(bot?.Bot_status);
                        const isSelected = selectedBot?.Botid === bot?.Botid;
                        
                        return (
                          <div
                            onClick={() => handleBotClick(bot)}
                            className={`flex-1 p-4 rounded-xl border-2 cursor-pointer transition-all hover:shadow-md ${
                              isSelected
                                ? 'border-blue-400 shadow-lg bg-blue-50/30'
                                : 'border-zinc-200 hover:border-zinc-300 hover:shadow-md bg-white'
                            }`}
                          >
                            {/* Header with icon and status */}
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <div
                                  className="p-2 rounded-lg"
                                  style={{ backgroundColor: tradeStyle.bg, color: tradeStyle.text }}
                                >
                                  {tradeStyle.icon}
                                </div>
                                <div>
                                  <div className="font-semibold text-zinc-900 text-sm truncate max-w-[120px]">{bot?.Bot_name}</div>
                                  <div className="flex items-center gap-1 text-xs text-zinc-500">
                                    <span>{isSell ? 'SELL' : 'BUY'} Bot</span>
                                    {isParent && <span className="px-1 py-0.5 rounded bg-blue-100 text-blue-700 font-medium text-[10px]">MASTER</span>}
                                  </div>
                                </div>
                              </div>
                              <div
                                className="flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium"
                                style={{ backgroundColor: statusColors.bg, color: statusColors.text }}
                              >
                                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: statusColors.dot }} />
                                {bot?.Bot_status}
                              </div>
                            </div>

                            {/* Basic Stats Row - RTPs, OCOs, PnL */}
                            <div className="flex items-center gap-2 mb-3 flex-wrap">
                              <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-blue-50 border border-blue-200">
                                <span className="text-xs text-blue-600">RTPs</span>
                                <span className="text-sm font-bold text-blue-700">{bot?.rtps || 0}</span>
                              </div>
                              <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-violet-50 border border-violet-200">
                                <span className="text-xs text-violet-600">OCOs</span>
                                <span className="text-sm font-bold text-violet-700">
                                  {(parseInt(bot?.upsideocoNetCount) || 0) + (parseInt(bot?.downsideocoNetCount) || 0)}
                                </span>
                              </div>
                              <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg ${(bot?.totalpnl || 0) >= 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                                <span className={`text-xs ${(bot?.totalpnl || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>PnL</span>
                                <span className={`text-sm font-bold ${(bot?.totalpnl || 0) >= 0 ? 'text-green-700' : 'text-red-700'}`}>{formatNum(bot?.totalpnl, 4)}</span>
                              </div>
                            </div>

                            {/* Entry Price */}
                            <div className="flex items-center justify-between mb-3 px-2 py-1.5 rounded-lg bg-zinc-50">
                              <span className="text-xs text-zinc-500">Entry Price</span>
                              <span className="text-sm font-semibold" style={{ color: theme.primary }}>{formatNum(bot?.EntryPrice, 4)}</span>
                            </div>

                            {/* Accounts - Player 1 and Player 2 */}
                            <div className="grid grid-cols-2 gap-2 mb-3">
                              <div className="px-2 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200">
                                <div className="text-[12px] text-indigo-600 font-medium">Player 1</div>
                                <div className="text-xs font-semibold text-indigo-800 truncate">{bot?.TradeAccount || 'N/A'}</div>
                                <div className={`text-xs font-bold mt-1`}>
                                  MM Loss: {bot?.mmloss != null ? Math.abs(formatNum(bot.mmloss, 4)) : '0'}
                                </div>
                              </div>
                              <div className="px-2 py-1.5 rounded-lg bg-purple-50 border border-purple-200">
                                <div className="text-[12px] text-purple-600 font-medium">Player 2</div>
                                <div className="text-xs font-semibold text-purple-800 truncate">
                                  {isSell ? (bot?.UpsideocoAccount || 'N/A') : (bot?.DownsideocoAccount || 'N/A')}
                                </div>
                                <div className={`text-xs font-bold mt-1`}>
                                  OCO Gain: {bot?.ocogain != null ? Math.abs(formatNum(bot.ocogain, 4)) : '0'}
                                </div>
                              </div>
                            </div>

                            {/* Trade-specific stats - Side by Side Grid */}
                            {isSell ? (
                              <div className="grid grid-cols-2 gap-2">
                                <div className="p-2 rounded-lg bg-amber-50 border border-amber-200">
                                  <div className="text-xs font-semibold text-amber-700 mb-1">Entry Sells: {bot?.entrysells || 0}</div>
                                  <div className="text-sm font-bold text-amber-800">Avg Entry Sell Price: {formatNum(bot?.enrtysellavg, 4)}</div>
                                </div>
                                <div className="p-2 rounded-lg bg-green-50 border border-green-200">
                                  <div className="text-xs font-semibold text-green-700 mb-1">
                                    Buy OCOs: {bot?.buyocos || 0}
                                    {bot?.untriggeredOcoCount > 0 && (
                                      <span className="ml-2 text-green-600">(Untriggered: {bot.untriggeredOcoCount})</span>
                                    )}
                                  </div>
                                  <div className="text-sm font-bold text-green-800">Avg OCO Buy Price: {formatNum(bot?.buyocoavg, 4)}</div>
                                </div>
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 gap-2">
                                <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                                  <div className="text-xs font-semibold text-emerald-700 mb-1">Entry Buys: {bot?.entrybuys || 0}</div>
                                  <div className="text-sm font-bold text-emerald-800">Avg Entry Buy Price: {formatNum(bot?.entrybuyavg, 4)}</div>
                                </div>
                                <div className="p-2 rounded-lg bg-rose-50 border border-rose-200">
                                  <div className="text-xs font-semibold text-rose-700 mb-1">
                                    Sell OCOs: {bot?.sellocos || 0}
                                    {bot?.untriggeredOcoCount > 0 && (
                                      <span className="ml-2 text-rose-600">(Untriggered: {bot.untriggeredOcoCount})</span>
                                    )}
                                  </div>
                                  <div className="text-sm font-bold text-rose-800">Avg OCO Sell Price: {formatNum(bot?.sellocoavg, 4)}</div>
                                </div>
                              </div>
                            )}

                            {/* Created date */}
                            <div className="mt-3 pt-3 border-t border-zinc-100 text-xs text-zinc-400">
                              Created: {formatDate(bot?.createdAt)} · {getRelativeTime(new Date(bot?.createdAt))}
                            </div>

                            {/* View Transactions button when selected */}
                            <AnimatePresence>
                              {isSelected && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="mt-3 pt-3 border-t border-blue-200"
                                >
                                  <button
                                    onClick={(e) => { e.stopPropagation(); navigateToTransactions(bot); }}
                                    className="w-full py-2 px-4 rounded-lg bg-blue-500 text-white font-medium text-sm hover:bg-blue-600 transition-colors"
                                  >
                                    View Transactions →
                                  </button>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      };
                      
                      return (
                        <motion.div
                          key={pair.id}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.05 }}
                          className="relative pl-16"
                        >
                          {/* Timeline node */}
                          <div className={`absolute left-4 w-5 h-5 rounded-full border-2 ${
                            isParent 
                              ? 'bg-blue-500 border-blue-300' 
                              : 'bg-white border-violet-400'
                          } flex items-center justify-center`}
                            style={!isParent ? { backgroundColor: waveColors.bg, borderColor: waveColors.border } : {}}
                          >
                            {isParent ? (
                              <MdPlayArrow className="w-3 h-3 text-white" />
                            ) : (
                              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: waveColors.text }} />
                            )}
                          </div>

                          {/* Paired Event Container */}
                          <div className="space-y-2">
                            {/* Wave Tag Header */}
                            <div className="flex items-center gap-2">
                              <span
                                className="px-2 py-0.5 rounded-full text-xs font-bold"
                                style={{ backgroundColor: waveColors.bg, color: waveColors.text }}
                              >
                                {pair.waveTag}
                              </span>
                              <span className="text-xs text-zinc-500">
                                {formatDate(pair.timestamp)} · {getRelativeTime(new Date(pair.timestamp))}
                              </span>
                            </div>

                            {/* Side by Side Bot Cards */}
                            <div className="grid grid-cols-2 gap-3">
                              {renderBotCard(pair.sellBot, true)}
                              {renderBotCard(pair.buyBot, false)}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Cards View */}
        {viewMode === 'cards' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="rounded-2xl bg-white border border-zinc-200 overflow-hidden shadow-sm"
          >
            <div className="px-5 py-4 bg-gradient-to-r from-zinc-50 to-white border-b border-zinc-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg" style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}>
                  <MdShowChart className="w-4 h-4" style={{ color: theme.primary }} />
                </div>
                <div>
                  <h3 className="font-semibold text-zinc-800">Autotrading Agents</h3>
                  <p className="text-xs text-zinc-500">{childBots.length} auto-generated agents</p>
                </div>
              </div>
            </div>

            <div className="p-5">
              {childBots.length === 0 ? (
                <div className="text-center py-8 text-zinc-500">No autotrading agents yet</div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {childBots.map((bot, index) => {
                    const waveColors = getWaveTagColor(bot.entryWaveTag);
                    const tradeStyle = getTradeTypeStyle(bot.Trade_type);
                    const statusColors = getStatusColor(bot.Bot_status);

                    return (
                      <motion.div
                        key={bot.Botid}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.03 }}
                        whileHover={{ scale: 1.02, y: -4 }}
                        onClick={() => handleBotClick(bot)}
                        className={`relative p-4 rounded-xl border-2 cursor-pointer transition-all ${
                          selectedBot?.Botid === bot.Botid
                            ? 'border-blue-400 shadow-lg'
                            : 'border-zinc-200 hover:border-zinc-300 hover:shadow-md'
                        }`}
                        style={{ backgroundColor: selectedBot?.Botid === bot.Botid ? `rgba(${theme.primaryRgb}, 0.05)` : 'white' }}
                      >
                        {/* Wave Tag Badge */}
                        {bot.entryWaveTag && (
                          <div
                            className="absolute -top-2 -right-2 px-3 py-1 rounded-full text-xs font-bold shadow-sm"
                            style={{ backgroundColor: waveColors.bg, color: waveColors.text, borderColor: waveColors.border }}
                          >
                            {bot.entryWaveTag}
                          </div>
                        )}

                        <div className="flex items-center gap-2 mb-3">
                          <div
                            className="p-2 rounded-lg"
                            style={{ backgroundColor: tradeStyle.bg, color: tradeStyle.text }}
                          >
                            {tradeStyle.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-zinc-900 text-sm truncate">{bot.Bot_name}</div>
                            <div className="text-xs text-zinc-500">{bot.Trade_type === 'buyocots' ? 'BUY' : 'SELL'}</div>
                          </div>
                          <div
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: statusColors.dot }}
                            title={bot.Bot_status}
                          />
                        </div>

                        {/* Entry Price & PnL */}
                        <div className="flex items-center justify-between mb-2 px-2 py-1.5 rounded-lg bg-zinc-50">
                          <span className="text-xs text-zinc-500">Entry Price</span>
                          <span className="text-sm font-semibold" style={{ color: theme.primary }}>{formatNum(bot.EntryPrice, 4)}</span>
                        </div>

                        {/* Accounts - Player 1 and Player 2 */}
                        <div className="grid grid-cols-2 gap-1.5 mb-2">
                          <div className="px-2 py-1 rounded bg-indigo-50 border border-indigo-200">
                            <div className="text-[12px] text-indigo-600 font-medium">Player 1</div>
                            <div className="text-[10px] font-semibold text-indigo-800 truncate">{bot.TradeAccount || 'N/A'}</div>
                            <div className={`text-[10px] font-bold mt-0.5 `}>
                              MM Loss: {bot.mmloss != null ? Math.abs(formatNum(bot.mmloss, 4)) : '0'}
                            </div>
                          </div>
                          <div className="px-2 py-1 rounded bg-purple-50 border border-purple-200">
                            <div className="text-[12px] text-purple-600 font-medium">Player 2</div>
                            <div className="text-[10px] font-semibold text-purple-800 truncate">
                              {bot.Trade_type === 'sellocots' ? (bot.UpsideocoAccount || 'N/A') : (bot.DownsideocoAccount || 'N/A')}
                            </div>
                            <div className={`text-[10px] font-bold mt-0.5`}>
                              OCO Gain: {bot.ocogain != null ? Math.abs(formatNum(bot.ocogain, 4)) : '0'}
                            </div>
                          </div>
                        </div>

                        {/* RTPs, OCOs, PnL badges */}
                        <div className="flex flex-wrap items-center gap-1.5 mb-3">
                          <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 border border-blue-200">
                            <span className="text-[10px] text-blue-600">RTPs</span>
                            <span className="text-xs font-bold text-blue-700">{bot.rtps || 0}</span>
                          </div>
                          <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-violet-50 border border-violet-200">
                            <span className="text-[10px] text-violet-600">OCOs</span>
                            <span className="text-xs font-bold text-violet-700">{(parseInt(bot.upsideocoNetCount) || 0) + (parseInt(bot.downsideocoNetCount) || 0)}</span>
                          </div>
                          <div className={`flex items-center gap-1 px-2 py-0.5 rounded ${(bot.totalpnl || 0) >= 0 ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                            <span className={`text-[10px] ${(bot.totalpnl || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>PnL</span>
                            <span className={`text-xs font-bold ${(bot.totalpnl || 0) >= 0 ? 'text-green-700' : 'text-red-700'}`}>{formatNum(bot.totalpnl, 4)}</span>
                          </div>
                        </div>

                        {/* Trade-specific stats based on bot type */}
                        {bot.Trade_type === 'sellocots' ? (
                          /* SELL Bot Stats */
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="p-1.5 rounded bg-amber-50 border border-amber-200">
                              <div className="text-[10px] font-semibold text-amber-700 mb-0.5">Entry Sells: {bot.entrysells || 0}</div>
                              <div className="text-xs font-bold text-amber-800">Avg Entry Sell: {formatNum(bot.enrtysellavg, 4)}</div>
                            </div>
                            <div className="p-1.5 rounded bg-green-50 border border-green-200">
                              <div className="text-[10px] font-semibold text-green-700 mb-0.5">
                                Buy OCOs: {bot.buyocos || 0}
                                {bot.untriggeredOcoCount > 0 && (
                                  <span className="ml-1 text-green-600">(Untriggered: {bot.untriggeredOcoCount})</span>
                                )}
                              </div>
                              <div className="text-xs font-bold text-green-800">Avg OCO Buy: {formatNum(bot.buyocoavg, 4)}</div>
                            </div>
                          </div>
                        ) : (
                          /* BUY Bot Stats */
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="p-1.5 rounded bg-emerald-50 border border-emerald-200">
                              <div className="text-[10px] font-semibold text-emerald-700 mb-0.5">Entry Buys: {bot.entrybuys || 0}</div>
                              <div className="text-xs font-bold text-emerald-800">Avg Entry Buy: {formatNum(bot.entrybuyavg, 4)}</div>
                            </div>
                            <div className="p-1.5 rounded bg-rose-50 border border-rose-200">
                              <div className="text-[10px] font-semibold text-rose-700 mb-0.5">
                                Sell OCOs: {bot.sellocos || 0}
                                {bot.untriggeredOcoCount > 0 && (
                                  <span className="ml-1 text-rose-600">(Untriggered: {bot.untriggeredOcoCount})</span>
                                )}
                              </div>
                              <div className="text-xs font-bold text-rose-800">Avg OCO Sell: {formatNum(bot.sellocoavg, 4)}</div>
                            </div>
                          </div>
                        )}

                        <div className="mt-3 pt-3 border-t border-zinc-100 text-xs text-zinc-400">
                          {getRelativeTime(bot.createdAt)}
                        </div>

                        <AnimatePresence>
                          {selectedBot?.Botid === bot.Botid && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-3"
                            >
                              <button
                                onClick={(e) => { e.stopPropagation(); navigateToTransactions(bot); }}
                                className="w-full py-2 px-4 rounded-lg text-white font-medium text-sm transition-colors"
                                style={{ backgroundColor: theme.primary }}
                              >
                                View Transactions →
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

      </div>
    </div>
  );
}

