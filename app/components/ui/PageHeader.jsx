'use client';

import Breadcrumb from './Breadcrumb';
import { useTheme } from '../../contexts/ThemeContext';

/**
 * Page Header Component
 * Professional page header with breadcrumbs, title, subtitle, icon, and action buttons
 * 
 * @param {Array} breadcrumbs - Breadcrumb items
 * @param {string} title - Page title (required)
 * @param {string} subtitle - Optional subtitle/description
 * @param {Component} icon - Optional icon component
 * @param {ReactNode} actions - Optional action buttons
 * @param {ReactNode} children - Optional additional content (tabs, filters, etc.)
 */
const PageHeader = ({
  breadcrumbs = [],
  title,
  subtitle,
  icon: Icon,
  actions,
  children
}) => {
  const { theme } = useTheme();

  return (
    <div className="mb-6">
      {/* Breadcrumb Navigation */}
      {breadcrumbs.length > 0 && <Breadcrumb items={breadcrumbs} />}

      {/* Title Section */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        {/* Left: Title + Subtitle + Icon */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          {/* Optional Icon - Dynamic Theme Gradient */}
          {Icon && (
            <div
              className="inline-flex items-center justify-center rounded-2xl p-3 shadow-lg shrink-0"
              style={{
                background: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.secondary} 100%)`,
                boxShadow: `0 10px 25px rgba(${theme.primaryRgb}, 0.3)`
              }}
            >
              <Icon className="w-7 h-7 text-white" />
            </div>
          )}

          {/* Title + Subtitle */}
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl md:text-3xl font-bold text-zinc-900 mb-1 leading-tight tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-zinc-500 leading-relaxed max-w-2xl">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right: Action Buttons */}
        {actions && (
          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            {actions}
          </div>
        )}
      </div>

      {/* Additional Content (Tabs, Filters, etc.) */}
      {children && (
        <div className="mt-5 pt-5 border-t border-zinc-100">
          {children}
        </div>
      )}
    </div>
  );
};

export default PageHeader;

