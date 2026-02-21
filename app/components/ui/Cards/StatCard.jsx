'use client';

import IconWithEffect from './IconWithEffect';

export default function StatCard({
  title,
  value,
  change = null,
  trend = 'neutral',
  icon = null,
  variant = 'default',
  importance = 'medium',
  onClick = null,
  valueClassName = '',
  valueStyle = undefined,
}) {
  // Dynamic background colors with proper text contrast
  const variants = {
    default: {
      bg: 'bg-white',
      border: 'border-zinc-200',
      text: 'text-zinc-900',
      subtitle: 'text-zinc-600',
      iconBg: 'bg-zinc-50',
      iconBorder: 'border-zinc-200',
    },
    blue: {
      bg: 'bg-gradient-to-br from-blue-50 to-blue-100/50',
      border: 'border-blue-200',
      text: 'text-blue-900',
      subtitle: 'text-blue-700',
      iconBg: 'bg-white',
      iconBorder: 'border-blue-200',
    },
    green: {
      bg: 'bg-gradient-to-br from-green-50 to-green-100/50',
      border: 'border-green-200',
      text: 'text-green-900',
      subtitle: 'text-green-700',
      iconBg: 'bg-white',
      iconBorder: 'border-green-200',
    },
    purple: {
      bg: 'bg-gradient-to-br from-purple-50 to-purple-100/50',
      border: 'border-purple-200',
      text: 'text-purple-900',
      subtitle: 'text-purple-700',
      iconBg: 'bg-white',
      iconBorder: 'border-purple-200',
    },
    orange: {
      bg: 'bg-gradient-to-br from-orange-50 to-orange-100/50',
      border: 'border-orange-200',
      text: 'text-orange-900',
      subtitle: 'text-orange-700',
      iconBg: 'bg-white',
      iconBorder: 'border-orange-200',
    },
    emerald: {
      bg: 'bg-gradient-to-br from-emerald-50 to-emerald-100/50',
      border: 'border-emerald-200',
      text: 'text-emerald-900',
      subtitle: 'text-emerald-700',
      iconBg: 'bg-white',
      iconBorder: 'border-emerald-200',
    },
    rose: {
      bg: 'bg-gradient-to-br from-rose-50 to-rose-100/50',
      border: 'border-rose-200',
      text: 'text-rose-900',
      subtitle: 'text-rose-700',
      iconBg: 'bg-white',
      iconBorder: 'border-rose-200',
    },
  };

  // Dynamic shadow based on importance
  const shadowClasses = {
    low: 'shadow-sm hover:shadow-md',
    medium: 'shadow-md hover:shadow-lg',
    high: 'shadow-lg hover:shadow-xl',
  };

  // Trend colors
  const trendColors = {
    up: 'text-green-600',
    down: 'text-red-600',
    neutral: 'text-zinc-600',
  };

  const trendIcons = {
    up: '↑',
    down: '↓',
    neutral: '→',
  };

  const currentVariant = variants[variant];

  const iconStatus = trend === 'up' ? 'success' : trend === 'down' ? 'error' : 'neutral';

  return (
    <div
      onClick={onClick}
      className={`
        ${currentVariant.bg}
        ${currentVariant.border}
        ${shadowClasses[importance]}
        ${onClick ? 'cursor-pointer' : ''}
        border rounded-xl p-6
        transition-all duration-300 ease-out
        hover:scale-[1.02]
        hover:-translate-y-1
        group
        relative
        overflow-hidden
      `}
    >
      {/* Subtle shine effect on hover */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out" />

      <div className="relative flex items-start justify-between">
        <div className="flex-1">
          <p className={`text-sm font-medium ${currentVariant.subtitle} mb-2`}>{title}</p>
          <div className={`text-xl font-bold leading-tight tracking-tight ${valueClassName}`} style={valueStyle}>
            {value}
          </div>
          {change && (
            <div className="flex items-center gap-1.5 mt-3">
              <span className={`text-sm font-semibold ${trendColors[trend]} flex items-center gap-0.5`}>
                <span className="text-base">{trendIcons[trend]}</span>
                {change}
              </span>
            </div>
          )}
        </div>
        {icon && <IconWithEffect icon={icon} variant={variant} status={iconStatus} size="md" />}
      </div>
    </div>
  );
}

