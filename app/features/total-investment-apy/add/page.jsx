'use client';

import { useState, useCallback, useMemo, useRef, useEffect, memo } from 'react';
import { MdAdd, MdSave, MdClose, MdCheckCircle, MdWarning, MdTrendingUp } from 'react-icons/md';
import { AutoPageHeader, ThemedButton } from '../../../components/ui';
import { api } from '@/app/api';
import { useTheme } from '@/app/contexts/ThemeContext';
import { useAlert } from '@/app/contexts/AlertContext';

/**
 * Add Total Investment & APY Form
 * 
 * A form for adding/updating investment and APY data by exchange:
 * - Binance Investment & APY
 * - Deribit Investment & APY (optional, can be 0)
 * - Combined APY
 * 
 * Features:
 * - All fields are required
 * - Allows negative values
 * - Wheel-blur protection on number inputs
 * - Theme-aware styling
 * - Real-time validation
 * - Performance optimized with React.memo, useCallback, useMemo
 * 
 * API: POST /addTotalInvestmentApy
 */

/**
 * Memoized Input component
 * Prevents unnecessary re-renders when props haven't changed
 */
const Input = memo(({ name, label, value, error, touched, onChange, onBlur, onWheel, onKeyDown, placeholder, helpText, theme }) => {
  const hasError = touched && error;
  
  return (
    <div className="space-y-2">
      <label htmlFor={name} className="block text-sm font-medium text-zinc-700">
        {label} <span className="text-red-500">*</span>
        {helpText && (
          <span className="ml-2 text-xs text-zinc-500 font-normal">
            {helpText}
          </span>
        )}
      </label>
      <input
        type="number"
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className={`
          w-full px-4 py-3 rounded-lg border transition-all
          ${hasError 
            ? 'border-red-300 focus:border-red-500 focus:ring-red-500' 
            : 'border-zinc-200 focus:border-opacity-50'
          }
          focus:outline-none focus:ring-2 focus:ring-opacity-20
          placeholder:text-zinc-400
        `}
        style={{
          borderColor: !hasError && value ? `rgba(${theme.primaryRgb}, 0.3)` : undefined,
        }}
      />
      {hasError && (
        <p className="text-sm text-red-500 flex items-center gap-1">
          <MdWarning className="w-4 h-4" />
          {error}
        </p>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default function AddTotalInvestmentApyPage() {
  const { theme } = useTheme();
  const { showSuccess, showError, showApiError } = useAlert();

  // ==================== FORM STATE ====================
  const [formData, setFormData] = useState({
    BinanceInvestment: '',
    BinanceApy: '',
    DeribitInvestment: '',
    DeribitApy: '',
    CombinedApy: '',
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Timer ref for cleanup
  const resetTimerRef = useRef(null);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  // ==================== FORM HANDLERS ====================

  /**
   * Handle input change with number validation
   * Allows negative values and up to 10 decimal places
   */
  const handleChange = useCallback((e) => {
    const { name, value } = e.target;

    // Validate number format (allow negative and decimals)
    if (value !== '' && !/^-?\d*\.?\d{0,10}$/.test(value)) {
      return; // Don't update if invalid
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear error when typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  }, [errors]);

  /**
   * Handle blur event - inline validation to avoid circular dependency
   */
  const handleBlur = useCallback((e) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    
    // Validate inline
    let error = '';
    if (!value) {
      error = 'This field is required';
    }
    setErrors(prev => ({ ...prev, [name]: error }));
  }, []);

  /**
   * Prevent wheel scroll on number inputs
   */
  const handleNumberWheel = useCallback((e) => {
    e.currentTarget.blur();
  }, []);

  /**
   * Prevent arrow key increment/decrement and 'e' character
   */
  const handleNumberKeyDown = useCallback((e) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
    }
    if (e.key === 'e' || e.key === 'E') {
      e.preventDefault();
    }
  }, []);

  /**
   * Validate entire form
   */
  const validateForm = useCallback(() => {
    const newErrors = {};

    // All fields are required
    if (!formData.BinanceInvestment) newErrors.BinanceInvestment = 'Binance Investment is required';
    if (!formData.BinanceApy) newErrors.BinanceApy = 'Binance APY is required';
    if (!formData.DeribitInvestment) newErrors.DeribitInvestment = 'Deribit Investment is required';
    if (!formData.DeribitApy) newErrors.DeribitApy = 'Deribit APY is required';
    if (!formData.CombinedApy) newErrors.CombinedApy = 'Combined APY is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [formData]);

  /**
   * Handle form submission
   * API: POST /addTotalInvestmentApy
   */
  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();

    // Clear messages
    setSuccessMessage('');
    setErrorMessage('');

    // Validate
    if (!validateForm()) {
      setErrorMessage('Please fill in all required fields');
      showError('Validation Error', 'Please fill in all required fields');
      return;
    }

    setIsSubmitting(true);

    try {
      // Convert string numbers to float
      const updatedValues = {
        BinanceInvestment: parseFloat(formData.BinanceInvestment),
        BinanceApy: parseFloat(formData.BinanceApy),
        DeribitInvestment: parseFloat(formData.DeribitInvestment),
        DeribitApy: parseFloat(formData.DeribitApy),
        CombinedApy: parseFloat(formData.CombinedApy),
      };

      const response = await api.addTotalInvestmentApy(updatedValues);

      if (response) {
        setSuccessMessage('Investment & APY Data Updated Successfully!');
        showSuccess('Success!', 'Investment & APY data has been updated successfully.');
        
        // Reset form after 2 seconds using ref for cleanup
        if (resetTimerRef.current) {
          clearTimeout(resetTimerRef.current);
        }
        resetTimerRef.current = setTimeout(() => {
          // Inline reset logic to avoid circular dependency
          setFormData({
            BinanceInvestment: '',
            BinanceApy: '',
            DeribitInvestment: '',
            DeribitApy: '',
            CombinedApy: '',
          });
          setErrors({});
          setTouched({});
          setSuccessMessage('');
          setErrorMessage('');
        }, 2000);
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      
      const errorMessage = error?.response?.data?.error || error?.message || 'Failed to update investment & APY data';
      setErrorMessage(errorMessage);
      
      // Check if it's a 404 error
      if (error.response?.status === 404) {
        showError(
          'Endpoint Not Found',
          'The API endpoint is not available. Please ensure the backend server is running and the endpoint is correctly configured.'
        );
      } else {
        showApiError(error);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, showSuccess, showError, showApiError, validateForm]);

  /**
   * Reset form
   */
  const handleReset = useCallback(() => {
    setFormData({
      BinanceInvestment: '',
      BinanceApy: '',
      DeribitInvestment: '',
      DeribitApy: '',
      CombinedApy: '',
    });
    setErrors({});
    setTouched({});
    setSuccessMessage('');
    setErrorMessage('');
  }, []);

  // ==================== MEMOIZED STYLES ====================

  /**
   * Memoize theme-based styles to prevent recreation on every render
   */
  const cardStyle = useMemo(() => ({ 
    borderColor: `rgba(${theme.primaryRgb}, 0.15)`,
    boxShadow: `0 20px 50px rgba(${theme.primaryRgb}, 0.08)`,
  }), [theme.primaryRgb]);

  const headerBorderStyle = useMemo(() => ({ 
    borderColor: `rgba(${theme.primaryRgb}, 0.15)` 
  }), [theme.primaryRgb]);

  const headerBackgroundStyle = useMemo(() => ({ 
    background: `linear-gradient(135deg, rgba(${theme.primaryRgb}, 0.1), rgba(${theme.primaryRgb}, 0.05))`,
  }), [theme.primaryRgb]);

  const dividerStyle = useMemo(() => ({ 
    borderColor: `rgba(${theme.primaryRgb}, 0.1)` 
  }), [theme.primaryRgb]);

  const sectionTitleStyle = useMemo(() => ({ 
    color: theme.primary 
  }), [theme.primary]);

  const spinnerStyle = useMemo(() => ({ 
    borderTopColor: theme.primary 
  }), [theme.primary]);

  // ==================== RENDER HELPER ====================

  /**
   * Render number input field - now uses memoized Input component
   */
  const renderNumberInput = useCallback((name, label, placeholder, helpText = null) => {
    return (
      <Input
        name={name}
        label={label}
        value={formData[name]}
        error={errors[name]}
        touched={touched[name]}
        onChange={handleChange}
        onBlur={handleBlur}
        onWheel={handleNumberWheel}
        onKeyDown={handleNumberKeyDown}
        placeholder={placeholder}
        helpText={helpText}
        theme={theme}
      />
    );
  }, [formData, errors, touched, handleChange, handleBlur, handleNumberWheel, handleNumberKeyDown, theme]);

  // ==================== RENDER ====================

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AutoPageHeader icon={MdAdd} />
      
      {/* Success Message */}
      {successMessage && (
        <div 
          className="p-4 rounded-lg border flex items-center gap-3 animate-fade-in"
          style={{
            background: 'rgba(16, 185, 129, 0.1)',
            borderColor: 'rgba(16, 185, 129, 0.3)',
          }}
        >
          <MdCheckCircle className="w-5 h-5 text-green-600 shrink-0" />
          <p className="text-sm font-medium text-green-700">{successMessage}</p>
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div 
          className="p-4 rounded-lg border flex items-center gap-3 animate-fade-in"
          style={{
            background: 'rgba(239, 68, 68, 0.1)',
            borderColor: 'rgba(239, 68, 68, 0.3)',
          }}
        >
          <MdWarning className="w-5 h-5 text-red-600 shrink-0" />
          <p className="text-sm font-medium text-red-700">{errorMessage}</p>
        </div>
      )}

      {/* Single Form Card */}
      <div 
        className="bg-white rounded-2xl p-8 border max-w-2xl mx-auto"
        style={cardStyle}
      >
        {/* Card Header */}
        <div 
          className="flex items-start gap-3 pb-6 mb-6 border-b"
          style={headerBorderStyle}
        >
          <div 
            className="p-2 rounded-lg"
            style={headerBackgroundStyle}
          >
            <MdTrendingUp className="w-6 h-6" style={{ color: theme.primary }} />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-zinc-900">Investment & APY By Exchange</h3>
            <p className="text-sm text-zinc-600 mt-1">
              Enter investment amounts and APY percentages for each exchange
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Binance Section */}
          <div className="space-y-4">
            <h4 
              className="text-sm font-semibold uppercase tracking-wide mb-4"
              style={{ color: theme.primary }}
            >
              Binance
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {renderNumberInput(
                'BinanceInvestment', 
                'Binance Investment', 
                'Enter Binance investment amount'
              )}
              
              {renderNumberInput(
                'BinanceApy', 
                'Binance APY', 
                'Enter Binance APY percentage'
              )}
            </div>
          </div>

          {/* Divider */}
          <div 
            className="border-t"
            style={dividerStyle}
          />

          {/* Deribit Section */}
          <div className="space-y-4">
            <h4 
              className="text-sm font-semibold uppercase tracking-wide mb-4"
              style={sectionTitleStyle}
            >
              Deribit
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {renderNumberInput(
                'DeribitInvestment', 
                'Deribit Investment', 
                'Enter Deribit investment amount',
                '(keep 0 for no value)'
              )}
              
              {renderNumberInput(
                'DeribitApy', 
                'Deribit APY', 
                'Enter Deribit APY percentage',
                '(keep 0 for no value)'
              )}
            </div>
          </div>

          {/* Divider */}
          <div 
            className="border-t"
            style={dividerStyle}
          />

          {/* Combined Section */}
          <div className="space-y-4">
            <h4 
              className="text-sm font-semibold uppercase tracking-wide mb-4"
              style={sectionTitleStyle}
            >
              Combined Metrics
            </h4>
            
            <div className="grid grid-cols-1 gap-6">
              {renderNumberInput(
                'CombinedApy', 
                'Combined APY', 
                'Enter combined APY percentage'
              )}
            </div>
          </div>

          {/* Form Actions */}
          <div 
            className="flex items-center justify-end gap-3 pt-6 border-t"
            style={headerBorderStyle}
          >
            <ThemedButton
              type="button"
              variant="secondary"
              onClick={handleReset}
              disabled={isSubmitting}
              leftIcon={<MdClose className="w-5 h-5" />}
            >
              Cancel
            </ThemedButton>

            <ThemedButton
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              leftIcon={<MdSave className="w-5 h-5" />}
            >
              {isSubmitting ? 'Submitting...' : 'Submit'}
            </ThemedButton>
          </div>
        </form>
      </div>

      {/* Loading Overlay */}
      {isSubmitting && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="text-center">
            <div 
              className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-zinc-200" 
              style={spinnerStyle}
            />
            <h3 className="mt-4 text-lg font-semibold text-zinc-900">
              <span style={{ color: theme.primary }}>Loading.</span> Please Wait...
            </h3>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
