'use client';

import { AutoPageHeader } from '../../components/ui';
import { MdCalculate, MdAdd, MdCheckCircle, MdPauseCircle } from 'react-icons/md';
import Link from 'next/link';

export default function SpreadNumDenV4Page() {
  return (
    <div className="space-y-6">
      <AutoPageHeader icon={MdCalculate} />
      
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 mb-4">Agent Management</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link href="/features/spread-num-den-v4/add">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdAdd className="w-6 h-6 text-green-600 mb-2" />
              <h4 className="font-medium text-zinc-900">Add New Agent</h4>
              <p className="text-sm text-zinc-600 mt-1">Create a new Num-Den spread agent</p>
            </div>
          </Link>
          
          <Link href="/features/spread-num-den-v4/active-ledger">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdCheckCircle className="w-6 h-6 text-sky-600 mb-2" />
              <h4 className="font-medium text-zinc-900">Active Ledger</h4>
              <p className="text-sm text-zinc-600 mt-1">View active trading ledgers</p>
            </div>
          </Link>
          
          <Link href="/features/spread-num-den-v4/inactive-ledger">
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

