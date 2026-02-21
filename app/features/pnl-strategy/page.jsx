'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AutoPageHeader, ThemedButton } from '../../components/ui';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';
import { MdAdd, MdTrendingUp, MdAccountBalanceWallet, MdCancel, MdCheckCircle, MdPauseCircle, MdEdit } from 'react-icons/md';
import { HiDocumentReport } from 'react-icons/hi';
import Link from 'next/link';

function PnlStrategyPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams?.get('tab') || 'all';
  const { theme } = useTheme();
  const { showSuccess, showApiError } = useAlert();

  const [strategies, setStrategies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [confirmCancel, setConfirmCancel] = useState(null);

  const statusFilter = tab === 'active' ? 'Active' : tab === 'inactive' ? 'Inactive' : null;

  const fetchStrategies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getPnlStrategies(statusFilter);
      setStrategies(res?.strategies || []);
    } catch (err) {
      const msg = err?.apiError?.message || err?.message || 'Failed to load strategies';
      setError(msg);
      showApiError(err);
      setStrategies([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, showApiError]);

  useEffect(() => {
    fetchStrategies();
  }, [fetchStrategies]);

  const handleCancelClick = (e, s) => {
    e.stopPropagation();
    setConfirmCancel(s);
  };

  const handleConfirmCancel = async () => {
    if (!confirmCancel || cancellingId) return;
    const id = confirmCancel.id;
    setConfirmCancel(null);
    setCancellingId(id);
    try {
      await api.cancelPnlStrategy(id);
      showSuccess('Success', 'Strategy cancelled');
      fetchStrategies();
    } catch (err) {
      showApiError(err);
    } finally {
      setCancellingId(null);
    }
  };

  const cardStyle = {
    borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
    boxShadow: `0 20px 50px rgba(${theme.primaryRgb}, 0.08)`,
  };

  const StrategyCard = ({ s, showCancel, showEdit }) => (
    <div
      key={s.id}
      onClick={() => router.push(`/features/pnl-strategy/${s.id}`)}
      className="flex items-center justify-between p-4 rounded-xl border border-zinc-200 hover:border-opacity-60 cursor-pointer transition-all hover:shadow-md"
      style={{ borderColor: `rgba(${theme.primaryRgb}, 0.2)` }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center"
          style={{ background: `rgba(${theme.primaryRgb}, 0.15)` }}
        >
          <MdAccountBalanceWallet className="w-5 h-5" style={{ color: theme.primary }} />
        </div>
        <div>
          <p className="font-semibold text-zinc-900">{s.strategy_name}</p>
          <p className="text-sm text-zinc-500">
            {[s.bot_name || '—', s.exchange && `Exchange: ${s.exchange}`, s.price_source && `Price Source: ${s.price_source}`]
              .filter(Boolean)
              .join(' • ')}
            {' • '}{s.accounts?.length || 0} account(s) • {s.symbols?.length || 0} symbol(s)
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {s.target_pnl != null && (
          <span className="text-sm text-zinc-500">
            Target: {Number(s.target_pnl).toLocaleString()}
          </span>
        )}
        {showEdit && (
          <Link
            href={`/features/pnl-strategy/${s.id}/edit?mode=${showCancel ? 'update' : 'create'}`}
            onClick={(e) => e.stopPropagation()}
            className="px-3 py-1.5 rounded-lg text-sm font-medium border-2 flex items-center gap-1.5 transition-colors"
            style={{ borderColor: `rgba(${theme.primaryRgb}, 0.4)`, color: theme.primary }}
          >
            <MdEdit className="w-4 h-4" /> Edit
          </Link>
        )}
        {showCancel && (
          <button
            type="button"
            onClick={(e) => handleCancelClick(e, s)}
            disabled={cancellingId === s.id}
            className="px-3 py-1.5 rounded-lg text-sm font-medium border-2 border-red-300 text-red-600 hover:bg-red-50 hover:border-red-400 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 transition-colors"
          >
            {cancellingId === s.id ? 'Cancelling...' : (
              <>
                <MdCancel className="w-4 h-4" /> Cancel
              </>
            )}
          </button>
        )}
        <svg className="w-5 h-5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </div>
  );

  const StrategySection = ({ title, items, showCancel, showEdit, emptyMessage }) => (
    <div className="mb-8">
      <h3 className="text-lg font-semibold text-zinc-900 mb-4 flex items-center gap-2">
        {showCancel ? (
          <MdCheckCircle className="w-5 h-5 text-green-600" />
        ) : (
          <MdPauseCircle className="w-5 h-5 text-amber-500" />
        )}
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="text-zinc-500 text-sm py-4">{emptyMessage}</p>
      ) : (
        <div className="space-y-3">
          {items.map((s) => (
            <StrategyCard key={s.id} s={s} showCancel={showCancel} showEdit={showEdit} />
          ))}
        </div>
      )}
    </div>
  );

  const activeStrategies = tab === 'all' ? strategies.filter((s) => s.status === 'Active') : strategies;
  const inactiveStrategies = tab === 'all' ? strategies.filter((s) => s.status === 'Inactive') : strategies;

  return (
    <div className="space-y-6">
      <AutoPageHeader
        icon={HiDocumentReport}
        title={tab === 'active' ? 'Active Strategies' : tab === 'inactive' ? 'Inactive Strategies' : 'All Strategies'}
        subtitle="View and manage PnL strategies by account and symbol"
        actions={
          <Link href="/features/pnl-strategy/add">
            <ThemedButton variant="primary" leftIcon={<MdAdd className="w-5 h-5" />}>
              Add Strategy
            </ThemedButton>
          </Link>
        }
      />

      <div className="flex gap-2">
        <Link href="/features/pnl-strategy">
          <button
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === 'all' ? 'text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
            }`}
            style={tab === 'all' ? { backgroundColor: theme.primary } : {}}
          >
            All
          </button>
        </Link>
        <Link href="/features/pnl-strategy?tab=active">
          <button
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === 'active' ? 'text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
            }`}
            style={tab === 'active' ? { backgroundColor: theme.primary } : {}}
          >
            Active
          </button>
        </Link>
        <Link href="/features/pnl-strategy?tab=inactive">
          <button
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              tab === 'inactive' ? 'text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
            }`}
            style={tab === 'inactive' ? { backgroundColor: theme.primary } : {}}
          >
            Inactive
          </button>
        </Link>
      </div>

      {error && (
        <div
          className="p-4 rounded-lg border flex items-center gap-3"
          style={{ background: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.3)' }}
        >
          <p className="text-sm font-medium text-red-700">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div
            className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200"
            style={{ borderTopColor: theme.primary }}
          />
        </div>
      ) : strategies.length === 0 && (tab === 'active' || tab === 'inactive') ? (
        <div className="bg-white rounded-2xl p-12 border text-center" style={cardStyle}>
          <MdTrendingUp className="w-16 h-16 mx-auto text-zinc-300 mb-4" />
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">
            No {tab} strategies
          </h3>
          <p className="text-zinc-600 mb-6">
            {tab === 'active'
              ? 'Create a strategy or check inactive strategies.'
              : 'Cancelled strategies will appear here.'}
          </p>
          <Link href="/features/pnl-strategy/add">
            <ThemedButton variant="primary" leftIcon={<MdAdd className="w-5 h-5" />}>
              Add Strategy
            </ThemedButton>
          </Link>
        </div>
      ) : tab === 'all' && activeStrategies.length === 0 && inactiveStrategies.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 border text-center" style={cardStyle}>
          <MdTrendingUp className="w-16 h-16 mx-auto text-zinc-300 mb-4" />
          <h3 className="text-lg font-semibold text-zinc-900 mb-2">No strategies yet</h3>
          <p className="text-zinc-600 mb-6">Create a strategy to track PnL across accounts and symbols.</p>
          <Link href="/features/pnl-strategy/add">
            <ThemedButton variant="primary" leftIcon={<MdAdd className="w-5 h-5" />}>
              Add Strategy
            </ThemedButton>
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-6 border" style={cardStyle}>
          {tab === 'all' ? (
            <>
              <StrategySection
                title="Active Strategies"
                items={activeStrategies}
                showCancel={true}
                showEdit={true}
                emptyMessage="No active strategies."
              />
              <StrategySection
                title="Inactive Strategies"
                items={inactiveStrategies}
                showCancel={false}
                showEdit={true}
                emptyMessage="No inactive strategies."
              />
            </>
          ) : (
            <div className="space-y-3">
              {strategies.map((s) => (
                <StrategyCard key={s.id} s={s} showCancel={tab === 'active'} showEdit={true} />
              ))}
            </div>
          )}
        </div>
      )}

      {confirmCancel && (
        <>
          <div
            className="fixed inset-0 z-50 backdrop-blur-sm"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
            onClick={() => setConfirmCancel(null)}
          />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border-2"
              style={{
                backgroundColor: 'white',
                borderColor: 'rgba(239, 68, 68, 0.3)',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center">
                    <MdCancel className="w-6 h-6 text-red-600" />
                  </div>
                  <h3 className="text-xl font-bold text-zinc-900">Cancel Strategy</h3>
                </div>
                <p className="text-zinc-600 mb-4">
                  Are you sure you want to cancel this strategy? It will be moved to Inactive.
                </p>
                <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200 mb-6">
                  <div className="space-y-2">
                    <p className="flex items-center gap-2">
                      <span className="text-sm font-medium text-zinc-500 w-20">Strategy</span>
                      <span className="font-semibold text-zinc-900">{confirmCancel.strategy_name}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <span className="text-sm font-medium text-zinc-500 w-20">Bot</span>
                      <span className="font-medium text-zinc-800">{confirmCancel.bot_name || '—'}</span>
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 justify-end">
                  <button
                    onClick={() => setConfirmCancel(null)}
                    className="px-4 py-2.5 rounded-xl border-2 border-zinc-300 text-zinc-700 font-medium hover:bg-zinc-50 hover:border-zinc-400 transition-colors"
                  >
                    No, Keep Active
                  </button>
                  <button
                    onClick={handleConfirmCancel}
                    className="px-4 py-2.5 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition-colors"
                  >
                    Yes, Cancel Strategy
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function PnlStrategyPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 border-t-blue-600" />
        </div>
      }
    >
      <PnlStrategyPageContent />
    </Suspense>
  );
}
