'use client';

import { AutoPageHeader } from '../../components/ui';
import { HiDocumentReport } from 'react-icons/hi';
import { MdAdd, MdVisibility } from 'react-icons/md';
import Link from 'next/link';

export default function SummaryReportPage() {
  return (
    <div className="space-y-6">
      <AutoPageHeader icon={HiDocumentReport} />
      
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 mb-4">Report Management</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link href="/features/summary-report/add">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdAdd className="w-6 h-6 text-green-600 mb-2" />
              <h4 className="font-medium text-zinc-900">Add Summary Report</h4>
              <p className="text-sm text-zinc-600 mt-1">Create a new report</p>
            </div>
          </Link>
          
          <Link href="/features/summary-report/view">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdVisibility className="w-6 h-6 text-blue-600 mb-2" />
              <h4 className="font-medium text-zinc-900">View Summary Reports</h4>
              <p className="text-sm text-zinc-600 mt-1">View all reports</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

