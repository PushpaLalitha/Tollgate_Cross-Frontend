'use client';

/**
 * Info Alert Component
 * 
 * Displays informational messages with blue styling.
 * Used for general information, tips, or notifications.
 * 
 * @param {Object} props
 * @param {string} props.title - Alert title (optional)
 * @param {string} props.message - Alert message
 * @param {Function} props.onClose - Close handler
 * @param {boolean} props.dismissible - Can be dismissed
 * @param {boolean} props.icon - Show info icon
 */
export default function InfoAlert({ 
  title,
  message,
  onClose = null,
  dismissible = true,
  icon = true
}) {
  return (
    <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4 shadow-md">
      <div className="flex items-start">
        {icon && (
          <div className="shrink-0">
            <svg className="w-6 h-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        )}
        <div className="ml-3 flex-1">
          {title && (
            <h3 className="text-sm font-semibold text-blue-800 mb-1">
              {title}
            </h3>
          )}
          {message && (
            <p className="text-sm text-blue-700">
              {message}
            </p>
          )}
        </div>
        {dismissible && onClose && (
          <button
            onClick={onClose}
            className="ml-4 shrink-0 text-blue-500 hover:text-blue-700 transition-colors"
            aria-label="Dismiss alert"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

