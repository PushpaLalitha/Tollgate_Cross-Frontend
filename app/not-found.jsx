'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MdHome, MdArrowBack } from 'react-icons/md';

function NotFoundContent() {
  const pathname = usePathname();

  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-zinc-50 p-4">
      <div className="text-center max-w-md w-full">
        <div className="mb-8">
          <h1 className="text-6xl md:text-9xl font-bold text-zinc-300 mb-4">404</h1>
          <h2 className="text-3xl font-semibold text-zinc-900 mb-2">Page Not Found</h2>
          <p className="text-zinc-600 mb-4">
            The page <code className="bg-zinc-100 px-2 py-1 rounded text-sm">{pathname}</code> could not be found.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            <MdHome className="w-5 h-5" />
            Go to Dashboard
          </Link>
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 px-6 py-3 bg-zinc-200 text-zinc-900 rounded-lg hover:bg-zinc-300 transition-colors font-medium"
          >
            <MdArrowBack className="w-5 h-5" />
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}

// Force dynamic rendering to prevent static generation issues with useSearchParams in layout
export const dynamic = 'force-dynamic';

export default function NotFound() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200 border-t-blue-600 mb-4" />
          <p className="text-sm text-zinc-600">Loading...</p>
        </div>
      </div>
    }>
      <NotFoundContent />
    </Suspense>
  );
}

