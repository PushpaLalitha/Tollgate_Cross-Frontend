'use client';

/**
 * ExportCSVButton Component
 * 
 * A reusable, theme-aware button component for exporting table data to CSV.
 * Can be used with any table across the project (25+ tables supported).
 * 
 * Features:
 * - Dynamic theme switching
 * - Multiple export modes (visible data, all data, custom)
 * - Loading state during export
 * - Icon support
 * 
 * @component
 */

import { useState } from 'react';
import { MdFileDownload, MdTableChart } from 'react-icons/md';
import { useTheme } from '../../contexts/ThemeContext';
import { exportToCSV, exportVisibleData, exportAllData } from './exportUtils';

/**
 * @typedef {Object} ExportCSVButtonProps
 * @property {Array} data - Data to export (visible/filtered data)
 * @property {Array} allData - Complete dataset (optional, for "Export All" feature)
 * @property {Array} columns - Column definitions with 'key' and 'label'
 * @property {string} filename - Base filename for the exported file
 * @property {string} [label] - Button label text
 * @property {string} [variant] - Button variant ('primary', 'secondary', 'outline')
 * @property {string} [size] - Button size ('sm', 'md', 'lg')
 * @property {boolean} [showIcon] - Show download icon
 * @property {function} [onExportStart] - Callback before export starts
 * @property {function} [onExportComplete] - Callback after export completes
 */

export default function ExportCSVButton({
  data,
  columns,
  filename,
  label = 'Export CSV',
  variant = 'primary',
  size = 'md',
  showIcon = true,
  onExportStart,
  onExportComplete,
}) {
  const { theme } = useTheme();
  const [isExporting, setIsExporting] = useState(false);

  /**
   * Handle CSV export
   */
  const handleExport = async () => {
    if (!data || data.length === 0) {
      alert('No data to export');
      return;
    }

    setIsExporting(true);

    // Call onExportStart callback if provided
    if (onExportStart) {
      onExportStart();
    }

    try {
      // Small delay to show loading state
      await new Promise(resolve => setTimeout(resolve, 100));

      // Export the data
      exportToCSV(data, columns, filename);

      // Call onExportComplete callback if provided
      if (onExportComplete) {
        onExportComplete();
      }
    } catch (error) {
      console.error('Error exporting CSV:', error);
      alert('Failed to export CSV. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * Get button styles based on variant and size
   */
  const getButtonStyles = () => {
    // Size classes
    const sizeClasses = {
      sm: 'h-8 px-3 text-sm',
      md: 'h-10 px-4 text-sm',
      lg: 'h-12 px-6 text-base',
    };

    // Base classes
    const baseClasses = `
      inline-flex items-center justify-center gap-2
      font-semibold rounded-lg transition-all
      disabled:opacity-50 disabled:cursor-not-allowed
      ${sizeClasses[size] || sizeClasses.md}
    `;

    // Variant-specific styles
    switch (variant) {
      case 'primary':
        return {
          className: `${baseClasses} text-white hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]`,
          style: {
            background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
          },
        };

      case 'secondary':
        return {
          className: `${baseClasses} border-2 border-slate-200 bg-white text-zinc-700 hover:bg-slate-50 hover:border-slate-300`,
          style: {},
        };

      case 'outline':
        return {
          className: `${baseClasses} border-2 bg-white hover:bg-opacity-10`,
          style: {
            borderColor: theme.primary,
            color: theme.primary,
          },
        };

      default:
        return {
          className: baseClasses,
          style: {},
        };
    }
  };

  const buttonStyles = getButtonStyles();

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting || !data || data.length === 0}
      className={buttonStyles.className}
      style={buttonStyles.style}
      aria-label={label}
    >
      {showIcon && (
        <span className="shrink-0">
          {isExporting ? (
            <div
              className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"
              aria-label="Exporting..."
            />
          ) : (
            <MdFileDownload className="w-5 h-5" />
          )}
        </span>
      )}
      <span>{isExporting ? 'Exporting...' : label}</span>
    </button>
  );
}

/**
 * ExportCSVDropdown Component
 * 
 * Dropdown version with multiple export options
 * (Export Visible, Export All, etc.)
 */
export function ExportCSVDropdown({
  data,
  allData,
  columns,
  filename,
}) {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportVisible = async () => {
    setIsExporting(true);
    setIsOpen(false);
    await new Promise(resolve => setTimeout(resolve, 100));
    exportVisibleData(data, columns, filename);
    setIsExporting(false);
  };

  const handleExportAll = async () => {
    setIsExporting(true);
    setIsOpen(false);
    await new Promise(resolve => setTimeout(resolve, 100));
    exportAllData(allData || data, columns, filename);
    setIsExporting(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        disabled={isExporting}
        className="inline-flex items-center justify-center gap-2 h-10 px-4 text-sm font-semibold rounded-lg border-2 bg-white hover:bg-slate-50 transition-all"
        style={{
          borderColor: theme.primary,
          color: theme.primary,
        }}
      >
        <MdFileDownload className="w-5 h-5" />
        <span>{isExporting ? 'Exporting...' : 'Export'}</span>
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />

          {/* Dropdown Menu */}
          <div
            className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border z-20"
            style={{ borderColor: `rgba(${theme.primaryRgb}, 0.2)` }}
          >
            <button
              onClick={handleExportVisible}
              className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-center gap-3 rounded-t-lg"
            >
              <MdTableChart className="w-5 h-5" style={{ color: theme.primary }} />
              <div>
                <div className="text-sm font-medium text-zinc-900">Export Visible Data</div>
                <div className="text-xs text-zinc-500">{data?.length || 0} rows</div>
              </div>
            </button>

            {allData && allData.length > data.length && (
              <button
                onClick={handleExportAll}
                className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-center gap-3 border-t rounded-b-lg"
                style={{ borderColor: `rgba(${theme.primaryRgb}, 0.1)` }}
              >
                <MdFileDownload className="w-5 h-5" style={{ color: theme.primary }} />
                <div>
                  <div className="text-sm font-medium text-zinc-900">Export All Data</div>
                  <div className="text-xs text-zinc-500">{allData?.length || 0} rows</div>
                </div>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

