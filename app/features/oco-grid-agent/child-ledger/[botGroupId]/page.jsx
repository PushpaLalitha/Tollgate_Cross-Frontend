'use client';

import { useState, useMemo, useEffect, useCallback, lazy, Suspense } from 'react';
import { useRouter, useSearchParams, useParams } from 'next/navigation';
import { AutoPageHeader } from '../../../../components/ui';
import { useTheme } from '@/app/contexts/ThemeContext';
import { api } from '@/app/api';

import {
  MdSearch,
  MdTrendingUp,
  MdTrendingDown,
  MdSwapHoriz,
  MdOpenInNew,
  MdBarChart,
  MdAccountBalanceWallet,
  MdSettings,
  MdSchedule,
  MdUpdate,
  MdCategory,
  MdCalculate,
  MdSwapVerticalCircle,
  MdArrowUpward,
  MdArrowDownward,
  MdShoppingCart,
  MdArrowBack
} from 'react-icons/md';
import { FaRobot, FaExchangeAlt, FaCoins, FaHashtag, FaBullseye } from 'react-icons/fa';
import { HiCurrencyDollar } from 'react-icons/hi';
import { ImNewTab } from 'react-icons/im';

const TradingTable = lazy(() => import('../../../../components/ui/DataTable/TradingTable'));
const Pagination = lazy(() => import('../../../../components/Pagination'));
const DateRangePicker = lazy(() => import('../../../../components/DateRangePicker'));

const TableSkeleton = () => (
  <div className="animate-pulse space-y-4">
    <div className="h-12 bg-zinc-100 rounded"></div>
    <div className="h-64 bg-zinc-50 rounded"></div>
  </div>
);

const ComponentSkeleton = () => (
  <div className="animate-pulse h-10 bg-zinc-100 rounded"></div>
);

export default function ChildLedgerPage({ params }) {
  const routeParams = useParams();
  const botGroupId = params?.botGroupId || routeParams?.botGroupId;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { theme } = useTheme();

  const status = searchParams.get('status') || undefined; // Active / Inactive
  const from = searchParams.get('from') || undefined; // active / inactive / child
  const clickedBotName = searchParams.get('clickedBotName') || undefined; // Name of the bot that was clicked

  const [allBots, setAllBots] = useState([]);
  const [net, setNet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const parentBots = useMemo(() => {
    // Use same logic as active/inactive ledger: first 2 bots created per botGroupId (sorted by createdAt)
    if (!allBots || allBots.length === 0) return [];
    
    // Sort all bots by createdAt (earliest first)
    const sorted = [...allBots].sort((a, b) => {
      const aTime = new Date(a?.createdAt || 0).getTime();
      const bTime = new Date(b?.createdAt || 0).getTime();
      return aTime - bTime;
    });
    
    // Take first 2 bots (parent bots)
    return sorted.slice(0, 2);
  }, [allBots]);

  const childBots = useMemo(() => {
    const parentIds = new Set((parentBots || []).map((b) => b?.Botid));
    // Filter out parent bots only - show all child bots regardless of status
    return (allBots || []).filter((b) => !parentIds.has(b?.Botid));
  }, [allBots, parentBots]);

  // Get sell and buy parent bots
  const sellBot = useMemo(() => {
    return parentBots.find(b => String(b?.Trade_type).toLowerCase() === 'sellocots') || null;
  }, [parentBots]);

  const buyBot = useMemo(() => {
    return parentBots.find(b => String(b?.Trade_type).toLowerCase() === 'buyocots') || null;
  }, [parentBots]);

  // Get parent bot name for display - use clicked bot name if provided, otherwise fall back to sell/buy priority
  const parentBotName = useMemo(() => {
    // If a bot name was passed from the clicked row, use it
    if (clickedBotName) {
      return clickedBotName;
    }
    // Otherwise, use the existing logic (prioritize sell bot, then buy bot)
    if (parentBots.length === 0) return null;
    return sellBot?.Bot_name || buyBot?.Bot_name || parentBots[0]?.Bot_name || null;
  }, [clickedBotName, parentBots, sellBot, buyBot]);

  // Navigate to transactions page for a specific bot
  const navigateToTransactions = useCallback((bot) => {
    if (bot?.Botid && bot?.Bot_name && botGroupId) {
      const statusParam = status ? `&status=${status}` : '';
      router.push(`/features/oco-grid-agent/transactions/${encodeURIComponent(bot.Botid)}/${encodeURIComponent(bot.Bot_name)}?from=child&botGroupId=${encodeURIComponent(botGroupId)}${statusParam}`);
    }
  }, [router, botGroupId, status]);

  // Handle back navigation - route to the correct ledger based on 'from' parameter
  const handleBackNavigation = useCallback(() => {
    if (from === 'active' || status === 'Active') {
      router.push('/features/oco-grid-agent/active-ledger');
    } else if (from === 'inactive' || status === 'Inactive') {
      router.push('/features/oco-grid-agent/inactive-ledger');
    } else {
      // Fallback to browser back if no clear source
      router.back();
    }
  }, [from, status, router]);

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
      const errorMessage = err?.apiError?.message || err?.message || 'Failed to load bots';
      setError(errorMessage);
      setAllBots([]);
      setNet(null);
    } finally {
      setLoading(false);
    }
  }, [botGroupId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearchChange = useCallback((e) => {
    setSearchQuery(e.target.value);
    setCurrentPage(1);
  }, []);

  const handleDateChange = useCallback(({ startDate: newStartDate, endDate: newEndDate }) => {
    setStartDate(newStartDate);
    setEndDate(newEndDate);
    setCurrentPage(1);
  }, []);

  const handleClearDates = useCallback(() => {
    setStartDate(null);
    setEndDate(null);
    setCurrentPage(1);
  }, []);

  const handleItemsPerPageChange = useCallback((newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  }, []);

  const handleRowClick = useCallback((row) => {
    if (row?.Botid && row?.Bot_name && botGroupId) {
      const statusParam = status ? `&status=${status}` : '';
      router.push(`/features/oco-grid-agent/transactions/${encodeURIComponent(row.Botid)}/${encodeURIComponent(row.Bot_name)}?from=child&botGroupId=${encodeURIComponent(botGroupId)}${statusParam}`);
    }
  }, [router, botGroupId, status]);

  const filteredData = useMemo(() => {
    let filtered = childBots;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item) => {
        return (
          item.Bot_name?.toLowerCase().includes(query) ||
          item.TradeASymbol?.toLowerCase().includes(query) ||
          item.TradeBSymbol?.toLowerCase().includes(query) ||
          item.Trade_type?.toLowerCase().includes(query) ||
          item.TokenAExchangeName?.toLowerCase().includes(query) ||
          item.TokenBExchangeName?.toLowerCase().includes(query) ||
          String(item.entryWaveTag || '').toLowerCase().includes(query)
        );
      });
    }

    if (startDate || endDate) {
      filtered = filtered.filter((item) => {
        const itemDate = new Date(item.createdAt);
        if (startDate) {
          const start = new Date(startDate);
          start.setHours(0, 0, 0, 0);
          if (itemDate < start) return false;
        }
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          if (itemDate > end) return false;
        }
        return true;
      });
    }

    return filtered;
  }, [childBots, searchQuery, startDate, endDate]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredData.slice(startIndex, endIndex);
  }, [filteredData, currentPage, itemsPerPage]);

  const searchBarComponent = useMemo(() => (
    <div className="relative w-full">
      <div
        className="absolute left-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center transition-colors"
        style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
      >
        <MdSearch className="w-3.5 h-3.5" style={{ color: theme.primary }} />
      </div>
      <input
        type="text"
        placeholder="Search autotrading agents, tokens, wave tag..."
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
  ), [searchQuery, handleSearchChange, theme.primary, theme.primaryRgb]);

  const dateRangeComponent = useMemo(() => (
    <div className="flex items-center gap-3">
      <Suspense fallback={<ComponentSkeleton />}>
        <DateRangePicker
          startDate={startDate}
          endDate={endDate}
          onDateChange={handleDateChange}
          onClear={handleClearDates}
          placeholder={{ start: 'Start Date', end: 'End Date' }}
        />
      </Suspense>
    </div>
  ), [startDate, endDate, handleDateChange, handleClearDates]);

  const columns = useMemo(() => ([
    {
      key: 'Bot_name',
      label: 'Agent Name',
      headerIcon: <FaRobot />,
      sortable: true,
      render: (value, row) => {
        const botName = row?.Bot_name || value || '';
        const firstLetter = botName && typeof botName === 'string' ? botName.charAt(0).toUpperCase() : 'B';
        return (
          <div
            onClick={() => handleRowClick(row)}
            className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
            style={{ color: theme.primary }}
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white shrink-0"
              style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}>
              {firstLetter}
            </div>
            <span className="text-base font-semibold flex items-center gap-2 group">
              {botName}
              <ImNewTab
                className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200 group-hover:scale-110"
                style={{ color: theme.primary }}
                aria-hidden="true"
              />
            </span>
          </div>
        );
      },
    },
    { key: 'TokenAExchangeName', label: 'Token A Exchange', headerIcon: <FaExchangeAlt />, sortable: true, render: (v) => v || '-' },
    { key: 'TokenBExchangeName', label: 'Token B Exchange', headerIcon: <FaExchangeAlt />, sortable: true, render: (v) => v || '-' },
    { key: 'TradeASymbol', label: 'Token A', headerIcon: <FaCoins />, sortable: true, render: (v) => v || '-' },
    { key: 'TradeBSymbol', label: 'Token B', headerIcon: <FaCoins />, sortable: true, render: (v) => v || '-' },
    { key: 'TokenAQuantity', label: 'Token A Quantity', headerIcon: <MdCalculate />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '0' },
    { key: 'TokenBQuantity', label: 'Token B Quantity', headerIcon: <MdCalculate />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '0' },
    { key: 'EntryPrice', label: 'Entry Price', headerIcon: <HiCurrencyDollar />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '-' },
    { key: 'Trade_type', label: 'Trade Type', headerIcon: <MdCategory />, sortable: true, render: (v) => v || '-' },
    { key: 'algotype', label: 'Algo Type', headerIcon: <MdSettings />, sortable: true, render: (v) => v || '-' },
    { key: 'Steps', label: 'Steps', headerIcon: <FaHashtag />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '0' },
    { key: 'algolimit', label: 'Algo Limit', headerIcon: <FaHashtag />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '-' },
    { key: 'spread', label: 'Spread', headerIcon: <MdBarChart />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '-' },
    { key: 'targetspread', label: 'Target Spread', headerIcon: <FaBullseye />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '-' },
    { key: 'ocoSpread', label: 'OCO Spread', headerIcon: <MdSwapVerticalCircle />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '-' },
    { key: 'ocoTriggerSpread', label: 'OCO Trigger Difference', headerIcon: <MdSettings />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '-' },
    { key: 'ocostopcount', label: 'OCO Stop Count', headerIcon: <MdSettings />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '-' },
    { key: 'ocoUnlockStatus', label: 'OCO Unlock Status', headerIcon: <MdSettings />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '-' },
    { key: 'UpsideocoAccount', label: 'Upside OCO Account', headerIcon: <MdAccountBalanceWallet />, sortable: true, render: (v) => v || '-' },
    { key: 'DownsideocoAccount', label: 'Downside OCO Account', headerIcon: <MdAccountBalanceWallet />, sortable: true, render: (v) => v || '-' },
    { key: 'MaxQuantity', label: 'Max Quantity', headerIcon: <MdTrendingUp />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '0' },
    { key: 'upsideNetQuantity', label: 'Upside Net Quantity', headerIcon: <MdArrowUpward />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '0' },
    { key: 'downsideNetQuantity', label: 'Downside Net Quantity', headerIcon: <MdArrowDownward />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '0' },
    { key: 'upsideocoNetCount', label: 'Upside OCO Net Count', headerIcon: <MdShoppingCart />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '0' },
    { key: 'downsideocoNetCount', label: 'Downside OCO Net Count', headerIcon: <MdShoppingCart />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '0' },
    { key: 'decimalsA', label: 'Decimals A', headerIcon: <FaHashtag />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '0' },
    { key: 'decimalsB', label: 'Decimals B', headerIcon: <FaHashtag />, sortable: true, render: (v) => v !== null && v !== undefined ? String(v) : '0' },
    { key: 'entryWaveTag', label: 'Wave Tag', headerIcon: <MdSwapHoriz />, sortable: true, render: (v) => v || '-' },
    {
      key: 'createdAt',
      label: 'Created At',
      headerIcon: <MdSchedule />,
      sortable: true,
      render: (value) => {
        if (!value) return '-';
        const date = new Date(value);
        return date.toLocaleString('en-GB', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
      }
    },
    {
      key: 'updatedAt',
      label: 'Updated At',
      headerIcon: <MdUpdate />,
      sortable: true,
      render: (value) => {
        if (!value) return '-';
        const date = new Date(value);
        return date.toLocaleString('en-GB', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
      }
    },
  ]), [handleRowClick, theme.primary, theme.secondary]);

  if (!botGroupId) {
    return <div className="p-6">Missing botGroupId</div>;
  }

  return (
    <div className="space-y-6">
      <AutoPageHeader 
        icon={MdOpenInNew} 
        title={parentBotName || 'Autotrading Agent Ledger'}
        subtitle={parentBotName ? 'View and manage autotrading agents' : 'Loading...'}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={handleBackNavigation}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border bg-white text-sm"
            style={{ borderColor: `rgba(${theme.primaryRgb}, 0.2)` }}
          >
            <MdArrowBack />
            Back
          </button>
          <button
            onClick={() => router.push(`/features/oco-grid-agent/bot-group-analysis/${botGroupId}?status=${status || ''}&from=child`)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white text-sm font-medium shadow-lg hover:shadow-xl transition-all"
            style={{ background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` }}
          >
            <MdBarChart />
            Visual Analysis
          </button>
        </div>
        <div className="text-sm text-zinc-600">
          {status ? <> · <span className="font-semibold">Status:</span> {status}</> : null}
          {childBots?.length ? <> · <span className="font-semibold">Autogenerated:</span> {childBots.length}</> : null}
        </div>
      </div>

      {error ? (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 text-sm text-red-800">
          {error}
        </div>
      ) : null}
      
      {loading ? (
        <div className="p-4 rounded-lg border bg-white text-sm text-zinc-600">
          Loading autotrading agents…
        </div>
      ) : null}

      {/* Net Avg Prices */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border bg-white p-5 shadow-lg" style={{ borderColor: `rgba(${theme.primaryRgb}, 0.15)` }}>
          <div className="flex items-center gap-2 text-sm text-zinc-600 mb-2">
            <MdTrendingDown style={{ color: theme.primary }} />
            Net Sell Avg Price
          </div>
          <div className="text-2xl font-extrabold text-zinc-900">
            {net?.netSellAvgPrice != null ? Number(net.netSellAvgPrice).toFixed(6) : '—'}
          </div>
        </div>
        <div className="rounded-2xl border bg-white p-5 shadow-lg" style={{ borderColor: `rgba(${theme.primaryRgb}, 0.15)` }}>
          <div className="flex items-center gap-2 text-sm text-zinc-600 mb-2">
            <MdTrendingUp style={{ color: theme.primary }} />
            Net Buy Avg Price
          </div>
          <div className="text-2xl font-extrabold text-zinc-900">
            {net?.netBuyAvgPrice != null ? Number(net.netBuyAvgPrice).toFixed(6) : '—'}
          </div>
        </div>
      </div>

      {/* Master Agents Section */}
      {(sellBot || buyBot) && (
        <div className="rounded-2xl border bg-white p-5 shadow-lg" style={{ borderColor: `rgba(${theme.primaryRgb}, 0.15)` }}>
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-700 mb-4">
            <FaRobot style={{ color: theme.primary }} />
            Master Agents
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Sell Bot Card */}
            {sellBot && (
              <button
                onClick={() => navigateToTransactions(sellBot)}
                className="group relative overflow-hidden rounded-xl p-4 text-left transition-all duration-200 hover:shadow-md active:scale-[0.98]"
                style={{ 
                  background: 'linear-gradient(135deg, #fef3c7 0%, #fffbeb 100%)',
                  border: '1px solid #fcd34d'
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-amber-500 text-white shadow-md">
                    <MdTrendingDown className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-amber-900 truncate">{sellBot.Bot_name}</div>
                    <div className="text-xs text-amber-600/80">Sell Agent · Click for Transactions</div>
                  </div>
                  <div className="p-1.5 rounded-full bg-amber-100 group-hover:bg-amber-200 transition-colors">
                    <svg className="w-4 h-4 text-amber-600 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </button>
            )}

            {/* Buy Bot Card */}
            {buyBot && (
              <button
                onClick={() => navigateToTransactions(buyBot)}
                className="group relative overflow-hidden rounded-xl p-4 text-left transition-all duration-200 hover:shadow-md active:scale-[0.98]"
                style={{ 
                  background: 'linear-gradient(135deg, #dcfce7 0%, #f0fdf4 100%)',
                  border: '1px solid #86efac'
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-green-500 text-white shadow-md">
                    <MdTrendingUp className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-green-900 truncate">{buyBot.Bot_name}</div>
                    <div className="text-xs text-green-600/80">Buy Agent · Click for Transactions</div>
                  </div>
                  <div className="p-1.5 rounded-full bg-green-100 group-hover:bg-green-200 transition-colors">
                    <svg className="w-4 h-4 text-green-600 group-hover:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="space-y-4">
        <Suspense fallback={<TableSkeleton />}>
          <TradingTable
            tabs={[{ id: 'child', label: 'Child Bots', data: paginatedData }]}
            filters={[]}
            dateRangePicker={dateRangeComponent}
            searchBar={searchBarComponent}
            columns={columns}
            selectable={false}
            showSerialNumber={true}
            startSerialNumber={(currentPage - 1) * itemsPerPage + 1}
            onRowClick={handleRowClick}
          />
        </Suspense>

        <Suspense fallback={<ComponentSkeleton />}>
          <Pagination
            totalItems={filteredData.length}
            itemsPerPage={itemsPerPage}
            currentPage={currentPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={handleItemsPerPageChange}
            showProgressBar={false}
            showItemRange={true}
            itemsPerPageOptions={[5, 10, 20, 50, 100]}
          />
        </Suspense>
      </div>
    </div>
  );
}


