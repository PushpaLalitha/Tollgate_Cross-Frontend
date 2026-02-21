'use client';

export default function InputField({ 
  label, 
  type = 'text',
  placeholder,
  value,
  onChange,
  error = null,
  helperText = null,
  required = false,
  disabled = false,
  icon = null,
  variant = 'default',
  size = 'md'
}) {
  const variants = {
    default: 'border-zinc-300 focus:border-blue-500 focus:ring-blue-500',
    error: 'border-red-500 focus:border-red-500 focus:ring-red-500',
    success: 'border-green-500 focus:border-green-500 focus:ring-green-500',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-5 py-3 text-lg',
  };

  const inputVariant = error ? 'error' : variant;

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-zinc-700 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">
            {icon}
          </div>
        )}
        
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          className={`
            w-full ${sizes[size]} ${variants[inputVariant]}
            ${icon ? 'pl-10' : ''}
            ${disabled ? 'bg-zinc-100 cursor-not-allowed' : 'bg-white'}
            border rounded-lg
            focus:outline-none focus:ring-2
            transition-colors duration-200
          `}
        />
      </div>

      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
      
      {helperText && !error && (
        <p className="mt-1 text-sm text-zinc-500">{helperText}</p>
      )}
    </div>
  );
}

