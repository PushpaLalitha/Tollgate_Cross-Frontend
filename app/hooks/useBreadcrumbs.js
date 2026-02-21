'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { generateBreadcrumbsMemo, createBreadcrumbs } from '../utils/breadcrumbHelper';

/**
 * ============================================
 * USE BREADCRUMBS HOOK
 * ============================================
 * Custom React hook for generating breadcrumbs based on current route
 * 
 * Features:
 * - Automatic breadcrumb generation from pathname
 * - Memoization for performance (only recomputes on route change)
 * - Manual override support for custom breadcrumbs
 * - No unnecessary re-renders
 * 
 * @param {Array|null} customBreadcrumbs - Optional custom breadcrumbs to override automatic generation
 * @returns {Array} Array of breadcrumb items with label, href, and icon
 * 
 * Usage:
 * 
 * // Automatic breadcrumbs:
 * const breadcrumbs = useBreadcrumbs();
 * 
 * // Custom breadcrumbs:
 * const breadcrumbs = useBreadcrumbs([
 *   { label: 'Dashboard', href: '/' },
 *   { label: 'Custom Page', href: '/custom', icon: MdSettings }
 * ]);
 */
export function useBreadcrumbs(customBreadcrumbs = null) {
  const pathname = usePathname();
  
  const breadcrumbs = useMemo(() => {
    // Use custom breadcrumbs if provided
    if (customBreadcrumbs && Array.isArray(customBreadcrumbs)) {
      return createBreadcrumbs(customBreadcrumbs);
    }
    
    // Otherwise, generate breadcrumbs from pathname
    return generateBreadcrumbsMemo(pathname);
  }, [pathname, customBreadcrumbs]);
  
  return breadcrumbs;
}

/**
 * ============================================
 * USE PAGE INFO HOOK
 * ============================================
 * Gets page title, subtitle, and breadcrumbs in one call
 * Useful for page headers
 * 
 * @returns {Object} Object with title, subtitle, and breadcrumbs
 * 
 * Usage:
 * const { title, subtitle, breadcrumbs } = usePageInfo();
 */
export function usePageInfo() {
  const pathname = usePathname();
  const breadcrumbs = useBreadcrumbs();
  
  const pageInfo = useMemo(() => {
    // Title is the last breadcrumb label
    const title = breadcrumbs[breadcrumbs.length - 1]?.label || 'Dashboard';
    
    // Generate subtitle based on page type
    let subtitle = 'View and manage your trading data';
    
    if (pathname.includes('/add')) {
      subtitle = 'Configure a new item with custom parameters';
    } else if (pathname.includes('/active')) {
      subtitle = 'View active items and performance metrics';
    } else if (pathname.includes('/inactive')) {
      subtitle = 'View inactive items and historical data';
    } else if (pathname.includes('/ledger')) {
      subtitle = 'Monitor ledger activity and trading operations';
    } else if (pathname === '/') {
      subtitle = 'Welcome back! Here\'s your trading overview and real-time analytics.';
    }
    
    return {
      title,
      subtitle,
      breadcrumbs
    };
  }, [pathname, breadcrumbs]);
  
  return pageInfo;
}

