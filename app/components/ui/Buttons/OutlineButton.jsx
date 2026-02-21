'use client';

export default function OutlineButton({ 
  children, 
  onClick, 
  variant = 'blue', 
  size = 'md',
  disabled = false,
  fullWidth = false,
  icon = null,
  type = 'button'
}) {
  const variants = {
    blue: 'border-blue-600 text-blue-600 hover:bg-blue-50',
    green: 'border-green-600 text-green-600 hover:bg-green-50',
    red: 'border-red-600 text-red-600 hover:bg-red-50',
    purple: 'border-purple-600 text-purple-600 hover:bg-purple-50',
    gray: 'border-zinc-300 text-zinc-700 hover:bg-zinc-50',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        border-2 font-medium rounded-lg transition-all duration-200
        flex items-center justify-center gap-2
        focus:outline-none focus:ring-2 focus:ring-offset-2
      `}
    >
      {icon && <span>{icon}</span>}
      {children}
    </button>
  );
}

