/**
 * useDateRange Hook
 * Custom hook for managing date range state and logic
 */

import { useState, useCallback, useEffect } from 'react';
import { formatDate, parseDate, isValidRange, getQuickSelectRanges } from './dateUtils';

export const useDateRange = ({
  initialStartDate = null,
  initialEndDate = null,
  onDateChange,
  minDate = null,
  maxDate = null,
}) => {
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(initialEndDate);
  const [error, setError] = useState('');
  const [isStartOpen, setIsStartOpen] = useState(false);
  const [isEndOpen, setIsEndOpen] = useState(false);

  // Validate date range
  const validate = useCallback((start, end) => {
    if (!start && !end) {
      setError('');
      return true;
    }

    if (start && end && !isValidRange(start, end)) {
      setError('End date must be after start date');
      return false;
    }

    if (minDate && start && parseDate(start) < parseDate(minDate)) {
      setError('Start date is before minimum allowed date');
      return false;
    }

    if (maxDate && end && parseDate(end) > parseDate(maxDate)) {
      setError('End date is after maximum allowed date');
      return false;
    }

    setError('');
    return true;
  }, [minDate, maxDate]);

  // Handle start date change
  const handleStartDateChange = useCallback((date) => {
    setStartDate(date);
    validate(date, endDate);
    
    if (onDateChange) {
      onDateChange(date, endDate);
    }

    // Auto-focus end date if start is selected and end is empty
    if (date && !endDate) {
      setTimeout(() => setIsEndOpen(true), 100);
    }
  }, [endDate, validate, onDateChange]);

  // Handle end date change
  const handleEndDateChange = useCallback((date) => {
    setEndDate(date);
    validate(startDate, date);
    
    if (onDateChange) {
      onDateChange(startDate, date);
    }
  }, [startDate, validate, onDateChange]);

  // Clear both dates
  const clear = useCallback(() => {
    setStartDate(null);
    setEndDate(null);
    setError('');
    setIsStartOpen(false);
    setIsEndOpen(false);
    
    if (onDateChange) {
      onDateChange(null, null);
    }
  }, [onDateChange]);

  // Clear start date only
  const clearStart = useCallback(() => {
    setStartDate(null);
    validate(null, endDate);
    
    if (onDateChange) {
      onDateChange(null, endDate);
    }
  }, [endDate, validate, onDateChange]);

  // Clear end date only
  const clearEnd = useCallback(() => {
    setEndDate(null);
    validate(startDate, null);
    
    if (onDateChange) {
      onDateChange(startDate, null);
    }
  }, [startDate, validate, onDateChange]);

  // Apply quick select range
  const applyQuickSelect = useCallback((rangeKey) => {
    const ranges = getQuickSelectRanges();
    const range = ranges[rangeKey];
    
    if (range) {
      setStartDate(formatDate(range.start, 'input'));
      setEndDate(formatDate(range.end, 'input'));
      validate(formatDate(range.start, 'input'), formatDate(range.end, 'input'));
      
      if (onDateChange) {
        onDateChange(formatDate(range.start, 'input'), formatDate(range.end, 'input'));
      }
    }
  }, [validate, onDateChange]);

  // Get formatted display values
  const getDisplayValue = useCallback((date) => {
    return date ? formatDate(date, 'short') : '';
  }, []);

  return {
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
    applyQuickSelect,
    getDisplayValue,
    isValid: !error,
  };
};

export default useDateRange;

