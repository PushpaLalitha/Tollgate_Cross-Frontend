'use client';

import { AutoPageHeader } from '../../components/ui';
import { MdTrendingUp } from 'react-icons/md';

export default function SingleSpreadAgentPage() {
  return (
    <div className="space-y-6">
      <AutoPageHeader
        title="Single Spread Agent"
        subtitle="Manage and monitor single spread trading agents"
        icon={MdTrendingUp}
        actions={
          <>
            <button className="px-4 py-2 text-sm font-medium text-white bg-linear-to-r from-indigo-600 to-purple-600 rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all shadow-sm">
              New Agent
            </button>
          </>
        }
      />

      {/* Page Content */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 mb-4">Available Agents</h3>
        <div className="space-y-3">
          <a 
            href="/features/oco-num-spread-v3"
            className="block p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors"
          >
            <h4 className="font-medium text-zinc-900">OCO Num Spread v3</h4>
            <p className="text-sm text-zinc-600 mt-1">Advanced OCO spread trading strategy</p>
          </a>
        </div>
      </div>
    </div>
  );
}
