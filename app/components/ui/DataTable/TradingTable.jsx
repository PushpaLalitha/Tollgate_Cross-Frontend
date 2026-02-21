'use client';

import { useState } from 'react';
import { useTheme } from '../../../contexts/ThemeContext';
import styles from './TradingTable.module.css';

/**
 * Enhanced Trading Table Component
 * 
 * Professional trading dashboard table with tabs, filters, colorful headers,
 * and dynamic theme switching. Built on top of the base DataTable component.
 * 
 * @param {Object} props
 * @param {Array} props.tabs - Tab configuration: [{ id, label, data }]
 * @param {Array} props.filters - Filter buttons: [{ icon, label, onClick }]
 * @param {Object} props.columns - Column definitions with colors
 * @param {Function} props.onRowSelect - Row selection callback
 * @param {Function} props.onRowClick - Row click callback
 * @param {Function} props.getRowClassName - Custom row class function
 * @param {boolean} props.loading - Loading state
 * 
 * @example
 * <TradingTable
 *   tabs={[
 *     { id: 'active', label: 'Active Bots', data: activeBots },
 *     { id: 'inactive', label: 'Inactive', data: inactiveBots }
 *   ]}
 *   columns={columns}
 *   filters={filterButtons}
 * />
 */
export default function TradingTable({
  tabs = [],
  filters = [],
  columns = [],
  onRowClick,
  getRowClassName,
  loading = false,
  showSerialNumber = true,
  startSerialNumber = 1,
  selectable = true,
  searchBar = null,
  dateRangePicker = null,
}) {
  const [activeTab, setActiveTab] = useState(tabs[0]?.id || 'all');
  const { theme } = useTheme();

  // Get current tab data
  const currentTabData = tabs.find(tab => tab.id === activeTab)?.data || [];

  // Enhanced columns with theme-aware header color
  const enhancedColumns = columns.map((col) => ({
    ...col,
    headerColor: col.headerColor || (theme?.colors?.primary || '#6b7280'),
  }));

  return (
    <div className={styles.tradingTableWrapper}>
      {/* Tabs Section - Only show if more than 1 tab */}
      {tabs.length > 1 && (
        <div className={styles.tabsContainer}>
          <div className={styles.tabsList}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ''}`}
                style={{
                  '--theme-primary': `var(--theme-primary)`,
                  '--theme-primary-rgb': `var(--theme-primary-rgb)`,
                }}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <div 
                    className={styles.tabIndicator}
                    style={{
                      backgroundColor: `var(--theme-primary)`,
                    }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Filters Section */}
      {(filters.length > 0 || searchBar || dateRangePicker) && (
        <div className={styles.filtersContainer}>
          {/* Filter Buttons */}
          {filters.map((filter, idx) => (
            <button
              key={idx}
              onClick={filter.onClick}
              className={styles.filterButton}
            >
              <div className={styles.filterIcon}>
                {filter.icon}
              </div>
              {filter.label}
            </button>
          ))}
          
          {/* Date Range Picker */}
          {dateRangePicker && <div className={styles.dateRangeWrapper}>{dateRangePicker}</div>}
          
          {/* Search Bar */}
          {searchBar && <div className={styles.searchBarWrapper}>{searchBar}</div>}
        </div>
      )}

      {/* Enhanced Table with Gradient Header */}
      <div className={styles.tableCard}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            {/* Colorful Header */}
            <thead>
              <tr 
                className={styles.headerRow}
                style={{
                  background: `linear-gradient(to right, 
                    ${theme?.colors?.primary ? `${theme.colors.primary}08` : 'rgba(249, 250, 251, 1)'}, 
                    ${theme?.colors?.secondary ? `${theme.colors.secondary}05` : 'rgba(243, 244, 246, 0.5)'})`,
                }}
              >
                {/* Checkbox column */}
                {selectable && (
                  <th className={styles.checkboxCell}>
                    <div className={styles.checkboxContainer}>
                      {/* Checkbox handled by DataTable */}
                    </div>
                  </th>
                )}

                {/* Serial Number column */}
                {showSerialNumber && (
                  <th className={styles.serialCell}>
                    <span className={styles.headerText}>
                      S.no
                    </span>
                  </th>
                )}

                {/* Dynamic colored columns */}
                {enhancedColumns.map((column, idx) => (
                  <th
                    key={column.key || idx}
                    className={`${styles.headerCell} ${column.width || ''}`}
                  >
                    <span className={styles.headerText}>
                      {column.headerIcon && (
                        <span className={styles.headerIcon} style={{ color: `var(--theme-primary)` }}>
                          {column.headerIcon}
                        </span>
                      )}
                      {column.label}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>

            {/* Table Body - Rendered by DataTable */}
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={enhancedColumns.length + (selectable ? 1 : 0) + (showSerialNumber ? 1 : 0)}>
                    <div className={styles.loadingContainer}>
                      <div className={styles.spinner}></div>
                      <span>Loading...</span>
                    </div>
                  </td>
                </tr>
              ) : currentTabData.length === 0 ? (
                <tr>
                  <td colSpan={enhancedColumns.length + (selectable ? 1 : 0) + (showSerialNumber ? 1 : 0)}>
                    <div className={styles.emptyState}>
                      <p>No data available</p>
                    </div>
                  </td>
                </tr>
              ) : (
                currentTabData.map((row, index) => {
                  const customClass = getRowClassName ? getRowClassName(row, index) : '';
                  
                  return (
                    <tr
                      key={row.id || index}
                      className={`${styles.bodyRow} ${customClass}`}
                      onClick={() => onRowClick && onRowClick(row, index)}
                    >
                      {/* Checkbox */}
                      {selectable && (
                        <td className={styles.checkboxCell}>
                          <input type="checkbox" className={styles.checkbox} />
                        </td>
                      )}

                      {/* Serial Number */}
                      {showSerialNumber && (
                        <td className={styles.bodyCell}>
                          <span className={styles.serialText}>{startSerialNumber + index}</span>
                        </td>
                      )}

                      {/* Dynamic columns */}
                      {enhancedColumns.map((column, colIdx) => (
                        <td key={column.key || colIdx} className={styles.bodyCell}>
                          {column.render ? column.render(row[column.key], row) : (
                            <span className={styles.cellText}>
                              {row[column.key] !== undefined ? String(row[column.key]) : '-'}
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/**
 * Get predefined color for column headers (cycles through colors)
 * Note: Currently using uniform color. Uncomment to enable colorful headers.
 */
// function getColumnColor(index) {
//   const colors = [
//     '#3b82f6', // blue
//     '#a855f7', // purple
//     '#6366f1', // indigo
//     '#06b6d4', // cyan
//     '#10b981', // emerald
//     '#f97316', // orange
//     '#ec4899', // pink
//     '#22c55e', // green
//   ];
//   return colors[index % colors.length];
// }

