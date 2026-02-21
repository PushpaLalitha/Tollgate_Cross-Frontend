'use client';

import { AutoPageHeader } from '../../components/ui';
import { FaChartBar } from 'react-icons/fa';
import { MdAdd, MdCheckCircle, MdPauseCircle } from 'react-icons/md';
import Link from 'next/link';
import { Suspense } from 'react';

 function OcoNumSpreadV3PageContent() {
  return (
    <div className="space-y-6">
      <AutoPageHeader
        title="OCO Num Spread v3"
        subtitle="Manage OCO Num Spread v3 trading agents and view their ledgers"
        icon={FaChartBar}
        actions={
          <>
            <Link href="/features/oco-num-spread-v3/add">
              <button className="px-4 py-2 text-sm font-medium text-white bg-linear-to-r from-indigo-600 to-purple-600 rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all shadow-sm flex items-center gap-2">
                <MdAdd className="w-4 h-4" />
                New Agent
              </button>
            </Link>
          </>
        }
      />

      {/* Page Content */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 mb-4">Agent Management</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/features/oco-num-spread-v3/add">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdAdd className="w-6 h-6 text-green-600 mb-2" />
              <h4 className="font-medium text-zinc-900">Add New Agent</h4>
              <p className="text-sm text-zinc-600 mt-1">Create a new OCO Num Spread V3 agent</p>
            </div>
          </Link>
          
          <Link href="/features/oco-num-spread-v3/active-ledger">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdCheckCircle className="w-6 h-6 text-sky-600 mb-2" />
              <h4 className="font-medium text-zinc-900">Active Ledger</h4>
              <p className="text-sm text-zinc-600 mt-1">View active trading ledgers</p>
            </div>
          </Link>
          
          <Link href="/features/oco-num-spread-v3/inactive-ledger">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdPauseCircle className="w-6 h-6 text-orange-600 mb-2" />
              <h4 className="font-medium text-zinc-900">Inactive Ledger</h4>
              <p className="text-sm text-zinc-600 mt-1">View inactive trading ledgers</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OcoNumSpreadV3Page() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-600">Loading...</p>
        </div>
      </div>
    }>
      <OcoNumSpreadV3PageContent />
    </Suspense>
  );
}
