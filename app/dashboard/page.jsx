'use client';

import { useState, useEffect, Suspense } from 'react';
import { MdDashboard, MdRefresh, MdCheckCircle, MdCancel, MdTrendingUp, MdOpenInNew } from 'react-icons/md';
import { RiRobotFill } from 'react-icons/ri';
import { PageHeader } from '../components/ui';
import { api } from '../api';
import { useAlert } from '../contexts/AlertContext';
import { useTheme } from '../contexts/ThemeContext';

function HomeContent() {
  const { showError } = useAlert();
  const { theme } = useTheme();

  // Dashboard data state
  const [dashboardData, setDashboardData] = useState({
    Totalbots: 0,
    TotalActivebots: 0,
    quoteinputsTotal: 0,
    quoteinputsActive: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const breadcrumbs = [
    { label: 'Dashboard', href: '/dashboard', icon: MdDashboard }
  ];

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await api.getDashboard();
        console.log('✅ Dashboard data loaded:', response);

        if (response) {
          setDashboardData({
            Totalbots: response.Totalbots || 0,
            TotalActivebots: response.TotalActivebots || 0,
            quoteinputsTotal: response.quoteinputsTotal ?? 0,
            quoteinputsActive: response.quoteinputsActive ?? 0,
          });
        }
      } catch (err) {
        console.error('❌ Error fetching dashboard data:', err);
        const errorMessage = err?.apiError?.message || err?.message || 'Failed to load dashboard data';
        setError(errorMessage);
        showError('Dashboard Error', errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [showError]);

  // Combined totals (Grid OCO + Quote / Toll Gate agents)
  const totalAgents = (dashboardData.Totalbots || 0) + (dashboardData.quoteinputsTotal ?? 0);
  const totalActiveAgents = (dashboardData.TotalActivebots || 0) + (dashboardData.quoteinputsActive ?? 0);
  const inactiveBots = totalAgents - totalActiveAgents;
  const activePercentage = totalAgents > 0
    ? ((totalActiveAgents / totalAgents) * 100).toFixed(1)
    : 0;

  // Card Skeleton Loader
  const CardSkeleton = () => (
    <div className="rounded-2xl border bg-white p-6 shadow-lg animate-pulse">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-xl bg-zinc-200"></div>
        <div className="h-4 w-32 bg-zinc-200 rounded"></div>
      </div>
      <div className="h-10 w-24 bg-zinc-200 rounded mb-2"></div>
      <div className="h-4 w-20 bg-zinc-200 rounded"></div>
    </div>
  );

  // Custom Dashboard Card Component
  const DashboardCard = ({ title, value, subtitle, icon: Icon, iconColor, bgGradient, borderColor }) => (
    <div
      className="group rounded-2xl border bg-white p-6 shadow-lg cursor-pointer transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 hover:scale-[1.02] relative overflow-hidden"
      style={{
        borderColor: borderColor || `rgba(${theme.primaryRgb}, 0.15)`,
        background: bgGradient || `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = borderColor || `rgba(${theme.primaryRgb}, 0.3)`;
        e.currentTarget.style.background = bgGradient || `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.1) 0%, #ffffff 100%)`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = borderColor || `rgba(${theme.primaryRgb}, 0.15)`;
        e.currentTarget.style.background = bgGradient || `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.05) 0%, #ffffff 100%)`;
      }}
    >
      {/* Shine effect on hover */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out"></div>

      <div className="relative">
        {/* Header with Icon */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 shadow-md"
              style={{
                backgroundColor: iconColor ? `${iconColor}15` : `rgba(${theme.primaryRgb}, 0.1)`,
              }}
            >
              {Icon && (
                <Icon
                  className="w-6 h-6 transition-all duration-300 group-hover:scale-125"
                  style={{ color: iconColor || theme.primary }}
                />
              )}
            </div>
            <h3 className="text-sm font-medium text-zinc-600">{title}</h3>
          </div>
          <MdOpenInNew
            className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:translate-x-1"
            style={{ color: theme.primary }}
          />
        </div>

        {/* Value */}
        <p className="text-3xl md:text-4xl font-extrabold text-zinc-900 transition-all duration-300 group-hover:scale-105 mb-2">
          {value}
        </p>

        {/* Subtitle */}
        {subtitle && (
          <p className="text-xs text-zinc-500 font-medium">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );

  // Handle refresh
  const handleRefresh = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.getDashboard();
      console.log('✅ Dashboard data refreshed:', response);

      if (response) {
        setDashboardData({
          Totalbots: response.Totalbots || 0,
          TotalActivebots: response.TotalActivebots || 0,
          quoteinputsTotal: response.quoteinputsTotal ?? 0,
          quoteinputsActive: response.quoteinputsActive ?? 0,
        });
      }
    } catch (err) {
      console.error('❌ Error refreshing dashboard data:', err);
      const errorMessage = err?.apiError?.message || err?.message || 'Failed to refresh dashboard data';
      setError(errorMessage);
      showError('Refresh Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header with Breadcrumbs */}
      <PageHeader
        breadcrumbs={breadcrumbs}
        title="Dashboard"
        subtitle="Welcome back! Here's your trading overview and real-time analytics."
        icon={MdDashboard}
      />

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-lg border border-red-300 bg-red-50 flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 mb-1">Error Loading Dashboard Data</p>
            <p className="text-sm text-red-700">{error}</p>
          </div>
          <button
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 hover:text-red-900 border border-red-300 rounded-lg hover:bg-red-100 transition-colors"
          >
            <MdRefresh className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Stats Grid with New Design */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <DashboardCard
            title="Total Agents"
            value={totalAgents.toLocaleString()}
            icon={RiRobotFill}
            iconColor="#3b82f6"
            bgGradient="linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, #ffffff 100%)"
            borderColor="rgba(59, 130, 246, 0.15)"
          />
          <DashboardCard
            title="Active Agents"
            value={totalActiveAgents.toLocaleString()}
            icon={MdCheckCircle}
            iconColor="#10b981"
            bgGradient="linear-gradient(135deg, rgba(16, 185, 129, 0.05) 0%, #ffffff 100%)"
            borderColor="rgba(16, 185, 129, 0.15)"
          />
          <DashboardCard
            title="Inactive Agents"
            value={inactiveBots.toLocaleString()}
            icon={MdCancel}
            iconColor="#f97316"
            bgGradient="linear-gradient(135deg, rgba(249, 115, 22, 0.05) 0%, #ffffff 100%)"
            borderColor="rgba(249, 115, 22, 0.15)"
          />
          <DashboardCard
            title="Active Rate"
            value={`${activePercentage}%`}
            icon={MdTrendingUp}
            iconColor="#a855f7"
            bgGradient="linear-gradient(135deg, rgba(168, 85, 247, 0.05) 0%, #ffffff 100%)"
            borderColor="rgba(168, 85, 247, 0.15)"
          />
        </div>
      )}
    </div>
  );
}


export default function Home() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-600">Loading...</p>
        </div>
      </div>
    }>
      <HomeContent />
    </Suspense>
  );
}