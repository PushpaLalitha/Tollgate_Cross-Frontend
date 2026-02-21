// Helper functions to get complete Tailwind classes based on theme
// Tailwind CSS requires full class names at build time

export const getButtonClasses = (theme) => {
  const classes = {
    blue: 'bg-blue-600 hover:bg-blue-700',
    purple: 'bg-purple-600 hover:bg-purple-700',
    green: 'bg-green-600 hover:bg-green-700',
    orange: 'bg-orange-600 hover:bg-orange-700',
    pink: 'bg-pink-600 hover:bg-pink-700',
    teal: 'bg-teal-600 hover:bg-teal-700',
  };
  return classes[theme] || classes.blue;
};

export const getTextClasses = (theme) => {
  const classes = {
    blue: 'text-blue-600',
    purple: 'text-purple-600',
    green: 'text-green-600',
    orange: 'text-orange-600',
    pink: 'text-pink-600',
    teal: 'text-teal-600',
  };
  return classes[theme] || classes.blue;
};

export const getTextHoverClasses = (theme) => {
  const classes = {
    blue: 'text-blue-600 hover:text-blue-700',
    purple: 'text-purple-600 hover:text-purple-700',
    green: 'text-green-600 hover:text-green-700',
    orange: 'text-orange-600 hover:text-orange-700',
    pink: 'text-pink-600 hover:text-pink-700',
    teal: 'text-teal-600 hover:text-teal-700',
  };
  return classes[theme] || classes.blue;
};

export const getBackgroundClasses = (theme) => {
  const classes = {
    blue: 'bg-blue-50',
    purple: 'bg-purple-50',
    green: 'bg-green-50',
    orange: 'bg-orange-50',
    pink: 'bg-pink-50',
    teal: 'bg-teal-50',
  };
  return classes[theme] || classes.blue;
};

export const getActiveMenuClasses = (theme) => {
  const classes = {
    blue: 'bg-blue-50 text-blue-600 shadow-md border border-blue-100',
    purple: 'bg-purple-50 text-purple-600 shadow-md border border-purple-100',
    green: 'bg-green-50 text-green-600 shadow-md border border-green-100',
    orange: 'bg-orange-50 text-orange-600 shadow-md border border-orange-100',
    pink: 'bg-pink-50 text-pink-600 shadow-md border border-pink-100',
    teal: 'bg-teal-50 text-teal-600 shadow-md border border-teal-100',
  };
  return classes[theme] || classes.blue;
};

export const getIconBgClasses = (theme) => {
  const classes = {
    blue: 'bg-blue-50 border border-blue-100',
    purple: 'bg-purple-50 border border-purple-100',
    green: 'bg-green-50 border border-green-100',
    orange: 'bg-orange-50 border border-orange-100',
    pink: 'bg-pink-50 border border-pink-100',
    teal: 'bg-teal-50 border border-teal-100',
  };
  return classes[theme] || classes.blue;
};

export const getFocusRingClasses = (theme) => {
  const classes = {
    blue: 'focus:ring-blue-500',
    purple: 'focus:ring-purple-500',
    green: 'focus:ring-green-500',
    orange: 'focus:ring-orange-500',
    pink: 'focus:ring-pink-500',
    teal: 'focus:ring-teal-500',
  };
  return classes[theme] || classes.blue;
};

export const getGradientClasses = (theme) => {
  const classes = {
    blue: 'from-blue-500 to-blue-600',
    purple: 'from-purple-500 to-purple-600',
    green: 'from-green-500 to-green-600',
    orange: 'from-orange-500 to-orange-600',
    pink: 'from-pink-500 to-pink-600',
    teal: 'from-teal-500 to-teal-600',
  };
  return classes[theme] || classes.blue;
};

