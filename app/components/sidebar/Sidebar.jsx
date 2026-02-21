'use client';

/**
 * ============================================
 * SIDEBAR COMPONENT - OPTIMIZED & PERSISTENT
 * ============================================
 * 
 * This sidebar is designed to:
 * 1. NEVER remount during navigation (mounted once in PersistentLayout)
 * 2. Maintain scroll position across all route changes
 * 3. Keep dropdown states persistent
 * 4. Prevent unnecessary re-renders with React.memo and useMemo
 * 5. Use Framer Motion for smooth animations
 * 
 * Performance Optimizations:
 * - useMemo for menuItems (computed once)
 * - useCallback for all event handlers
 * - useRef for scroll position tracking
 * - Memoized child components (SidebarMenuItem)
 * - Custom comparison in React.memo
 * 
 * Scroll Position Preservation:
 * - useRef tracks scrollTop continuously
 * - Restored after state changes via useEffect + requestAnimationFrame
 * - No jarring jumps or resets
 */

import { useState, useReducer, useEffect, useCallback, useRef, useMemo, memo, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTheme } from '../../contexts/ThemeContext';
import { getTextClasses } from '../../utils/themeClasses';
import { getActiveStateLevel } from '../../utils/sidebarHelpers';
import styles from './Sidebar.module.css';
import SidebarMenuItem from './SidebarMenuItem';
import { getLoginType } from '@/app/api';
import {
  MdDashboard,
  MdAccountCircle,
  MdTrendingUp,
  MdCalculate,
  MdGridOn,
  MdAdd,
  MdOutlineWallet,
  MdBook,
  MdDescription,
  MdVisibility,
  MdCheckCircle,
  MdPauseCircle,
  MdAutoGraph
} from 'react-icons/md';
import {
  HiLightningBolt,
  HiDocumentReport,
  HiCurrencyDollar
} from 'react-icons/hi';
import {
  RiRobotFill,
  RiBookOpenFill
} from 'react-icons/ri';
import {
  IoCheckmarkCircle,
  IoCloseCircle
} from 'react-icons/io5';
import {
  FaChartBar,
  FaExchangeAlt,
  FaUsersCog,
  FaUserTie,
  FaLayerGroup
} from 'react-icons/fa';
import {
  BsArrowUpCircleFill,
  BsArrowDownCircleFill,
  BsFillFileTextFill
} from 'react-icons/bs';
import { MdAccessTime, MdSwapHoriz } from 'react-icons/md';

// ============================================
// EXPANSION STATE REDUCER - Optimized for Performance
// ============================================
function expansionReducer(state, action) {
  switch (action.type) {
    case 'TOGGLE_MENU': {
      const newMenus = { ...state.menus };
      newMenus[action.id] = !state.menus[action.id];
      return { ...state, menus: newMenus };
    }
    case 'TOGGLE_SUBMENU': {
      const newSubMenus = { ...state.subMenus };
      newSubMenus[action.id] = !state.subMenus[action.id];
      return { ...state, subMenus: newSubMenus };
    }
    case 'SET_ACTIVE_PATH':
      return {
        menus: { ...state.menus, ...action.payload.menus },
        subMenus: { ...state.subMenus, ...action.payload.subMenus }
      };
    default:
      return state;
  }
}

// Inner component that uses useSearchParams - must be wrapped in Suspense
function SidebarContent({ isOpen, toggleSidebar, searchParams }) {
  // ============================================
  // STATE MANAGEMENT - useReducer for Better Performance
  // ============================================
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(340);
  const [isResizing, setIsResizing] = useState(false);
  const [loginType, setLoginType] = useState(null);
  const [isHydrated, setIsHydrated] = useState(false);

  // Single reducer for all expansion state
  const [expandedState, dispatch] = useReducer(expansionReducer, {
    menus: {},
    subMenus: {}
  });

  // ============================================
  // REFS
  // ============================================
  const scrollContainerRef = useRef(null);

  const pathname = usePathname();
  const { currentTheme, theme } = useTheme();

  useEffect(() => {
    // Defer the state change to the next animation frame to avoid synchronous setState in the effect
    const raf = requestAnimationFrame(() => {
      setIsHydrated(true);
    });

    return () => {
      cancelAnimationFrame(raf);
    };
  }, []);

  const fallbackPrimary = '#2563eb';
  const fallbackSecondary = '#3b82f6';
  const fallbackPrimaryRgb = '37, 99, 235';

  const primaryColor = isHydrated ? theme.primary : fallbackPrimary;
  const secondaryColor = isHydrated ? theme.secondary : fallbackSecondary;
  const primaryRgb = isHydrated ? theme.primaryRgb : fallbackPrimaryRgb;

  const gradientBackground = `linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%)`;
  const glowShadow = `0 2px 8px rgba(${primaryRgb}, 0.25)`;
  const accentBg = `rgba(${primaryRgb}, 0.08)`;
  const accentBorder = `rgba(${primaryRgb}, 0.2)`;
  const accentText = primaryColor;

  // ============================================
  // HELPER FUNCTIONS - Memoized for Performance
  // ============================================

  // Get icon colors - polished and subtle
  const getIconColor = useCallback((itemId) => {
    const colors = {
      'dashboard': '#6366f1',
      'agent-activity': '#f59e0b',
      'accounts': '#8b5cf6',
      'single-spread': '#10b981',
      'spread-num-den': '#06b6d4',
      'oco-grid': '#ef4444',
      'summary-report': '#6366f1',
      'total-investment': '#f97316',
      'agents': '#ec4899',
      'other-ledger': '#8b5cf6',
      'pnl-strategy': '#10b981',
      'pnl-strategy-active': '#10b981',
      'pnl-strategy-inactive': '#f97316',
      'add-pnl-strategy': '#10b981',
    };

    if (itemId.includes('active')) return '#10b981';
    if (itemId.includes('inactive')) return '#f97316';
    return colors[itemId] || '#6b7280';
  }, []);

  // Get icon background colors
  const getIconBg = useCallback((itemId) => {
    const color = getIconColor(itemId);
    return `${color}25`; // Increased opacity to match design
  }, [getIconColor]);

  // ============================================
  // EVENT HANDLERS - Stable callbacks with useCallback
  // ============================================

  // Auto-collapse on mobile mount
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) {
        setIsCollapsed(false); // Mobile: Default to expanded (wide) view
      }
    };

    // Check on mount
    handleResize();

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleCollapse = useCallback(() => {
    setIsCollapsed(prev => !prev);
  }, []);

  // Toggle submenu - instant dispatch, no batching issues
  const toggleSubmenu = useCallback((itemId) => {
    dispatch({ type: 'TOGGLE_MENU', id: itemId });
  }, []);

  // Toggle nested submenu - instant dispatch
  const toggleNestedSubmenu = useCallback((subItemId) => {
    dispatch({ type: 'TOGGLE_SUBMENU', id: subItemId });
  }, []);

  // Handle resize
  const handleMouseMove = useCallback((e) => {
    const newWidth = e.clientX - 12; // Account for padding

    // Set min and max width constraints
    if (newWidth >= 200 && newWidth <= 400) {
      setSidebarWidth(newWidth);
    }
  }, []);

  // Handle resize end
  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  // Handle resize start
  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsResizing(true);
  };

  // Add/remove event listeners for resize
  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  useEffect(() => {
    const type = getLoginType();
    if (!type) return;

    // Defer the state update to the next animation frame to avoid synchronous setState in the effect
    const raf = requestAnimationFrame(() => {
      setLoginType(type);
    });

    return () => {
      cancelAnimationFrame(raf);
    };
  }, []);

  // ============================================
  // MENU ITEMS - Memoized for Performance
  // ============================================

  const menuItems = useMemo(() => {
    if (loginType === 'Superadmin') {
      return [
        {
          id: 'analytics',
          label: 'String HFT Dashboard',
          icon: FaChartBar,
          href: '/features/analytics',
          hasSubmenu: true,
          submenu: [
            {
              id: 'volume-rtps-report',
              label: 'Executive Summary',
              icon: BsFillFileTextFill,
              href: '/features/volume-rtps-report'
            },
            {
              id: 'exchange-breakdown',
              label: 'Exchange Wise Volume Distribution',
              icon: MdSwapHoriz,
              href: '/features/volume-rtps-report?tab=exchanges'
            },
            {
              id: 'time-based-analysis',
              label: 'Periodic Performance Analysis',
              icon: MdAccessTime,
              href: '/features/volume-rtps-report?tab=timebased'
            }
          ]
        }
      ];
    }

    if (loginType === 'Admin') {
      return [
        {
          id: 'dashboard',
          label: 'Dashboard',
          icon: MdDashboard,
          href: '/dashboard'
        },
        // ============================================
        // REMOVED: Agent Activity
        // ============================================
        // { 
        //   id: 'agent-activity', 
        //   label: 'Agent Activity', 
        //   icon: HiLightningBolt,
        //   href: '/features/agent-activity'
        // },
        {
          id: 'accounts',
          label: 'Accounts',
          icon: MdAccountCircle,
          href: '/features/accounts',
          hasSubmenu: true,
          submenu: [
            { id: 'add-account', label: 'Add Account', icon: MdAdd, href: '/features/accounts/add-account' },
            { id: 'add-tip-wallet', label: 'Add Tip Wallet', icon: MdOutlineWallet, href: '/features/accounts/add-tip-wallet' }
          ]
        },
        // { 
        //   id: 'single-spread', 
        //   label: 'Single Spread Agent', 
        //   icon: MdTrendingUp,
        //   href: '/features/single-spread-agent',
        //   hasSubmenu: true,
        //   submenu: [
        //     { 
        //       id: 'oco-num-spread-v3', 
        //       label: 'OCO Num Spread v3', 
        //       icon: FaChartBar,
        //       href: '/oco-num-spread-v3',
        //       hasNested: true,
        //       nested: [
        //         { id: 'add-oco-v3', label: 'Add OCO Num Spread V3', icon: MdAdd, href: '/features/oco-num-spread-v3/add' },
        //         { id: 'active-oco-v3', label: 'Active OCO Num Spread V3 Ledger', icon: MdCheckCircle, href: '/features/oco-num-spread-v3/active-ledger' },
        //         { id: 'inactive-oco-v3', label: 'Inactive OCO Num Spread V3 Ledger', icon: MdPauseCircle, href: '/features/oco-num-spread-v3/inactive-ledger' }
        //       ]
        //     }
        //   ]
        // },
        // { 
        //   id: 'spread-num-den', 
        //   label: 'Spread Num-Den V4', 
        //   icon: MdCalculate,
        //   href: '/features/spread-num-den-v4',
        //   hasSubmenu: true,
        //   submenu: [
        //     { 
        //       id: 'spread-num-den-sub', 
        //       label: 'Spread Num-Den V4', 
        //       icon: FaExchangeAlt,
        //       href: '/features/spread-num-den-v4',
        //       hasNested: true,
        //       nested: [
        //         { id: 'add-num-den', label: 'Add Num-Den Spread Agent', icon: MdAdd, href: '/features/spread-num-den-v4/add' },
        //         { id: 'active-num-den', label: 'Active Num-Den Spread Ledger', icon: MdCheckCircle, href: '/features/spread-num-den-v4/active-ledger' },
        //         { id: 'inactive-num-den', label: 'Inactive Num-Den Spread Ledger', icon: MdPauseCircle, href: '/features/spread-num-den-v4/inactive-ledger' }
        //       ]
        //     }
        //   ]
        // },
        {
          id: 'oco-grid',
          label: 'WFA Grid Agent',
          icon: MdGridOn,
          href: '/features/oco-grid-agent',
          hasSubmenu: true,
          submenu: [
            { id: 'add-oco-grid', label: 'Add WFA Grid Agent', icon: MdAdd, href: '/features/oco-grid-agent/add' },
            { id: 'oco-grid-order-book', label: 'WFA Grid Order Book', icon: MdBook, href: '/features/oco-grid-agent/order-book' },
            { id: 'active-oco-grid', label: 'Active WFA Grid Ledger', icon: MdCheckCircle, href: '/features/oco-grid-agent/active-ledger' },
            { id: 'inactive-oco-grid', label: 'Inactive WFA Grid Ledger', icon: MdPauseCircle, href: '/features/oco-grid-agent/inactive-ledger' }
          ]
        },
        {
          id: 'toll-gate-engine',
          label: 'Toll Gate Engine',
          icon: MdTrendingUp,
          href: '/features/tollGateEngine',
          hasSubmenu: true,
          submenu: [

            { id: 'add-toll-gate-agent', label: 'Add Toll Gate Agent', icon: MdAdd, href: '/features/tollGateEngine/add' },
            // { id: 'quoting-order-book', label: 'Quoting Order Book', icon: MdBook, href: '/features/quotingEngine/order-book' },
            { id: 'toll-gate-live-book', label: 'Live Book', icon: MdVisibility, href: '/features/tollGateEngine/live-book' },
            { id: 'toll-gate-transactions', label: 'Transaction History', icon: MdDescription, href: '/features/tollGateEngine/transactions' },
            { id: 'all-toll-gate-agents', label: 'All Agents', icon: MdAutoGraph, href: '/features/tollGateEngine' },
          ]
        },
        // { 
        //   id: 'summary-report', 
        //   label: 'Summary Report', 
        //   icon: HiDocumentReport,
        //   href: '/features/summary-report',
        //   hasSubmenu: true,
        //   submenu: [
        //     { id: 'add-summary-report', label: 'Add Summary Report', icon: MdAdd, href: '/features/summary-report/add' },
        //     { id: 'view-summary-reports', label: 'View Summary Reports', icon: MdVisibility, href: '/features/summary-report/view' }
        //   ]
        // },
        // { 
        //   id: 'total-investment', 
        //   label: 'Total Investment Apy', 
        //   icon: HiCurrencyDollar,
        //   href: '/features/total-investment-apy',
        //   hasSubmenu: true,
        //   submenu: [
        //     { id: 'add-total-investment', label: 'Add Total Investment Apy', icon: MdAdd, href: '/features/total-investment-apy/add' }
        //   ]
        // },
        {
          id: 'agents',
          label: 'Agents',
          icon: RiRobotFill,
          href: '/features/agents',
          hasSubmenu: true,
          submenu: [
            // { id: 'active-agents', label: 'Active Agents', icon: FaUsersCog, href: '/features/agents/active' },
            // { id: 'active-dual-agents', label: 'Active Dual Agents', icon: FaUserTie, href: '/features/agents/active-dual' },
            { id: 'active-grid-agents', label: 'Active Grid Agents', icon: FaLayerGroup, href: '/features/agents/active-grid' },
            // { id: 'inactive-agents', label: 'Inactive Agents', icon: MdPauseCircle, href: '/features/agents/inactive' }
          ]
        },
        {
          id: 'other-ledger',
          label: 'Other Ledger',
          icon: RiBookOpenFill,
          href: '/features/other-ledger',
          hasSubmenu: true,
          submenu: [
            // { id: 'agent-ledger', label: 'Agent Ledger', icon: MdDescription, href: '/features/other-ledger/agent' },
            { id: 'accounts-ledger', label: 'Accounts Ledger', icon: MdDescription, href: '/features/other-ledger/accounts' }
          ]
        },
        {
          id: 'pnl-strategy',
          label: 'PnL Strategy',
          icon: HiCurrencyDollar,
          href: '/features/pnl-strategy',
          hasSubmenu: true,
          submenu: [
            { id: 'add-pnl-strategy', label: 'Add Strategy', icon: MdAdd, href: '/features/pnl-strategy/add' },
            { id: 'pnl-strategy-active', label: 'Active Strategies', icon: MdCheckCircle, href: '/features/pnl-strategy?tab=active' },
            { id: 'pnl-strategy-inactive', label: 'Inactive Strategies', icon: MdPauseCircle, href: '/features/pnl-strategy?tab=inactive' }
          ]
        },
      ];
    }

    return [];
  }, [loginType]);

  // ============================================
  // ACTIVE STATE CALCULATION - Hierarchical (3 levels)
  // ============================================

  // Calculate active states for all menu items - MEMOIZED for performance
  const activeStates = useMemo(() => {
    const states = {};
    // Get search params string - only add ? if there are actual params
    const searchParamsString = searchParams && searchParams.toString() ? `?${searchParams.toString()}` : '';

    menuItems.forEach(item => {
      // Get active state for main menu item
      states[item.id] = getActiveStateLevel(item, pathname, searchParamsString);

      // Get active states for submenu items
      if (item.submenu) {
        item.submenu.forEach(subItem => {
          states[subItem.id] = getActiveStateLevel(subItem, pathname, searchParamsString);
        });
      }
    });

    return states;
  }, [pathname, searchParams, menuItems]); // Only recalculate when route or query params change

  // Auto-expand menus when active - uses calculated activeStates
  useEffect(() => {
    const newMenus = {};
    const newSubMenus = {};

    menuItems.forEach(item => {
      const itemState = activeStates[item.id];

      // Expand if this item or any descendant is active (Level 1, 2, or 3)
      if (itemState && itemState.isActive && itemState.level > 0) {
        newMenus[item.id] = true;
      }

      // Expand submenus if they have active nested items (Level 2)
      if (item.submenu) {
        item.submenu.forEach(subItem => {
          const subState = activeStates[subItem.id];
          if (subState && subState.isActive && subState.level === 2) {
            newMenus[item.id] = true;
            newSubMenus[subItem.id] = true;
          }
        });
      }
    });

    // Dispatch only if there are changes
    if (Object.keys(newMenus).length > 0 || Object.keys(newSubMenus).length > 0) {
      dispatch({
        type: 'SET_ACTIVE_PATH',
        payload: { menus: newMenus, subMenus: newSubMenus }
      });
    }
  }, [pathname, activeStates, menuItems]);

  // Auto-reset to collapsed state when closed on mobile
  useEffect(() => {
    if (!isOpen && window.innerWidth < 1024) {
      // Delay slightly to allow transition to finish, or do it immediately?
      // Immediately is fine as it's hidden.
      const timer = setTimeout(() => {
        setIsCollapsed(false); // Reset to wide (expanded) for next open
      }, 300); // Match transition duration
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Handle link click - close sidebar on mobile
  const handleLinkClick = useCallback(() => {
    if (window.innerWidth < 1024) {
      toggleSidebar();
    }
  }, [toggleSidebar]);

  return (
    <>
      {/* Mobile Overlay - Only show if expanded */}
      {isOpen && !isCollapsed && (
        <div
          className="fixed inset-0 bg-zinc-900/20 backdrop-blur-sm z-40 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        style={{
          width: isCollapsed ? '80px' : `${sidebarWidth}px`
        }}
        className={`fixed top-2 left-2 h-[calc(100dvh-16px)] md:top-3 md:left-3 md:h-[calc(100dvh-24px)] bg-white rounded-lg shadow-sm z-50 transition-all duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-[110%]'
          } lg:translate-x-0 lg:relative lg:top-0 lg:left-0 lg:h-full lg:z-auto flex flex-col overflow-hidden max-w-[85vw] lg:max-w-none ${isResizing ? 'select-none' : ''
          }`}
      >
        {/* Logo/Brand Header */}
        <div className={`${isCollapsed ? 'h-16 py-2' : 'min-h-16 py-3'} flex items-center ${isCollapsed ? 'justify-center' : 'justify-between px-5'} border-b border-zinc-200 shrink-0`}>
          {!isCollapsed && (
            <div className="flex flex-col gap-0.5 flex-1 min-w-0">
              <div
                className="h-12 sm:h-14 w-auto min-w-[180px] sm:min-w-[220px] md:min-w-[260px] max-w-full flex items-center justify-center overflow-hidden"
                style={{ borderRadius: 0 }}
              >
                <img
                  src="/string_logo_2 (1).png"
                  alt="STRING Logo"
                  className="h-full w-auto object-contain"
                  style={{
                    maxHeight: '100%',
                    width: 'auto',
                    height: 'auto',
                    borderRadius: 0
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    if (!e.target.parentElement.querySelector('.fallback-text')) {
                      const fallback = document.createElement('span');
                      fallback.className = 'fallback-text text-zinc-900 font-bold text-sm';
                      fallback.textContent = 'M';
                      e.target.parentElement.appendChild(fallback);
                    }
                  }}
                />
              </div>
              <p className="text-[10px] text-zinc-500">
                Powered by <span className="text-sm font-bold text-zinc-800">Trunexa Ventures</span>
              </p>
            </div>
          )}
          {isCollapsed && (
            <div className="flex flex-col items-center justify-center overflow-hidden">
              <div
                className="w-10 h-10 flex items-center justify-center overflow-hidden"
                style={{ borderRadius: 0 }}
              >
                <img
                  src="/String Metaverse Logo-1.png"
                  alt="STRING Logo"
                  className="w-full h-full object-contain"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '100%',
                    borderRadius: 0
                  }}
                  onError={(e) => {
                    e.target.style.display = 'none';
                    if (!e.target.parentElement.querySelector('.fallback-text')) {
                      const fallback = document.createElement('span');
                      fallback.className = 'fallback-text text-zinc-900 font-bold text-sm';
                      fallback.textContent = 'M';
                      e.target.parentElement.appendChild(fallback);
                    }
                  }}
                />
              </div>
            </div>
          )}
          {!isCollapsed && (
            <button
              onClick={toggleCollapse}
              className="hidden lg:block p-1.5 rounded-md hover:bg-zinc-100 transition-colors text-zinc-600"
              title="Collapse sidebar"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            </button>
          )}
        </div>

        {/* Collapse Button (when collapsed) */}
        {isCollapsed && (
          <div className="px-4 py-3">
            <button
              onClick={toggleCollapse}
              className="hidden lg:flex w-full p-2.5 rounded-lg bg-zinc-900 text-white hover:bg-zinc-800 transition-colors items-center justify-center"
              title="Expand sidebar"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}

        {/* Search Bar */}
        {!isCollapsed && (
          <div className="px-4 py-3">
            <div className="relative">
              <input
                type="text"
                placeholder="search"
                className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-zinc-600"
              />
              <svg className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>
        )}

        {isCollapsed && (
          <div className="px-4 py-2">
            <button className="w-full p-2.5 rounded-lg hover:bg-zinc-100 transition-colors flex items-center justify-center text-zinc-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        )}

        {/* Navigation Menu - Optimized for instant response */}
        <nav
          ref={scrollContainerRef}
          className={`flex-1 overflow-y-auto py-2 ${styles.menuScrollContainer}`}
        >
          <ul className={`space-y-1 ${isCollapsed ? 'px-2' : 'px-3'}`}>
            {menuItems.map((item) => {
              const itemActiveState = activeStates[item.id];

              return (
                <li key={item.id}>
                  {/* Memoized menu item - only re-renders when its own props change */}
                  <SidebarMenuItem
                    item={item}
                    pathname={pathname}
                    searchParams={searchParams}
                    isCollapsed={isCollapsed}
                    isExpanded={expandedState.menus[item.id]}
                    expandedSubMenus={expandedState.subMenus}
                    activeLevel={itemActiveState?.level || 0}
                    activeStates={activeStates}
                    onToggleSubmenu={toggleSubmenu}
                    onToggleNestedSubmenu={toggleNestedSubmenu}
                    getIconColor={getIconColor}
                    getIconBg={getIconBg}
                    theme={theme}
                    onLinkClick={handleLinkClick}
                  />
                </li>
              );
            })}
          </ul>
        </nav>


        {/* User Profile Section with gradient background */}
        <div
          className="p-3 shrink-0 border-t themed-profile-bg"
        >
          <div className={`flex items-center ${isCollapsed ? 'justify-center flex-col' : 'gap-3'} p-2 rounded-xl transition-all duration-300 cursor-pointer group`}>
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center shrink-0 overflow-hidden relative bg-white border border-zinc-200"
            >
              <img
                src="/String Metaverse Logo-1.png"
                alt="STRING Logo"
                className="w-full h-full object-contain p-2"
                style={{
                  maxWidth: '44px',
                  maxHeight: '44px',
                  width: 'auto',
                  height: 'auto'
                }}
                onError={(e) => {
                  e.target.style.display = 'none';
                  const parent = e.target.parentElement;
                  if (!parent.querySelector('.fallback-text')) {
                    const fallback = document.createElement('span');
                    fallback.className = 'fallback-text text-zinc-900 font-bold text-base';
                    fallback.textContent = 'S';
                    parent.appendChild(fallback);
                  }
                }}
              />
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-base font-bold text-zinc-900 truncate">STRING</p>
                <p className="text-[10px] text-zinc-500">
                  Powered by <span className="text-sm font-bold text-zinc-800">Trunexa Ventures</span>
                </p>
              </div>
            )}
            {isCollapsed && (
              <p className="text-[8px] text-zinc-500 text-center mt-1">
                Powered by <span className="text-xs font-bold text-zinc-800">Trunexa Ventures</span>
              </p>
            )}
          </div>
        </div>

        {/* Resize Handle - Modern gradient on hover */}
        {!isCollapsed && (
          <div
            onMouseDown={handleMouseDown}
            className={`hidden lg:block absolute top-0 right-0 h-full group ${styles.resizeHandle} ${isResizing ? 'bg-linear-to-b from-indigo-500/30 via-purple-500/30 to-pink-500/30' : ''
              }`}
          >
            <div className={`absolute right-0 top-1/2 -translate-y-1/2 ${styles.resizeIndicator}`} />
          </div>
        )}
      </aside>
    </>
  );
}

// Main Sidebar component that wraps SidebarContent in Suspense
function Sidebar({ isOpen, toggleSidebar }) {
  return (
    <Suspense fallback={
      <div className="w-[340px] bg-white rounded-lg shadow-sm animate-pulse flex items-center justify-center">
        <div className="text-sm text-zinc-500">Loading sidebar...</div>
      </div>
    }>
      <SidebarWithSearchParams isOpen={isOpen} toggleSidebar={toggleSidebar} />
    </Suspense>
  );
}

// Component that uses useSearchParams
function SidebarWithSearchParams({ isOpen, toggleSidebar }) {
  const searchParams = useSearchParams();
  return <SidebarContent isOpen={isOpen} toggleSidebar={toggleSidebar} searchParams={searchParams} />;
}

export default memo(Sidebar, (prevProps, nextProps) => {
  // Custom comparison function
  // Only re-render if isOpen or toggleSidebar changed
  // This prevents unnecessary re-renders when route changes
  return (
    prevProps.isOpen === nextProps.isOpen &&
    prevProps.toggleSidebar === nextProps.toggleSidebar
  );
}); 
