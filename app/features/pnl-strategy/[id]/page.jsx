'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { AutoPageHeader, ThemedButton } from '../../../components/ui';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import {
  MdArrowBack,
  MdRefresh,
  MdAccountBalanceWallet,
  MdTrendingUp,
  MdWarning,
} from 'react-icons/md';
import Link from 'next/link';

export default function PnlStrategyDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id;
  const { theme } = useTheme();
  const { showError, showApiError } = useAlert();

  const [strategy, setStrategy] = useState(null);
  const [pnlData, setPnlData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pnlLoading, setPnlLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStrategy = useCallback(async () => {
    if (!id) return;
    try {
      const res = await api.getPnlStrategyById(id);
      
      setStrategy(res);
    } catch (err) {
      setError(err?.apiError?.message || err?.message || 'Failed to load strategy');
      showApiError(err);
      setStrategy(null);
    }
  }, [id, showApiError]);

  const fetchPnl = useCallback(async () => {
    if (!id) return;
    setPnlLoading(true);
    try {
      const res = await api.getPnlStrategyPnl(id);
      setPnlData(res);
    } catch (err) {
      showApiError(err);
      setPnlData(null);
    } finally {
      setPnlLoading(false);
    }
  }, [id, showApiError]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchStrategy().finally(() => setLoading(false));
  }, [id, fetchStrategy]);

  useEffect(() => {
    if (id && strategy) fetchPnl();
  }, [id, strategy, fetchPnl]);

  const cardStyle = {
    borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
    boxShadow: `0 20px 50px rgba(${theme.primaryRgb}, 0.08)`,
  };

  if (loading || !strategy) {
    return (
      <div className="space-y-6">
        <AutoPageHeader icon={MdTrendingUp} />
        <div className="flex items-center justify-center py-16">
          <div
            className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200"
            style={{ borderTopColor: theme.primary }}
          />
        </div>
      </div>
    );
  }

  const deribitPnl = pnlData?.deribit_pnl ?? 0;
  const rtpPnl = pnlData?.rtp_pnl ?? 0;
  const netPnl = pnlData?.net_pnl ?? deribitPnl; // Net PnL = Deribit only; RTP PnL is displayed separately
  const targetPnl = strategy.target_pnl != null ? Number(strategy.target_pnl) : null;
  const isProfit = netPnl >= 0;
  const meetsTarget = targetPnl != null ? netPnl >= targetPnl : null;
  const hasBot = !!strategy.bot_name;

  return (
    <div className="space-y-6">
      <AutoPageHeader
        icon={MdTrendingUp}
        title={strategy.strategy_name}
        subtitle={[
          strategy.bot_name && `Bot: ${strategy.bot_name}`,
          strategy.exchange && `Exchange: ${strategy.exchange}`,
          strategy.price_source && `Price Source: ${strategy.price_source}`,
        ].filter(Boolean).join(' • ') || 'PnL by account and symbol'}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/features/pnl-strategy">
              <ThemedButton variant="secondary" leftIcon={<MdArrowBack className="w-5 h-5" />}>
                Back
              </ThemedButton>
            </Link>
            <ThemedButton
              variant="primary"
              onClick={fetchPnl}
              disabled={pnlLoading}
              leftIcon={<MdRefresh className={`w-5 h-5 ${pnlLoading ? 'animate-spin' : ''}`} />}
            >
              Refresh PnL
            </ThemedButton>
          </div>
        }
      />

      {error && (
        <div
          className="p-4 rounded-lg border flex items-center gap-3"
          style={{ background: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.3)' }}
        >
          <MdWarning className="w-5 h-5 text-red-600 shrink-0" />
          <p className="text-sm font-medium text-red-700">{error}</p>
        </div>
      )}

      {/* ── Summary: 3 columns ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* ── Column 1: Account Overview ── */}
        <div
          className="bg-white rounded-2xl border overflow-hidden flex flex-col"
          style={cardStyle}
        >
          <div
            className="px-5 py-3 border-b"
            style={{ borderColor: `rgba(${theme.primaryRgb}, 0.1)`, background: `rgba(${theme.primaryRgb}, 0.03)` }}
          >
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.primary }}>
              Account Overview
            </p>
          </div>
          <div className="flex-1 flex flex-col justify-center divide-y" style={{ divideColor: `rgba(${theme.primaryRgb}, 0.08)` }}>
          <div className="px-5 py-4">
              <p className="text-xs font-medium text-zinc-700 uppercase tracking-wider mb-1">Initial Capital</p>
              <p className="text-2xl font-bold text-zinc-900 tabular-nums">
                {strategy.capital != null
                  ? Number(strategy.capital).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })
                  : '—'}
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="text-xs font-medium text-zinc-700 uppercase tracking-wider mb-1">Total Account Value ( Current USD)</p>
              <p className="text-2xl font-bold text-zinc-900 tabular-nums">
                {(pnlData?.total_account_value ?? 0).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
            </div>

          </div>
        </div>

        {/* ── Column 2: PnL Breakdown ── */}
        <div
          className="bg-white rounded-2xl border overflow-hidden flex flex-col"
          style={cardStyle}
        >
          <div
            className="px-5 py-3 border-b"
            style={{ borderColor: `rgba(${theme.primaryRgb}, 0.1)`, background: `rgba(${theme.primaryRgb}, 0.03)` }}
          >
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.primary }}>
              PnL Breakdown
            </p>
          </div>
          <div className="flex-1 flex flex-col justify-center divide-y" style={{ divideColor: `rgba(${theme.primaryRgb}, 0.08)` }}>
            {/* Deribit PnL */}
            <div className="px-5 py-4 flex items-center justify-between">
              <p className="text-xs font-medium text-zinc-700 uppercase tracking-wider">Deribit PnL</p>
              <p
                className="text-xl font-bold tabular-nums"
                style={{ color: (deribitPnl || 0) >= 0 ? '#10b981' : '#ef4444' }}
              >
                {deribitPnl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
              </p>
            </div>
            {/* RTP's PnL — only when a bot is linked */}
            {hasBot && (
              <div className="px-5 py-4 flex items-center justify-between">
                <p className="text-xs font-medium text-zinc-700 uppercase tracking-wider">RTP&apos;s PnL</p>
                <p
                  className="text-xl font-bold tabular-nums"
                  style={{ color: (rtpPnl || 0) >= 0 ? '#10b981' : '#ef4444' }}
                >
                  {rtpPnl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
                </p>
              </div>
            )}
            {/* Net PnL — highlighted */}
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{
                background: isProfit
                  ? 'rgba(16,185,129,0.06)'
                  : 'rgba(239,68,68,0.06)',
              }}
            >
              <p className="text-xs font-semibold text-zinc-800 uppercase tracking-wider">Net PnL</p>
              <p
                className="text-2xl font-extrabold tabular-nums"
                style={{ color: isProfit ? '#059669' : '#dc2626' }}
              >
                {netPnl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })}
              </p>
            </div>
          </div>
        </div>

        {/* ── Column 3: Target & Status ── */}
        <div
          className="bg-white rounded-2xl border overflow-hidden flex flex-col"
          style={cardStyle}
        >
          <div
            className="px-5 py-3 border-b"
            style={{ borderColor: `rgba(${theme.primaryRgb}, 0.1)`, background: `rgba(${theme.primaryRgb}, 0.03)` }}
          >
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: theme.primary }}>
              Target & Status
            </p>
          </div>
          <div className="flex-1 flex flex-col justify-center divide-y" style={{ divideColor: `rgba(${theme.primaryRgb}, 0.08)` }}>
            <div className="px-5 py-4">
              <p className="text-xs font-medium text-zinc-700 uppercase tracking-wider mb-1">Target PnL</p>
              <p className="text-2xl font-bold text-zinc-900 tabular-nums">
                {targetPnl != null
                  ? targetPnl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })
                  : '—'}
              </p>
            </div>
            <div
              className="px-5 py-4 flex items-center gap-3"
              style={{
                background: meetsTarget != null
                  ? meetsTarget
                    ? 'rgba(16,185,129,0.06)'
                    : 'rgba(245,158,11,0.06)'
                  : undefined,
              }}
            >
              {meetsTarget != null && (
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    background: meetsTarget ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                  }}
                >
                  <span className="text-lg font-bold" style={{ color: meetsTarget ? '#059669' : '#d97706' }}>
                    {meetsTarget ? '\u2713' : '\u25B2'}
                  </span>
                </div>
              )}
              <div>
                <p className="text-xs font-medium text-zinc-700 uppercase tracking-wider mb-0.5">Status</p>
                <p
                  className="text-xl font-bold"
                  style={{ color: meetsTarget != null ? (meetsTarget ? '#059669' : '#d97706') : '#71717a' }}
                >
                  {meetsTarget != null ? (meetsTarget ? 'Target Met' : 'Below Target') : '—'}
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* PnL table */}
      <div
        className="bg-white rounded-2xl border overflow-hidden"
        style={cardStyle}
      >
        <div className="px-6 py-4 border-b" style={{ borderColor: `rgba(${theme.primaryRgb}, 0.15)` }}>
          <h3 className="text-lg font-semibold text-zinc-900">PnL by Account & Symbol</h3>
          <p className="text-sm text-zinc-500 mt-1">
            {strategy.accounts?.length || 0} account(s) × {strategy.symbols?.length || 0} symbol(s)
          </p>
        </div>

        {pnlLoading ? (
          <div className="flex items-center justify-center py-16">
            <div
              className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-zinc-200"
              style={{ borderTopColor: theme.primary }}
            />
          </div>
        ) : pnlData?.rows?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-zinc-50">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                    Account
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                    Symbol
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                    kind
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                    Position
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                    Avg Price
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                    Current Price
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                    Size
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                    PnL
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200">
                {pnlData.rows.map((row, i) => (
                  <tr key={i} className="hover:bg-zinc-50/50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-zinc-900">{row.account}</td>
                    <td className="px-6 py-4 text-sm font-medium text-zinc-700">{row.symbol}</td>
                    <td className="px-6 py-4 text-sm font-medium text-zinc-700">{row.kind}</td>
                    <td className="px-6 py-4 text-center">
                      {row.position_type ? (
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold ${row.position_type === 'Long'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                            }`}
                        >
                          {row.position_type}
                        </span>
                      ) : (
                        <span className="text-zinc-700 text-sm">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-600 text-right tabular-nums">
                      {row.avg_price != null && row.avg_price > 0
                        ? Number(row.avg_price).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 4,
                        })
                        : '—'}
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-600 text-right tabular-nums">
                      {row.current_price != null && row.current_price > 0
                        ? Number(row.current_price).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 4,
                        })
                        : '—'}
                    </td>
                    <td className="px-6 py-4 text-sm text-zinc-700 text-right tabular-nums font-medium">
                      {row.size != null
                        ? Number(row.size).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })
                        : '—'}
                    </td>
                    <td
                      className="px-6 py-4 text-sm font-semibold text-right tabular-nums"
                      style={{ color: (row.pnl || 0) >= 0 ? '#10b981' : '#ef4444' }}
                    >
                      {(row.pnl || 0).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 4,
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-12 text-center text-zinc-500">
            <MdAccountBalanceWallet className="w-12 h-12 mx-auto text-zinc-300 mb-2" />
            <p>No PnL data available. Ensure accounts have Deribit API access.</p>
            {pnlData?.errors?.length > 0 && (
              <div className="mt-4 text-left max-w-md mx-auto">
                <p className="text-sm font-medium text-amber-600 mb-2">Errors:</p>
                <ul className="text-sm text-zinc-600 space-y-1">
                  {pnlData.errors.map((e, i) => (
                    <li key={i}>
                      {e.account} / {e.symbol}: {e.error}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
