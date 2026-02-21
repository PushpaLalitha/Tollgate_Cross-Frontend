'use client';

import { memo } from 'react';
import Link from 'next/link';
import { getActiveClassName } from '../../utils/sidebarHelpers';
import styles from './Sidebar.module.css';

// ============================================
// MEMOIZED MENU ITEM COMPONENT
// Prevents re-renders when parent updates
// ============================================

const SidebarMenuItem = memo(({ 
  item, 
  pathname, 
  searchParams,
  isCollapsed, 
  isExpanded,
  expandedSubMenus,
  activeLevel,
  activeStates,
  onToggleSubmenu, 
  onToggleNestedSubmenu,
  getIconColor,
  getIconBg,
  theme
}) => {
  // Check if this item is active by comparing both pathname and query params
  let itemPath, itemQuery;
  if (item.href.startsWith('http://') || item.href.startsWith('https://')) {
    const itemUrl = new URL(item.href);
    itemPath = itemUrl.pathname;
    itemQuery = itemUrl.search;
  } else {
    const [path, query] = item.href.split('?');
    itemPath = path;
    itemQuery = query ? `?${query}` : '';
  }
  const currentSearchParams = searchParams && searchParams.toString() ? `?${searchParams.toString()}` : '';
  const isActive = itemPath === pathname && (itemQuery === currentSearchParams || (!itemQuery && (!currentSearchParams || currentSearchParams === '?tab=overview')));
  const activeClass = activeLevel > 0 ? styles[getActiveClassName(activeLevel)] : '';

  // Main menu item without submenu
  if (!item.hasSubmenu) {
    const menuContent = (
      <>
        <div 
          className={styles.iconWrapper}
          style={{ backgroundColor: getIconBg(item.id) }}
        >
          <item.icon 
            className={styles.menuIcon}
            style={{ color: getIconColor(item.id) }} 
          />
        </div>
        {!isCollapsed && (
          <span className={styles.menuText}>
            {item.label}
          </span>
        )}
      </>
    );

    // If active, render as disabled div instead of link
    if (isActive) {
      return (
        <div
          className={`
            w-full flex items-center px-3 py-2.5 rounded-xl group
            ${isCollapsed ? 'justify-center' : 'gap-3'}
            ${styles.menuLink}
            ${styles.primaryActive}
            cursor-default pointer-events-none
          `}
          title={isCollapsed ? item.label : ''}
        >
          {menuContent}
        </div>
      );
    }

    // Otherwise render as clickable link
    return (
      <Link
        href={item.href || '#'}
        className={`
          w-full flex items-center px-3 py-2.5 rounded-xl group
          ${isCollapsed ? 'justify-center' : 'gap-3'}
          ${styles.menuLink}
        `}
        title={isCollapsed ? item.label : ''}
      >
        {menuContent}
      </Link>
    );
  }

  // Menu item with submenu
  return (
    <>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleSubmenu(item.id);
        }}
        aria-expanded={isExpanded || false}
        aria-label={`${item.label} menu`}
        className={`
          w-full flex items-center px-3 py-2.5 rounded-xl group
          ${isCollapsed ? 'justify-center' : 'gap-3 justify-between'}
          ${styles.menuButton}
          ${activeClass}
        `}
        title={isCollapsed ? item.label : ''}
      >
        <div className="flex items-center gap-3">
          <div 
            className={styles.iconWrapper}
            style={{ backgroundColor: getIconBg(item.id) }}
          >
            <item.icon 
              className={styles.menuIcon}
              style={{ color: getIconColor(item.id) }} 
            />
          </div>
          {!isCollapsed && (
            <span className={styles.menuText}>
              {item.label}
            </span>
          )}
        </div>
        {!isCollapsed && (
          <svg 
            className={`w-4 h-4 text-zinc-600 transition-transform duration-75 ${isExpanded ? 'rotate-180' : 'rotate-0'}`}
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </button>
      
      {/* Submenu - always mounted, toggle visibility with CSS */}
      {!isCollapsed && (
        <ul 
          className={`mt-2 space-y-1 ml-3 pl-4 ${styles.dropdownBorder} ${isExpanded ? 'block' : 'hidden'}`}
          aria-hidden={!isExpanded}
        >
          {item.submenu.map((subItem) => {
            const subActiveState = activeStates[subItem.id];
            return (
              <SidebarSubMenuItem
                key={subItem.id}
                subItem={subItem}
                pathname={pathname}
                searchParams={searchParams}
                isExpanded={expandedSubMenus[subItem.id]}
                activeLevel={subActiveState?.level || 0}
                activeStates={activeStates}
                onToggle={onToggleNestedSubmenu}
                theme={theme}
              />
            );
          })}
        </ul>
      )}
    </>
  );
});

SidebarMenuItem.displayName = 'SidebarMenuItem';

// ============================================
// MEMOIZED SUBMENU ITEM COMPONENT
// ============================================

const SidebarSubMenuItem = memo(({ 
  subItem, 
  pathname, 
  searchParams,
  isExpanded,
  activeLevel,
  activeStates,
  onToggle,
  theme
}) => {
  // Check if this item is active by comparing both pathname and query params
  let itemPath, itemQuery;
  if (subItem.href.startsWith('http://') || subItem.href.startsWith('https://')) {
    const itemUrl = new URL(subItem.href);
    itemPath = itemUrl.pathname;
    itemQuery = itemUrl.search;
  } else {
    const [path, query] = subItem.href.split('?');
    itemPath = path;
    itemQuery = query ? `?${query}` : '';
  }
  const currentSearchParams = searchParams && searchParams.toString() ? `?${searchParams.toString()}` : '';
  const isActive = itemPath === pathname && itemQuery === currentSearchParams;
  const activeClass = activeLevel > 0 ? styles[getActiveClassName(activeLevel)] : '';

  // Submenu item with nested items
  if (subItem.hasNested) {
    return (
      <li>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggle(subItem.id);
          }}
          aria-expanded={isExpanded || false}
          aria-label={`${subItem.label} submenu`}
          className={`
            w-full flex items-center justify-between px-3 py-2 rounded-lg group
            ${styles.menuButton} ${styles.submenuItem}
            ${activeClass}
          `}
        >
          <div className="flex items-center gap-2">
            {subItem.icon && (
              <div 
                className={styles.iconWrapper}
                style={{ 
                  width: '28px', 
                  height: '28px',
                  backgroundColor: `rgba(${theme.primaryRgb}, 0.08)`
                }}
              >
                <subItem.icon 
                  className={styles.menuIcon}
                  style={{ color: theme.primary, fontSize: '15px' }}
                />
              </div>
            )}
            <span className={styles.menuText} style={{ fontSize: '15px' }}>
              {subItem.label}
            </span>
          </div>
          <svg 
            className={`w-3 h-3 text-zinc-600 transition-transform duration-75 ${isExpanded ? 'rotate-180' : 'rotate-0'}`}
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
        
        {/* Nested submenu - always mounted, toggle visibility with CSS */}
        <ul 
          className={`mt-2 space-y-1 ml-3 pl-4 ${styles.dropdownBorder} ${isExpanded ? 'block' : 'hidden'}`}
          aria-hidden={!isExpanded}
        >
          {subItem.nested.map((nestedItem) => (
            <SidebarNestedItem
              key={nestedItem.id}
              nestedItem={nestedItem}
              pathname={pathname}
              theme={theme}
            />
          ))}
        </ul>
      </li>
    );
  }

  // Simple submenu item without nesting - use theme color
  const colors = {
    color: theme.primary,
    bg: `rgba(${theme.primaryRgb}, 0.08)`
  };

  const submenuContent = (
    <>
      {subItem.icon && (
        <div 
          className={styles.iconWrapper}
          style={{
            width: '28px',
            height: '28px',
            backgroundColor: colors.bg
          }}
        >
          <subItem.icon 
            className={styles.menuIcon}
            style={{
              fontSize: '15px',
              color: colors.color
            }}
          />
        </div>
      )}
      <span className={styles.menuText} style={{ fontSize: '15px' }}>
        {subItem.label}
      </span>
    </>
  );

  // If active, render as disabled div
  if (isActive) {
    return (
      <li>
        <div
          className={`
            w-full flex items-center gap-2 px-3 py-2 rounded-lg group
            ${styles.menuLink} ${styles.submenuItem}
            ${styles.primaryActive}
            cursor-default pointer-events-none
          `}
        >
          {submenuContent}
        </div>
      </li>
    );
  }

  // Otherwise render as clickable link
  return (
    <li>
      <Link
        href={subItem.href}
        className={`
          w-full flex items-center gap-2 px-3 py-2 rounded-lg group
          ${styles.menuLink} ${styles.submenuItem}
        `}
      >
        {submenuContent}
      </Link>
    </li>
  );
});

SidebarSubMenuItem.displayName = 'SidebarSubMenuItem';

// ============================================
// MEMOIZED NESTED ITEM COMPONENT
// ============================================

const SidebarNestedItem = memo(({ nestedItem, pathname, theme }) => {
  const isActive = pathname === nestedItem.href;

  // Use theme color for nested items
  const colors = {
    color: theme.primary,
    bg: `rgba(${theme.primaryRgb}, 0.08)`
  };

  const nestedContent = (
    <>
      {nestedItem.icon && (
        <div 
          className={styles.iconWrapper}
          style={{
            width: '22px',
            height: '22px',
            backgroundColor: colors.bg
          }}
        >
          <nestedItem.icon 
            className={styles.menuIcon}
            style={{
              fontSize: '12px',
              color: colors.color
            }}
          />
        </div>
      )}
      <span className={styles.menuText} style={{ fontSize: '14px' }}>
        {nestedItem.label}
      </span>
    </>
  );

  // If active, render as disabled div
  if (isActive) {
    return (
      <li>
        <div
          className={`
            w-full flex items-center gap-2 px-3 py-1.5 rounded-md group
            ${styles.menuLink} ${styles.nestedSubmenuItem}
            ${styles.primaryActive}
            cursor-default pointer-events-none
          `}
        >
          {nestedContent}
        </div>
      </li>
    );
  }

  // Otherwise render as clickable link
  return (
    <li>
      <Link
        href={nestedItem.href}
        className={`
          w-full flex items-center gap-2 px-3 py-1.5 rounded-md group
          ${styles.menuLink} ${styles.nestedSubmenuItem}
        `}
      >
        {nestedContent}
      </Link>
    </li>
  );
});

SidebarNestedItem.displayName = 'SidebarNestedItem';

export default SidebarMenuItem;

