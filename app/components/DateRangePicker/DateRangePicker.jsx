'use client';

/**
 * DateRangePicker Component
 * 
 * A theme-aware date range picker with:
 * - Start and end date selection
 * - Clear functionality
 * - Validation
 * - Theme integration
 * - Accessibility
 * 
 * @component
 */

import { useRef, useEffect } from 'react';
import { MdCalendarToday } from 'react-icons/md';
import { useTheme } from '../../contexts/ThemeContext';
import { useDateRange } from './useDateRange';
import { formatDate } from './dateUtils';
import styles from './DateRangePicker.module.css';

/**
 * @typedef {Object} DateRangePickerProps
 * @property {string} [startDate] - Initial start date (YYYY-MM-DD format)
 * @property {string} [endDate] - Initial end date (YYYY-MM-DD format)
 * @property {function} onDateChange - Callback: (startDate, endDate) => void
 * @property {function} [onClear] - Callback when dates are cleared
 * @property {Date} [minDate] - Minimum selectable date
 * @property {Date} [maxDate] - Maximum selectable date
 * @property {Object} [placeholder] - Custom placeholders
 * @property {boolean} [clearable=true] - Show clear buttons
 * @property {boolean} [showSeparator=true] - Show arrow between dates
 * @property {boolean} [disabled=false] - Disable the inputs
 */

const DateRangePicker = ({
  startDate: initialStartDate = null,
  endDate: initialEndDate = null,
  onDateChange,
  onClear,
  minDate = null,
  maxDate = null,
  placeholder = {
    start: 'Start Date',
    end: 'End Date',
  },
  clearable = true,
  showSeparator = false,
  disabled = false,
}) => {
  const { theme } = useTheme();
  const startInputRef = useRef(null);
  const endInputRef = useRef(null);

  const {
    startDate,
    endDate,
    error,
    isStartOpen,
    isEndOpen,
    setIsStartOpen,
    setIsEndOpen,
    handleStartDateChange,
    handleEndDateChange,
    clear,
    clearStart,
    clearEnd,
    getDisplayValue,
  } = useDateRange({
    initialStartDate,
    initialEndDate,
    onDateChange,
    minDate,
    maxDate,
  });

  // Auto-focus end date after start date is selected
  useEffect(() => {
    if (isEndOpen && endInputRef.current) {
      endInputRef.current.showPicker?.();
    }
  }, [isEndOpen]);

  // Handle clear all
  const handleClearAll = () => {
    clear();
    if (onClear) {
      onClear();
    }
  };

  return (
    <>
      <div className={styles.dateRangeContainer}>
        {/* Start Date Input */}
        <div
          className={`${styles.dateInputWrapper} ${
            startDate ? styles.hasValue : ''
          } ${error ? styles.error : ''} ${isStartOpen ? styles.focused : ''}`}
          style={{
            '--theme-primary': theme?.primary,
            '--theme-primary-rgb': theme?.primaryRgb,
          }}
        >
          <div className={styles.iconWrapper}>
            <MdCalendarToday className={styles.calendarIcon} />
          </div>

          <input
            ref={startInputRef}
            type="date"
            value={startDate || ''}
            onChange={(e) => handleStartDateChange(e.target.value)}
            onFocus={() => setIsStartOpen(true)}
            onBlur={() => setIsStartOpen(false)}
            min={minDate ? formatDate(minDate, 'input') : undefined}
            max={maxDate ? formatDate(maxDate, 'input') : undefined}
            disabled={disabled}
            className={styles.dateInput}
            aria-label="Start date"
            title={startDate ? formatDate(startDate, 'long') : placeholder.start}
          />

          {!startDate && (
            <span className={styles.placeholder}>{placeholder.start}</span>
          )}

          {startDate && clearable && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                clearStart();
              }}
              className={styles.clearButton}
              aria-label="Clear start date"
              title="Clear start date"
            >
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Separator */}
        {showSeparator && <span className={styles.separator}>→</span>}

        {/* End Date Input */}
        <div
          className={`${styles.dateInputWrapper} ${
            endDate ? styles.hasValue : ''
          } ${error ? styles.error : ''} ${isEndOpen ? styles.focused : ''}`}
          style={{
            '--theme-primary': theme?.primary,
            '--theme-primary-rgb': theme?.primaryRgb,
          }}
        >
          <div className={styles.iconWrapper}>
            <MdCalendarToday className={styles.calendarIcon} />
          </div>

          <input
            ref={endInputRef}
            type="date"
            value={endDate || ''}
            onChange={(e) => handleEndDateChange(e.target.value)}
            onFocus={() => setIsEndOpen(true)}
            onBlur={() => setIsEndOpen(false)}
            min={startDate || (minDate ? formatDate(minDate, 'input') : undefined)}
            max={maxDate ? formatDate(maxDate, 'input') : undefined}
            disabled={disabled}
            className={styles.dateInput}
            aria-label="End date"
            title={endDate ? formatDate(endDate, 'long') : placeholder.end}
          />

          {!endDate && (
            <span className={styles.placeholder}>{placeholder.end}</span>
          )}

          {endDate && clearable && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                clearEnd();
              }}
              className={styles.clearButton}
              aria-label="Clear end date"
              title="Clear end date"
            >
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>

        {/* Clear All Button - Only shows when both dates are selected */}
        {(startDate || endDate) && clearable && (
          <button
            type="button"
            onClick={handleClearAll}
            className={styles.clearAllButton}
            aria-label="Clear all dates"
            title="Clear selected dates"
          >
            <div className={styles.iconWrapper}>
              <svg
                className="w-3 h-3"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                style={{ color: theme?.primary }}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <span>Clear Dates</span>
          </button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className={styles.errorMessage}>
          <svg
            className="w-3 h-3"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          {error}
        </div>
      )}
    </>
  );
};

export default DateRangePicker;

