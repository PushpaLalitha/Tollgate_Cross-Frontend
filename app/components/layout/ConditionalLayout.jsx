'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import DashboardLayout from './DashboardLayout';

/**
 * ✅ OPTIMIZED: Conditionally renders DashboardLayout based on current route
 * - Auth page (/) → No layout, just content
 * - All other pages → Full layout with sidebar + navbar (REQUIRES TOKEN)
 * 
 * Performance improvements:
 * - No loading state (eliminates flash during navigation)
 * - Simplified auth check (only redirects if no token)
 * - No re-renders on every route change
 */
export default function ConditionalLayout({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  
  // ✅ Check authentication only for protected routes
  useEffect(() => {
    // Skip check for auth page
    if (pathname === '/') {
      return;
    }
    
    // Check token for all other pages
    const token = sessionStorage.getItem('token');
    
    // Redirect to login if no token
    if (!token) {
      router.push('/');
    }
  }, [pathname, router]);
  
  // ✅ Auth page - no layout, render immediately
  if (pathname === '/') {
    return <>{children}</>;
  }
  
  // ✅ Protected pages - show full layout immediately (no loading flash)
  return <DashboardLayout>{children}</DashboardLayout>;
}

