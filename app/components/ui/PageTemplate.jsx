'use client';

import { AutoPageHeader } from './index';

/**
 * ============================================
 * PAGE TEMPLATE COMPONENT
 * ============================================
 * Universal page template for consistent layout across all features
 * Automatically handles breadcrumbs, headers, and common UI patterns
 * 
 * @param {Component} icon - Page icon
 * @param {ReactNode} actions - Action buttons for header
 * @param {ReactNode} children - Page content
 * @param {string} title - Override auto-generated title
 * @param {string} subtitle - Override auto-generated subtitle
 * @param {boolean} showPlaceholder - Show placeholder content (for empty pages)
 * 
 * Usage:
 * <PageTemplate icon={MdIcon} actions={<buttons/>}>
 *   <YourContent />
 * </PageTemplate>
 */
const PageTemplate = ({ 
  icon, 
  actions,
  children,
  title,
  subtitle,
  showPlaceholder = false
}) => {
  return (
    <div className="space-y-6">
      <AutoPageHeader
        title={title}
        subtitle={subtitle}
        icon={icon}
        actions={actions}
      />

      {/* Page Content */}
      {children || (showPlaceholder && (
        <div className="bg-white rounded-xl border border-zinc-200 p-12">
          <div className="text-center">
            <div className="text-6xl mb-4">📋</div>
            <h3 className="text-xl font-semibold text-zinc-900 mb-2">
              Page Content Coming Soon
            </h3>
            <p className="text-zinc-600 max-w-md mx-auto">
              This page is currently under development. The breadcrumb navigation above shows your current location in the system hierarchy.
            </p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default PageTemplate;

