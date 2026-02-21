'use client';

import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';

const ThemeContext = createContext();

export const fontPairs = {
  inter: {
    name: 'Inter + JetBrains Mono',
    sans: 'Inter',
    mono: 'JetBrains Mono',
    description: 'Modern & Technical',
  },
  roboto: {
    name: 'Roboto + Roboto Mono',
    sans: 'Roboto',
    mono: 'Roboto Mono',
    description: 'Material Design & Versatile',
  },
  sourceSans: {
    name: 'Lato + Space Mono',
    sans: 'Lato',
    mono: 'Space Mono',
    description: 'Balanced & Readable',
  },
  openSans: {
    name: 'Open Sans + Inconsolata',
    sans: 'Open Sans',
    mono: 'Inconsolata',
    description: 'Compact & Space-Efficient',
  },
  manrope: {
    name: 'Manrope + Roboto Mono',
    sans: 'Manrope',
    mono: 'Roboto Mono',
    description: 'Premium & Ultra-Modern',
  },
};

export const themes = {
  blue: {
    name: 'Blue',
    primary: '#3b82f6',
    primaryRgb: '59, 130, 246',
    secondary: '#60a5fa',
    dark: '#2563eb',
    light: '#eff6ff',
    textClass: 'text-blue-600',
    bgClass: 'bg-blue-500',
    borderClass: 'border-blue-500',
    hoverBgClass: 'hover:bg-blue-600',
    hoverTextClass: 'hover:text-blue-700',
    gradientClass: 'bg-gradient-to-r from-blue-500 to-blue-600',
    shadowClass: 'shadow-blue-500/30',
  },
  darkBlue: {
    name: 'Dark Blue',
    primary: '#2563eb',
    primaryRgb: '37, 99, 235',
    secondary: '#3b82f6',
    dark: '#1d4ed8',
    light: '#dbeafe',
    textClass: 'text-blue-700',
    bgClass: 'bg-blue-600',
    borderClass: 'border-blue-600',
    hoverBgClass: 'hover:bg-blue-700',
    hoverTextClass: 'hover:text-blue-800',
    gradientClass: 'bg-gradient-to-r from-blue-600 to-blue-700',
    shadowClass: 'shadow-blue-600/30',
  },
  purple: {
    name: 'Purple',
    primary: '#4e13f6',
    primaryRgb: '78, 19, 246',
    secondary: '#7c3aed',
    dark: '#3b0fa8',
    light: '#f3e8ff',
    textClass: 'text-purple-600',
    bgClass: 'bg-purple-500',
    borderClass: 'border-purple-500',
    hoverBgClass: 'hover:bg-purple-600',
    hoverTextClass: 'hover:text-purple-700',
    gradientClass: 'bg-gradient-to-r from-purple-500 to-purple-600',
    shadowClass: 'shadow-purple-500/30',
  },
  indigo: {
    name: 'Indigo',
    primary: '#6072f8',
    primaryRgb: '96, 114, 248',
    secondary: '#6072f8',
    dark: '#6072f8',
    light: '#6072f8',
    textClass: 'text-indigo-600',
    bgClass: 'bg-indigo-500',
    borderClass: 'border-indigo-500',
    hoverBgClass: 'hover:bg-indigo-600',
    hoverTextClass: 'hover:text-indigo-700',
    gradientClass: 'bg-[#6072f8]',
    shadowClass: 'shadow-indigo-500/30',
  },
  orange: {
    name: 'Orange',
    primary: '#f97316',
    primaryRgb: '249, 115, 22',
    secondary: '#fb923c',
    dark: '#ea580c',
    light: '#fff7ed',
    textClass: 'text-orange-600',
    bgClass: 'bg-orange-500',
    borderClass: 'border-orange-500',
    hoverBgClass: 'hover:bg-orange-600',
    hoverTextClass: 'hover:text-orange-700',
    gradientClass: 'bg-gradient-to-r from-orange-500 to-amber-600',
    shadowClass: 'shadow-orange-500/30',
  },
};

export function ThemeProvider({ children }) {
  const [currentTheme, setCurrentTheme] = useState('darkBlue');
  const [currentFont, setCurrentFont] = useState('inter');
  const [hasResolvedPreferences, setHasResolvedPreferences] = useState(false);

  // Hydrate theme from localStorage after mount (handles SSR default)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const storedTheme = localStorage.getItem('tradingDashboardTheme');
      if (storedTheme && themes[storedTheme]) {
        setCurrentTheme(storedTheme);
      } else if (!storedTheme) {
        localStorage.setItem('tradingDashboardTheme', 'darkBlue');
        localStorage.setItem('tradingDashboardThemePalette', JSON.stringify(themes.darkBlue));
      }

      const storedFont = localStorage.getItem('tradingDashboardFont');
      if (storedFont && fontPairs[storedFont] && storedFont !== 'ibm') {
        setCurrentFont(storedFont);
      } else if (storedFont === 'ibm') {
        localStorage.setItem('tradingDashboardFont', 'inter');
      }
    } catch (error) {
      console.warn('Unable to read theme from localStorage:', error);
    } finally {
      setHasResolvedPreferences(true);
    }
  }, []);

  // Apply CSS custom properties when theme changes
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const theme = themes[currentTheme];
    if (!theme) return;

    const root = document.documentElement;

    // Convert secondary color to RGB
    const hexToRgb = (hex) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '96, 165, 250';
    };
    
    root.style.setProperty('--theme-primary', theme.primary);
    root.style.setProperty('--theme-primary-rgb', theme.primaryRgb);
    root.style.setProperty('--theme-secondary', theme.secondary);
    root.style.setProperty('--theme-secondary-rgb', hexToRgb(theme.secondary));
    root.style.setProperty('--theme-dark', theme.dark);
    root.style.setProperty('--theme-light', theme.light);
    root.setAttribute('data-theme', currentTheme);

    if (typeof window !== 'undefined' && hasResolvedPreferences) {
      try {
        localStorage.setItem('tradingDashboardTheme', currentTheme);
        localStorage.setItem('tradingDashboardThemePalette', JSON.stringify(theme));
      } catch (error) {
        console.warn('Unable to persist theme preference:', error);
      }
    }
  }, [currentTheme, hasResolvedPreferences]);

  // Apply CSS custom properties when font changes
  useEffect(() => {
    const fontPair = fontPairs[currentFont];
    if (fontPair && typeof document !== 'undefined') {
      // Map font names to CSS variables defined in layout.jsx
      const fontVarMap = {
        'Inter': 'var(--font-inter)',
        'JetBrains Mono': 'var(--font-jetbrains-mono)',
        'Roboto': 'var(--font-roboto)',
        'Roboto Mono': 'var(--font-roboto-mono)',
        'Lato': 'var(--font-lato)',
        'Space Mono': 'var(--font-space-mono)',
        'Open Sans': 'var(--font-open-sans)',
        'Inconsolata': 'var(--font-inconsolata)',
        'Manrope': 'var(--font-manrope)',
      };
      
      const sansVar = fontVarMap[fontPair.sans] || `'${fontPair.sans}'`;
      const monoVar = fontVarMap[fontPair.mono] || `'${fontPair.mono}'`;
      
      // Set CSS custom properties on root element
      document.documentElement.style.setProperty('--font-sans', `${sansVar}, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`);
      document.documentElement.style.setProperty('--font-mono', `${monoVar}, 'Courier New', monospace`);
      
      // Apply letter spacing for premium fonts (Manrope)
      if (currentFont === 'manrope') {
        document.documentElement.style.setProperty('--letter-spacing-tight', '-0.01em');
        document.documentElement.style.setProperty('--letter-spacing-tighter', '-0.02em');
      } else {
        document.documentElement.style.setProperty('--letter-spacing-tight', 'normal');
        document.documentElement.style.setProperty('--letter-spacing-tighter', 'normal');
      }
      
      // Add data attribute for additional CSS targeting (this is key for CSS specificity)
      document.documentElement.setAttribute('data-font', currentFont);
      document.documentElement.classList.add('font-switched');
      
      // Apply font-family directly to html and body elements
      document.documentElement.style.fontFamily = `var(--font-sans)`;
      if (document.body) {
        document.body.style.fontFamily = `var(--font-sans)`;
      }
      
      // Force reflow to ensure font changes are applied immediately
      void document.documentElement.offsetHeight;
      
      // Apply fonts after a short delay to ensure DOM is fully ready
      setTimeout(() => {
        // Re-apply to html and body to ensure it sticks
        document.documentElement.style.fontFamily = `var(--font-sans)`;
        if (document.body) {
          document.body.style.fontFamily = `var(--font-sans)`;
        }
        
        // Force another reflow
        void document.documentElement.offsetHeight;
      }, 0);
      
      // Use a MutationObserver to apply fonts to dynamically added elements
      // This ensures fonts apply to new content as well
      if (!window.__fontObserver) {
        window.__fontObserver = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === 1 && node instanceof HTMLElement) {
                // Skip monospace elements
                if (!node.classList.contains('font-mono') && 
                    !node.classList.contains('font-mono-numeric') &&
                    !node.classList.contains('price') &&
                    !node.classList.contains('amount') &&
                    !node.classList.contains('percentage')) {
                  node.style.fontFamily = `var(--font-sans)`;
                }
              }
            });
          });
        });
        
        window.__fontObserver.observe(document.body, {
          childList: true,
          subtree: true
        });
      }
    }
  }, [currentFont]);

  useEffect(() => {
    if (!hasResolvedPreferences || typeof window === 'undefined') return;
    try {
      localStorage.setItem('tradingDashboardFont', currentFont);
    } catch (error) {
      console.warn('Unable to persist font preference:', error);
    }
  }, [currentFont, hasResolvedPreferences]);

  // ✅ Memoize changeTheme function to prevent re-renders
  const changeTheme = useCallback((themeName) => {
    if (themes[themeName]) {
      setCurrentTheme(themeName);
    }
  }, []); // No dependencies - function never changes

  // ✅ Memoize changeFont function to prevent re-renders
  const changeFont = useCallback((fontName) => {
    if (fontPairs[fontName]) {
      setCurrentFont(fontName);
    }
  }, []);

  // ✅ Memoize theme and font objects
  const theme = useMemo(() => themes[currentTheme], [currentTheme]);
  const fontPair = useMemo(() => fontPairs[currentFont], [currentFont]);

  // ✅ Memoize entire context value to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => ({ 
      currentTheme, 
      theme, 
      changeTheme, 
      themes,
      currentFont,
      fontPair,
      changeFont,
      fontPairs
    }),
    [currentTheme, theme, changeTheme, currentFont, fontPair, changeFont] // Only recreate when these change
  );

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

