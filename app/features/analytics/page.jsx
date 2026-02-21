'use client';

import { AutoPageHeader } from '../../components/ui';
import { FaChartBar } from 'react-icons/fa';
import { MdBarChart } from 'react-icons/md';
import Link from 'next/link';

export default function AnalyticsPage() {
  return (
    <div className="space-y-6">
      <AutoPageHeader icon={FaChartBar} />
      
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 mb-4">Analytics & Reports</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link href="/features/volume-rtps-report">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdBarChart className="w-6 h-6 text-blue-600 mb-2" />
              <h4 className="font-medium text-zinc-900">Volume & RTPS Report</h4>
              <p className="text-sm text-zinc-600 mt-1">View comprehensive volume and RTPS analytics</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

