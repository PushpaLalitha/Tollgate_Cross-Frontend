/**
 * Page Container Component
 * Provides consistent max-width and padding for all pages
 * 
 * @param {ReactNode} children - Page content
 * @param {string} maxWidth - Tailwind max-width class (default: 'max-w-7xl')
 * @param {boolean} noPadding - Remove default padding (default: false)
 */
const PageContainer = ({ 
  children, 
  maxWidth = 'max-w-7xl',
  noPadding = false 
}) => {
  const paddingClasses = noPadding ? '' : 'px-4 sm:px-6 lg:px-8 py-6';
  
  return (
    <div className={`w-full ${maxWidth} mx-auto ${paddingClasses}`}>
      {children}
    </div>
  );
};

export default PageContainer;

