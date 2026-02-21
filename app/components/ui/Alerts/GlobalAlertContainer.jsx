'use client';

/**
 * ==========================================
 * GLOBAL ALERT CONTAINER
 * ==========================================
 * 
 * Renders all active alerts in a fixed position container.
 * Automatically manages alert display, animations, and dismissal.
 * 
 * Features:
 * - Fixed position (top-right of screen)
 * - Smooth entrance/exit animations
 * - Stacking with proper spacing
 * - Responsive on mobile
 * - Keyboard accessible (ESC to dismiss)
 * - Screen reader announcements
 * 
 * This component should be placed once in your root layout.
 */

import { useEffect } from 'react';
import { useAlert } from '@/app/contexts/AlertContext';
import ErrorAlert from './ErrorAlert';
import SuccessAlert from './SuccessAlert';
import WarningAlert from './WarningAlert';
import InfoAlert from './InfoAlert';

export default function GlobalAlertContainer() {
  const { alerts, removeAlert, clearAll } = useAlert();

  /**
   * Keyboard accessibility: ESC key to dismiss all alerts
   */
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && alerts.length > 0) {
        clearAll();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [alerts.length, clearAll]);

  // Don't render if no alerts
  if (alerts.length === 0) return null;

  /**
   * Render appropriate alert component based on type
   */
  const renderAlert = (alert) => {
    // Props without key (key must be passed directly to JSX)
    const commonProps = {
      title: alert.title,
      message: alert.message,
      dismissible: alert.dismissible,
      icon: alert.icon,
      onClose: () => {
        removeAlert(alert.id);
        if (alert.onClose) alert.onClose();
      },
    };

    // Pass key directly to JSX element
    switch (alert.type) {
      case 'success':
        return <SuccessAlert key={alert.id} {...commonProps} />;
      case 'error':
        return <ErrorAlert key={alert.id} {...commonProps} />;
      case 'warning':
        return <WarningAlert key={alert.id} {...commonProps} />;
      case 'info':
        return <InfoAlert key={alert.id} {...commonProps} />;
      default:
        return <InfoAlert key={alert.id} {...commonProps} />;
    }
  };

  return (
    <>
      {/* Screen reader announcement area */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {alerts.length > 0 && (
          <span>
            {alerts[alerts.length - 1].type} alert: {alerts[alerts.length - 1].message}
          </span>
        )}
      </div>

      {/* Alert container */}
      <div
        className="fixed top-4 right-4 z-[9999] flex flex-col gap-3 max-w-md w-full pointer-events-none sm:left-auto sm:right-4 left-4 right-4 sm:max-w-md max-w-[calc(100vw-2rem)]"
      >
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className="pointer-events-auto animate-slideInRight"
            role="alert"
            aria-live="assertive"
          >
            {renderAlert(alert)}
          </div>
        ))}
      </div>

      {/* Animation styles */}
      <style jsx>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }

        .animate-slideInRight {
          animation: slideInRight 0.3s ease-out forwards;
        }

        /* Screen reader only */
        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border-width: 0;
        }
      `}</style>
    </>
  );
}

