'use client';

export default function IconButton({ 
  children, 
  onClick, 
  variant = 'ghost', 
  size = 'md',
  disabled = false,
  rounded = 'lg',
  type = 'button'
}) {
  const variants = {
    ghost: 'text-zinc-600 hover:bg-zinc-100',
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    danger: 'text-red-600 hover:bg-red-50',
    success: 'text-green-600 hover:bg-green-50',
  };

  const sizes = {
    sm: 'p-1.5 text-sm',
    md: 'p-2 text-base',
    lg: 'p-3 text-lg',
  };

  const roundedStyles = {
    sm: 'rounded',
    md: 'rounded-md',
    lg: 'rounded-lg',
    full: 'rounded-full',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
        ${variants[variant]}
        ${sizes[size]}
        ${roundedStyles[rounded]}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        transition-all duration-200
        flex items-center justify-center
        focus:outline-none focus:ring-2 focus:ring-offset-2
      `}
    >
      {children}
    </button>
  );
}

