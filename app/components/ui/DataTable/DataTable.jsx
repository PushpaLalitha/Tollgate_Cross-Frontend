'use client';

import { useState, useEffect } from 'react';
import styles from './DataTable.module.css';

/**
 * Reusable DataTable Component
 * 
 * @param {Object} props - Component props
 * @param {Array} props.data - Array of row objects to display
 * @param {Array} props.columns - Array of column definitions
 *   Each column: { key, label, render?, width?, align? }
 * @param {boolean} props.selectable - Enable row selection (default: true)
 * @param {Function} props.onRowSelect - Callback when rows are selected
 * @param {Function} props.onRowClick - Callback when a row is clicked
 * @param {string} props.className - Additional CSS classes
 * @param {boolean} props.showSerialNumber - Show serial number column (default: true)
 * @param {Function} props.getRowClassName - Custom function to add classes to rows
 * @param {boolean} props.loading - Show loading skeleton (default: false)
 * 
 * @example
 * <DataTable
 *   data={users}
 *   columns={[
 *     { key: 'name', label: 'Name', width: 'min-w-[180px]' },
 *     { key: 'email', label: 'Email', render: (row) => <a href={`mailto:${row.email}`}>{row.email}</a> }
 *   ]}
 *   onRowSelect={(selectedIds) => console.log(selectedIds)}
 * />
 */
export default function DataTable({
  data = [],
  columns = [],
  selectable = true,
  onRowSelect,
  onRowClick,
  className = '',
  showSerialNumber = true,
  startSerialNumber = 1,
  getRowClassName,
  loading = false,
}) {
  const [selectedRows, setSelectedRows] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  // Update parent component when selection changes
  useEffect(() => {
    if (onRowSelect) {
      onRowSelect(selectedRows);
    }
  }, [selectedRows, onRowSelect]);

  // Handle individual row selection
  const handleRowSelect = (id, e) => {
    e?.stopPropagation();
    
    if (selectedRows.includes(id)) {
      setSelectedRows(selectedRows.filter((rowId) => rowId !== id));
    } else {
      setSelectedRows([...selectedRows, id]);
    }
  };

  // Handle select all checkbox
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedRows([]);
    } else {
      setSelectedRows(data.map((row) => row.id));
    }
    setSelectAll(!selectAll);
  };

  // Handle row click
  const handleRowClick = (row, index) => {
    if (onRowClick) {
      onRowClick(row, index);
    }
  };

  // Get custom row class if provided
  const getCustomRowClass = (row, index) => {
    if (getRowClassName) {
      return getRowClassName(row, index);
    }
    return '';
  };

  // Show loading skeleton
  if (loading) {
    return <TableSkeleton columns={columns} selectable={selectable} showSerialNumber={showSerialNumber} />;
  }

  return (
    <div className={`${styles.tableWrapper} ${className}`}>
      {/* Table container with gradient background */}
      <div className={styles.tableContainer}>
        <table className={styles.table}>
          {/* Table Header */}
          <thead>
            <tr className={styles.headerRow}>
              {/* Checkbox column */}
              {selectable && (
                <th className={styles.checkboxCell}>
                  <div className={styles.checkboxContainer}>
                    <input
                      type="checkbox"
                      checked={selectAll}
                      onChange={handleSelectAll}
                      className={styles.checkbox}
                      aria-label="Select all rows"
                    />
                  </div>
                </th>
              )}

              {/* Serial Number column */}
              {showSerialNumber && (
                <th className={styles.serialCell}>
                  <span className={styles.headerText}>S.no</span>
                </th>
              )}

              {/* Dynamic columns */}
              {columns.map((column, idx) => (
                <th
                  key={column.key || idx}
                  className={`${styles.headerCell} ${column.width || ''}`}
                  style={{ textAlign: column.align || 'left' }}
                >
                  <span className={styles.headerText}>{column.label}</span>
                </th>
              ))}
            </tr>
          </thead>

          {/* Table Body */}
          <tbody>
            {data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (selectable ? 1 : 0) + (showSerialNumber ? 1 : 0)}
                  className={styles.emptyCell}
                >
                  <div className={styles.emptyState}>
                    <p className={styles.emptyText}>No data available</p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((row, index) => {
                const isSelected = selectedRows.includes(row.id);
                const customClass = getCustomRowClass(row, index);

                return (
                  <tr
                    key={row.id || index}
                    className={`
                      ${styles.bodyRow}
                      ${isSelected ? styles.selectedRow : ''}
                      ${customClass}
                    `}
                    onClick={() => handleRowClick(row, index)}
                  >
                    {/* Checkbox */}
                    {selectable && (
                      <td className={styles.checkboxCell}>
                        <div className={styles.checkboxContainer}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => handleRowSelect(row.id, e)}
                            className={styles.checkbox}
                            aria-label={`Select row ${row.id}`}
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                      </td>
                    )}

                    {/* Serial Number */}
                    {showSerialNumber && (
                      <td className={styles.bodyCell}>
                        <span className={styles.serialText}>{startSerialNumber + index}</span>
                      </td>
                    )}

                    {/* Dynamic columns */}
                    {columns.map((column, colIdx) => (
                      <td
                        key={column.key || colIdx}
                        className={styles.bodyCell}
                        style={{ textAlign: column.align || 'left' }}
                      >
                        {column.render ? column.render(row, index) : (
                          <span className={styles.cellText}>
                            {row[column.key] !== undefined ? row[column.key] : '-'}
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

      {/* Summary info */}
      {selectedRows.length > 0 && (
        <div className={styles.summary}>
          <span className={styles.summaryText}>
            {selectedRows.length} row{selectedRows.length !== 1 ? 's' : ''} selected
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Table Loading Skeleton Component
 * Shows placeholder rows while data is loading
 */
function TableSkeleton({ columns = [], selectable = true, showSerialNumber = true, rows = 5 }) {
  return (
    <div className={styles.tableWrapper}>
      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr className={styles.headerRow}>
              {selectable && (
                <th className={styles.checkboxCell}>
                  <div className={styles.skeletonCheckbox}></div>
                </th>
              )}
              {showSerialNumber && (
                <th className={styles.serialCell}>
                  <span className={styles.headerText}>S.no</span>
                </th>
              )}
              {columns.map((column, idx) => (
                <th key={idx} className={`${styles.headerCell} ${column.width || ''}`}>
                  <span className={styles.headerText}>{column.label}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, rowIdx) => (
              <tr key={rowIdx} className={styles.bodyRow}>
                {selectable && (
                  <td className={styles.checkboxCell}>
                    <div className={styles.skeletonCheckbox}></div>
                  </td>
                )}
                {showSerialNumber && (
                  <td className={styles.bodyCell}>
                    <div className={styles.skeletonText}></div>
                  </td>
                )}
                {columns.map((_, colIdx) => (
                  <td key={colIdx} className={styles.bodyCell}>
                    <div className={styles.skeletonText}></div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

