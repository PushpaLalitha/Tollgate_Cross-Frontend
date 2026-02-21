/**
 * Global CSV Export Utility
 * 
 * Provides reusable functions for exporting table data to CSV format.
 * Can be used across all 25+ tables in the project.
 * 
 * Features:
 * - Converts table data and columns to CSV format
 * - Handles nested objects and arrays
 * - Supports custom filename generation
 * - Works with any table structure
 * 
 * @module exportUtils
 */

/**
 * Convert table data and columns to CSV string
 * 
 * @param {Array} data - Array of data objects
 * @param {Array} columns - Array of column definitions with 'key' and 'label'
 * @returns {string} CSV formatted string
 */
export const convertToCSV = (data, columns) => {
  if (!data || data.length === 0) {
    console.warn('convertToCSV: No data provided');
    return '';
  }

  if (!columns || columns.length === 0) {
    console.warn('convertToCSV: No columns provided');
    return '';
  }

  // Normalize columns - handle both array of strings and array of objects
  const normalizedColumns = columns.map(col => {
    if (typeof col === 'string') {
      // If column is a string, use it as both key and label
      return { key: col, label: col };
    }
    // If column is an object, use it as is
    return col;
  });

  // Extract headers from normalized columns
  const headers = normalizedColumns.map(col => col.label || col.key);
  
  // Create CSV rows
  const csvRows = data.map((row, rowIndex) => {
    return normalizedColumns.map((col, colIndex) => {
      let value = row[col.key];
      
      // Debug log for first row to help troubleshoot
      if (rowIndex === 0 && colIndex === 0) {
        console.log('First row data:', row);
        console.log('First column key:', col.key);
        console.log('First column value:', value);
      }
      
      // Handle null/undefined
      if (value === null || value === undefined) {
        return '';
      }
      
      // Handle React elements (extract text content)
      if (typeof value === 'object' && value.props) {
        // Try to extract text from React element
        value = value.props.children || '';
        if (typeof value === 'object') {
          value = JSON.stringify(value);
        }
      }
      
      // Handle objects and arrays
      if (typeof value === 'object') {
        value = JSON.stringify(value);
      }
      
      // Convert to string and escape quotes
      value = String(value).replace(/"/g, '""');
      
      // Wrap in quotes if contains comma, newline, or quote
      if (value.includes(',') || value.includes('\n') || value.includes('"')) {
        value = `"${value}"`;
      }
      
      return value;
    });
  });

  // Combine headers and rows
  const csvContent = [
    headers.join(','),
    ...csvRows.map(row => row.join(','))
  ].join('\n');
  
  console.log(`convertToCSV: Generated CSV with ${headers.length} columns and ${csvRows.length} rows`);
  console.log('CSV headers:', headers);
  console.log('CSV first row:', csvRows[0]);
  
  return csvContent;
};

/**
 * Generate filename with timestamp
 * 
 * @param {string} baseName - Base name for the file
 * @returns {string} Filename with timestamp (format: DD-MM-YYYY_HH-mm)
 */
export const generateFilename = (baseName) => {
  const now = new Date();
  
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  
  const timestamp = `${day}-${month}-${year}_${hours}-${minutes}`;
  return `${baseName}_${timestamp}.csv`;
};

/**
 * Download CSV file
 * 
 * @param {string} csvContent - CSV formatted string
 * @param {string} filename - Name of the file to download
 */
export const downloadCSV = (csvContent, filename) => {
  // Create blob
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  
  // Create download link
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  // Trigger download
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Cleanup
  URL.revokeObjectURL(url);
};

/**
 * Main export function - combines all steps
 * 
 * @param {Array} data - Array of data objects to export
 * @param {Array} columns - Array of column definitions
 * @param {string} filename - Base filename (without extension)
 * 
 * @example
 * exportToCSV(
 *   tableData,
 *   [
 *     { key: 'id', label: 'ID' },
 *     { key: 'name', label: 'Name' },
 *     { key: 'email', label: 'Email' }
 *   ],
 *   'users_export'
 * );
 */
export const exportToCSV = (data, columns, filename) => {
  console.log('exportToCSV called with:', {
    dataLength: data?.length || 0,
    columnsLength: columns?.length || 0,
    filename,
    firstDataItem: data?.[0],
    columns: columns
  });
  
  // Validate inputs
  if (!data || !Array.isArray(data) || data.length === 0) {
    console.error('exportToCSV: Invalid or empty data array');
    alert('No data available to export. Please ensure data is loaded.');
    return;
  }
  
  if (!columns || !Array.isArray(columns) || columns.length === 0) {
    console.error('exportToCSV: Invalid or empty columns array');
    alert('No columns defined for export.');
    return;
  }
  
  // Convert data to CSV
  const csvContent = convertToCSV(data, columns);
  
  if (!csvContent || csvContent.trim() === '') {
    console.error('exportToCSV: Generated CSV content is empty');
    alert('Failed to generate CSV content. Please check the console for details.');
    return;
  }
  
  console.log('CSV content length:', csvContent.length);
  console.log('CSV content preview (first 500 chars):', csvContent.substring(0, 500));
  
  // Generate filename with timestamp
  const fullFilename = generateFilename(filename);
  
  console.log('Downloading CSV file:', fullFilename);
  
  // Download file
  try {
    downloadCSV(csvContent, fullFilename);
    console.log('✅ CSV file downloaded successfully');
  } catch (error) {
    console.error('❌ Error downloading CSV:', error);
    alert('Failed to download CSV file. Please try again.');
  }
};

/**
 * Export filtered/visible data only
 * Useful for tables with filters or pagination
 * 
 * @param {Array} visibleData - Currently visible/filtered data
 * @param {Array} columns - Column definitions
 * @param {string} filename - Base filename
 */
export const exportVisibleData = (visibleData, columns, filename) => {
  exportToCSV(visibleData, columns, `${filename}_filtered`);
};

/**
 * Export all data (ignoring filters/pagination)
 * 
 * @param {Array} allData - Complete dataset
 * @param {Array} columns - Column definitions
 * @param {string} filename - Base filename
 */
export const exportAllData = (allData, columns, filename) => {
  exportToCSV(allData, columns, `${filename}_all`);
};

const exportUtils = {
  convertToCSV,
  generateFilename,
  downloadCSV,
  exportToCSV,
  exportVisibleData,
  exportAllData,
};

export default exportUtils;

