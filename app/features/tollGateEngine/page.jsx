'use client';

/**
 * ============================================
 * TOLL GATE ENGINE AGENTS LIST
 * ============================================
 * 
 * Display all toll gate agents with:
 * - Clean table with real-time status
 * - Killswitch functionality
 * - Click to navigate to Live Book
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  MdAdd, 
  MdPowerSettingsNew,
  MdShowChart,
  MdRefresh,
  MdHistory,
  MdTrendingUp,
  MdAutoGraph,
  MdSearch,
  MdPlayArrow,
  MdStop,
  MdEdit,
  MdClose,
  MdWarning,
  MdCheckCircle
} from 'react-icons/md';
import { AutoPageHeader } from '../../components/ui';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';

export default function QuotingEnginePage() {
  const { theme } = useTheme();
  const { showSuccess, showApiError } = useAlert();
  const router = useRouter();

  const [agents, setAgents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cancelModal, setCancelModal] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  /* -------------------------- FETCH AGENTS -------------------------- */
  const fetchAgents = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.getTollGateAgents();
      setAgents(res?.Agents || []);
    } catch (err) {
      console.error('Error fetching agents:', err);
      showApiError(err);
    } finally {
      setIsLoading(false);
    }
  }, [showApiError]);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  /* -------------------------- KILL AGENT -------------------------- */
  const handleCancelClick = useCallback((e, agent) => {
    e?.stopPropagation();
    if (!agent) return;
    setSelectedAgent(agent);
    setCancelModal(true);
  }, []);

  const handleCancelConfirm = useCallback(async () => {
    if (!selectedAgent) return;
    setModalLoading(true);
    try {
      await api.killTollGateAgent(selectedAgent.Agentid);
      showSuccess('Agent Stopped', `${selectedAgent.Agent_name} has been successfully stopped.`);
      setCancelModal(false);
      setSelectedAgent(null);
      setTimeout(() => fetchAgents(), 500);
    } catch (err) {
      console.error('Error killing agent:', err);
      showApiError(err);
    } finally {
      setModalLoading(false);
    }
  }, [selectedAgent, showSuccess, showApiError, fetchAgents]);

  const handleEditAgent = (e, agent) => {
    e?.stopPropagation();
    if (!agent) return;
    try {
      sessionStorage.setItem('editAgentData', JSON.stringify(agent));
      router.push('/features/tollGateEngine/add?edit=true');
    } catch (err) {
      console.error('Error preparing edit:', err);
    }
  };

  /* -------------------------- FILTERED AGENTS -------------------------- */
  const filteredAgents = useMemo(() => {
    return agents.filter(agent => {
      const matchesSearch = !searchTerm || 
        agent.Agent_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        agent.TradeASymbol?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        agent.TradeBSymbol?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || 
        agent.Agent_status?.toLowerCase() === statusFilter.toLowerCase();
      
      return matchesSearch && matchesStatus;
    });
  }, [agents, searchTerm, statusFilter]);

  /* -------------------------- STATS -------------------------- */
  const stats = useMemo(() => ({
    total: agents.length,
    active: agents.filter(a => a.Agent_status === 'Active').length,
    inactive: agents.filter(a => a.Agent_status !== 'Active').length,
  }), [agents]);

  return (
    <div className="flex flex-col gap-6">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <AutoPageHeader
            title="Toll Gate Engine Agents"
            subtitle="Monitor and manage your market making agents"
            icon={MdAutoGraph}
          />
          <button
            onClick={() => router.push('/features/tollGateEngine/add')}
            className="h-12 px-6 rounded-xl text-white font-semibold transition-all hover:shadow-lg flex items-center gap-2"
            style={{ 
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`
            }}
          >
            <MdAdd className="w-5 h-5" />
            Add Agent
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-zinc-500">Total Agents</p>
                <p className="text-3xl font-bold text-zinc-800 mt-1">{stats.total}</p>
              </div>
              <div className="p-3 rounded-xl" style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}>
                <MdAutoGraph className="w-6 h-6" style={{ color: theme.primary }} />
              </div>
            </div>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-zinc-500">Active</p>
                <p className="text-3xl font-bold text-emerald-600 mt-1">{stats.active}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50">
                <MdPlayArrow className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-zinc-500">Inactive</p>
                <p className="text-3xl font-bold text-zinc-500 mt-1">{stats.inactive}</p>
              </div>
              <div className="p-3 rounded-xl bg-zinc-100">
                <MdStop className="w-6 h-6 text-zinc-500" />
              </div>
            </div>
          </div>
          <div className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-zinc-500">Quick Actions</p>
                <div className="flex gap-2 mt-2">
                  <button 
                    onClick={() => router.push('/features/tollGateEngine/live-book')}
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors" 
                    title="Order Book"
                  >
                    <MdShowChart className="w-5 h-5" style={{ color: theme.primary }} />
                  </button>
                  <button 
                    onClick={() => router.push('/features/tollGateEngine/transactions')}
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors" 
                    title="Live Book"
                  >
                    <MdTrendingUp className="w-5 h-5 text-emerald-600" />
                  </button>
                  <button 
                    onClick={fetchAgents}
                    className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors" 
                    title="Refresh"
                  >
                    <MdRefresh className={`w-5 h-5 text-purple-600 ${isLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <MdSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search agents by name or symbol..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-12 pl-12 pr-4 rounded-xl bg-white border border-slate-200 text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-4 h-12 rounded-xl font-medium transition-all ${
                statusFilter === 'all' 
                  ? 'text-white' 
                  : 'bg-white text-zinc-600 border border-slate-200 hover:bg-slate-50'
              }`}
              style={statusFilter === 'all' ? { 
                background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})` 
              } : {}}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`px-4 h-12 rounded-xl font-medium transition-all ${
                statusFilter === 'active' 
                  ? 'bg-emerald-500 text-white' 
                  : 'bg-white text-zinc-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setStatusFilter('inactive')}
              className={`px-4 h-12 rounded-xl font-medium transition-all ${
                statusFilter === 'inactive' 
                  ? 'bg-zinc-500 text-white' 
                  : 'bg-white text-zinc-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Inactive
            </button>
          </div>
        </div>

        {/* Agents Table */}
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div 
                  className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-slate-200 mb-4"
                  style={{ borderTopColor: theme.primary }}
                />
                <p className="text-sm text-zinc-500">Loading agents...</p>
              </div>
            </div>
          ) : filteredAgents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64">
              <MdAutoGraph className="w-16 h-16 text-zinc-300 mb-4" />
              <p className="text-lg text-zinc-500">No agents found</p>
              <p className="text-sm text-zinc-400 mt-1">Create a new agent to get started</p>
              <button
                onClick={() => router.push('/features/tollGateEngine/add')}
                className="mt-4 px-6 py-2 rounded-lg text-white transition-colors"
                style={{ backgroundColor: theme.primary }}
              >
                Add Agent
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Agent</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Token A</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Token B</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Account</th>
                    <th className="px-6 py-4 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wider">Orders Per Set</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Entry Price</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Bid Tick Space</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Bid Space Inc</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Bid Dist</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Bid Qty</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Bid Target Spread</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Bid Direction</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Ask Dist</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Ask Qty</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Ask Target Spread</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Ask Direction</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Ask Tick Space</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Ask Space Inc</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Rev Bid Dir</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Rev Ask Dir</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Rev Bid Tick</th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-zinc-500 uppercase tracking-wider">Rev Ask Tick</th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-zinc-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAgents.map((agent, index) => (
                    <tr 
                      key={agent.Agentid} 
                      className={`border-b border-slate-100 transition-colors ${
                        index % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'
                      }`}
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div 
                            className={`p-2 rounded-lg ${
                              agent.Agent_status === 'Active' 
                                ? '' 
                                : 'bg-zinc-100'
                            }`}
                            style={agent.Agent_status === 'Active' ? { 
                              backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` 
                            } : {}}
                          >
                            <MdAutoGraph 
                              className="w-5 h-5" 
                              style={{ color: agent.Agent_status === 'Active' ? theme.primary : '#9ca3af' }}
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-zinc-800">{agent.Agent_name}</p>
                              <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                                (agent.Agent_type || 'dynamic').toLowerCase() === 'static' 
                                  ? 'bg-amber-100 text-amber-700' 
                                  : 'bg-blue-100 text-blue-700'
                              }`}>
                                {(agent.Agent_type || 'dynamic').toLowerCase() === 'static' ? 'Standard' : 'Dynamic'}
                              </span>
                            </div>
                            <p className="text-xs text-zinc-400">ID: {agent.Agentid}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium" style={{ color: theme.primary }}>{agent.TradeASymbol || '-'}</p>
                          <p className="text-xs text-zinc-400">{agent.TokenAExchangeName || '-'}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-medium text-emerald-600">{agent.TradeBSymbol || '-'}</p>
                          <p className="text-xs text-zinc-400">{agent.TokenBExchangeName || '-'}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-zinc-600">{agent.TradeAccount || '-'}</span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.Sets != null ? agent.Sets : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.Entryprice != null ? agent.Entryprice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.Bidtickspace != null ? agent.Bidtickspace.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.BidspaceIncrement != null ? agent.BidspaceIncrement.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.Biddist != null ? agent.Biddist.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.Bidqty != null ? agent.Bidqty.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.bidtargetspread != null ? agent.bidtargetspread.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm text-zinc-800 capitalize">
                          {agent.bidDirection || '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.Askdist != null ? agent.Askdist.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.Askqty != null ? agent.Askqty.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.asktargetspread != null ? agent.asktargetspread.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm text-zinc-800 capitalize">
                          {agent.askDirection || '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.Asktickspace != null ? agent.Asktickspace.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.AskspaceIncrement != null ? agent.AskspaceIncrement.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm text-zinc-800 capitalize">
                          {agent.revbidDirection || '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm text-zinc-800 capitalize">
                          {agent.revaskDirection || '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.RevBidtickspace != null ? agent.RevBidtickspace.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono text-sm text-zinc-800">
                          {agent.RevAsktickspace != null ? agent.RevAsktickspace.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 }) : '-'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                          agent.Agent_status === 'Active' 
                            ? 'bg-emerald-100 text-emerald-700' 
                            : 'bg-zinc-100 text-zinc-600'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            agent.Agent_status === 'Active' ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'
                          }`} />
                          {agent.Agent_status || 'Unknown'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={(e) => handleEditAgent(e, agent)}
                            className="p-2 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition-all"
                            title="Edit Agent"
                          >
                            <MdEdit className="w-4 h-4 text-zinc-400 group-hover:text-blue-600" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/features/tollGateEngine/transactions/${agent.Agentid}`);
                            }}
                            className="p-2 rounded-lg bg-slate-100 hover:bg-purple-50 border border-slate-200 hover:border-purple-200 transition-all group"
                            title="View Transactions"
                          >
                            <MdHistory className="w-4 h-4 text-zinc-400 group-hover:text-purple-600" />
                          </button>
                          {agent.Agent_status === 'Active' && (
                            <button
                              onClick={(e) => handleCancelClick(e, agent)}
                              disabled={modalLoading}
                              className="p-2 rounded-lg bg-slate-100 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-all group disabled:opacity-50"
                              title="Kill Agent"
                            >
                              <MdPowerSettingsNew className="w-4 h-4 text-zinc-400 group-hover:text-red-500" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Bottom Info */}
        <div className="mt-6 text-center text-sm text-zinc-500">
          Showing {filteredAgents.length} of {agents.length} agents
        </div>
      </div>

      {/* Cancel confirmation modal */}
      {cancelModal && selectedAgent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.3)' }}
        >
          <div
            className="rounded-xl shadow-2xl max-w-md w-full backdrop-blur-xl border"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.85)',
              borderColor: 'rgba(255, 255, 255, 0.3)',
              boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)'
            }}
          >
            <div
              className="px-6 py-4 border-b flex items-center justify-between"
              style={{ borderColor: `rgba(${theme.primaryRgb}, 0.1)` }}
            >
              <h3 className="text-lg font-semibold text-zinc-900">Confirm Agent Cancellation</h3>
              <button
                onClick={() => {
                  setCancelModal(false);
                  setSelectedAgent(null);
                }}
                className="text-zinc-400 hover:text-zinc-600 transition-colors"
                aria-label="Close modal"
              >
                <MdClose className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-zinc-700 mb-4">
                Are you sure you want to stop this agent? This will cancel all active orders and stop the agent from trading.
              </p>
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-4 mb-4">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase mb-2">Agent Details</h4>
                <ul className="space-y-1.5 text-sm text-zinc-700">
                  <li><span className="font-medium">Name:</span> {selectedAgent.Agent_name || '—'}</li>
                  <li><span className="font-medium">Symbol (A):</span> {selectedAgent.TradeASymbol || '—'}</li>
                  <li><span className="font-medium">Symbol (B):</span> {selectedAgent.TradeBSymbol || '—'}</li>
                  <li><span className="font-medium">Account:</span> {selectedAgent.TradeAccount || '—'}</li>
                  <li><span className="font-medium">Status:</span> <span className="text-green-600 font-medium">{selectedAgent.Agent_status || '—'}</span></li>
                </ul>
              </div>
              <div className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <MdWarning className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-yellow-800">Warning</p>
                  <p className="text-xs text-yellow-700 mt-1">This will immediately stop the agent and cancel all pending orders.</p>
                </div>
              </div>
            </div>
            <div
              className="px-6 py-4 border-t flex items-center justify-end gap-3"
              style={{ borderColor: `rgba(${theme.primaryRgb}, 0.1)` }}
            >
              <button
                onClick={() => {
                  setCancelModal(false);
                  setSelectedAgent(null);
                }}
                disabled={modalLoading}
                className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                No, Keep Running
              </button>
              <button
                onClick={handleCancelConfirm}
                disabled={modalLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: theme.primary }}
              >
                {modalLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Stopping...</span>
                  </>
                ) : (
                  <>
                    <MdCheckCircle className="w-4 h-4" />
                    <span>Yes, Stop Agent</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
