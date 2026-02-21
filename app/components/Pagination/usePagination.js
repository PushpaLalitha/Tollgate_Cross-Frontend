/**
 * usePagination Hook
 * 
 * Custom hook for managing pagination logic including:
 * - Page range calculation with smart ellipsis
 * - Boundary handling
 * - Progress calculation
 * 
 * @param {number} totalItems - Total number of items
 * @param {number} itemsPerPage - Number of items per page
 * @param {number} currentPage - Current active page (1-indexed)
 * @param {number} siblingCount - Number of pages to show on each side of current page
 * @returns {object} Pagination state and helpers
 */

import { useMemo } from 'react';

const DOTS = '...';

/**
 * Generate range of numbers
 */
const range = (start, end) => {
  const length = end - start + 1;
  return Array.from({ length }, (_, idx) => idx + start);
};

/**
 * Custom hook for pagination logic
 */
export const usePagination = ({
  totalItems,
  itemsPerPage,
  currentPage,
  siblingCount = 1,
}) => {
  const paginationRange = useMemo(() => {
    // Calculate total page count
    const totalPageCount = Math.ceil(totalItems / itemsPerPage);

    // Pages to show: first + last + current + siblings + 2 * DOTS
    const totalPageNumbers = siblingCount + 5;

    /*
      Case 1: If total pages is less than the page numbers we want to show
      Return the range [1..totalPageCount]
    */
    if (totalPageNumbers >= totalPageCount) {
      return range(1, totalPageCount);
    }

    // Calculate left and right sibling index
    const leftSiblingIndex = Math.max(currentPage - siblingCount, 1);
    const rightSiblingIndex = Math.min(
      currentPage + siblingCount,
      totalPageCount
    );

    /*
      We do not show dots if there is just one page number to be inserted
      between the extremes of sibling and the page limits i.e 1 and totalPageCount.
      Hence we are using leftSiblingIndex > 2 and rightSiblingIndex < totalPageCount - 2
    */
    const shouldShowLeftDots = leftSiblingIndex > 2;
    const shouldShowRightDots = rightSiblingIndex < totalPageCount - 2;

    const firstPageIndex = 1;
    const lastPageIndex = totalPageCount;

    /*
      Case 2: No left dots to show, but rights dots to be shown
      Example: 1 2 3 4 5 ... 24
    */
    if (!shouldShowLeftDots && shouldShowRightDots) {
      const leftItemCount = 3 + 2 * siblingCount;
      const leftRange = range(1, leftItemCount);

      return [...leftRange, DOTS, totalPageCount];
    }

    /*
      Case 3: No right dots to show, but left dots to be shown
      Example: 1 ... 20 21 22 23 24
    */
    if (shouldShowLeftDots && !shouldShowRightDots) {
      const rightItemCount = 3 + 2 * siblingCount;
      const rightRange = range(
        totalPageCount - rightItemCount + 1,
        totalPageCount
      );

      return [firstPageIndex, DOTS, ...rightRange];
    }

    /*
      Case 4: Both left and right dots to be shown
      Example: 1 ... 4 5 6 7 8 ... 24
    */
    if (shouldShowLeftDots && shouldShowRightDots) {
      const middleRange = range(leftSiblingIndex, rightSiblingIndex);
      return [firstPageIndex, DOTS, ...middleRange, DOTS, lastPageIndex];
    }
  }, [totalItems, itemsPerPage, currentPage, siblingCount]);

  // Calculate total pages
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  // Calculate progress percentage for progress bar
  const progressPercentage = totalPages > 0 ? (currentPage / totalPages) * 100 : 0;

  // Calculate item range being displayed
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  return {
    paginationRange,
    totalPages,
    progressPercentage,
    startItem,
    endItem,
    DOTS,
  };
};

export default usePagination;

