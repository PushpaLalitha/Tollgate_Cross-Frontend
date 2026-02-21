'use client';

export default function SelectBox({ 
  label, 
  options = [],
  value,
  onChange,
  placeholder = 'Select an option',
  error = null,
  required = false,
  disabled = false,
  size = 'md'
}) {
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-5 py-3 text-lg',
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-zinc-700 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      
      <select
        value={value}
        onChange={onChange}
        required={required}
        disabled={disabled}
        className={`
          w-full ${sizes[size]}
          ${disabled ? 'bg-zinc-100 cursor-not-allowed' : 'bg-white cursor-pointer'}
          ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-zinc-300 focus:border-blue-500 focus:ring-blue-500'}
          border rounded-lg
          focus:outline-none focus:ring-2
          transition-colors duration-200
        `}
      >
        <option value="">{placeholder}</option>
        {options.map((option, index) => (
          <option key={index} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {error && (
        <p className="mt-1 text-sm text-red-600">{error}</p>
      )}
    </div>
  );
}

