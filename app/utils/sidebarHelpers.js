/**
 * ============================================
 * SIDEBAR ACTIVE STATE HELPERS
 * ============================================
 * 
 * Determines hierarchical active states for nested sidebar menu items.
 * Uses 3-level system:
 * - Level 3 (Primary): Direct clicked item - Full gradient
 * - Level 2 (Secondary): Parent dropdown - Light gradient + border
 * - Level 1 (Tertiary): Grandparent - Very light gradient + thin border
 */

/**
 * Determines the active state level for a menu item based on current pathname
 * @param {Object} item - Menu item object
 * @param {string} pathname - Current route pathname
 * @returns {Object} { isActive: boolean, level: number }
 */
export function getActiveStateLevel(item, pathname) {
  // Level 3: Direct match (final clicked item)
  if (item.href === pathname) {
    return { isActive: true, level: 3 };
  }

  // Level 2: Has submenu with active nested item
  if (item.hasNested && item.nested) {
    const hasActiveNested = item.nested.some(nested => nested.href === pathname);
    if (hasActiveNested) {
      return { isActive: true, level: 2 };
    }
  }

  // Level 1: Has submenu with active child (including nested)
  if (item.hasSubmenu && item.submenu) {
    for (const subItem of item.submenu) {
      // Check if submenu item is directly active
      if (subItem.href === pathname) {
        return { isActive: true, level: 1 };
      }
      
      // Check if submenu has active nested item
      if (subItem.hasNested && subItem.nested) {
        const hasActiveNested = subItem.nested.some(nested => nested.href === pathname);
        if (hasActiveNested) {
          return { isActive: true, level: 1 };
        }
      }
    }
  }

  // Not active
  return { isActive: false, level: 0 };
}

/**
 * Get CSS class name based on active level
 * @param {number} level - Active level (1, 2, or 3)
 * @returns {string} CSS class name
 */
export function getActiveClassName(level) {
  switch (level) {
    case 3: return 'primaryActive';
    case 2: return 'secondaryActive';
    case 1: return 'tertiaryActive';
    default: return '';
  }
}

