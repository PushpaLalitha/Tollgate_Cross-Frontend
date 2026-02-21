'use client';

export default function TextArea({ 
  label, 
  placeholder,
  value,
  onChange,
  rows = 4,
  error = null,
  helperText = null,
  required = false,
  disabled = false,
  maxLength = null,
  showCount = false
}) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-zinc-700 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      
      <textarea
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        rows={rows}
        required={required}
        disabled={disabled}
        maxLength={maxLength}
        className={`
          w-full px-4 py-2 text-base
          ${disabled ? 'bg-zinc-100 cursor-not-allowed' : 'bg-white'}
          ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-zinc-300 focus:border-blue-500 focus:ring-blue-500'}
          border rounded-lg resize-y
          focus:outline-none focus:ring-2
          transition-colors duration-200
        `}
      />

      <div className="flex items-center justify-between mt-1">
        <div className="flex-1">
          {error && (
            <p className="text-sm text-red-600">{error}</p>
          )}
          {helperText && !error && (
            <p className="text-sm text-zinc-500">{helperText}</p>
          )}
        </div>
        
        {showCount && maxLength && (
          <span className="text-sm text-zinc-500">
            {value?.length || 0}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}

