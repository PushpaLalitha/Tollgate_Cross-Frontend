'use client';

export default function InfoCard({ 
  title, 
  content, 
  footer = null,
  variant = 'default',
  shadow = 'md',
  padding = 'md',
  children
}) {
  const variants = {
    default: 'bg-white border-zinc-200',
    primary: 'bg-blue-50 border-blue-200',
    success: 'bg-green-50 border-green-200',
    warning: 'bg-orange-50 border-orange-200',
    danger: 'bg-red-50 border-red-200',
  };

  const shadows = {
    none: '',
    sm: 'shadow-sm',
    md: 'shadow-md',
    lg: 'shadow-lg',
    xl: 'shadow-xl',
  };

  const paddings = {
    sm: 'p-3',
    md: 'p-4',
    lg: 'p-6',
    xl: 'p-8',
  };

  return (
    <div className={`
      ${variants[variant]}
      ${shadows[shadow]}
      ${paddings[padding]}
      border rounded-lg transition-shadow hover:shadow-lg
    `}>
      {title && (
        <h3 className="text-lg font-semibold text-zinc-900 mb-2">
          {title}
        </h3>
      )}
      {content && (
        <div className="text-sm text-zinc-600">
          {content}
        </div>
      )}
      {children && (
        <div className="mt-2">
          {children}
        </div>
      )}
      {footer && (
        <div className="mt-4 pt-4 border-t border-zinc-200">
          {footer}
        </div>
      )}
    </div>
  );
}

