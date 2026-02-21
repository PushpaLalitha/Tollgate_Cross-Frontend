import { getFeatureIcon } from './featureIcons';

/**
 * ============================================
 * FEATURE LABELS - Complete Route Mapping
 * ============================================
 * Maps URL segments (kebab-case) to human-readable labels (Title Case)
 * Covers ALL sidebar routes, submenus, and nested menus
 */
const FEATURE_LABELS = {
  // Main features
  'dashboard': 'Dashboard',
  'analytics': 'Analytics',
  // 'agent-activity': 'Agent Activity', // REMOVED
  'accounts': 'Accounts',
  'single-spread-agent': 'Single Spread Agent',
  'spread-num-den-v4': 'Spread Num-Den V4',
  'oco-grid-agent': 'OCO Grid Agent',
  'oco-num-spread-v3': 'OCO Num Spread v3',
  'summary-report': 'Summary Report',
  'total-investment-apy': 'Total Investment APY',
  'agents': 'Agents',
  // 'active-binance-ledger': 'Active Binance Ledger', // REMOVED
  // 'active-bybit-ledger': 'Active Bybit Ledger', // REMOVED
  // 'inactive-binance-ledger': 'Inactive Binance Ledger', // REMOVED
  // 'inactive-bybit-ledger': 'Inactive Bybit Ledger', // REMOVED
  'other-ledger': 'Other Ledger',
  'settings': 'Settings',
  
  // Account actions
  'add-account': 'Add Account',
  'add-tip-wallet': 'Add Tip Wallet',
  
  // Generic actions (used in multiple contexts)
  'add': 'Add',
  'active-ledger': 'Active Ledger',
  'inactive-ledger': 'Inactive Ledger',
  'transactions': 'Transactions',
  'order-book': 'Order Book',
  'view': 'View',
  
  // Agent types (under Agents menu)
  'active': 'Active Agents',
  'active-dual': 'Active Dual Agents',
  'active-grid': 'Active Grid Agents',
  'inactive': 'Inactive Agents',
  
  // Trading types (USDM, Spot, CoinM - context-dependent labels)
  'usdm': 'USDM Ledger',
  'spot': 'Spot Ledger',
  'coinm': 'CoinM Ledger',
  'linear': 'Linear Ledger',
  'inverse': 'Inverse Ledger',
  
  // Trading directions
  'selling': 'Selling Agents',
  'buying': 'Buying Agents',
  
  // Other ledger types
  'agent': 'Agent Ledger',
  'accounts': 'Accounts Ledger',
  
  // Specific ledger labels for better context
  'add-oco-v3': 'Add OCO Num Spread V3',
  'active-oco-v3': 'Active OCO Num Spread V3 Ledger',
  'inactive-oco-v3': 'Inactive OCO Num Spread V3 Ledger',
  'add-num-den': 'Add Num-Den Spread Agent',
  'active-num-den': 'Active Num-Den Spread Ledger',
  'inactive-num-den': 'Inactive Num-Den Spread Ledger',
  'add-oco-grid': 'Add OCO Grid Agent',
  'oco-grid-order-book': 'OCO Grid Order Book',
  'active-oco-grid': 'Active OCO Grid Ledger',
  'inactive-oco-grid': 'Inactive OCO Grid Ledger',
  'add-summary-report': 'Add Summary Report',
  'view-summary-reports': 'View Summary Reports',
  'add-total-investment': 'Add Total Investment APY',
  'volume-rtps-report': 'Volume RTPS Report',
  'pnl-strategy': 'PnL Strategy',
  'pnl-strategy-active': 'Active Strategies',
  'pnl-strategy-inactive': 'Inactive Strategies',
  'add-pnl-strategy': 'Add PnL Strategy',
  'edit': 'Edit Strategy',
    
  // ============================================
  // REMOVED: Binance & Bybit Ledger Labels
  // ============================================
  // 'active-usdm': 'Active USDM Ledger',
  // 'active-spot': 'Active Spot Ledger',
  // 'active-coinm': 'Active CoinM Ledger',
  // 'active-selling-usdm': 'Active UsdM Sell Agents',
  // 'active-buying-usdm': 'Active UsdM Buy Agents',
  // 'active-selling-spot': 'Active Spot Sell Agents',
  // 'active-buying-spot': 'Active Spot Buy Agents',
  // 'active-selling-coinm': 'Active CoinM Sell Agents',
  // 'active-buying-coinm': 'Active CoinM Buy Agents',
  // 'active-bybit-linear': 'Active Bybit Linear',
  // 'active-bybit-spot': 'Active Bybit Spot',
  // 'active-bybit-inverse': 'Active Bybit Inverse',
  // 'active-selling-bybit-linear': 'Active Bybit Linear Sell',
  // 'active-buying-bybit-linear': 'Active Bybit Linear Buy',
  // 'active-selling-bybit-spot': 'Active Bybit Spot Sell',
  // 'active-buying-bybit-spot': 'Active Bybit Spot Buy',
  // 'active-selling-bybit-inverse': 'Active Bybit Inverse Sell',
  // 'active-buying-bybit-inverse': 'Active Bybit Inverse Buy',
  // 'inactive-usdm': 'Inactive USDM Ledger',
  // 'inactive-spot': 'Inactive SPOT Ledger',
  // 'inactive-coinm': 'Inactive CoinM Ledger',
  // 'inactive-selling-usdm': 'Inactive UsdM Sell',
  // 'inactive-buying-usdm': 'Inactive UsdM Buy',
  // 'inactive-selling-spot': 'Inactive Spot Sell',
  // 'inactive-buying-spot': 'Inactive Spot Buy',
  // 'inactive-selling-coinm': 'Inactive CoinM Sell',
  // 'inactive-buying-coinm': 'Inactive CoinM Buy',
  // 'inactive-bybit-linear': 'Inactive Bybit Linear',
  // 'inactive-bybit-spot': 'Inactive Bybit Spot',
  // 'inactive-bybit-inverse': 'Inactive Bybit Inverse',
  // 'inactive-selling-bybit-linear': 'Inactive Bybit Linear Sell',
  // 'inactive-buying-bybit-linear': 'Inactive Bybit Linear Buy',
  // 'inactive-selling-bybit-spot': 'Inactive Bybit Spot Sell',
  // 'inactive-buying-bybit-spot': 'Inactive Bybit Spot Buy',
  // 'inactive-selling-bybit-inverse': 'Inactive Bybit Inverse Sell',
  // 'inactive-buying-bybit-inverse': 'Inactive Bybit Inverse Buy',
  
  // Other ledger types
  'agent-ledger': 'Agent Ledger',
  'accounts-ledger': 'Accounts Ledger',
};

/**
 * ============================================
 * MENU HIERARCHY - Complete Parent-Child Mapping
 * ============================================
 * Maps child routes to their parent routes to build correct breadcrumb paths
 * Handles multi-level nesting (up to 4 levels deep)
 * 
 * Format: 'child-route': ['immediate-parent', 'grandparent', ...]
 * Note: For multi-parent routes (e.g., 'usdm' under both active/inactive), 
 *       the context is determined by the actual URL path
 */
const MENU_HIERARCHY = {
  // ============================================
  // LEVEL 2: Accounts submenu
  // ============================================
  'add-account': ['accounts'],
  'add-tip-wallet': ['accounts'],
  
  // ============================================
  // LEVEL 2-3: Single Spread Agent → OCO Num Spread v3
  // ============================================
  'oco-num-spread-v3': ['single-spread-agent'],
  'add-oco-v3': ['oco-num-spread-v3', 'single-spread-agent'],
  'active-oco-v3': ['oco-num-spread-v3', 'single-spread-agent'],
  'inactive-oco-v3': ['oco-num-spread-v3', 'single-spread-agent'],
  // Note: 'transactions' is a dynamic route /transactions/[botName], not a parent route
  // The bot name becomes the last breadcrumb item automatically
  
  // ============================================
  // LEVEL 2-3: Spread Num-Den V4 (self-nested structure)
  // ============================================
  // Note: 'add', 'active-ledger', 'inactive-ledger' can be used in multiple contexts
  // The parent is determined by the actual URL path
  // Note: 'transactions' is a dynamic route /transactions/[botName], not a parent route
  
  // ============================================
  // LEVEL 2: OCO Grid Agent submenu
  // ============================================
  'add-oco-grid': ['oco-grid-agent'],
  'oco-grid-order-book': ['oco-grid-agent'],
  'active-oco-grid': ['oco-grid-agent'],
  'inactive-oco-grid': ['oco-grid-agent'],
  
  // ============================================
  // LEVEL 2: Summary Report submenu
  // ============================================
  'add-summary-report': ['summary-report'],
  'view-summary-reports': ['summary-report'],
  
  // ============================================
  // LEVEL 2: PnL Strategy submenu
  // ============================================
  'pnl-strategy-active': ['pnl-strategy'],
  'pnl-strategy-inactive': ['pnl-strategy'],
  'add-pnl-strategy': ['pnl-strategy'],
  
  // ============================================
  // LEVEL 2: Total Investment APY submenu
  // ============================================
  'add-total-investment': ['total-investment-apy'],
  
  // ============================================
  // LEVEL 2: Analytics submenu
  // ============================================
  'volume-rtps-report': ['analytics'],
  
  // ============================================
  // LEVEL 2: Agents submenu
  // ============================================
  'active': ['agents'],
  'active-dual': ['agents'],
  'active-grid': ['agents'],
  'inactive': ['agents'],
  
  // ============================================
  // REMOVED: Binance & Bybit Ledger Hierarchies
  // ============================================
  // 'active-usdm': ['active-binance-ledger'],
  // 'active-selling-usdm': ['active-usdm', 'active-binance-ledger'],
  // 'active-buying-usdm': ['active-usdm', 'active-binance-ledger'],
  // 'active-spot': ['active-binance-ledger'],
  // 'active-selling-spot': ['active-spot', 'active-binance-ledger'],
  // 'active-buying-spot': ['active-spot', 'active-binance-ledger'],
  // 'active-coinm': ['active-binance-ledger'],
  // 'active-selling-coinm': ['active-coinm', 'active-binance-ledger'],
  // 'active-buying-coinm': ['active-coinm', 'active-binance-ledger'],
  // 'active-bybit-linear': ['active-bybit-ledger'],
  // 'active-selling-bybit-linear': ['active-bybit-linear', 'active-bybit-ledger'],
  // 'active-buying-bybit-linear': ['active-bybit-linear', 'active-bybit-ledger'],
  // 'active-bybit-spot': ['active-bybit-ledger'],
  // 'active-selling-bybit-spot': ['active-bybit-spot', 'active-bybit-ledger'],
  // 'active-buying-bybit-spot': ['active-bybit-spot', 'active-bybit-ledger'],
  // 'active-bybit-inverse': ['active-bybit-ledger'],
  // 'active-selling-bybit-inverse': ['active-bybit-inverse', 'active-bybit-ledger'],
  // 'active-buying-bybit-inverse': ['active-bybit-inverse', 'active-bybit-ledger'],
  // 'inactive-usdm': ['inactive-binance-ledger'],
  // 'inactive-selling-usdm': ['inactive-usdm', 'inactive-binance-ledger'],
  // 'inactive-buying-usdm': ['inactive-usdm', 'inactive-binance-ledger'],
  // 'inactive-spot': ['inactive-binance-ledger'],
  // 'inactive-selling-spot': ['inactive-spot', 'inactive-binance-ledger'],
  // 'inactive-buying-spot': ['inactive-spot', 'inactive-binance-ledger'],
  // 'inactive-coinm': ['inactive-binance-ledger'],
  // 'inactive-selling-coinm': ['inactive-coinm', 'inactive-binance-ledger'],
  // 'inactive-buying-coinm': ['inactive-coinm', 'inactive-binance-ledger'],
  // 'inactive-bybit-linear': ['inactive-bybit-ledger'],
  // 'inactive-selling-bybit-linear': ['inactive-bybit-linear', 'inactive-bybit-ledger'],
  // 'inactive-buying-bybit-linear': ['inactive-bybit-linear', 'inactive-bybit-ledger'],
  // 'inactive-bybit-spot': ['inactive-bybit-ledger'],
  // 'inactive-selling-bybit-spot': ['inactive-bybit-spot', 'inactive-bybit-ledger'],
  // 'inactive-buying-bybit-spot': ['inactive-bybit-spot', 'inactive-bybit-ledger'],
  // 'inactive-bybit-inverse': ['inactive-bybit-ledger'],
  // 'inactive-selling-bybit-inverse': ['inactive-bybit-inverse', 'inactive-bybit-ledger'],
  // 'inactive-buying-bybit-inverse': ['inactive-bybit-inverse', 'inactive-bybit-ledger'],
  
  // ============================================
  // LEVEL 2: Other Ledger submenu
  // ============================================
  'agent-ledger': ['other-ledger'],
  'accounts-ledger': ['other-ledger'],
};

/**
 * ============================================
 * GENERATE BREADCRUMBS - Advanced Hierarchical Builder
 * ============================================
 * Automatically generates breadcrumb trail from pathname with full hierarchy support
 * 
 * Features:
 * - Multi-level nesting (up to 4 levels deep)
 * - Recursive parent resolution
 * - Correct path building for all contexts
 * - Deduplication of segments
 * - Context-aware labeling
 * 
 * Example: /features/accounts/add-account
 * Returns: [
 *   { label: 'Dashboard', href: '/dashboard', icon: MdDashboard },
 *   { label: 'Accounts', href: '/features/accounts', icon: MdAccountCircle },
 *   { label: 'Add Account', href: '/features/accounts/add-account', icon: MdAdd }
 * ]
 * 
 * @param {string} pathname - Current pathname from usePathname()
 * @returns {Array} Array of breadcrumb items with label, href, and icon
 */
export function generateBreadcrumbs(pathname) {
  // Handle dashboard path
  if (pathname === '/dashboard') {
    return [{ label: 'Dashboard', href: '/dashboard', icon: getFeatureIcon('dashboard') }];
  }

  // Always start with Dashboard
  const breadcrumbs = [
    { label: 'Dashboard', href: '/dashboard', icon: getFeatureIcon('dashboard') }
  ];

  // Parse pathname and decode URL-encoded segments
  // ✅ FIX: Decode URL segments to prevent %20, %25 etc. in breadcrumb labels
  const segments = pathname.replace(/\/$/, '').split('/').filter(Boolean);
  const routeSegments = segments
    .filter(seg => seg !== 'features')
    .map(seg => {
      try {
        // Decode URL-encoded characters (e.g., %20 → space, %25 → %)
        return decodeURIComponent(seg);
      } catch {
        // If decoding fails, return original segment
        return seg;
      }
    });
  
  if (routeSegments.length === 0) {
    return breadcrumbs;
  }
  
  // Track added segments and build the path progressively
  const addedSegments = new Set(['dashboard']); // Dashboard already added
  const builtPath = []; // For URLs (keeping original encoding when needed)
  
  /**
   * Helper function to check if a segment needs encoding
   * Static routes (kebab-case) don't need encoding, dynamic params do
   * @param {string} segment - Decoded segment
   * @returns {string} Properly encoded segment for URL
   */
  function getEncodedSegment(segment) {
    // If segment contains only URL-safe characters (a-z, 0-9, -, _), don't encode
    if (/^[a-z0-9\-_]+$/i.test(segment)) {
      return segment;
    }
    // Otherwise, encode for URL (dynamic params like bot names with spaces)
    return encodeURIComponent(segment);
  }
  
  /**
   * Recursively add all parent breadcrumbs for a segment
   * @param {string} segment - The segment to add parents for (decoded)
   * @param {Array} currentPath - The current path segments (decoded)
   */
  function addParentBreadcrumbs(segment, currentPath) {
    const parents = MENU_HIERARCHY[segment];
    
    if (!parents || parents.length === 0) {
      return; // No parents, this is a top-level segment
    }
    
    // Determine which parent applies based on context
    // Check if any parent is already in the current path
    let applicableParent = parents[0]; // Default to first parent
    
    for (const parent of parents) {
      if (currentPath.includes(parent)) {
        applicableParent = parent;
        break;
      }
    }
    
    // Recursively add grandparents first (depth-first)
    if (!addedSegments.has(applicableParent)) {
      addParentBreadcrumbs(applicableParent, currentPath);
      
      // Add this parent breadcrumb
      // ✅ FIX: Use decoded label for display
      const parentLabel = FEATURE_LABELS[applicableParent] || 
        applicableParent
          .split('-')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      
      // Static routes don't need encoding
      breadcrumbs.push({
        label: parentLabel,
        href: `/features/${applicableParent}`,
        icon: getFeatureIcon(applicableParent)
      });
      
      addedSegments.add(applicableParent);
    }
  }
  
  // Process each segment in order
  routeSegments.forEach((segment) => {
    // First, add all parents if they haven't been added yet
    addParentBreadcrumbs(segment, routeSegments);
    
    // Then add the current segment
    if (!addedSegments.has(segment)) {
      // ✅ FIX: Encode only if segment has special characters (dynamic params)
      const encodedSegment = getEncodedSegment(segment);
      builtPath.push(encodedSegment);
      
      // ✅ FIX: Use properly encoded path for href
      const segmentPath = `/features/${builtPath.join('/')}`;
      
      // ✅ FIX: Use decoded segment for label display (no %20, %25, etc.)
      const label = FEATURE_LABELS[segment] || 
        segment
          .split('-')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      
      breadcrumbs.push({
        label,
        href: segmentPath,
        icon: getFeatureIcon(segment)
      });
      
      addedSegments.add(segment);
    } else {
      // Segment already added as parent, just update the path
      const encodedSegment = getEncodedSegment(segment);
      builtPath.push(encodedSegment);
    }
  });

  return breadcrumbs;
}

/**
 * ============================================
 * MEMOIZED BREADCRUMB CACHE
 * ============================================
 * Cache for generated breadcrumbs to avoid redundant computation
 * Cleared automatically when route changes
 */
const breadcrumbCache = new Map();

/**
 * Generate breadcrumbs with memoization for performance
 * @param {string} pathname - Current pathname
 * @returns {Array} Breadcrumb items array
 */
export function generateBreadcrumbsMemo(pathname) {
  if (breadcrumbCache.has(pathname)) {
    return breadcrumbCache.get(pathname);
  }
  
  const breadcrumbs = generateBreadcrumbs(pathname);
  breadcrumbCache.set(pathname, breadcrumbs);
  
  // Limit cache size to prevent memory leaks
  if (breadcrumbCache.size > 100) {
    const firstKey = breadcrumbCache.keys().next().value;
    breadcrumbCache.delete(firstKey);
  }
  
  return breadcrumbs;
}

/**
 * ============================================
 * MANUAL BREADCRUMB BUILDER
 * ============================================
 * Use this when you need full control over breadcrumb labels and paths
 * Useful for custom pages or non-sidebar routes
 * 
 * @param {Array} items - Array of items: [{ label, href, icon }]
 * @returns {Array} Formatted breadcrumb items
 * 
 * Example:
 * createBreadcrumbs([
 *   { label: 'Dashboard', href: '/' },
 *   { label: 'Custom Page', href: '/custom', icon: MdSettings }
 * ])
 */
export function createBreadcrumbs(items) {
  return items.map(item => ({
    label: item.label,
    href: item.href,
    icon: item.icon || getFeatureIcon(item.href.split('/').pop())
  }));
}

/**
 * ============================================
 * GET PAGE TITLE
 * ============================================
 * Extracts the last segment from pathname and converts to title case
 * ✅ FIX: Decodes URL-encoded segments before display
 * 
 * @param {string} pathname - Current pathname
 * @returns {string} Page title
 */
export function getPageTitle(pathname) {
  const segments = pathname.replace(/\/$/, '').split('/').filter(Boolean);
  let lastSegment = segments[segments.length - 1] || 'dashboard';
  
  // ✅ FIX: Decode URL-encoded characters for display
  try {
    lastSegment = decodeURIComponent(lastSegment);
  } catch {
    // If decoding fails, use original
  }
  
  return FEATURE_LABELS[lastSegment] || 
    lastSegment
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
}

/**
 * ============================================
 * GET PAGE SUBTITLE
 * ============================================
 * Returns a context-appropriate subtitle based on the page type
 * 
 * @param {string} pathname - Current pathname
 * @returns {string} Page subtitle
 */
export function getPageSubtitle(pathname) {
  const segments = pathname.replace(/\/$/, '').split('/').filter(Boolean);
  const lastSegment = segments[segments.length - 1] || 'dashboard';
  
  // Context-specific subtitles
  const subtitles = {
    'dashboard': 'Welcome back! Here\'s your trading overview and real-time analytics.',
    // 'agent-activity': 'Monitor real-time activity and performance of all your trading agents', // REMOVED
    'accounts': 'Manage your trading accounts and tip wallets',
    'add-account': 'Create a new trading account and configure its settings',
    'add-tip-wallet': 'Add a new tip wallet for managing your funds',
    'single-spread-agent': 'Manage and monitor single spread trading agents',
    'oco-num-spread-v3': 'Manage OCO Num Spread v3 trading agents and view their ledgers',
    'add': 'Configure a new agent with custom parameters',
    'active-ledger': 'View all active trading ledgers and performance metrics',
    'inactive-ledger': 'View all inactive trading ledgers and historical data',
    'order-book': 'Monitor order book activity and trading operations',
    'settings': 'Customize your application preferences and settings',
  };
  
  return subtitles[lastSegment] || 'View and manage your trading data';
}

/**
 * ============================================
 * VALIDATE BREADCRUMB PATH
 * ============================================
 * Checks if a breadcrumb path is valid and exists in the hierarchy
 * ✅ FIX: Handles URL-encoded segments
 * 
 * @param {string} pathname - Pathname to validate
 * @returns {boolean} True if path is valid
 */
export function isValidBreadcrumbPath(pathname) {
  if (pathname === '/') return true;
  
  const segments = pathname.replace(/\/$/, '').split('/').filter(Boolean);
  const routeSegments = segments
    .filter(seg => seg !== 'features')
    .map(seg => {
      try {
        // ✅ FIX: Decode for validation
        return decodeURIComponent(seg);
      } catch {
        return seg;
      }
    });
  
  // Check if all segments exist in FEATURE_LABELS or can be auto-generated
  return routeSegments.every(segment => {
    // Allow both kebab-case routes and dynamic params with spaces
    return FEATURE_LABELS[segment] || /^[a-z0-9\-\s]+$/i.test(segment);
  });
}

/**
 * ============================================
 * EXPORT HIERARCHY DATA (for testing/debugging)
 * ============================================
 */
export function getBreadcrumbHierarchy() {
  return {
    labels: { ...FEATURE_LABELS },
    hierarchy: { ...MENU_HIERARCHY }
  };
}

