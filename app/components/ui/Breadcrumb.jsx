'use client';

import Link from 'next/link';
import { MdChevronRight, MdHome } from 'react-icons/md';

/**
 * Breadcrumb Navigation Component
 * Displays hierarchical navigation path with icons and clickable links
 * 
 * @param {Array} items - Array of breadcrumb items: [{ label, href, icon }]
 */
const Breadcrumb = ({ items = [] }) => {
  if (items.length === 0) return null;

  return (
    <nav 
      className="flex items-center gap-1.5 mb-3 flex-wrap" 
      aria-label="Breadcrumb"
    >
      {/* Home Icon - Always First */}
      <Link 
        href="/dashboard"
        className="text-zinc-400 transition-colors duration-150 p-1 rounded hover:bg-zinc-50 hover:text-[var(--theme-primary)]"
        aria-label="Home"
      >
        <MdHome className="w-4 h-4" />
      </Link>

      {/* Breadcrumb Items */}
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        const Icon = item.icon;
        
        return (
          <div key={index} className="flex items-center gap-1.5">
            {/* Chevron Separator */}
            <MdChevronRight className="w-4 h-4 text-zinc-300 shrink-0" />
            
            {/* Breadcrumb Link or Text */}
            {isLast ? (
              // Last item - not clickable, uses theme color
              <span 
                className="flex items-center gap-1.5 text-sm font-medium text-[var(--theme-primary)]"
              >
                {Icon && <Icon className="w-4 h-4 shrink-0" />}
                <span className="truncate max-w-[200px] sm:max-w-[300px]">
                  {item.label}
                </span>
              </span>
            ) : (
              // Clickable items - lighter color with theme hover
              <Link
                href={item.href}
                className="flex items-center gap-1.5 text-sm text-zinc-400 transition-colors duration-150 rounded px-1 py-0.5 hover:bg-zinc-50 hover:text-[var(--theme-primary)]"
              >
                {Icon && <Icon className="w-4 h-4 shrink-0" />}
                <span className="truncate max-w-[200px] sm:max-w-[300px]">
                  {item.label}
                </span>
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
};

export default Breadcrumb;

