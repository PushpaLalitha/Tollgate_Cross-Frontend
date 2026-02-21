/**
 * ============================================
 * USE DEBOUNCE HOOK
 * ============================================
 * 
 * Delays updating a value until user stops typing for specified delay.
 * Prevents excessive re-renders and expensive calculations during user input.
 * 
 * Usage:
 * const [searchInput, setSearchInput] = useState('');
 * const debouncedSearch = useDebounce(searchInput, 300);
 * 
 * // Use debouncedSearch in filters, not searchInput
 * const filteredData = useMemo(() => {
 *   return data.filter(item => item.name.includes(debouncedSearch));
 * }, [data, debouncedSearch]);
 * 
 * Performance:
 * - Without debounce: Filter runs 10+ times while typing "hello"
 * - With debounce: Filter runs once, 300ms after user stops typing
 */

'use client';

import { useState, useEffect } from 'react';

/**
 * Debounce hook that delays updating a value
 * @param {any} value - The value to debounce
 * @param {number} delay - Delay in milliseconds (default: 300ms)
 * @returns {any} The debounced value
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    // Set a timeout to update debounced value after delay
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Cleanup: clear timeout if value changes before delay expires
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

