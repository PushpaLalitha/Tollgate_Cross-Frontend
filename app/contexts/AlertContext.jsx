'use client';

/**
 * ==========================================
 * GLOBAL ALERT CONTEXT
 * ==========================================
 * 
 * Centralized alert management system for the entire application.
 * Provides global state and methods to show/hide alerts across all components.
 * 
 * Features:
 * - Multiple alert types: success, error, warning, info
 * - Auto-dismiss with configurable duration
 * - Stack multiple alerts
 * - Theme-aware styling
 * - Accessible (ARIA, keyboard navigation)
 * - Route-aware (auto-clear on navigation)
 * 
 * Usage:
 * ```jsx
 * const { showAlert, showSuccess, showError, showWarning } = useAlert();
 * 
 * // Simple success message
 * showSuccess('Data saved successfully!');
 * 
 * // Detailed error with title
 * showError('Failed to save', 'Please check your connection and try again.');
 * 
 * // Custom duration (10 seconds)
 * showAlert({
 *   type: 'warning',
 *   title: 'Session Expiring',
 *   message: 'Your session will expire in 10 minutes',
 *   duration: 10000
 * });
 * ```
 */

import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// Alert context
const AlertContext = createContext(undefined);

// Default alert configuration
const DEFAULT_DURATION = 5000; // 5 seconds
const MAX_ALERTS = 3; // Maximum number of alerts to show at once

/**
 * Alert Provider Component
 * Wrap your app with this to enable global alerts
 */
export function AlertProvider({ children }) {
  const [alerts, setAlerts] = useState([]);
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);

  /**
   * Auto-clear alerts on route change
   * Ensures users don't see stale alerts when navigating
   * This synchronizes alert state with router navigation (external system)
   */
  useEffect(() => {
    // Only clear if pathname actually changed (not on initial mount)
    if (prevPathnameRef.current !== pathname) {
      // Intentionally clearing alerts on route change (synchronizing with router)
      setAlerts([]); // eslint-disable-line
      prevPathnameRef.current = pathname;
    }
  }, [pathname]);

  /**
   * Generate unique ID for each alert
   */
  const generateId = () => {
    return `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  /**
   * Remove alert by ID
   */
  const removeAlert = useCallback((id) => {
    setAlerts((prev) => prev.filter((alert) => alert.id !== id));
  }, []);

  /**
   * Clear all alerts
   */
  const clearAll = useCallback(() => {
    setAlerts([]);
  }, []);

  /**
   * Show alert with full customization
   * 
   * @param {Object} options - Alert configuration
   * @param {string} options.type - 'success' | 'error' | 'warning' | 'info'
   * @param {string} options.title - Alert title (optional)
   * @param {string} options.message - Alert message
   * @param {number} options.duration - Auto-dismiss duration in ms (0 = no auto-dismiss)
   * @param {boolean} options.dismissible - Can user manually dismiss?
   * @param {boolean} options.icon - Show icon?
   * @param {Function} options.onClose - Callback when alert closes
   */
  const showAlert = useCallback(
    ({
      type = 'info',
      title = '',
      message = '',
      duration = DEFAULT_DURATION,
      dismissible = true,
      icon = true,
      onClose = null,
    }) => {
      const id = generateId();
      const newAlert = {
        id,
        type,
        title,
        message,
        dismissible,
        icon,
        onClose,
        timestamp: Date.now(),
      };

      // Add new alert (limit to MAX_ALERTS)
      setAlerts((prev) => {
        const updated = [...prev, newAlert];
        // Keep only the most recent alerts
        return updated.slice(-MAX_ALERTS);
      });

      // Auto-dismiss after duration
      if (duration > 0) {
        setTimeout(() => {
          removeAlert(id);
          if (onClose) onClose();
        }, duration);
      }

      return id;
    },
    [removeAlert]
  );

  /**
   * Helper: Show success alert
   * 
   * @example
   * showSuccess('Bot created successfully!');
   * showSuccess('Success!', 'Your changes have been saved.');
   */
  const showSuccess = useCallback(
    (titleOrMessage, message = null) => {
      return showAlert({
        type: 'success',
        title: message ? titleOrMessage : '',
        message: message || titleOrMessage,
      });
    },
    [showAlert]
  );

  /**
   * Helper: Show error alert
   * 
   * @example
   * showError('Failed to save data');
   * showError('Error!', 'Network connection failed. Please try again.');
   */
  const showError = useCallback(
    (titleOrMessage, message = null, duration = 7000) => {
      return showAlert({
        type: 'error',
        title: message ? titleOrMessage : 'Error',
        message: message || titleOrMessage,
        duration,
      });
    },
    [showAlert]
  );

  /**
   * Helper: Show warning alert
   * 
   * @example
   * showWarning('Your session is about to expire');
   * showWarning('Warning!', 'Unsaved changes will be lost.');
   */
  const showWarning = useCallback(
    (titleOrMessage, message = null) => {
      return showAlert({
        type: 'warning',
        title: message ? titleOrMessage : '',
        message: message || titleOrMessage,
      });
    },
    [showAlert]
  );

  /**
   * Helper: Show info alert
   * 
   * @example
   * showInfo('New features available!');
   */
  const showInfo = useCallback(
    (titleOrMessage, message = null) => {
      return showAlert({
        type: 'info',
        title: message ? titleOrMessage : '',
        message: message || titleOrMessage,
      });
    },
    [showAlert]
  );

  /**
   * Helper: Show API error with automatic formatting
   * Handles different error response formats
   * 
   * @example
   * try {
   *   await api.createBot(data);
   * } catch (error) {
   *   showApiError(error);
   * }
   */
  const showApiError = useCallback(
    (error, fallbackMessage = 'An error occurred. Please try again.') => {
      let message = fallbackMessage;
      
      // Extract error message from various response formats
      if (error?.response?.data?.error) {
        message = error.response.data.error;
      } else if (error?.response?.data?.message) {
        message = error.response.data.message;
      } else if (error?.message) {
        message = error.message;
      }

      // Network errors
      if (error?.code === 'ECONNABORTED' || error?.code === 'ERR_NETWORK') {
        message = 'Network error. Please check your connection and try again.';
      }

      return showError('API Error', message);
    },
    [showError]
  );

  const value = {
    alerts,
    showAlert,
    showSuccess,
    showError,
    showWarning,
    showInfo,
    showApiError,
    removeAlert,
    clearAll,
  };

  return (
    <AlertContext.Provider value={value}>
      {children}
    </AlertContext.Provider>
  );
}

/**
 * Custom hook to access alert system
 * 
 * @example
 * function MyComponent() {
 *   const { showSuccess, showError } = useAlert();
 *   
 *   const handleSubmit = async () => {
 *     try {
 *       await saveData();
 *       showSuccess('Data saved!');
 *     } catch (error) {
 *       showError('Failed to save', error.message);
 *     }
 *   };
 * }
 */
export function useAlert() {
  const context = useContext(AlertContext);
  
  if (context === undefined) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  
  return context;
}

