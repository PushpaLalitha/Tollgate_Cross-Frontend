'use client';

import { AutoPageHeader } from '../../components/ui';
import { HiCurrencyDollar } from 'react-icons/hi';
import { MdAdd } from 'react-icons/md';
import Link from 'next/link';

export default function TotalInvestmentApyPage() {
  return (
    <div className="space-y-6">
      <AutoPageHeader icon={HiCurrencyDollar} />
      
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 mb-4">Investment APY Tracking</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
          <Link href="/features/total-investment-apy/add">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdAdd className="w-6 h-6 text-green-600 mb-2" />
              <h4 className="font-medium text-zinc-900">Add Total Investment APY</h4>
              <p className="text-sm text-zinc-600 mt-1">Add new APY calculation</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

