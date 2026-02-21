'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { generateBreadcrumbsMemo, getPageTitle, getPageSubtitle } from '../../utils/breadcrumbHelper';
import PageHeader from './PageHeader';

/**
 * ============================================
 * AUTO PAGE HEADER COMPONENT - Optimized
 * ============================================
 * Automatically generates breadcrumbs and title from current pathname
 * Uses memoization to prevent unnecessary re-renders
 * 
 * Features:
 * - Auto-generates breadcrumbs from URL
 * - Auto-generates title and subtitle
 * - Memoized for performance
 * - Manual overrides for all props
 * - Smooth transitions on navigation
 * 
 * @param {string} title - Override auto-generated title (optional)
 * @param {string} subtitle - Page subtitle/description (optional, auto-generated if not provided)
 * @param {Component} icon - Page icon
 * @param {ReactNode} actions - Action buttons
 * @param {ReactNode} children - Additional content (tabs, filters)
 * @param {boolean} showBreadcrumbs - Show/hide breadcrumbs (default: true)
 * 
 * Usage:
 * <AutoPageHeader 
 *   icon={MdDashboard}
 *   actions={<button>Action</button>}
 * />
 */
const AutoPageHeader = ({ 
  title, 
  subtitle, 
  icon, 
  actions, 
  children,
  showBreadcrumbs = true 
}) => {
  const pathname = usePathname();
  
  // Memoize breadcrumbs to prevent redundant computation
  const breadcrumbs = useMemo(() => {
    return showBreadcrumbs ? generateBreadcrumbsMemo(pathname) : [];
  }, [pathname, showBreadcrumbs]);
  
  // Memoize title and subtitle
  const autoTitle = useMemo(() => {
    return title || getPageTitle(pathname);
  }, [title, pathname]);
  
  const autoSubtitle = useMemo(() => {
    return subtitle || getPageSubtitle(pathname);
  }, [subtitle, pathname]);

  return (
    <PageHeader
      breadcrumbs={breadcrumbs}
      title={autoTitle}
      subtitle={autoSubtitle}
      icon={icon}
      actions={actions}
    >
      {children}
    </PageHeader>
  );
};

export default AutoPageHeader;

