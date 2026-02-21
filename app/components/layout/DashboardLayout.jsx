'use client';

import { useState, Suspense } from 'react';
import Sidebar from '../sidebar';
import Navbar from './Navbar';

export default function DashboardLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="h-[100dvh] bg-zinc-100 flex p-2 gap-2 md:p-3 md:gap-3 overflow-hidden">
      {/* Sidebar */}
      <Suspense fallback={
        <div className="hidden lg:flex w-[340px] bg-white rounded-lg shadow-sm animate-pulse items-center justify-center">
          <div className="text-sm text-zinc-500">Loading sidebar...</div>
        </div>
      }>
        <Sidebar isOpen={sidebarOpen} toggleSidebar={toggleSidebar} />
      </Suspense>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 gap-2 md:gap-3 overflow-hidden">
        {/* Navbar */}
        <Navbar toggleSidebar={toggleSidebar} />

        {/* Page Content */}
        <main className="flex-1 bg-white rounded-lg p-4 md:p-6 shadow-sm overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

