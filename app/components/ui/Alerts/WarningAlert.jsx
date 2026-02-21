'use client';

export default function WarningAlert({ 
  title,
  message,
  onClose = null,
  dismissible = true,
  icon = true
}) {
  return (
    <div className="bg-orange-50 border-l-4 border-orange-500 rounded-lg p-4 shadow-md">
      <div className="flex items-start">
        {icon && (
          <div className="shrink-0">
            <svg className="w-6 h-6 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
        )}
        <div className="ml-3 flex-1">
          {title && (
            <h3 className="text-sm font-semibold text-orange-800 mb-1">
              {title}
            </h3>
          )}
          {message && (
            <p className="text-sm text-orange-700">
              {message}
            </p>
          )}
        </div>
        {dismissible && onClose && (
          <button
            onClick={onClose}
            className="ml-4 shrink-0 text-orange-500 hover:text-orange-700 transition-colors"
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

