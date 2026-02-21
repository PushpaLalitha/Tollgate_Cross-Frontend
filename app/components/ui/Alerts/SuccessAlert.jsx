'use client';

export default function SuccessAlert({ 
  title,
  message,
  onClose = null,
  dismissible = true,
  icon = true
}) {
  return (
    <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4 shadow-md">
      <div className="flex items-start">
        {icon && (
          <div className="shrink-0">
            <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
        )}
        <div className="ml-3 flex-1">
          {title && (
            <h3 className="text-sm font-semibold text-green-800 mb-1">
              {title}
            </h3>
          )}
          {message && (
            <p className="text-sm text-green-700">
              {message}
            </p>
          )}
        </div>
        {dismissible && onClose && (
          <button
            onClick={onClose}
            className="ml-4 shrink-0 text-green-500 hover:text-green-700 transition-colors"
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

