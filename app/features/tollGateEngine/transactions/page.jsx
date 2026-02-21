'use client';

/**
 * ============================================
 * TOLL GATE ENGINE - TRANSACTIONS INDEX
 * ============================================
 * 
 * Select an agent to view transaction history
 */

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  MdHistory,
  MdRefresh,
  MdAutoGraph,
  MdArrowForward,
  MdTrendingUp,
  MdSearch,
  MdEdit
} from 'react-icons/md';
import { AutoPageHeader } from '../../../components/ui';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';

export default function TransactionsIndexPage() {
  const { theme } = useTheme();
  const { showApiError } = useAlert();
  const router = useRouter();

  const [agents, setAgents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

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

  /* -------------------------- FILTERED AGENTS -------------------------- */
  const filteredAgents = agents.filter(agent => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      agent.Agent_name?.toLowerCase().includes(term) ||
      agent.TradeASymbol?.toLowerCase().includes(term) ||
      agent.TradeBSymbol?.toLowerCase().includes(term)
    );
  });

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

  return (
    <div className="flex flex-col gap-6">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <AutoPageHeader
            title="Transaction History"
            subtitle="Select an agent to view its transaction history"
            icon={MdHistory}
          />
          <button
            onClick={fetchAgents}
            className="h-10 px-4 rounded-lg bg-white border border-slate-200 text-zinc-600 hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
          >
            <MdRefresh className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Search */}
        <div className="mb-6">
          <div className="relative max-w-md">
            <MdSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
            <input
              type="text"
              placeholder="Search agents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-12 pl-12 pr-4 rounded-xl bg-white border border-slate-200 text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all shadow-sm"
            />
          </div>
        </div>

        {/* Agents Grid */}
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
          <div className="flex flex-col items-center justify-center h-64 rounded-2xl bg-white border border-slate-200 shadow-sm">
            <MdAutoGraph className="w-16 h-16 text-zinc-300 mb-4" />
            <p className="text-lg text-zinc-500">No agents found</p>
            <p className="text-sm text-zinc-400 mt-1">Create an agent to view transactions</p>
            <button
              onClick={() => router.push('/features/tollGateEngine/add')}
              className="mt-4 px-6 py-2 rounded-lg text-white transition-colors"
              style={{ backgroundColor: theme.primary }}
            >
              Add Agent
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAgents.map((agent) => (
              <div
                key={agent.Agentid}
                onClick={() => router.push(`/features/tollGateEngine/transactions/${agent.Agentid}`)}
                className="p-5 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all cursor-pointer group"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div 
                      className="p-2 rounded-lg"
                      style={{ backgroundColor: `rgba(${theme.primaryRgb}, 0.1)` }}
                    >
                      <MdAutoGraph className="w-5 h-5" style={{ color: theme.primary }} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-zinc-800">{agent.Agent_name}</h3>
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
                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => handleEditAgent(e, agent)}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 transition-all"
                      title="Edit Agent"
                    >
                      <MdEdit className="w-4 h-4 text-zinc-400 group-hover:text-blue-600" />
                    </button>
                    <MdArrowForward className="w-5 h-5 text-zinc-300 group-hover:text-zinc-500 transition-colors" />
                  </div>
                </div>
                
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span 
                        className="px-2 py-1 rounded text-xs font-medium"
                        style={{ 
                          backgroundColor: `rgba(${theme.primaryRgb}, 0.1)`,
                          color: theme.primary
                        }}
                      >
                        {agent.TradeASymbol}
                      </span>
                      <span className="text-zinc-400">/</span>
                      <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-600 text-xs font-medium">
                        {agent.TradeBSymbol}
                      </span>
                    </div>
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                      agent.Agent_status === 'Active' 
                        ? 'bg-emerald-100 text-emerald-700' 
                        : 'bg-zinc-100 text-zinc-600'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        agent.Agent_status === 'Active' ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'
                      }`} />
                      {agent.Agent_status || 'Unknown'}
                    </span>
                  </div>
                  
                  <div className="mt-3 flex items-center gap-4 text-xs text-zinc-500">
                    <div className="flex items-center gap-1">
                      <MdTrendingUp className="w-3 h-3" />
                      <span>{agent.TokenAExchangeName}</span>
                    </div>
                    <span>→</span>
                    <div className="flex items-center gap-1">
                      <span>{agent.TokenBExchangeName}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 text-center text-sm text-zinc-500">
          {filteredAgents.length} agent{filteredAgents.length !== 1 ? 's' : ''} available
        </div>
      </div>
    </div>
  );
}
