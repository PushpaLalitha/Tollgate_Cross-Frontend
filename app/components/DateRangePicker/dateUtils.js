/**
 * Date Utility Functions
 * Helper functions for date manipulation and formatting
 */

/**
 * Format date to readable string
 * @param {Date} date
 * @param {string} format - 'short' | 'long' | 'input'
 * @returns {string}
 */
export const formatDate = (date, format = 'short') => {
  if (!date) return '';
  
  const d = new Date(date);
  
  if (format === 'input') {
    // Format for input value (YYYY-MM-DD)
    return d.toISOString().split('T')[0];
  }
  
  if (format === 'long') {
    // Format: January 15, 2024
    return d.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric', 
      year: 'numeric' 
    });
  }
  
  // Format: Jan 15, 2024
  return d.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    year: 'numeric' 
  });
};

/**
 * Parse date string to Date object
 * @param {string} dateString
 * @returns {Date|null}
 */
export const parseDate = (dateString) => {
  if (!dateString) return null;
  const date = new Date(dateString);
  return isNaN(date.getTime()) ? null : date;
};

/**
 * Check if date is valid
 * @param {Date} date
 * @returns {boolean}
 */
export const isValidDate = (date) => {
  return date instanceof Date && !isNaN(date.getTime());
};

/**
 * Compare two dates (ignoring time)
 * @param {Date} date1
 * @param {Date} date2
 * @returns {number} -1 if date1 < date2, 0 if equal, 1 if date1 > date2
 */
export const compareDates = (date1, date2) => {
  const d1 = new Date(date1).setHours(0, 0, 0, 0);
  const d2 = new Date(date2).setHours(0, 0, 0, 0);
  
  if (d1 < d2) return -1;
  if (d1 > d2) return 1;
  return 0;
};

/**
 * Get quick select date ranges
 * @returns {Object}
 */
export const getQuickSelectRanges = () => {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  const last7Days = new Date(today);
  last7Days.setDate(last7Days.getDate() - 7);
  
  const last30Days = new Date(today);
  last30Days.setDate(last30Days.getDate() - 30);
  
  const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
  
  return {
    today: { start: today, end: today, label: 'Today' },
    yesterday: { start: yesterday, end: yesterday, label: 'Yesterday' },
    last7days: { start: last7Days, end: today, label: 'Last 7 Days' },
    last30days: { start: last30Days, end: today, label: 'Last 30 Days' },
    thisMonth: { start: thisMonth, end: today, label: 'This Month' },
    lastMonth: { start: lastMonth, end: lastMonthEnd, label: 'Last Month' },
  };
};

/**
 * Calculate days difference between two dates
 * @param {Date} startDate
 * @param {Date} endDate
 * @returns {number}
 */
export const getDaysDifference = (startDate, endDate) => {
  if (!startDate || !endDate) return 0;
  const diffTime = Math.abs(endDate - startDate);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * Check if end date is after start date
 * @param {Date} startDate
 * @param {Date} endDate
 * @returns {boolean}
 */
export const isValidRange = (startDate, endDate) => {
  if (!startDate || !endDate) return true;
  return compareDates(endDate, startDate) >= 0;
};

export default {
  formatDate,
  parseDate,
  isValidDate,
  compareDates,
  getQuickSelectRanges,
  getDaysDifference,
  isValidRange,
};

