'use client';

import { useState, useEffect, useMemo, useCallback, memo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AutoPageHeader } from '../../components/ui';
import { StatCard } from '../../components/ui/Cards';
import { MdBarChart, MdRefresh, MdSpeed, MdGroup, MdAccessTime, MdTrendingUp, MdShowChart, MdExpandMore, MdTouchApp, MdSearch, MdCalendarToday, MdSwapHoriz, MdInsights, MdAttachMoney, MdChevronLeft, MdChevronRight } from 'react-icons/md';
import { SiBinance, SiTradingview, SiHiveBlockchain } from 'react-icons/si';
import { api } from '../../api/services';
import { useAlert } from '../../contexts/AlertContext';
import { useTheme } from '../../contexts/ThemeContext';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const EXCHANGE_VISUALS = {
  binance: {
    color: '#eab308',
    badgeBg: 'rgba(234, 179, 8, 0.15)',
    border: '#d4af37',
    shadow: 'rgba(234, 179, 8, 0.2)',
    bg: 'linear-gradient(135deg, rgba(234, 179, 8, 0.08), rgba(255, 255, 255, 0.9))',
    icon: SiBinance,
    detailIcon: null,
  },
  deribit: {
    color: '#0A48CE',
    badgeBg: 'rgba(10, 72, 206, 0.15)',
    border: '#0A48CE',
    shadow: 'rgba(10, 72, 206, 0.2)',
    bg: 'linear-gradient(135deg, rgba(10, 72, 206, 0.08), rgba(255, 255, 255, 0.9))',
    icon: SiTradingview,
    detailIcon: '/deribit.svg',
  },
  hyperliquid: {
    color: '#47BDAD',
    badgeBg: 'rgba(71, 189, 173, 0.15)',
    border: '#47BDAD',
    shadow: 'rgba(71, 189, 173, 0.2)',
    bg: 'linear-gradient(135deg, rgba(71, 189, 173, 0.08), rgba(255, 255, 255, 0.9))',
    icon: SiHiveBlockchain,
    detailIcon: '/hyperliquid.png',
  },
};

function formatRtps(value) {
  if (value === null || value === undefined) return 'N/A';
  return Number(value).toLocaleString();
}

const DETAIL_PANEL_CONFIG = {
  rtps: {
    primaryIcon: MdSpeed,
    primaryLabel: (exchange) => `${exchange} RTPS`,
    primaryValue: (point) => formatRtps(point.rtps),
    totalIcon: MdInsights,
    totalLabel: () => 'Overall RTPS',
    totalValue: (point) => formatRtps(point.totalRtps),
    groupMetricLabel: 'RTPS',
    groupMetricValue: (group) => formatRtps(group.totalRtps ?? 0),
    botMetricLabel: 'RTPS:',
    botMetricValue: (bot) => formatRtps(bot.rtps),
    formatMetricValue: (value) => value,
  },
  volume: {
    primaryIcon: MdBarChart,
    primaryLabel: (exchange) => `${exchange} Volume`,
    primaryValue: (point) => `$${formatNumber(point.volume || 0)}`,
    totalIcon: MdAttachMoney,
    totalLabel: () => 'Overall Volume',
    totalValue: (point) => `$${formatNumber(point.totalVolume || 0)}`,
    groupMetricLabel: 'Volume',
    groupMetricValue: (group) => `$${formatNumber(group.totalVolume || 0)}`,
    botMetricLabel: 'Volume:',
    botMetricValue: (bot) => `$${formatNumber(bot.volume || 0)}`,
    formatMetricValue: (value) => value,
  },
};

function capitalize(value = '') {
  if (!value) return '';
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatNumber(num = 0) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(2) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(2) + 'K';
  }
  return Number.isFinite(num) ? num.toFixed(2) : '0.00';
}

function formatDateTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateTimeShort(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function calculateDuration(createdAt, updatedAt) {
  const start = new Date(createdAt);
  const end = new Date(updatedAt);
  const diffMs = end - start;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays > 0) {
    const remainingHours = diffHours % 24;
    return `${diffDays}d ${remainingHours}h`;
  }
  if (diffHours > 0) {
    const remainingMins = diffMins % 60;
    return `${diffHours}h ${remainingMins}m`;
  }
  return `${diffMins}m`;
}

function formatCombinationName(combinationName) {
  const parts = combinationName.split('/');

  if (parts.length >= 4) {
    const exchangeA = parts[0];
    const exchangeB = parts[1];
    const tokenA = parts.slice(2, parts.length - 1).join('-');
    const tokenB = parts[parts.length - 1];

    return `${tokenA} - ${tokenB} (${exchangeA}-${exchangeB})`;
  }

  return combinationName;
}

function getExchangeVisual(exchange = '') {
  return EXCHANGE_VISUALS[exchange] || {
    color: '#6366f1',
    badgeBg: 'rgba(99, 102, 241, 0.15)',
    border: '#4f46e5',
    shadow: 'rgba(99, 102, 241, 0.2)',
    bg: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08), rgba(255, 255, 255, 0.9))',
    icon: MdBarChart,
    detailIcon: null,
  };
}

function renderExchangeIcon(exchange, { size = 18, className = '' } = {}) {
  const visual = getExchangeVisual(exchange);
  if (!visual) return null;

  if (visual.detailIcon) {
    return (
      <img
        src={visual.detailIcon}
        alt={`${exchange} logo`}
        className={`object-contain ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  const IconComponent = visual.icon;
  if (IconComponent) {
    return (
      <IconComponent
        className={className}
        style={{ color: visual.color, width: size, height: size }}
      />
    );
  }

  return null;
}

function filterBotsByDate(bots, fromDateStr, toDateStr) {
  if (!fromDateStr && !toDateStr) return bots;

  const filteredBots = {};

  Object.entries(bots).forEach(([botName, botData]) => {
    const botCreatedDate = new Date(botData.createdAt);

    if (fromDateStr && !toDateStr) {
      const fromDateTime = new Date(fromDateStr);
      fromDateTime.setHours(0, 0, 0, 0);

      if (botCreatedDate >= fromDateTime) {
        filteredBots[botName] = botData;
      }
    } else if (!fromDateStr && toDateStr) {
      const toDateTime = new Date(toDateStr);
      toDateTime.setHours(23, 59, 59, 999);

      if (botCreatedDate <= toDateTime) {
        filteredBots[botName] = botData;
      }
    } else if (fromDateStr && toDateStr) {
      const fromDateTime = new Date(fromDateStr);
      fromDateTime.setHours(0, 0, 0, 0);

      const toDateTime = new Date(toDateStr);
      toDateTime.setHours(23, 59, 59, 999);

      if (botCreatedDate >= fromDateTime && botCreatedDate <= toDateTime) {
        filteredBots[botName] = botData;
      }
    }
  });

  return filteredBots;
}

function buildCombinationGroups(point) {
  if (!point?.bots) return [];
  const groupMap = new Map();

  point.bots.forEach((bot) => {
    const rawCombination = bot.rawCombination;
    const label = bot.formattedCombination || formatCombinationName(rawCombination || 'Combination');
    if (!groupMap.has(label)) {
      groupMap.set(label, {
        label,
        rawCombination,
        bots: [],
        totalSpread: 0,
        totalTargetSpread: 0,
        totalOcoSpread: 0,
        totalRtps: 0,
        totalVolume: 0,
        count: 0,
      });
    }
    const group = groupMap.get(label);
    group.bots.push(bot);
    group.totalSpread += bot.spread || 0;
    group.totalTargetSpread += bot.targetspread || 0;
    if (Number(bot.ocoSpread)) {
      group.totalOcoSpread += bot.ocoSpread || 0;
      group.nonZeroOcoCount = (group.nonZeroOcoCount || 0) + 1;
    }
    group.totalRtps += bot.rtps || 0;
    group.totalVolume += bot.volume || 0;
    group.count += 1;
  });

  return Array.from(groupMap.values()).map((group) => ({
    label: group.label,
    rawCombination: group.rawCombination,
    bots: group.bots,
    avgSpread: group.count > 0 ? group.totalSpread / group.count : null,
    avgTargetSpread: group.count > 0 ? group.totalTargetSpread / group.count : null,
    avgOcoSpread:
      group.nonZeroOcoCount && group.nonZeroOcoCount > 0
        ? group.totalOcoSpread / group.nonZeroOcoCount
        : null,
    totalRtps: group.totalRtps,
    totalVolume: group.totalVolume,
  }));
}

function recalculateCombinationStats(combination, filteredBots) {
  const botArray = Object.values(filteredBots);
  if (botArray.length === 0) {
    return null;
  }

  let maxRtpsBot = botArray[0];
  let minRtpsBot = botArray[0];

  botArray.forEach((bot) => {
    if (bot.rtps > maxRtpsBot.rtps) {
      maxRtpsBot = bot;
    }
    if (bot.rtps < minRtpsBot.rtps) {
      minRtpsBot = bot;
    }
  });

  if (botArray.length === 1 || maxRtpsBot.botName === minRtpsBot.botName) {
    minRtpsBot = null;
  }

  const avgSpread = botArray.reduce((sum, bot) => sum + (bot.spread || 0), 0) / botArray.length;
  const avgTargetSpread = botArray.reduce((sum, bot) => sum + (bot.targetspread || 0), 0) / botArray.length;
  const ocoValues = botArray.filter((bot) => Number(bot.ocoSpread));
  const avgOcoSpread =
    ocoValues.length > 0
      ? ocoValues.reduce((sum, bot) => sum + (bot.ocoSpread || 0), 0) / ocoValues.length
      : null;

  return {
    totalVolume: botArray.reduce((sum, bot) => sum + (bot.volume || 0), 0),
    totalRtps: botArray.reduce((sum, bot) => sum + (bot.rtps || 0), 0),
    totalPnl: botArray.reduce((sum, bot) => sum + (bot.pnl || 0), 0),
    numberOfBots: botArray.length,
    averageSpread: avgSpread,
    averageTargetSpread: avgTargetSpread,
    averageOcoSpread: avgOcoSpread,
    maxRtpsBot,
    minRtpsBot,
    bots: filteredBots,
  };
}

function aggregateDataByPeriod(timeBasedData, timePeriod, filters = {}) {
  if (!timeBasedData?.totalVolumertpsPairsData) return { data: [], exchanges: [] };

  const periodMap = new Map();
  const exchanges = Object.keys(timeBasedData.totalVolumertpsPairsData);

  Object.entries(timeBasedData.totalVolumertpsPairsData).forEach(([exchange, exchangeInfo]) => {
    const combinations = exchangeInfo.combinations || {};

    Object.entries(combinations).forEach(([combinationName, combinationData]) => {
      const bots = combinationData.bots || {};

      Object.entries(bots).forEach(([botName, botData]) => {
        const botDate = new Date(botData.createdAt);
        if (Number.isNaN(botDate.getTime())) return;

        const year = botDate.getFullYear().toString();
        const month = String(botDate.getMonth() + 1).padStart(2, '0');
        const day = String(botDate.getDate()).padStart(2, '0');

        if (filters.year && year !== filters.year) return;
        if ((timePeriod === 'daily' || timePeriod === 'hourly') && filters.month && month !== filters.month) return;
        if (timePeriod === 'daily' && filters.day && day !== filters.day) return;
        if (timePeriod === 'hourly' && filters.day && day !== filters.day) return;

        let periodKey;
        let periodLabel;

        if (timePeriod === 'yearly') {
          periodKey = year;
          periodLabel = periodKey;
        } else if (timePeriod === 'monthly') {
          periodKey = `${year}-${month}`;
          periodLabel = `${MONTH_NAMES[parseInt(month, 10) - 1]} ${year}`;
        } else if (timePeriod === 'daily') {
          periodKey = botDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          });
          periodLabel = periodKey;
        } else if (timePeriod === 'hourly') {
          const dateKey = botDate.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          });
          const hour = String(botDate.getHours()).padStart(2, '0');
          periodKey = `${dateKey}-${hour}:00`;
          periodLabel = `${dateKey} ${hour}:00`;
        }

        if (!periodMap.has(periodKey)) {
          const periodObj = { date: periodLabel, dateKey: periodKey, total_rtps: 0, total_volume: 0 };
          exchanges.forEach((ex) => {
            periodObj[`${ex}_rtps`] = 0;
            periodObj[`${ex}_volume`] = 0;
            periodObj[`${ex}_bots`] = [];
          });
          periodMap.set(periodKey, periodObj);
        }

        const periodData = periodMap.get(periodKey);
        periodData[`${exchange}_rtps`] += botData.rtps || 0;
        periodData.total_rtps += botData.rtps || 0;
        periodData[`${exchange}_volume`] += botData.volume || 0;
        periodData.total_volume += botData.volume || 0;

        periodData[`${exchange}_bots`].push({
          name: botName,
          spread: botData.spread,
          targetspread: botData.targetspread,
          ocoSpread: botData.ocoSpread,
          formattedCombination: formatCombinationName(combinationName),
          rawCombination: combinationName,
          exchange,
          rtps: botData.rtps,
          volume: botData.volume,
          pnl: botData.pnl,
        });
      });
    });
  });

  periodMap.forEach((periodData) => {
    exchanges.forEach((exchange) => {
      const bots = periodData[`${exchange}_bots`];
      if (bots && bots.length > 0) {
        const avgSpread = bots.reduce((sum, bot) => sum + (bot.spread || 0), 0) / bots.length;
        const avgTargetSpread = bots.reduce((sum, bot) => sum + (bot.targetspread || 0), 0) / bots.length;
        const ocoBots = bots.filter((bot) => Number(bot.ocoSpread));
        const avgOcoSpread =
          ocoBots.length > 0
            ? ocoBots.reduce((sum, bot) => sum + (bot.ocoSpread || 0), 0) / ocoBots.length
            : null;
        periodData[`${exchange}_avgSpread`] = avgSpread;
        periodData[`${exchange}_avgTargetSpread`] = avgTargetSpread;
        if (avgOcoSpread !== null) {
          periodData[`${exchange}_avgOcoSpread`] = avgOcoSpread;
        } else {
          delete periodData[`${exchange}_avgOcoSpread`];
        }
      }
    });
  });

  const dataArray = Array.from(periodMap.values());
  if (timePeriod === 'yearly') {
    dataArray.sort((a, b) => a.date.localeCompare(b.date));
  } else {
    dataArray.sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      if (!Number.isNaN(dateA.getTime()) && !Number.isNaN(dateB.getTime())) {
        return dateA - dateB;
      }
      return a.dateKey.localeCompare(b.dateKey);
    });
  }

  return { data: dataArray, exchanges };
}

const DetailPanel = memo(function DetailPanel({
  type,
  selectedPoint,
  combinationGroups,
  expandedKey,
  onToggleGroup,
  themeSecondaryColor,
  themeDarkColor,
}) {
  if (!selectedPoint) return null;
  const visual = getExchangeVisual(selectedPoint.exchange);
  const ExchangeIcon = visual.icon;
  const config = DETAIL_PANEL_CONFIG[type];

  return (
    <div className="lg:col-span-1">
      <div
        className="p-5 rounded-3xl border h-full shadow-sm transition-transform duration-200"
        style={{
          borderColor: visual.border,
          boxShadow: `0 18px 40px ${visual.shadow}`,
          background: visual.bg,
        }}
      >
        <div className="flex items-center justify-between mb-3 pb-3 border-b border-white/60">
          <div className="flex items-center gap-2 font-semibold text-zinc-900">
            <MdCalendarToday className="w-4 h-4 text-zinc-500" />
            {selectedPoint.date}
          </div>
          <span
            className="px-3 py-1 rounded-full text-xs font-semibold capitalize border flex items-center gap-1 transition-colors"
            style={{
              backgroundColor: visual.badgeBg,
              color: visual.color,
              borderColor: visual.border,
            }}
          >
            {ExchangeIcon && <ExchangeIcon className="w-4 h-4" />}
            {selectedPoint.exchange}
          </span>
        </div>

        <div className="mb-4 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-zinc-700">
            {config.primaryIcon && <config.primaryIcon className="w-4 h-4 text-zinc-500" />}
            <span>{config.primaryLabel(capitalize(selectedPoint.exchange))}:</span>
            <span style={{ color: visual.color }}>{config.primaryValue(selectedPoint)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-zinc-700">
            {config.totalIcon && <config.totalIcon className="w-4 h-4 text-zinc-500" />}
            <span>{config.totalLabel()}:</span>
            <span style={{ color: visual.color }}>{config.totalValue(selectedPoint)}</span>
          </div>
        </div>

        <div className="text-xs font-medium mb-3 text-zinc-500">
          {selectedPoint.bots.length} bot(s) associated
        </div>

        <div className="space-y-3 overflow-y-auto pr-2" style={{ maxHeight: '320px' }}>
          {combinationGroups.length === 0 ? (
            <div className="text-xs text-zinc-500">No bot data available for this period.</div>
          ) : (
            combinationGroups.map((group, groupIdx) => {
              const groupKey = group.label || `group-${groupIdx}`;
              const isExpanded = expandedKey === groupKey;
              return (
                <div
                  key={`${group.label}-${groupIdx}`}
                  className="bg-white rounded-2xl border border-zinc-200 shadow-sm transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onToggleGroup(groupKey)}
                    className="w-full flex items-center justify-between gap-2 px-4 py-3 border-b border-zinc-100 text-left hover:bg-zinc-50/80 transition-colors rounded-t-2xl"
                  >
                    <div>
                      <div className="text-xs font-semibold text-zinc-900 flex items-center gap-2">
                        <MdExpandMore className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                        <span>{group.label}</span>
                      </div>
                      <div className="text-[11px] text-zinc-500 mt-1 ml-6 flex flex-wrap gap-x-3 gap-y-1">
                        <span className="font-semibold text-zinc-700">
                          Avg Spread: {typeof group.avgSpread === 'number' ? group.avgSpread.toFixed(4) : 'N/A'}
                        </span>
                        <span className="font-semibold text-zinc-700">
                          Avg Target: {typeof group.avgTargetSpread === 'number' ? group.avgTargetSpread.toFixed(4) : 'N/A'}
                        </span>
                        {typeof group.avgOcoSpread === 'number' && group.avgOcoSpread !== 0 && (
                          <span className="font-semibold text-zinc-700">Avg OCO: {group.avgOcoSpread.toFixed(4)}</span>
                        )}
                        <span className="font-semibold text-zinc-700">
                          {config.groupMetricLabel}: {config.groupMetricValue(group)}
                        </span>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-zinc-500 whitespace-nowrap">
                      {group.bots.length} bot{group.bots.length !== 1 ? 's' : ''}
                    </span>
                  </button>
                  {isExpanded && (
                    <div className="p-4 space-y-3 max-h-64 overflow-y-auto pr-1">
                      {group.bots.map((bot, idx) => (
                        <div
                          key={`${bot.name}-${idx}`}
                          className="p-3 bg-white rounded-xl border border-zinc-200 text-xs shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
                        >
                          <div className="font-medium text-zinc-900 mb-1 truncate" title={bot.name}>
                            {bot.name}
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <div>
                              <span className="text-zinc-600">Spread:</span>
                              <span className="font-semibold ml-1" style={{ color: visual.color }}>
                                {bot.spread}
                              </span>
                            </div>
                            <div>
                              <span className="text-zinc-600">Target:</span>
                              <span className="font-semibold ml-1" style={{ color: themeSecondaryColor }}>
                                {bot.targetspread}
                              </span>
                            </div>
                            {Number(bot.ocoSpread) !== 0 && (
                              <div>
                                <span className="text-zinc-600">OCO:</span>
                                <span className="font-semibold ml-1" style={{ color: themeSecondaryColor }}>
                                  {bot.ocoSpread}
                                </span>
                              </div>
                            )}
                            <div>
                              <span className="text-zinc-600">{config.botMetricLabel}</span>
                              <span className="font-semibold ml-1" style={{ color: themeDarkColor }}>
                                {config.botMetricValue(bot)}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
});

// Force dynamic rendering to prevent static generation issues with useSearchParams
export const dynamic = 'force-dynamic';

function VolumeRtpsReportPageContent() {
  const searchParams = useSearchParams();
  const [reportData, setReportData] = useState(null);
  const [timeBasedData, setTimeBasedData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [timePeriodTab, setTimePeriodTab] = useState('daily');
  const [selectedYear, setSelectedYear] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [volumeTimeTab, setVolumeTimeTab] = useState('daily');
  const [volumeYear, setVolumeYear] = useState(null);
  const [volumeMonth, setVolumeMonth] = useState(null);
  const [volumeDay, setVolumeDay] = useState(null);
  const [selectedRtpsPoint, setSelectedRtpsPoint] = useState(null);
  const [selectedVolumePoint, setSelectedVolumePoint] = useState(null);
  const [rtpsExchangeIndex, setRtpsExchangeIndex] = useState(0);
  const [volumeExchangeIndex, setVolumeExchangeIndex] = useState(0);
  const [expandedRtpsCombination, setExpandedRtpsCombination] = useState(null);
  const [expandedVolumeCombination, setExpandedVolumeCombination] = useState(null);
  const [pairSearchQuery, setPairSearchQuery] = useState('');
  const { showAlert } = useAlert();

  const filterNonZeroMetrics = useCallback((metricsMap = {}) => {
    return Object.entries(metricsMap).filter(([, amount]) => Number(amount) > 0);
  }, []);

  // Helper function to find all exchanges with data at a given date
  const findAllExchangesAtDate = useCallback((data, date, dataKeySuffix) => {
    const dataPoint = data.find(d => d.date === date);
    if (!dataPoint) return [];

    const exchanges = [];
    Object.keys(dataPoint).forEach(key => {
      if (key.endsWith(dataKeySuffix) && dataPoint[key] != null && dataPoint[key] !== undefined) {
        const exchange = key.replace(dataKeySuffix, '');
        // Exclude 'total' entries - we only want actual exchanges
        if (exchange && exchange !== 'total' && !exchanges.includes(exchange)) {
          exchanges.push(exchange);
        }
      }
    });
    return exchanges;
  }, []);

  const themeGradient = 'linear-gradient(135deg, var(--theme-primary) 0%, var(--theme-secondary) 100%)';
  const themeShadow = '0 4px 12px rgba(var(--theme-primary-rgb), 0.28)';
  const themeSurface = 'rgba(var(--theme-primary-rgb), 0.12)';
  const themeSurfaceStrong = 'rgba(var(--theme-primary-rgb), 0.18)';
  const themeBorder = '1px solid rgba(var(--theme-primary-rgb), 0.2)';
  const themeSoftGradient = 'linear-gradient(135deg, rgba(var(--theme-primary-rgb), 0.04), rgba(var(--theme-primary-rgb), 0.01))';
  const themeSecondaryColor = 'var(--theme-secondary)';
  const themeDarkColor = 'var(--theme-dark)';
  const handleInputFocus = useCallback(
    (event) => {
      event.target.style.borderColor = 'var(--theme-primary)';
      event.target.style.boxShadow = '0 0 0 2px rgba(var(--theme-primary-rgb), 0.16)';
    },
    []
  );
  const handleInputBlur = useCallback((event) => {
    event.target.style.borderColor = '#e4e4e7';
    event.target.style.boxShadow = 'none';
  }, []);

  const availableTimeOptions = useMemo(() => {
    if (!timeBasedData?.totalVolumertpsPairsData) return { years: [], monthsByYear: {}, daysByYearMonth: {} };

    const yearSet = new Set();
    const monthsByYearMap = new Map();
    const daysByYearMonthMap = new Map();

    Object.values(timeBasedData.totalVolumertpsPairsData).forEach((exchangeInfo) => {
      const combinations = exchangeInfo.combinations || {};
      Object.values(combinations).forEach((combinationData) => {
        const bots = combinationData.bots || {};
        Object.values(bots).forEach((botData) => {
          const botDate = new Date(botData.createdAt);
          if (Number.isNaN(botDate.getTime())) return;

          const year = botDate.getFullYear().toString();
          const month = String(botDate.getMonth() + 1).padStart(2, '0');
          const day = String(botDate.getDate()).padStart(2, '0');

          yearSet.add(year);
          if (!monthsByYearMap.has(year)) {
            monthsByYearMap.set(year, new Set());
          }
          monthsByYearMap.get(year).add(month);

          const yearMonthKey = `${year}-${month}`;
          if (!daysByYearMonthMap.has(yearMonthKey)) {
            daysByYearMonthMap.set(yearMonthKey, new Set());
          }
          daysByYearMonthMap.get(yearMonthKey).add(day);
        });
      });
    });

    const years = Array.from(yearSet).sort();
    const monthsByYear = {};
    years.forEach((year) => {
      const monthsSet = monthsByYearMap.get(year) || new Set();
      monthsByYear[year] = Array.from(monthsSet).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    });

    const daysByYearMonth = {};
    daysByYearMonthMap.forEach((daySet, key) => {
      daysByYearMonth[key] = Array.from(daySet).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    });

    return { years, monthsByYear, daysByYearMonth };
  }, [timeBasedData]);

  const volumeBreakdownByExchange = useMemo(() => {
    const base = timeBasedData?.timeBasedData || {};
    return {
      lastDay: filterNonZeroMetrics(base.lastDayVolumeByExchanges || {}),
      lastWeek: filterNonZeroMetrics(base.lastWeekVolumeByExchanges || {}),
      last15Days: filterNonZeroMetrics(base.last15DaysVolumeByExchanges || {}),
      lastMonth: filterNonZeroMetrics(base.lastMonthVolumeByExchanges || {}),
    };
  }, [timeBasedData, filterNonZeroMetrics]);

  const rtpsBreakdownByExchange = useMemo(() => {
    const base = timeBasedData?.timeBasedData || {};
    return {
      lastDay: filterNonZeroMetrics(base.lastDayRtpsByExchanges || {}),
    };
  }, [timeBasedData, filterNonZeroMetrics]);

  const exchangeList = useMemo(
    () => Object.keys(timeBasedData?.totalVolumertpsPairsData || {}),
    [timeBasedData]
  );
  const [activeExchange, setActiveExchange] = useState('');

  useEffect(() => {
    if (!exchangeList.length) {
      if (activeExchange) setActiveExchange('');
      return;
    }
    if (!activeExchange || !exchangeList.includes(activeExchange)) {
      setActiveExchange(exchangeList[0]);
    }
  }, [exchangeList, activeExchange]);

  useEffect(() => {
    setPairSearchQuery('');
  }, [activeExchange]);

  const fetchVolumeReport = async () => {
    try {
      setLoading(true);

      // Fetch both total and time-based data
      const [totalResponse, timeResponse] = await Promise.all([
        api.getVolumeReportTotal(),
        api.getVolumeReportByTimeTotal()
      ]);

      if (totalResponse.success) {
        setReportData(totalResponse.totals);
        setLastUpdated(totalResponse.lastUpdated);
      } else {
        showAlert('error', 'Failed to fetch total volume report');
      }

      if (timeResponse.success) {
        setTimeBasedData(timeResponse.data);
      } else {
        showAlert('error', 'Failed to fetch time-based volume report');
      }

    } catch (error) {
      console.error('Error fetching volume reports:', error);
      showAlert('error', 'Failed to fetch volume reports. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVolumeReport();
  }, []);

  // Read tab from URL query parameter and set active tab
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['overview', 'timebased', 'exchanges'].includes(tabParam)) {
      setActiveTab(tabParam);
    } else if (!tabParam) {
      // Default to overview when no tab param is present (Executive Summary)
      setActiveTab('overview');
    }
    // Scroll to top when tab changes
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [searchParams]);

  useEffect(() => {
    setExpandedRtpsCombination(null);
  }, [selectedRtpsPoint]);

  useEffect(() => {
    setExpandedVolumeCombination(null);
  }, [selectedVolumePoint]);

  useEffect(() => {
    const { years, monthsByYear, daysByYearMonth } = availableTimeOptions;

    if (!years.length) {
      return;
    }

    if (!selectedYear || !years.includes(selectedYear)) {
      setSelectedYear(years[years.length - 1]);
      return;
    }

    if (timePeriodTab === 'daily' || timePeriodTab === 'hourly') {
      const monthsForYear = monthsByYear[selectedYear] || [];
      if (!monthsForYear.length) {
        return;
      }

      if (!selectedMonth || !monthsForYear.includes(selectedMonth)) {
        setSelectedMonth(monthsForYear[monthsForYear.length - 1]);
        return;
      }

      if (timePeriodTab === 'hourly') {
        const dayKey = `${selectedYear}-${selectedMonth}`;
        const daysForMonth = daysByYearMonth[dayKey] || [];

        if (!daysForMonth.length) {
          return;
        }

        if (!selectedDay || !daysForMonth.includes(selectedDay)) {
          setSelectedDay(daysForMonth[daysForMonth.length - 1]);
          return;
        }
      }
    }
  }, [timePeriodTab, availableTimeOptions, selectedYear, selectedMonth, selectedDay]);

  useEffect(() => {
    if (selectedYear !== null || selectedMonth !== null || selectedDay !== null) {
      setSelectedRtpsPoint(null);
      setRtpsExchangeIndex(0);
    }
  }, [selectedYear, selectedMonth, selectedDay]);

  useEffect(() => {
    if (volumeTimeTab !== 'yearly' || volumeYear !== null || volumeMonth !== null || volumeDay !== null) {
      setSelectedVolumePoint(null);
      setVolumeExchangeIndex(0);
    }
  }, [volumeTimeTab, volumeYear, volumeMonth, volumeDay]);

  useEffect(() => {
    const { years, monthsByYear, daysByYearMonth } = availableTimeOptions;
    if (!years.length) return;

    if (volumeTimeTab === 'yearly') {
      if (volumeYear !== null) setVolumeYear(null);
      if (volumeMonth !== null) setVolumeMonth(null);
      if (volumeDay !== null) setVolumeDay(null);
      return;
    }

    if (!volumeYear || !years.includes(volumeYear)) {
      setVolumeYear(years[years.length - 1]);
      setVolumeMonth(null);
      setVolumeDay(null);
      return;
    }

    if (volumeTimeTab === 'monthly') {
      if (volumeMonth !== null) setVolumeMonth(null);
      if (volumeDay !== null) setVolumeDay(null);
      return;
    }

    const monthsForYear = monthsByYear[volumeYear] || [];
    if (!monthsForYear.length) {
      if (volumeMonth !== null) setVolumeMonth(null);
      if (volumeDay !== null) setVolumeDay(null);
      return;
    }

    if (!volumeMonth || !monthsForYear.includes(volumeMonth)) {
      setVolumeMonth(monthsForYear[monthsForYear.length - 1]);
      setVolumeDay(null);
      return;
    }

    const daysForMonth = daysByYearMonth[`${volumeYear}-${volumeMonth}`] || [];

    if (volumeTimeTab === 'daily') {
      if (volumeDay !== null) setVolumeDay(null);
      return;
    }

    if (volumeTimeTab === 'hourly') {
      if (!daysForMonth.length) {
        if (volumeDay !== null) setVolumeDay(null);
        return;
      }
      if (!volumeDay || !daysForMonth.includes(volumeDay)) {
        setVolumeDay(daysForMonth[daysForMonth.length - 1]);
      }
    }
  }, [volumeTimeTab, availableTimeOptions, volumeYear, volumeMonth, volumeDay]);

  const chartData = useMemo(() => {
    if (!timeBasedData) return { data: [], exchanges: [] };
    const filters = {};
    if (['monthly', 'daily', 'hourly'].includes(timePeriodTab) && selectedYear) {
      filters.year = selectedYear;
    }
    if (['daily', 'hourly'].includes(timePeriodTab) && selectedMonth) {
      filters.month = selectedMonth;
    }
    if (timePeriodTab === 'hourly' && selectedDay) {
      filters.day = selectedDay;
    }
    return aggregateDataByPeriod(timeBasedData, timePeriodTab, filters);
  }, [timeBasedData, timePeriodTab, selectedYear, selectedMonth, selectedDay]);

  const volumeChartData = useMemo(() => {
    if (!timeBasedData) return { data: [], exchanges: [] };
    const filters = {};
    if (['monthly', 'daily', 'hourly'].includes(volumeTimeTab) && volumeYear) {
      filters.year = volumeYear;
    }
    if (['daily', 'hourly'].includes(volumeTimeTab) && volumeMonth) {
      filters.month = volumeMonth;
    }
    if (volumeTimeTab === 'hourly' && volumeDay) {
      filters.day = volumeDay;
    }
    return aggregateDataByPeriod(timeBasedData, volumeTimeTab, filters);
  }, [timeBasedData, volumeTimeTab, volumeYear, volumeMonth, volumeDay]);

  // Function to switch to a different exchange at the same date
  const switchRtpsExchange = useCallback((direction) => {
    if (!selectedRtpsPoint?.allExchanges || selectedRtpsPoint.allExchanges.length <= 1) return;

    const newIndex = direction === 'next'
      ? (rtpsExchangeIndex + 1) % selectedRtpsPoint.allExchanges.length
      : (rtpsExchangeIndex - 1 + selectedRtpsPoint.allExchanges.length) % selectedRtpsPoint.allExchanges.length;

    const newExchange = selectedRtpsPoint.allExchanges[newIndex];
    const dataPoint = chartData.data.find(d => d.date === selectedRtpsPoint.date);

    if (dataPoint) {
      setRtpsExchangeIndex(newIndex);
      setSelectedRtpsPoint({
        ...selectedRtpsPoint,
        exchange: newExchange,
        rtps: dataPoint[`${newExchange}_rtps`],
        bots: dataPoint[`${newExchange}_bots`] || [],
        avgSpread: dataPoint[`${newExchange}_avgSpread`],
        avgTargetSpread: dataPoint[`${newExchange}_avgTargetSpread`],
        avgOcoSpread: dataPoint[`${newExchange}_avgOcoSpread`],
      });
    }
  }, [selectedRtpsPoint, rtpsExchangeIndex, chartData.data]);

  const switchVolumeExchange = useCallback((direction) => {
    if (!selectedVolumePoint?.allExchanges || selectedVolumePoint.allExchanges.length <= 1) return;

    const newIndex = direction === 'next'
      ? (volumeExchangeIndex + 1) % selectedVolumePoint.allExchanges.length
      : (volumeExchangeIndex - 1 + selectedVolumePoint.allExchanges.length) % selectedVolumePoint.allExchanges.length;

    const newExchange = selectedVolumePoint.allExchanges[newIndex];
    const dataPoint = volumeChartData.data.find(d => d.date === selectedVolumePoint.date);

    if (dataPoint) {
      setVolumeExchangeIndex(newIndex);
      setSelectedVolumePoint({
        ...selectedVolumePoint,
        exchange: newExchange,
        volume: dataPoint[`${newExchange}_volume`],
        bots: dataPoint[`${newExchange}_bots`] || [],
        avgSpread: dataPoint[`${newExchange}_avgSpread`],
        avgTargetSpread: dataPoint[`${newExchange}_avgTargetSpread`],
        avgOcoSpread: dataPoint[`${newExchange}_avgOcoSpread`],
      });
    }
  }, [selectedVolumePoint, volumeExchangeIndex, volumeChartData.data]);

  const rtpsCombinationGroups = useMemo(() => buildCombinationGroups(selectedRtpsPoint), [selectedRtpsPoint]);
  const volumeCombinationGroups = useMemo(() => buildCombinationGroups(selectedVolumePoint), [selectedVolumePoint]);

  return (
    <div
      className="space-y-8 rounded-[32px] border border-white/60 p-8 shadow-[0_25px_70px_rgba(15,23,42,0.08)] backdrop-blur-xl"
      style={{ background: themeSoftGradient }}
    >
      {/* Page Header */}
      <header className="flex items-center gap-3">
        <div
          className="inline-flex items-center justify-center rounded-2xl p-3 shadow-sm"
          style={{
            backgroundColor: 'rgba(var(--theme-primary-rgb), 0.12)',
            color: 'var(--theme-primary)',
          }}
        >
          <MdBarChart className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-zinc-900">Transaction Volume &amp; RTPS Analytics</h1>
          <p className="text-sm text-zinc-500">Monitor performance, spreads, and trading pairs across exchanges.</p>
        </div>
      </header>

      {/* Action Bar */}
      <div
        className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between rounded-3xl border border-white/70 bg-white/80 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-lg transition-shadow"
        style={{ border: themeBorder }}
      >
        <div className="flex items-center gap-3">
          <div
            className="p-3 rounded-2xl"
            style={{ background: themeSurface }}
          >
            <MdBarChart className="w-6 h-6" style={{ color: 'var(--theme-primary)' }} />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-zinc-900 tracking-tight">Transaction Volume & RTPS Analytics</h3>
            <p className="text-sm text-zinc-500">
              {lastUpdated ? `Last updated: ${formatDateTime(lastUpdated)}` : 'Loading...'}
            </p>
          </div>
        </div>
        <button
          onClick={fetchVolumeReport}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-white transition-all shadow-[0_12px_30px_rgba(15,23,42,0.18)] disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: themeGradient,
            boxShadow: themeShadow,
          }}
          onMouseEnter={(e) => {
            if (!loading) {
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(var(--theme-primary-rgb), 0.35)';
              e.currentTarget.style.transform = 'translateY(-1px)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.boxShadow = themeShadow;
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <MdRefresh className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      {!loading && (reportData || timeBasedData) && (
        <div className="rounded-3xl border border-white/70 bg-white/70 p-1 shadow-[0_14px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl">
          <div className="flex gap-1">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'overview'
                ? 'text-white'
                : 'text-zinc-600 hover:bg-zinc-50'
                }`}
              style={
                activeTab === 'overview'
                  ? {
                    borderColor: 'var(--theme-primary)',
                    color: 'var(--theme-primary)',
                    background: 'rgba(var(--theme-primary-rgb), 0.08)',
                  }
                  : undefined
              }
            >
              Executive Summary
            </button>
            <button
              onClick={() => setActiveTab('exchanges')}
              className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'exchanges'
                ? 'text-white'
                : 'text-zinc-600 hover:bg-zinc-50'
                }`}
              style={
                activeTab === 'exchanges'
                  ? {
                    borderColor: 'var(--theme-primary)',
                    color: 'var(--theme-primary)',
                    background: 'rgba(var(--theme-primary-rgb), 0.08)',
                  }
                  : undefined
              }
            >
              Exchange Wise Volume Distribution
            </button>
            <button
              onClick={() => setActiveTab('timebased')}
              className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-all ${activeTab === 'timebased'
                ? 'text-white'
                : 'text-zinc-600 hover:bg-zinc-50'
                }`}
              style={
                activeTab === 'timebased'
                  ? {
                    borderColor: 'var(--theme-primary)',
                    color: 'var(--theme-primary)',
                    background: 'rgba(var(--theme-primary-rgb), 0.08)',
                  }
                  : undefined
              }
            >
              Periodic Performance Analysis
            </button>

          </div>
        </div>
      )}

      {/* Content Based on Active Tab */}
      {loading && !reportData ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-40 rounded-xl border border-zinc-200 animate-pulse"
              style={{ background: themeSoftGradient }}
            />
          ))}
        </div>
      ) : reportData ? (
        <>
          {/* Executive Summary Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Total Volume */}
                <StatCard
                  title="Total Volume"
                  icon={MdBarChart}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                  value={`$${formatNumber(reportData?.totalVolume ?? 0)}`}
                  importance="high"
                />

                {/* Total RTPS */}
                <StatCard
                  title="Total RTPS"
                  icon={MdSpeed}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                  value={formatNumber(reportData?.totalRtps ?? 0)}
                  importance="high"
                />

                {/* Total Agents */}
                <StatCard
                  title="Total Agents"
                  icon={MdGroup}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                  value={formatNumber(
                    reportData?.totalAgents ?? 0
                  )}
                  importance="high"
                />

                {/* Duration */}
                <StatCard
                  title="Duration"
                  icon={MdAccessTime}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                  value={
                    reportData?.totalTokens
                      ? String(reportData.totalTokens)
                      : 'N/A'
                  }
                  importance="high"
                />
              </div>

              {/* Volume vs Time Card */}
              {timeBasedData && volumeChartData.data.length > 0 && (
                <div className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-lg">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-zinc-900">Volume Trend Over Time (All Exchanges)</h3>
                    {selectedVolumePoint && (
                      <button
                        onClick={() => {
                          setSelectedVolumePoint(null);
                          setVolumeExchangeIndex(0);
                        }}
                        className="px-3 py-1 text-xs font-medium text-white bg-black rounded-lg hover:bg-zinc-900 transition-colors"
                      >
                        Close Details
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2 mb-6 border-b border-zinc-200">
                    {['yearly', 'monthly', 'daily', 'hourly'].map((period) => (
                      <button
                        key={`volume-${period}`}
                        onClick={() => {
                          setVolumeTimeTab(period);
                          setSelectedVolumePoint(null);
                          setVolumeExchangeIndex(0);
                          setExpandedVolumeCombination(null);
                        }}
                        className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${volumeTimeTab === period
                          ? 'font-semibold'
                          : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
                          }`}
                        style={
                          volumeTimeTab === period
                            ? {
                              borderColor: 'var(--theme-primary)',
                              color: 'var(--theme-primary)',
                              background: 'rgba(var(--theme-primary-rgb), 0.08)',
                            }
                            : { borderColor: 'transparent' }
                        }
                      >
                        {period.charAt(0).toUpperCase() + period.slice(1)}
                      </button>
                    ))}
                  </div>

                  {['monthly', 'daily', 'hourly'].includes(volumeTimeTab) && (
                    <div className="flex flex-wrap items-center gap-4 mb-6">
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">Year</label>
                        <select
                          value={volumeYear || ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            setVolumeYear(value || null);
                            setVolumeMonth(null);
                            setVolumeDay(null);
                            setSelectedVolumePoint(null);
                            setExpandedVolumeCombination(null);
                          }}
                          className="px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none"
                          onFocus={handleInputFocus}
                          onBlur={handleInputBlur}
                        >
                          {availableTimeOptions.years.map((year) => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>

                      {(volumeTimeTab === 'daily' || volumeTimeTab === 'hourly') && volumeYear && (
                        <div>
                          <label className="block text-xs font-medium text-zinc-500 mb-1">Month</label>
                          <select
                            value={volumeMonth || ''}
                            onChange={(e) => {
                              const value = e.target.value;
                              setVolumeMonth(value || null);
                              setVolumeDay(null);
                              setSelectedVolumePoint(null);
                              setExpandedVolumeCombination(null);
                            }}
                            className="px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none"
                            onFocus={handleInputFocus}
                            onBlur={handleInputBlur}
                          >
                            {(availableTimeOptions.monthsByYear[volumeYear] || []).map((monthValue) => (
                              <option key={monthValue} value={monthValue}>{MONTH_NAMES[parseInt(monthValue, 10) - 1]}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      {volumeTimeTab === 'hourly' && volumeYear && volumeMonth && (
                        <div>
                          <label className="block text-xs font-medium text-zinc-500 mb-1">Day</label>
                          <select
                            value={volumeDay || ''}
                            onChange={(e) => {
                              const value = e.target.value;
                              setVolumeDay(value || null);
                              setSelectedVolumePoint(null);
                              setExpandedVolumeCombination(null);
                            }}
                            className="px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none"
                            onFocus={handleInputFocus}
                            onBlur={handleInputBlur}
                          >
                            {(availableTimeOptions.daysByYearMonth[`${volumeYear}-${volumeMonth}`] || []).map((dayValue) => (
                              <option key={dayValue} value={dayValue}>{parseInt(dayValue, 10)}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}


                  <div className="flex items-center gap-2 text-xs text-zinc-500 mb-4">
                    <MdTouchApp className="w-4 h-4" />
                    <span>Click a data point to open detailed exchange and bot information.</span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className={selectedVolumePoint ? 'lg:col-span-2' : 'lg:col-span-3'}>
                      <ResponsiveContainer width="100%" height={360}>
                        <LineChart data={volumeChartData.data}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis
                            dataKey="date"
                            tick={{ fontSize: 11 }}
                            stroke="#71717a"
                          />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            stroke="#71717a"
                            label={{ value: 'Volume (USD)', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
                            tickFormatter={(value) => `$${formatNumber(value)}`}
                          />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const totalVolume = payload[0]?.payload?.total_volume;
                                return (
                                  <div className="bg-white p-3 rounded-lg border border-zinc-300 shadow-md">
                                    <div className="font-semibold text-zinc-900 text-xs mb-2">
                                      {payload[0].payload.date}
                                    </div>
                                    {payload.map((entry, idx) => {
                                      const exchange = entry.dataKey.replace('_volume', '');
                                      const visual = getExchangeVisual(exchange);
                                      const avgSpread = entry.payload?.[`${exchange}_avgSpread`];
                                      const avgTargetSpread = entry.payload?.[`${exchange}_avgTargetSpread`];
                                      const avgOcoSpread = entry.payload?.[`${exchange}_avgOcoSpread`];
                                      const ExchangeIcon = visual.detailIcon
                                        ? ({ className }) => (
                                          <img
                                            src={visual.detailIcon}
                                            alt={`${exchange} logo`}
                                            className={`w-4 h-4 object-contain ${className || ''}`}
                                          />
                                        )
                                        : visual.icon;
                                      return (
                                        <div key={idx} className="flex items-center justify-between gap-3 text-xs mb-1">
                                          <div className="flex flex-col gap-0.5">
                                            <span className="capitalize font-bold text-zinc-700 flex items-center gap-1.5">
                                              {ExchangeIcon && <ExchangeIcon className="w-4 h-4 shrink-0" />}
                                              {exchange}
                                            </span>
                                            <div className="text-[10px] text-zinc-500">
                                              <span className="mr-2 text-[11px] font-semibold text-zinc-700">
                                                Spread: {typeof avgSpread === 'number' ? avgSpread.toFixed(4) : '0'}
                                              </span>
                                              <span className="mr-2 text-[11px] font-semibold text-zinc-700">
                                                Target: {typeof avgTargetSpread === 'number' ? avgTargetSpread.toFixed(4) : '0'}
                                              </span>
                                              {typeof avgOcoSpread === 'number' && avgOcoSpread !== 0 && (
                                                <span className="text-[11px] font-semibold text-zinc-700">
                                                  OCO: {avgOcoSpread.toFixed(4)}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                          <span className="font-semibold whitespace-nowrap" style={{ color: visual.color }}>
                                            ${formatNumber(entry.value || 0)}
                                          </span>
                                        </div>
                                      );
                                    })}
                                    {typeof totalVolume === 'number' && (
                                      <div className="flex items-center justify-between gap-3 text-xs mt-2 pt-2 border-t border-zinc-200">
                                        <span className="font-medium text-zinc-600">Overall:</span>
                                        <span className="font-semibold text-zinc-900">${formatNumber(totalVolume)}</span>
                                      </div>
                                    )}
                                    <div className="text-xs text-zinc-500 mt-2">Click dot to view bots</div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Legend />
                          {volumeChartData.exchanges.map((exchange) => {
                            const { color: lineColor } = getExchangeVisual(exchange);
                            return (
                              <Line
                                key={`volume-${exchange}`}
                                type="monotone"
                                dataKey={`${exchange}_volume`}
                                stroke={lineColor}
                                strokeWidth={2}
                                dot={{
                                  fill: lineColor,
                                  r: 4,
                                  cursor: 'pointer',
                                  onClick: (e, payload) => {
                                    if (payload && payload.payload) {
                                      const date = payload.payload.date;
                                      const allExchanges = findAllExchangesAtDate(volumeChartData.data, date, '_volume');
                                      const currentIndex = allExchanges.indexOf(exchange);
                                      const targetIndex = currentIndex >= 0 ? currentIndex : 0;
                                      setVolumeExchangeIndex(targetIndex);
                                      setSelectedVolumePoint({
                                        date: date,
                                        volume: payload.payload[`${exchange}_volume`],
                                        bots: payload.payload[`${exchange}_bots`],
                                        avgSpread: payload.payload[`${exchange}_avgSpread`],
                                        avgTargetSpread: payload.payload[`${exchange}_avgTargetSpread`],
                                        avgOcoSpread: payload.payload[`${exchange}_avgOcoSpread`],
                                        totalVolume: payload.payload.total_volume,
                                        exchange,
                                        allExchanges
                                      });
                                    }
                                  }
                                }}
                                activeDot={{
                                  r: 8,
                                  stroke: '#ffffff',
                                  strokeWidth: 2,
                                  cursor: 'pointer',
                                  onClick: (e, payload) => {
                                    if (payload && payload.payload) {
                                      const date = payload.payload.date;
                                      const allExchanges = findAllExchangesAtDate(volumeChartData.data, date, '_volume');
                                      const currentIndex = allExchanges.indexOf(exchange);
                                      const targetIndex = currentIndex >= 0 ? currentIndex : 0;
                                      setVolumeExchangeIndex(targetIndex);
                                      setSelectedVolumePoint({
                                        date: date,
                                        volume: payload.payload[`${exchange}_volume`],
                                        bots: payload.payload[`${exchange}_bots`],
                                        avgSpread: payload.payload[`${exchange}_avgSpread`],
                                        avgTargetSpread: payload.payload[`${exchange}_avgTargetSpread`],
                                        avgOcoSpread: payload.payload[`${exchange}_avgOcoSpread`],
                                        totalVolume: payload.payload.total_volume,
                                        exchange,
                                        allExchanges
                                      });
                                    }
                                  }
                                }}
                                name={exchange.charAt(0).toUpperCase() + exchange.slice(1)}
                              />
                            );
                          })}
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    {selectedVolumePoint && (() => {
                      const visual = getExchangeVisual(selectedVolumePoint.exchange);
                      const ExchangeIcon = visual.icon;
                      const detailIcon = visual.detailIcon;
                      return (
                        <div className="lg:col-span-1">
                          <div className="p-4 rounded-lg border border-zinc-200 bg-white h-full">
                            <div className="flex items-center justify-between mb-2 pb-2 border-b border-zinc-200">
                              <div className="flex items-center gap-2 font-semibold text-zinc-900">
                                <MdCalendarToday className="w-4 h-4 text-zinc-500" />
                                {selectedVolumePoint.date}
                              </div>
                              <div className="flex items-center gap-2">
                                {selectedVolumePoint.allExchanges && selectedVolumePoint.allExchanges.length > 1 && (
                                  <>
                                    <button
                                      onClick={() => switchVolumeExchange('prev')}
                                      className="p-1 rounded hover:bg-zinc-100 transition-colors"
                                      title="Previous exchange"
                                    >
                                      <MdChevronLeft className="w-4 h-4 text-zinc-600" />
                                    </button>
                                    <span className="text-xs text-zinc-500">
                                      {volumeExchangeIndex + 1} / {selectedVolumePoint.allExchanges.length}
                                    </span>
                                    <button
                                      onClick={() => switchVolumeExchange('next')}
                                      className="p-1 rounded hover:bg-zinc-100 transition-colors"
                                      title="Next exchange"
                                    >
                                      <MdChevronRight className="w-4 h-4 text-zinc-600" />
                                    </button>
                                  </>
                                )}
                                <span
                                  className="px-2 py-0.5 rounded text-xs font-semibold capitalize border flex items-center gap-1 transition-colors"
                                  style={{
                                    backgroundColor: 'rgba(244, 244, 245, 0.8)',
                                    color: visual.color,
                                    borderColor: 'rgba(212, 212, 216, 1)',
                                  }}
                                >
                                  {detailIcon ? (
                                    <img
                                      src={detailIcon}
                                      alt={`${selectedVolumePoint.exchange} logo`}
                                      className="w-4 h-4 object-contain"
                                    />
                                  ) : (
                                    ExchangeIcon && <ExchangeIcon className="w-3.5 h-3.5" />
                                  )}
                                  {selectedVolumePoint.exchange}
                                </span>
                              </div>
                            </div>
                            <div className="mb-3 space-y-1">
                              <div>
                                <span className="text-sm font-semibold text-zinc-700 flex items-center gap-2">
                                  <MdBarChart className="w-4 h-4 text-zinc-500" />
                                  {selectedVolumePoint.exchange.charAt(0).toUpperCase() + selectedVolumePoint.exchange.slice(1)} Volume:{' '}
                                  <span style={{ color: visual.color }}>${formatNumber(selectedVolumePoint.volume || 0)}</span>
                                </span>
                              </div>
                              <div>
                                <span className="text-sm font-semibold text-zinc-700 flex items-center gap-2">
                                  <MdAttachMoney className="w-4 h-4 text-zinc-500" />
                                  Overall Volume:{' '}
                                  <span className="text-zinc-900">${formatNumber(selectedVolumePoint.totalVolume || 0)}</span>
                                </span>
                              </div>
                            </div>
                            <div className="text-xs font-medium mb-2 text-zinc-500">
                              {selectedVolumePoint.bots.length} bot(s) associated
                            </div>
                            <div className="space-y-3 overflow-y-auto pr-2" style={{ maxHeight: '320px' }}>
                              {volumeCombinationGroups.length === 0 ? (
                                <div className="text-xs text-zinc-600">No bot data available for this period.</div>
                              ) : (
                                volumeCombinationGroups.map((group, groupIdx) => {
                                  const groupKey = group.label || `volume-group-${groupIdx}`;
                                  const isExpanded = expandedVolumeCombination === groupKey;
                                  return (
                                    <div key={`${group.label}-${groupIdx}`} className="rounded-lg border border-zinc-200 bg-white">
                                      <button
                                        type="button"
                                        onClick={() => setExpandedVolumeCombination(prev => prev === groupKey ? null : groupKey)}
                                        className="w-full flex items-center justify-between gap-2 px-3 py-2 border-b border-zinc-100 text-left hover:bg-zinc-50 transition-colors"
                                      >
                                        <div>
                                          <div className="text-xs font-semibold text-zinc-900 flex items-center gap-2">
                                            <MdExpandMore className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                            <span>{group.label}</span>
                                          </div>
                                          <div className="text-[11px] text-zinc-500 mt-1 ml-6 flex flex-wrap gap-x-3 gap-y-1">
                                            <span className="font-semibold text-zinc-700">
                                              Avg Spread: {typeof group.avgSpread === 'number' ? group.avgSpread.toFixed(4) : 'N/A'}
                                            </span>
                                            <span className="font-semibold text-zinc-700">
                                              Avg Target: {typeof group.avgTargetSpread === 'number' ? group.avgTargetSpread.toFixed(4) : 'N/A'}
                                            </span>
                                            {typeof group.avgOcoSpread === 'number' && group.avgOcoSpread !== 0 && (
                                              <span className="font-semibold text-zinc-700">Avg OCO: {group.avgOcoSpread.toFixed(4)}</span>
                                            )}
                                            <span className="font-semibold text-zinc-700">
                                              Volume: ${formatNumber(group.totalVolume || 0)}
                                            </span>
                                          </div>
                                        </div>
                                        <span className="text-[11px] font-medium text-zinc-500 whitespace-nowrap">
                                          {group.bots.length} bot{group.bots.length !== 1 ? 's' : ''}
                                        </span>
                                      </button>
                                      {isExpanded && (
                                        <div className="p-3 space-y-2 max-h-64 overflow-y-auto pr-1">
                                          {group.bots.map((bot, idx) => (
                                            <div key={`${bot.name}-${idx}`} className="p-2 bg-white rounded border border-zinc-200 text-xs shadow-sm">
                                              <div className="font-medium text-zinc-900 mb-1 truncate" title={bot.name}>
                                                {bot.name}
                                              </div>
                                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] leading-4">
                                                <span className="flex items-center gap-1">
                                                  <span className="text-zinc-600 font-medium">Spread:</span>
                                                  <span className="text-[12px] break-words">
                                                    {bot.spread}
                                                  </span>
                                                </span>
                                                <span className="flex items-center gap-1">
                                                  <span className="text-zinc-600 font-medium">Target:</span>
                                                  <span className="text-[12px] break-words">
                                                    {bot.targetspread}
                                                  </span>
                                                </span>
                                                {Number(bot.ocoSpread) !== 0 && (
                                                  <span className="flex items-center gap-1">
                                                    <span className="text-zinc-600 font-medium">OCO:</span>
                                                    <span className="text-[12px] break-words">
                                                      {bot.ocoSpread}
                                                    </span>
                                                  </span>
                                                )}
                                                <span className="flex items-center gap-1">
                                                  <span className="text-zinc-600 font-medium">Volume:</span>
                                                  <span className="text-[12px] break-words">
                                                    ${formatNumber(bot.volume || 0)}
                                                  </span>
                                                </span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* RTPS vs Time Chart - All Exchanges */}
              {timeBasedData && chartData.data.length > 0 && (
                <div className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-lg">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-zinc-900">RTPS Trend Over Time (All Exchanges)</h3>
                    {selectedRtpsPoint && (
                      <button
                        onClick={() => {
                          setSelectedRtpsPoint(null);
                          setRtpsExchangeIndex(0);
                        }}
                        className="px-3 py-1 text-xs font-medium text-white bg-black rounded-lg hover:bg-zinc-900 transition-colors"
                      >
                        Close Details
                      </button>
                    )}
                  </div>

                  <div className="flex gap-2 mb-6 border-b border-zinc-200">
                    {['yearly', 'monthly', 'daily', 'hourly'].map((period) => (
                      <button
                        key={`rtps-${period}`}
                        onClick={() => {
                          setTimePeriodTab(period);
                          setSelectedRtpsPoint(null);
                          setRtpsExchangeIndex(0);
                          setExpandedRtpsCombination(null);
                        }}
                        className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${timePeriodTab === period
                          ? 'font-semibold'
                          : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
                          }`}
                        style={
                          timePeriodTab === period
                            ? {
                              borderColor: 'var(--theme-primary)',
                              color: 'var(--theme-primary)',
                              background: 'rgba(var(--theme-primary-rgb), 0.08)',
                            }
                            : { borderColor: 'transparent' }
                        }
                      >
                        {period.charAt(0).toUpperCase() + period.slice(1)}
                      </button>
                    ))}
                  </div>

                  {['monthly', 'daily', 'hourly'].includes(timePeriodTab) && (
                    <div className="flex flex-wrap items-center gap-4 mb-6">
                      <div>
                        <label className="block text-xs font-medium text-zinc-500 mb-1">Year</label>
                        <select
                          value={selectedYear || ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            setSelectedYear(value || null);
                            setSelectedMonth(null);
                            setSelectedDay(null);
                            setSelectedRtpsPoint(null);
                            setExpandedRtpsCombination(null);
                          }}
                          className="px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none"
                          onFocus={handleInputFocus}
                          onBlur={handleInputBlur}
                        >
                          {availableTimeOptions.years.map((year) => (
                            <option key={year} value={year}>{year}</option>
                          ))}
                        </select>
                      </div>

                      {(timePeriodTab === 'daily' || timePeriodTab === 'hourly') && selectedYear && (
                        <div>
                          <label className="block text-xs font-medium text-zinc-500 mb-1">Month</label>
                          <select
                            value={selectedMonth || ''}
                            onChange={(e) => {
                              const value = e.target.value;
                              setSelectedMonth(value || null);
                              setSelectedDay(null);
                              setSelectedRtpsPoint(null);
                              setExpandedRtpsCombination(null);
                            }}
                            className="px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none"
                            onFocus={handleInputFocus}
                            onBlur={handleInputBlur}
                          >
                            {(availableTimeOptions.monthsByYear[selectedYear] || []).map((monthValue) => (
                              <option key={monthValue} value={monthValue}>{MONTH_NAMES[parseInt(monthValue, 10) - 1]}</option>
                            ))}
                          </select>
                        </div>
                      )}

                      {timePeriodTab === 'hourly' && selectedYear && selectedMonth && (
                        <div>
                          <label className="block text-xs font-medium text-zinc-500 mb-1">Day</label>
                          <select
                            value={selectedDay || ''}
                            onChange={(e) => {
                              const value = e.target.value;
                              setSelectedDay(value || null);
                              setSelectedRtpsPoint(null);
                              setExpandedRtpsCombination(null);
                            }}
                            className="px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none"
                            onFocus={handleInputFocus}
                            onBlur={handleInputBlur}
                          >
                            {(availableTimeOptions.daysByYearMonth[`${selectedYear}-${selectedMonth}`] || []).map((dayValue) => (
                              <option key={dayValue} value={dayValue}>{parseInt(dayValue, 10)}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-xs text-zinc-500 mb-4">
                    <MdTouchApp className="w-4 h-4" />
                    <span>Click a data point to open detailed exchange and bot information.</span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className={selectedRtpsPoint ? 'lg:col-span-2' : 'lg:col-span-3'}>
                      <ResponsiveContainer width="100%" height={360}>
                        <LineChart data={chartData.data}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                          <XAxis
                            dataKey="date"
                            tick={{ fontSize: 11 }}
                            stroke="#71717a"
                          />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            stroke="#71717a"
                            label={{ value: 'RTPS', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
                            tickFormatter={(value) => formatRtps(value)}
                          />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const totalRtps = payload[0]?.payload?.total_rtps;
                                return (
                                  <div className="bg-white p-3 rounded-lg border border-zinc-300 shadow-md">
                                    <div className="font-semibold text-zinc-900 text-xs mb-2">
                                      {payload[0].payload.date}
                                    </div>
                                    {payload.map((entry, idx) => {
                                      const exchange = entry.dataKey.replace('_rtps', '');
                                      const visual = getExchangeVisual(exchange);
                                      const avgSpread = entry.payload?.[`${exchange}_avgSpread`];
                                      const avgTargetSpread = entry.payload?.[`${exchange}_avgTargetSpread`];
                                      const avgOcoSpread = entry.payload?.[`${exchange}_avgOcoSpread`];
                                      const ExchangeIcon = visual.detailIcon
                                        ? ({ className }) => (
                                          <img
                                            src={visual.detailIcon}
                                            alt={`${exchange} logo`}
                                            className={`w-4 h-4 object-contain ${className || ''}`}
                                          />
                                        )
                                        : visual.icon;
                                      return (
                                        <div key={idx} className="flex items-center justify-between gap-3 text-xs mb-1">
                                          <div className="flex flex-col gap-0.5">
                                            <span className="capitalize font-bold text-zinc-700 flex items-center gap-1.5">
                                              {ExchangeIcon && <ExchangeIcon className="w-4 h-4 shrink-0" />}
                                              {exchange}
                                            </span>
                                            <div className="text-[10px] text-zinc-500">
                                              <span className="mr-2 text-[11px] font-semibold text-zinc-700">
                                                Spread: {typeof avgSpread === 'number' ? avgSpread.toFixed(4) : '0'}
                                              </span>
                                              <span className="mr-2 text-[11px] font-semibold text-zinc-700">
                                                Target: {typeof avgTargetSpread === 'number' ? avgTargetSpread.toFixed(4) : '0'}
                                              </span>
                                              {typeof avgOcoSpread === 'number' && avgOcoSpread !== 0 && (
                                                <span className="text-[11px] font-semibold text-zinc-700">
                                                  OCO: {avgOcoSpread.toFixed(4)}
                                                </span>
                                              )}
                                            </div>
                                          </div>
                                          <span className="font-semibold whitespace-nowrap" style={{ color: visual.color }}>
                                            {formatRtps(entry.value || 0)}
                                          </span>
                                        </div>
                                      );
                                    })}
                                    {typeof totalRtps === 'number' && (
                                      <div className="flex items-center justify-between gap-3 text-xs mt-2 pt-2 border-t border-zinc-200">
                                        <span className="font-medium text-zinc-600">Overall RTPS:</span>
                                        <span className="font-semibold text-zinc-900">{formatRtps(totalRtps)}</span>
                                      </div>
                                    )}
                                    <div className="text-xs text-zinc-500 mt-2">Click dot to view bots</div>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Legend />
                          {chartData.exchanges.map((exchange) => {
                            const { color: lineColor } = getExchangeVisual(exchange);
                            return (
                              <Line
                                key={`rtps-${exchange}`}
                                type="monotone"
                                dataKey={`${exchange}_rtps`}
                                stroke={lineColor}
                                strokeWidth={2}
                                dot={{
                                  fill: lineColor,
                                  r: 4,
                                  cursor: 'pointer',
                                  onClick: (e, payload) => {
                                    if (payload && payload.payload) {
                                      const date = payload.payload.date;
                                      const allExchanges = findAllExchangesAtDate(chartData.data, date, '_rtps');
                                      const currentIndex = allExchanges.indexOf(exchange);
                                      const targetIndex = currentIndex >= 0 ? currentIndex : 0;
                                      setRtpsExchangeIndex(targetIndex);
                                      setSelectedRtpsPoint({
                                        date: date,
                                        rtps: payload.payload[`${exchange}_rtps`],
                                        bots: payload.payload[`${exchange}_bots`],
                                        avgSpread: payload.payload[`${exchange}_avgSpread`],
                                        avgTargetSpread: payload.payload[`${exchange}_avgTargetSpread`],
                                        avgOcoSpread: payload.payload[`${exchange}_avgOcoSpread`],
                                        totalRtps: payload.payload.total_rtps,
                                        exchange,
                                        allExchanges
                                      });
                                    }
                                  }
                                }}
                                activeDot={{
                                  r: 8,
                                  stroke: '#ffffff',
                                  strokeWidth: 2,
                                  cursor: 'pointer',
                                  onClick: (e, payload) => {
                                    if (payload && payload.payload) {
                                      const date = payload.payload.date;
                                      const allExchanges = findAllExchangesAtDate(chartData.data, date, '_rtps');
                                      const currentIndex = allExchanges.indexOf(exchange);
                                      const targetIndex = currentIndex >= 0 ? currentIndex : 0;
                                      setRtpsExchangeIndex(targetIndex);
                                      setSelectedRtpsPoint({
                                        date: date,
                                        rtps: payload.payload[`${exchange}_rtps`],
                                        bots: payload.payload[`${exchange}_bots`],
                                        avgSpread: payload.payload[`${exchange}_avgSpread`],
                                        avgTargetSpread: payload.payload[`${exchange}_avgTargetSpread`],
                                        avgOcoSpread: payload.payload[`${exchange}_avgOcoSpread`],
                                        totalRtps: payload.payload.total_rtps,
                                        exchange,
                                        allExchanges
                                      });
                                    }
                                  }
                                }}
                                name={exchange.charAt(0).toUpperCase() + exchange.slice(1)}
                              />
                            );
                          })}
                        </LineChart>
                      </ResponsiveContainer>
                    </div>

                    {selectedRtpsPoint && (() => {
                      const visual = getExchangeVisual(selectedRtpsPoint.exchange);
                      const ExchangeIcon = visual.icon;
                      const detailIcon = visual.detailIcon;
                      return (
                        <div className="lg:col-span-1">
                          <div className="p-4 rounded-lg border border-zinc-200 bg-white h-full">
                            <div className="flex items-center justify-between mb-2 pb-2 border-b border-zinc-200">
                              <div className="flex items-center gap-2 font-semibold text-zinc-900">
                                <MdCalendarToday className="w-4 h-4 text-zinc-500" />
                                {selectedRtpsPoint.date}
                              </div>
                              <div className="flex items-center gap-2">
                                {selectedRtpsPoint.allExchanges && selectedRtpsPoint.allExchanges.length > 1 && (
                                  <>
                                    <button
                                      onClick={() => switchRtpsExchange('prev')}
                                      className="p-1 rounded hover:bg-zinc-100 transition-colors"
                                      title="Previous exchange"
                                    >
                                      <MdChevronLeft className="w-4 h-4 text-zinc-600" />
                                    </button>
                                    <span className="text-xs text-zinc-500">
                                      {rtpsExchangeIndex + 1} / {selectedRtpsPoint.allExchanges.length}
                                    </span>
                                    <button
                                      onClick={() => switchRtpsExchange('next')}
                                      className="p-1 rounded hover:bg-zinc-100 transition-colors"
                                      title="Next exchange"
                                    >
                                      <MdChevronRight className="w-4 h-4 text-zinc-600" />
                                    </button>
                                  </>
                                )}
                                <span
                                  className="px-2 py-0.5 rounded text-xs font-semibold capitalize border flex items-center gap-1 transition-colors"
                                  style={{
                                    backgroundColor: 'rgba(244, 244, 245, 0.8)',
                                    color: visual.color,
                                    borderColor: 'rgba(212, 212, 216, 1)',
                                  }}
                                >
                                  {detailIcon ? (
                                    <img
                                      src={detailIcon}
                                      alt={`${selectedRtpsPoint.exchange} logo`}
                                      className="w-4 h-4 object-contain"
                                    />
                                  ) : (
                                    ExchangeIcon && <ExchangeIcon className="w-3.5 h-3.5" />
                                  )}
                                  {selectedRtpsPoint.exchange}
                                </span>
                              </div>
                            </div>
                            <div className="mb-3 space-y-1">
                              <div>
                                <span className="text-sm font-semibold text-zinc-700 flex items-center gap-2">
                                  <MdBarChart className="w-4 h-4 text-zinc-500" />
                                  {selectedRtpsPoint.exchange.charAt(0).toUpperCase() + selectedRtpsPoint.exchange.slice(1)} RTPS:{' '}
                                  <span style={{ color: visual.color }}>{formatRtps(selectedRtpsPoint.rtps || 0)}</span>
                                </span>
                              </div>
                              <div>
                                <span className="text-sm font-semibold text-zinc-700 flex items-center gap-2">
                                  <MdAttachMoney className="w-4 h-4 text-zinc-500" />
                                  Overall RTPS:{' '}
                                  <span className="text-zinc-900">{formatRtps(selectedRtpsPoint.totalRtps || 0)}</span>
                                </span>
                              </div>
                            </div>
                            <div className="text-xs font-medium mb-2 text-zinc-500">
                              {selectedRtpsPoint.bots.length} bot(s) associated
                            </div>
                            <div className="space-y-3 overflow-y-auto pr-2" style={{ maxHeight: '320px' }}>
                              {rtpsCombinationGroups.length === 0 ? (
                                <div className="text-xs text-zinc-600">No bot data available for this period.</div>
                              ) : (
                                rtpsCombinationGroups.map((group, groupIdx) => {
                                  const groupKey = group.label || `rtps-group-${groupIdx}`;
                                  const isExpanded = expandedRtpsCombination === groupKey;
                                  return (
                                    <div key={`${group.label}-${groupIdx}`} className="rounded-lg border border-zinc-200 bg-white">
                                      <button
                                        type="button"
                                        onClick={() => setExpandedRtpsCombination(prev => prev === groupKey ? null : groupKey)}
                                        className="w-full flex items-center justify-between gap-2 px-3 py-2 border-b border-zinc-100 text-left hover:bg-zinc-50 transition-colors"
                                      >
                                        <div>
                                          <div className="text-xs font-semibold text-zinc-900 flex items-center gap-2">
                                            <MdExpandMore className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                            <span>{group.label}</span>
                                          </div>
                                          <div className="text-[11px] text-zinc-500 mt-1 ml-6 flex flex-wrap gap-x-3 gap-y-1">
                                            <span className="font-semibold text-zinc-700">
                                              Avg Spread: {typeof group.avgSpread === 'number' ? group.avgSpread.toFixed(4) : 'N/A'}
                                            </span>
                                            <span className="font-semibold text-zinc-700">
                                              Avg Target: {typeof group.avgTargetSpread === 'number' ? group.avgTargetSpread.toFixed(4) : 'N/A'}
                                            </span>
                                            {typeof group.avgOcoSpread === 'number' && group.avgOcoSpread !== 0 && (
                                              <span className="font-semibold text-zinc-700">Avg OCO: {group.avgOcoSpread.toFixed(4)}</span>
                                            )}
                                            <span className="font-semibold text-zinc-700">
                                              RTPS: {formatNumber(group.totalRtps || 0)}
                                            </span>
                                          </div>
                                        </div>
                                        <span className="text-[11px] font-medium text-zinc-500 whitespace-nowrap">
                                          {group.bots.length} bot{group.bots.length !== 1 ? 's' : ''}
                                        </span>
                                      </button>
                                      {isExpanded && (
                                        <div className="p-3 space-y-2 max-h-64 overflow-y-auto pr-1">
                                          {group.bots.map((bot, idx) => (
                                            <div key={`${bot.name}-${idx}`} className="p-2 bg-white rounded border border-zinc-200 text-xs shadow-sm">
                                              <div className="font-medium text-zinc-900 mb-1 truncate" title={bot.name}>
                                                {bot.name}
                                              </div>
                                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] leading-4">
                                                <span className="flex items-center gap-1">
                                                  <span className="text-zinc-600 font-medium">Spread:</span>
                                                  <span className="text-[12px] break-words">
                                                    {bot.spread}
                                                  </span>
                                                </span>
                                                <span className="flex items-center gap-1">
                                                  <span className="text-zinc-600 font-medium">Target:</span>
                                                  <span className="text-[12px] break-words">
                                                    {bot.targetspread}
                                                  </span>
                                                </span>
                                                {Number(bot.ocoSpread) !== 0 && (
                                                  <span className="flex items-center gap-1">
                                                    <span className="text-zinc-600 font-medium">OCO:</span>
                                                    <span className="text-[12px] break-words">
                                                      {bot.ocoSpread}
                                                    </span>
                                                  </span>
                                                )}
                                                <span className="flex items-center gap-1">
                                                  <span className="text-zinc-600 font-medium">RTPS:</span>
                                                  <span className="text-[12px] break-words">
                                                    {formatNumber(bot.rtps || 0)}
                                                  </span>
                                                </span>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* Periodic Performance Analysis Tab */}
          {activeTab === 'timebased' && timeBasedData && timeBasedData.timeBasedData && (
            <div className="space-y-6">
              {/* Time Period Stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                  title="Last Day Volume"
                  value={`$${formatNumber(timeBasedData.timeBasedData.lastDayVolume)}`}
                  icon={MdShowChart}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                />
                <StatCard
                  title="Last Week Volume"
                  value={`$${formatNumber(timeBasedData.timeBasedData.lastWeekVolume)}`}
                  icon={MdShowChart}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                />
                <StatCard
                  title="Last Month Volume"
                  value={`$${formatNumber(timeBasedData.timeBasedData.lastMonthVolume)}`}
                  icon={MdShowChart}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                />
                <StatCard
                  title="Last Year Volume"
                  value={`$${formatNumber(timeBasedData.timeBasedData.lastYearVolume)}`}
                  icon={MdShowChart}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                  title="Last Day RTPS"
                  value={timeBasedData.timeBasedData.lastDayRtps?.toLocaleString() || '0'}
                  icon={MdSpeed}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                />
                <StatCard
                  title="Last Week RTPS"
                  value={timeBasedData.timeBasedData.lastWeekRtps?.toLocaleString() || '0'}
                  icon={MdSpeed}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                />
                <StatCard
                  title="Last Month RTPS"
                  value={timeBasedData.timeBasedData.lastMonthRtps?.toLocaleString() || '0'}
                  icon={MdSpeed}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                />
                <StatCard
                  title="Last Year RTPS"
                  value={timeBasedData.timeBasedData.lastYearRtps?.toLocaleString() || '0'}
                  icon={MdSpeed}
                  valueStyle={{ color: 'var(--theme-primary)' }}
                />
              </div>

              {/* Volume by Time Periods - Exchange Wise Volume Distribution */}
              <div className="bg-white rounded-xl border border-zinc-200 p-6">
                <h3 className="text-lg font-bold text-zinc-900 mb-6">Volume by Exchange Over Time</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                  {/* Last Day */}
                  <div className="p-5 rounded-lg border border-zinc-200 bg-white shadow-sm">
                    <h4 className="font-semibold mb-4 flex items-center gap-2 text-zinc-800">
                      <MdTrendingUp className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
                      Last Day
                    </h4>
                    <div className="space-y-3">
                      {volumeBreakdownByExchange.lastDay.map(([exchange, volume]) => (
                        <div key={exchange} className="flex justify-between items-center">
                          <span className="text-sm font-medium capitalize text-zinc-700 flex items-center gap-2">
                            {renderExchangeIcon(exchange, { size: 18, className: 'shrink-0' })}
                            {exchange}
                          </span>
                          <span className="text-sm font-bold" style={{ color: 'var(--theme-primary)' }}>
                            ${formatNumber(volume)}
                          </span>
                        </div>
                      ))}
                      {volumeBreakdownByExchange.lastDay.length === 0 && (
                        <div className="text-xs text-zinc-500">No volume recorded.</div>
                      )}
                    </div>
                  </div>

                  {/* Last Week */}
                  <div className="p-5 rounded-lg border border-zinc-200 bg-white shadow-sm">
                    <h4 className="font-semibold mb-4 flex items-center gap-2 text-zinc-800">
                      <MdTrendingUp className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
                      Last Week
                    </h4>
                    <div className="space-y-3">
                      {volumeBreakdownByExchange.lastWeek.map(([exchange, volume]) => (
                        <div key={exchange} className="flex justify-between items-center">
                          <span className="text-sm font-medium capitalize text-zinc-700 flex items-center gap-2">
                            {renderExchangeIcon(exchange, { size: 18, className: 'shrink-0' })}
                            {exchange}
                          </span>
                          <span className="text-sm font-bold" style={{ color: 'var(--theme-primary)' }}>
                            ${formatNumber(volume)}
                          </span>
                        </div>
                      ))}
                      {volumeBreakdownByExchange.lastWeek.length === 0 && (
                        <div className="text-xs text-zinc-500">No volume recorded.</div>
                      )}
                    </div>
                  </div>

                  {/* Last 15 Days */}
                  <div className="p-5 rounded-lg border border-zinc-200 bg-white shadow-sm">
                    <h4 className="font-semibold mb-4 flex items-center gap-2 text-zinc-800">
                      <MdTrendingUp className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
                      Last 15 Days
                    </h4>
                    <div className="space-y-3">
                      {volumeBreakdownByExchange.last15Days.map(([exchange, volume]) => (
                        <div key={exchange} className="flex justify-between items-center">
                          <span className="text-sm font-medium capitalize text-zinc-700 flex items-center gap-2">
                            {renderExchangeIcon(exchange, { size: 18, className: 'shrink-0' })}
                            {exchange}
                          </span>
                          <span className="text-sm font-bold" style={{ color: 'var(--theme-primary)' }}>
                            ${formatNumber(volume)}
                          </span>
                        </div>
                      ))}
                      {volumeBreakdownByExchange.last15Days.length === 0 && (
                        <div className="text-xs text-zinc-500">No volume recorded.</div>
                      )}
                    </div>
                  </div>

                  {/* Last Month */}
                  <div className="p-5 rounded-lg border border-zinc-200 bg-white shadow-sm">
                    <h4 className="font-semibold mb-4 flex items-center gap-2 text-zinc-800">
                      <MdTrendingUp className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
                      Last Month
                    </h4>
                    <div className="space-y-3">
                      {volumeBreakdownByExchange.lastMonth.map(([exchange, volume]) => (
                        <div key={exchange} className="flex justify-between items-center">
                          <span className="text-sm font-medium capitalize text-zinc-700 flex items-center gap-2">
                            {renderExchangeIcon(exchange, { size: 18, className: 'shrink-0' })}
                            {exchange}
                          </span>
                          <span className="text-sm font-bold" style={{ color: 'var(--theme-primary)' }}>
                            ${formatNumber(volume)}
                          </span>
                        </div>
                      ))}
                      {volumeBreakdownByExchange.lastMonth.length === 0 && (
                        <div className="text-xs text-zinc-500">No volume recorded.</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-zinc-200 p-6">
                <h3 className="text-lg font-bold text-zinc-900 mb-4">RTPS by Exchange Over Time</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                  <div className="p-5 rounded-lg border border-zinc-200 bg-white shadow-sm">
                    <h4 className="font-semibold mb-4 flex items-center gap-2 text-zinc-800">
                      <MdTrendingUp className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
                      Last Day
                    </h4>
                    <div className="space-y-3">
                      {rtpsBreakdownByExchange.lastDay.map(([exchange, rtpsValue]) => (
                        <div key={exchange} className="flex justify-between items-center">
                          <span className="text-sm font-medium capitalize text-zinc-700 flex items-center gap-2">
                            {renderExchangeIcon(exchange, { size: 18, className: 'shrink-0' })}
                            {exchange}
                          </span>
                          <span className="text-sm font-bold text-zinc-900">
                            {formatRtps(rtpsValue)}
                          </span>
                        </div>
                      ))}
                      {rtpsBreakdownByExchange.lastDay.length === 0 && (
                        <div className="text-xs text-zinc-500">No RTPS data recorded.</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Exchange Wise Volume Distribution Tab */}
          {activeTab === 'exchanges' && timeBasedData && (
            <div className="space-y-6">
              {/* Exchange Totals */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {Object.entries(timeBasedData.totalExchangeVolumes || {}).map(([exchange, volume]) => {
                  const visual = getExchangeVisual(exchange);
                  return (
                    <div
                      key={exchange}
                      className="p-6 rounded-3xl border border-zinc-200 bg-white shadow-sm"
                    >
                      <h4
                        className="text-lg font-bold capitalize mb-4 flex items-center gap-2"
                        style={{ color: visual.color }}
                      >
                        {renderExchangeIcon(exchange, { size: 22, className: 'shrink-0' })}
                        {exchange}
                      </h4>
                      <div className="space-y-3">
                        <div>
                          <p className="text-sm text-zinc-600 mb-1">Total Volume</p>
                          <p className="text-2xl font-bold text-zinc-900">
                            ${formatNumber(volume)}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-zinc-600 mb-1">Total RTPS</p>
                          <p className="text-xl font-bold text-zinc-900">
                            {timeBasedData.rtpsByExchange?.[exchange]?.toLocaleString() || '0'}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Trading Pairs by Exchange */}
              <div className="bg-white rounded-xl border border-zinc-200 p-6">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between mb-6 gap-4">
                  <h3 className="text-lg font-bold text-zinc-900">Trading Pairs by Exchange</h3>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-zinc-700">From:</label>
                      <input
                        type="date"
                        value={fromDate}
                        onChange={(e) => setFromDate(e.target.value)}
                        max={toDate || undefined}
                        className="px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none"
                        onFocus={handleInputFocus}
                        onBlur={handleInputBlur}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-zinc-700">To:</label>
                      <input
                        type="date"
                        value={toDate}
                        onChange={(e) => setToDate(e.target.value)}
                        min={fromDate || undefined}
                        className="px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none"
                        onFocus={handleInputFocus}
                        onBlur={handleInputBlur}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-sm font-medium text-zinc-700">Search:</label>
                      <div className="relative">
                        <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 w-4 h-4" />
                        <input
                          type="text"
                          value={pairSearchQuery}
                          onChange={(e) => setPairSearchQuery(e.target.value)}
                          placeholder="Token"
                          className="pl-9 pr-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none min-w-[160px]"
                          onFocus={handleInputFocus}
                          onBlur={handleInputBlur}
                        />
                      </div>
                    </div>
                    {(fromDate || toDate) && (
                      <button
                        onClick={() => {
                          setFromDate('');
                          setToDate('');
                        }}
                        className="px-3 py-2 text-sm font-medium text-white rounded-lg transition-all"
                        style={{
                          background: themeGradient,
                          boxShadow: themeShadow,
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.boxShadow = '0 6px 16px rgba(var(--theme-primary-rgb), 0.35)';
                          e.currentTarget.style.transform = 'translateY(-1px)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.boxShadow = themeShadow;
                          e.currentTarget.style.transform = 'translateY(0)';
                        }}
                      >
                        Clear Filter
                      </button>
                    )}
                  </div>
                </div>

                {exchangeList.length > 0 ? (
                  <>
                    <div className="flex flex-wrap gap-2 mb-6 border-b border-zinc-200">
                      {exchangeList.map((exchange) => {
                        const isActive = exchange === activeExchange;
                        const iconElement = renderExchangeIcon(exchange, { size: 18, className: 'shrink-0' });
                        return (
                          <button
                            key={exchange}
                            onClick={() => setActiveExchange(exchange)}
                            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${isActive
                              ? 'font-semibold'
                              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
                              }`}
                            style={
                              isActive
                                ? {
                                  borderColor: 'var(--theme-primary)',
                                  color: 'var(--theme-primary)',
                                  background: 'rgba(var(--theme-primary-rgb), 0.08)',
                                }
                                : { borderColor: 'transparent' }
                            }
                          >
                            <span className="flex items-center gap-2">
                              {iconElement}
                              {exchange.charAt(0).toUpperCase() + exchange.slice(1)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {activeExchange && timeBasedData.totalVolumertpsPairsData?.[activeExchange] ? (
                      (() => {
                        const exchangeData = timeBasedData.totalVolumertpsPairsData[activeExchange];
                        const visual = getExchangeVisual(activeExchange);
                        const combinations = exchangeData.combinations || {};
                        const combinationEntries = Object.entries(combinations);
                        const normalizedSearch = pairSearchQuery.trim().toLowerCase();

                        const matchesSearch = (combinationName) => {
                          if (!normalizedSearch) return true;
                          const lowerName = combinationName.toLowerCase();
                          if (lowerName.includes(normalizedSearch)) return true;
                          const formattedName = formatCombinationName(combinationName).toLowerCase();
                          if (formattedName.includes(normalizedSearch)) return true;
                          return combinationName
                            .split('/')
                            .some((segment) => segment.toLowerCase().includes(normalizedSearch));
                        };

                        const filteredCombinationEntries = normalizedSearch
                          ? combinationEntries.filter(([combinationName]) => matchesSearch(combinationName))
                          : combinationEntries;

                        const combinationCards = filteredCombinationEntries
                          .map(([combinationName, combinationData]) => {
                            const filteredBots = filterBotsByDate(combinationData.bots || {}, fromDate, toDate);
                            const stats = (fromDate || toDate)
                              ? recalculateCombinationStats(combinationData, filteredBots)
                              : { ...combinationData, bots: combinationData.bots };

                            if (!stats) return null;

                            return { combinationName, stats };
                          })
                          .filter(Boolean);

                        return (
                          <div className="space-y-4">
                            <h4
                              className="font-semibold capitalize text-lg flex items-center gap-2"
                              style={{ color: visual.color }}
                            >
                              {renderExchangeIcon(activeExchange, { size: 20, className: 'shrink-0' })}
                              {activeExchange}
                            </h4>
                            {combinationCards.length === 0 ? (
                              <div className="p-6 text-sm text-zinc-600 bg-white rounded-lg border border-dashed border-zinc-300 text-center">
                                No trading pairs match the current search or date filters.
                              </div>
                            ) : (
                              <div className="space-y-4 max-h-[680px] overflow-y-auto pr-2">
                                {combinationCards.map(({ combinationName, stats }) => (
                                  <div key={combinationName} className="p-4 rounded-lg border border-zinc-200 bg-white shadow-sm">
                                    <div className="mb-3">
                                      <h5 className="font-semibold text-zinc-900 mb-2 text-sm" title={combinationName}>
                                        {formatCombinationName(combinationName)}
                                      </h5>
                                      <div className="grid grid-cols-2 md:grid-cols-7 gap-3 text-sm text-zinc-700">
                                        <div>
                                          <span className="text-zinc-600">Total Volume:</span>
                                          <p className="font-semibold text-zinc-900">
                                            ${formatNumber(stats.totalVolume)}
                                          </p>
                                        </div>
                                        <div>
                                          <span className="text-zinc-600">Total RTPS:</span>
                                          <p className="font-semibold text-zinc-900">
                                            {stats.totalRtps?.toLocaleString()}
                                          </p>
                                        </div>
                                        {/* <div>
                                          <span className="text-zinc-600">Total PnL:</span>
                                          <p className="font-semibold text-zinc-900">
                                            ${stats.totalPnl?.toFixed(2)}
                                          </p>
                                        </div> */}
                                        <div>
                                          <span className="text-zinc-600">Avg Spread:</span>
                                          <p className="font-semibold text-zinc-900">
                                            {stats.averageSpread?.toFixed(6) || 'N/A'}
                                          </p>
                                        </div>
                                        <div>
                                          <span className="text-zinc-600">Avg Target:</span>
                                          <p className="font-semibold text-zinc-900">
                                            {stats.averageTargetSpread?.toFixed(6) || 'N/A'}
                                          </p>
                                        </div>
                                        {typeof stats.averageOcoSpread === 'number' && stats.averageOcoSpread !== 0 && (
                                          <div>
                                            <span className="text-zinc-600">Avg OCO:</span>
                                            <p className="font-semibold text-zinc-900">
                                              {stats.averageOcoSpread.toFixed(6)}
                                            </p>
                                          </div>
                                        )}
                                        <div>
                                          <span className="text-zinc-600">Bots:</span>
                                          <p className="font-semibold text-zinc-900">
                                            {stats.numberOfBots || Object.keys(stats.bots).length}
                                          </p>
                                        </div>
                                      </div>
                                    </div>

                                    {stats.maxRtpsBot && (
                                      <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="p-3 rounded-lg border border-zinc-200 bg-white shadow-sm text-sm">
                                          <div className="flex items-start justify-between mb-2">
                                            <div className="flex items-center gap-2">
                                              <div className="px-2 py-0.5 bg-green-600 text-white text-xs font-bold rounded">MAX RTPS</div>
                                              <span className="font-semibold text-zinc-700">{stats.maxRtpsBot.rtps} RTPS</span>
                                            </div>
                                            <div className="text-right text-xs text-zinc-500">
                                              ({formatDateTimeShort(stats.maxRtpsBot.createdAt)} - {formatDateTimeShort(stats.maxRtpsBot.updatedAt)}) <span className="font-semibold text-zinc-700">{calculateDuration(stats.maxRtpsBot.createdAt, stats.maxRtpsBot.updatedAt)}</span>
                                            </div>
                                          </div>
                                          <h6 className="font-medium text-zinc-800 text-sm mb-2 truncate" title={stats.maxRtpsBot.botName}>
                                            {stats.maxRtpsBot.botName}
                                          </h6>
                                          <div className="grid grid-cols-3 md:grid-cols-5 gap-2 text-sm text-zinc-700">
                                            <div>
                                              <span className="text-zinc-600">RTPS:</span>
                                              <p className="font-semibold text-zinc-900">${formatNumber(stats.maxRtpsBot.rtps)}</p>
                                            </div>
                                            {/* <div>
                                              <span className="text-zinc-600">PnL:</span>
                                              <p className="font-semibold text-zinc-900">${stats.maxRtpsBot.pnl?.toFixed(2)}</p>
                                            </div> */}
                                            <div>
                                              <span className="text-zinc-600">Spread:</span>
                                              <p className="font-semibold text-zinc-900">{stats.maxRtpsBot.spread}</p>
                                            </div>
                                            <div>
                                              <span className="text-zinc-600">Target:</span>
                                              <p className="font-semibold text-zinc-900">{stats.maxRtpsBot.targetspread ?? 'N/A'}</p>
                                            </div>
                                            {Number(stats.maxRtpsBot.ocoSpread) !== 0 && (
                                              <div>
                                                <span className="text-zinc-600">OCO:</span>
                                                <p className="font-semibold text-zinc-900">{stats.maxRtpsBot.ocoSpread}</p>
                                              </div>
                                            )}
                                          </div>
                                        </div>

                                        {stats.minRtpsBot && stats.minRtpsBot.botName !== stats.maxRtpsBot.botName && (
                                          <div className="p-3 rounded-lg border border-zinc-200 bg-white shadow-sm text-sm">
                                            <div className="flex items-start justify-between mb-2">
                                              <div className="flex items-center gap-2">
                                                <div className="px-2 py-0.5 bg-orange-600 text-white text-xs font-bold rounded">MIN RTPS</div>
                                                <span className="font-semibold text-zinc-700">{stats.minRtpsBot.rtps} RTPS</span>
                                              </div>
                                              <div className="text-right text-xs text-zinc-500">
                                                ({formatDateTimeShort(stats.minRtpsBot.createdAt)} - {formatDateTimeShort(stats.minRtpsBot.updatedAt)}) <span className="font-semibold text-zinc-700">{calculateDuration(stats.minRtpsBot.createdAt, stats.minRtpsBot.updatedAt)}</span>
                                              </div>
                                            </div>
                                            <h6 className="font-medium text-zinc-800 text-sm mb-2 truncate" title={stats.minRtpsBot.botName}>
                                              {stats.minRtpsBot.botName}
                                            </h6>
                                            <div className="grid grid-cols-3 md:grid-cols-5 gap-2 text-sm text-zinc-700">
                                              <div>
                                                <span className="text-zinc-600">Volume:</span>
                                                <p className="font-semibold text-zinc-900">${formatNumber(stats.minRtpsBot.volume)}</p>
                                              </div>
                                              {/* <div>
                                                <span className="text-zinc-600">PnL:</span>
                                                <p className="font-semibold text-zinc-900">${stats.minRtpsBot.pnl?.toFixed(2)}</p>
                                              </div> */}
                                              <div>
                                                <span className="text-zinc-600">Spread:</span>
                                                <p className="font-semibold text-zinc-900">{stats.minRtpsBot.spread}</p>
                                              </div>
                                              <div>
                                                <span className="text-zinc-600">Target:</span>
                                                <p className="font-semibold text-zinc-900">{stats.minRtpsBot.targetspread ?? 'N/A'}</p>
                                              </div>
                                              {Number(stats.minRtpsBot.ocoSpread) !== 0 && (
                                                <div>
                                                  <span className="text-zinc-600">OCO:</span>
                                                  <p className="font-semibold text-zinc-900">{stats.minRtpsBot.ocoSpread}</p>
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    )}

                                    <details className="group">
                                      <summary
                                        className="cursor-pointer text-xs font-medium flex items-center gap-1 transition-colors hover:underline hover:gap-1.5"
                                        style={{ color: 'var(--theme-primary)' }}
                                        onMouseEnter={(event) => {
                                          event.currentTarget.style.color = 'var(--theme-primary)';
                                        }}
                                        onMouseLeave={(event) => {
                                          event.currentTarget.style.color = 'var(--theme-primary)';
                                        }}
                                      >
                                        <span>View Bots ({Object.keys(stats.bots).length})</span>
                                        <svg className="w-4 h-4 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                        </svg>
                                      </summary>
                                      <div className="mt-3 space-y-3 max-h-96 overflow-y-auto">
                                        {Object.entries(stats.bots).map(([botName, botData]) => (
                                          <div key={botName} className="p-4 bg-zinc-50 rounded-lg border border-zinc-200">
                                            {/* Bot Header */}
                                            <div className="flex items-start justify-between mb-3 pb-3 border-b border-zinc-300">
                                              <h6 className="font-semibold text-zinc-900 text-sm flex-1 mr-2">{botName}</h6>
                                              <div className="flex items-center gap-2">
                                                <span className="text-xs text-zinc-500">
                                                  {new Date(botData.createdAt).toLocaleDateString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric'
                                                  })}
                                                </span>
                                                <span className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${botData.Bot_status === 'Active'
                                                  ? 'bg-green-100 text-green-700 border border-green-200'
                                                  : 'bg-gray-100 text-gray-700 border border-gray-200'
                                                  }`}>
                                                  {botData.Bot_status}
                                                </span>
                                              </div>
                                            </div>

                                            {/* Main Content: Inputs on top, Outputs below */}
                                            <div className="space-y-4">
                                              {/* TOP ROW - INPUTS (Spreads Horizontal) */}
                                              <div>
                                                <div className="text-xs font-semibold text-zinc-700 mb-2 uppercase tracking-wide">Inputs</div>
                                                <div className="grid grid-cols-3 gap-3">
                                                  <div className="bg-white p-2.5 rounded border border-zinc-300">
                                                    <div className="text-xs text-zinc-500 mb-0.5">Spread</div>
                                                    <div className="font-semibold text-sm text-zinc-900">{botData.spread}</div>
                                                  </div>
                                                  <div className="bg-white p-2.5 rounded border border-zinc-300">
                                                    <div className="text-xs text-zinc-500 mb-0.5">Target</div>
                                                    <div className="font-semibold text-sm text-zinc-900">{botData.targetspread}</div>
                                                  </div>
                                                  <div className="bg-white p-2.5 rounded border border-zinc-300">
                                                    <div className="text-xs text-zinc-500 mb-0.5">OCO</div>
                                                    <div className="font-semibold text-sm text-zinc-900">{botData.ocoSpread}</div>
                                                  </div>
                                                </div>
                                              </div>

                                              {/* BOTTOM ROW - OUTPUTS (Volume, RTPS, PnL Horizontal) */}
                                              <div>
                                                <div className="text-xs font-semibold text-zinc-700 mb-2 uppercase tracking-wide">Outputs</div>
                                                <div className="grid grid-cols-3 gap-3">
                                                  <div className="bg-white p-2.5 rounded-lg border border-zinc-300 shadow-sm">
                                                    <div className="text-xs text-zinc-500 mb-1">Volume</div>
                                                    <div className="font-bold text-base" style={{ color: 'var(--theme-primary)' }}>
                                                      ${formatNumber(botData.volume)}
                                                    </div>
                                                  </div>
                                                  <div className="bg-white p-2.5 rounded-lg border border-zinc-300 shadow-sm">
                                                    <div className="text-xs text-zinc-500 mb-1">RTPS</div>
                                                    <div className="font-bold text-base" style={{ color: themeDarkColor }}>
                                                      {botData.rtps}
                                                    </div>
                                                  </div>
                                                  {/* <div className="bg-white p-2.5 rounded-lg border border-zinc-300 shadow-sm">
                                                    <div className="text-xs text-zinc-500 mb-1">PnL</div>
                                                    <div className="font-bold text-base text-zinc-900">
                                                      ${botData.pnl?.toFixed(2)}
                                                    </div>
                                                  </div> */}
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </details>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()
                    ) : (
                      <div className="text-sm text-zinc-500">No exchange data available.</div>
                    )}
                  </>
                ) : (
                  <div className="text-sm text-zinc-500">No exchange data available.</div>
                )}
              </div>


            </div>
          )}
        </>
      ) : (
        <div className="rounded-3xl border border-white/70 bg-white/80 p-12 text-center shadow-[0_18px_40px_rgba(15,23,42,0.08)] backdrop-blur-lg">
          <div className="text-6xl mb-4">📊</div>
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No Data Available</h3>
          <p className="text-sm text-zinc-600">Click refresh to load the volume report data</p>
        </div>
      )}
    </div>
  );
}

export default function VolumeRtpsReportPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-600">Loading...</p>
        </div>
      </div>
    }>
      <VolumeRtpsReportPageContent />
    </Suspense>
  );
}

