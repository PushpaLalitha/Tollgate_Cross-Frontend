// Theme utility functions for dynamic theming

export const getButtonClasses = (theme, variant = 'primary') => {
  const baseClasses = 'transition-all font-semibold rounded-xl';
  
  const variants = {
    primary: `${baseClasses} text-white ${theme.shadowClass} hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]`,
    outline: `${baseClasses} border-2 ${theme.borderClass} ${theme.textClass} hover:bg-opacity-10`,
    ghost: `${baseClasses} ${theme.textClass} ${theme.hoverBgClass} hover:bg-opacity-10`,
  };
  
  return variants[variant] || variants.primary;
};

export const getInputFocusClasses = (theme) => {
  return `focus:border-${theme.primary.split('#')[0]}-500`;
};

export const getLinkClasses = (theme) => {
  return `${theme.textClass} ${theme.hoverTextClass} transition-colors`;
};

export const getActiveLinkClasses = (theme) => {
  return `${theme.textClass} font-semibold`;
};

export const getBadgeClasses = (theme) => {
  return `${theme.bgClass} bg-opacity-10 ${theme.textClass} px-2 py-1 rounded-full text-xs font-medium`;
};

export const getCardHoverClasses = (theme) => {
  return `hover:${theme.borderClass} hover:shadow-lg transition-all`;
};

