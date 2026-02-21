'use client';

/**
 * Pagination Component
 * 
 * A fully-featured, theme-aware pagination component with:
 * - Smart page range display with ellipsis
 * - Configurable items per page
 * - Progress bar visualization
 * - Keyboard navigation support
 * - Accessibility features
 * - Responsive design
 * - Dynamic theming
 * 
 * @component
 */

import { useState, useEffect, useCallback } from 'react';
import { MdChevronLeft, MdChevronRight, MdKeyboardArrowDown } from 'react-icons/md';
import { usePagination } from './usePagination';
import styles from './Pagination.module.css';

/**
 * @typedef {Object} PaginationProps
 * @property {number} totalItems - Total number of items to paginate
 * @property {number} [itemsPerPage=10] - Number of items per page
 * @property {number} [currentPage=1] - Current active page (1-indexed)
 * @property {function} onPageChange - Callback when page changes (page) => void
 * @property {function} [onItemsPerPageChange] - Callback when items per page changes
 * @property {number[]} [itemsPerPageOptions] - Available options for items per page
 * @property {boolean} [showProgressBar=true] - Whether to show progress bar
 * @property {number} [siblingCount=1] - Number of pages to show on each side of current
 * @property {boolean} [showItemRange=false] - Show "Showing X-Y of Z items"
 * @property {string} [className] - Additional CSS classes
 */

const Pagination = ({
  totalItems,
  itemsPerPage = 10,
  currentPage = 1,
  onPageChange,
  onItemsPerPageChange,
  itemsPerPageOptions = [10, 20, 50, 100],
  showProgressBar = true,
  siblingCount = 1,
  showItemRange = false,
  className = '',
}) => {
  // State for items per page dropdown
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isChangingPage, setIsChangingPage] = useState(false);

  // Get pagination logic from custom hook
  const {
    paginationRange,
    totalPages,
    progressPercentage,
    startItem,
    endItem,
    DOTS,
  } = usePagination({
    totalItems,
    itemsPerPage,
    currentPage,
    siblingCount,
  });

  // Handle page change with debounce protection
  const handlePageChange = useCallback((page) => {
    if (isChangingPage || page === currentPage || page < 1 || page > totalPages) {
      return;
    }

    setIsChangingPage(true);
    onPageChange(page);

    // Reset debounce after animation
    setTimeout(() => setIsChangingPage(false), 300);
  }, [currentPage, totalPages, onPageChange, isChangingPage]);

  // Handle items per page change
  const handleItemsPerPageChange = (newItemsPerPage) => {
    setIsDropdownOpen(false);
    if (onItemsPerPageChange) {
      onItemsPerPageChange(newItemsPerPage);
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isDropdownOpen) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePageChange(currentPage - 1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          handlePageChange(currentPage + 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentPage, handlePageChange, isDropdownOpen]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setIsDropdownOpen(false);
    if (isDropdownOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [isDropdownOpen]);

  // Don't render if no pages
  if (totalPages === 0 || !paginationRange) {
    return null;
  }

  // Check if we're at boundaries
  const isFirstPage = currentPage === 1;
  const isLastPage = currentPage === totalPages;

  return (
    <div className={`${styles.paginationWrapper} ${className}`}>
      {/* Main pagination controls */}
      <div className={styles.paginationContainer}>
        {/* Item range display on the left */}
        {showItemRange && totalItems > 0 && (
          <div className={styles.itemRange}>
            Showing <span className={styles.rangeHighlight}>{startItem}-{endItem}</span> of{' '}
            <span className={styles.rangeHighlight}>{totalItems}</span> records
          </div>
        )}

        {/* Pagination controls on the right */}
        <div className={styles.pageNumbers}>
          {/* Previous button */}
          <button
            className={`${styles.navButton} ${isFirstPage ? styles.disabled : ''}`}
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={isFirstPage}
            aria-label="Previous page"
            title="Previous page"
          >
            <MdChevronLeft size={16} />
          </button>

          {/* Page numbers */}
          {paginationRange.map((pageNumber, index) => {
            // Render ellipsis
            if (pageNumber === DOTS) {
              return (
                <span
                  key={`dots-${index}`}
                  className={styles.dots}
                  aria-hidden="true"
                >
                  ...
                </span>
              );
            }

            // Render page number
            const isActive = pageNumber === currentPage;
            return (
              <button
                key={pageNumber}
                className={`${styles.pageButton} ${isActive ? styles.active : ''}`}
                onClick={() => handlePageChange(pageNumber)}
                aria-label={`Page ${pageNumber}`}
                aria-current={isActive ? 'page' : undefined}
                title={`Go to page ${pageNumber}`}
              >
                {pageNumber}
              </button>
            );
          })}

          {/* Next button */}
          <button
            className={`${styles.navButton} ${isLastPage ? styles.disabled : ''}`}
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={isLastPage}
            aria-label="Next page"
            title="Next page"
          >
            <MdChevronRight size={16} />
          </button>

          {/* Items per page selector - optional */}
          {onItemsPerPageChange && (
            <div className={styles.itemsPerPageContainer}>
              <button
                className={styles.itemsPerPageButton}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDropdownOpen(!isDropdownOpen);
                }}
                aria-label="Items per page"
                aria-expanded={isDropdownOpen}
                aria-haspopup="listbox"
              >
                <span className={styles.itemsPerPageText}>
                  {itemsPerPage} / page
                </span>
                <MdKeyboardArrowDown
                  size={16}
                  className={`${styles.dropdownIcon} ${isDropdownOpen ? styles.open : ''}`}
                />
              </button>

              {/* Dropdown menu */}
              {isDropdownOpen && (
                <div
                  className={styles.dropdown}
                  role="listbox"
                  aria-label="Select items per page"
                >
                  {itemsPerPageOptions.map((option) => (
                    <button
                      key={option}
                      className={`${styles.dropdownItem} ${
                        option === itemsPerPage ? styles.selected : ''
                      }`}
                      onClick={() => handleItemsPerPageChange(option)}
                      role="option"
                      aria-selected={option === itemsPerPage}
                    >
                      {option} per page
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {showProgressBar && totalPages > 1 && (
        <div className={styles.progressBarContainer} aria-hidden="true">
          <div className={styles.progressBarTrack}>
            <div
              className={styles.progressBarFill}
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Pagination;

