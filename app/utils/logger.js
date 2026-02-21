/**
 * ============================================
 * LOGGER UTILITY
 * ============================================
 * 
 * Conditional logging that only outputs in development mode.
 * Removes all console.log overhead in production builds.
 * 
 * Usage:
 * import { logger } from '@/app/utils/logger';
 * logger.info('API request:', data);
 * logger.error('API failed:', error);
 */

const isDevelopment = process.env.NODE_ENV === 'development';

export const logger = {
  /**
   * Info logging - only in development
   */
  info: (...args) => {
    if (isDevelopment) {
      console.log(...args);
    }
  },

  /**
   * Error logging - only in development
   */
  error: (...args) => {
    if (isDevelopment) {
      console.error(...args);
    }
  },

  /**
   * Warning logging - only in development
   */
  warn: (...args) => {
    if (isDevelopment) {
      console.warn(...args);
    }
  },

  /**
   * Debug logging - only in development
   */
  debug: (...args) => {
    if (isDevelopment) {
      console.debug(...args);
    }
  },
};

