'use client';

import { useTheme } from '../../contexts/ThemeContext';

export default function ThemedButton({ 
  children, 
  variant = 'primary', 
  type = 'button',
  onClick,
  disabled = false,
  className = '',
  leftIcon,
  rightIcon,
  ...props 
}) {
  const { theme } = useTheme();

  const getVariantStyles = () => {
    const baseStyles = 'h-12 px-6 text-base transition-all font-semibold rounded-xl disabled:opacity-50 disabled:hover:scale-100 inline-flex items-center justify-center gap-2';
    
    switch (variant) {
      case 'primary':
        return {
          style: {
            background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
            boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
          },
          className: `${baseStyles} text-white hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] ${className}`,
        };
      
      case 'outline':
        return {
          style: {
            borderColor: theme.primary,
            color: theme.primary,
          },
          className: `${baseStyles} border-2 bg-white hover:bg-opacity-10 ${className}`,
        };
      
      case 'ghost':
        return {
          style: {
            color: theme.primary,
          },
          className: `${baseStyles} hover:bg-opacity-10 ${className}`,
        };
      
      case 'secondary':
        return {
          style: {},
          className: `${baseStyles} border-2 border-slate-200 bg-white text-zinc-700 hover:bg-slate-50 hover:border-slate-300 ${className}`,
        };
      
      default:
        return { style: {}, className: baseStyles };
    }
  };

  const variantStyles = getVariantStyles();

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={variantStyles.className}
      style={variantStyles.style}
      {...props}
    >
      {leftIcon && <span className="shrink-0">{leftIcon}</span>}
      {children}
      {rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
}

