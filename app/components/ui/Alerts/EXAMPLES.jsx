/**
 * ==========================================
 * ALERT SYSTEM - PRACTICAL EXAMPLES
 * ==========================================
 * 
 * This file contains real-world examples of using the global alert system.
 * Copy these patterns into your components for consistent alert handling.
 */

'use client';

import { useState } from 'react';
import { useAlert } from '@/app/contexts/AlertContext';
import { api } from '@/app/api';

// ==========================================
// EXAMPLE 1: Simple Form Submission
// ==========================================

export function SimpleFormExample() {
  const { showSuccess, showError } = useAlert();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Simulated API call
      await api.submitForm({ /* form data */ });
      
      // ✅ Show success
      showSuccess('Form Submitted!', 'Your data has been saved successfully.');
      
    } catch (error) {
      // ❌ Show error
      showError('Submission Failed', 'Please check your inputs and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <button type="submit" disabled={loading}>
        {loading ? 'Submitting...' : 'Submit'}
      </button>
    </form>
  );
}

// ==========================================
// EXAMPLE 2: Advanced Form with Validation
// ==========================================

export function AdvancedFormExample() {
  const { showSuccess, showError, showWarning, showApiError } = useAlert();
  const [formData, setFormData] = useState({
    botName: '',
    tokenA: '',
    tokenB: '',
  });

  const validateForm = () => {
    // Client-side validation
    if (!formData.botName) {
      showWarning('Validation Error', 'Bot name is required');
      return false;
    }
    
    if (!formData.tokenA || !formData.tokenB) {
      showWarning('Validation Error', 'Both tokens must be selected');
      return false;
    }
    
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate before submitting
    if (!validateForm()) return;

    try {
      const result = await api.createBot(formData);
      
      // ✅ Success with detailed message
      showSuccess(
        'Bot Created Successfully!',
        `${result.botName} is now active and monitoring the market.`
      );
      
      // Reset form
      setFormData({ botName: '', tokenA: '', tokenB: '' });
      
    } catch (error) {
      // ❌ API error with automatic formatting
      showApiError(error, 'Failed to create bot');
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
    </form>
  );
}

// ==========================================
// EXAMPLE 3: Data Fetching with Retry
// ==========================================

export function DataFetchingExample() {
  const { showError, showInfo, showApiError } = useAlert();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await api.getBots();
      
      // Handle empty state
      if (result.length === 0) {
        showInfo(
          'No Bots Found',
          'Create your first bot to start trading!'
        );
      }
      
      setData(result);
      
    } catch (err) {
      setError(err);
      // Show error with retry option in UI
      showError(
        'Failed to Load Data',
        'Unable to fetch bot data. Click retry to try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    fetchData();
  };

  if (error) {
    return (
      <div>
        <p>Something went wrong</p>
        <button onClick={handleRetry}>Retry</button>
      </div>
    );
  }

  return <div>{/* Render data */}</div>;
}

// ==========================================
// EXAMPLE 4: Delete Confirmation Workflow
// ==========================================

export function DeleteExample({ botId, botName, onDeleted }) {
  const { showSuccess, showError, showWarning } = useAlert();
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    // Step 1: Show warning (you might want a modal for actual confirmation)
    showWarning(
      'Confirm Deletion',
      `Are you sure you want to delete "${botName}"? This cannot be undone.`
    );

    // In production, you'd use a modal and wait for user confirmation
    // For this example, we'll proceed directly
    
    setIsDeleting(true);

    try {
      await api.deleteBot(botId);
      
      // ✅ Success
      showSuccess('Bot Deleted', `${botName} has been removed successfully.`);
      
      // Callback to parent component
      if (onDeleted) onDeleted(botId);
      
    } catch (error) {
      // ❌ Error
      showError(
        'Delete Failed',
        'Unable to delete bot. It may have active transactions.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <button onClick={handleDelete} disabled={isDeleting}>
      {isDeleting ? 'Deleting...' : 'Delete Bot'}
    </button>
  );
}

// ==========================================
// EXAMPLE 5: Multiple Operations
// ==========================================

export function BatchOperationsExample({ selectedBots }) {
  const { showSuccess, showError, showInfo, showWarning } = useAlert();
  const [processing, setProcessing] = useState(false);

  const handleBatchActivate = async () => {
    if (selectedBots.length === 0) {
      showWarning('No Selection', 'Please select at least one bot to activate.');
      return;
    }

    setProcessing(true);
    
    // Show info about operation starting
    showInfo(
      'Processing...',
      `Activating ${selectedBots.length} bot(s)...`
    );

    try {
      const results = await Promise.allSettled(
        selectedBots.map(bot => api.activateBot(bot.id))
      );

      const succeeded = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;

      // Show appropriate alert based on results
      if (failed === 0) {
        // ✅ All succeeded
        showSuccess(
          'All Bots Activated',
          `Successfully activated ${succeeded} bot(s).`
        );
      } else if (succeeded > 0) {
        // ⚠️ Partial success
        showWarning(
          'Partially Completed',
          `Activated ${succeeded} bot(s). ${failed} failed.`
        );
      } else {
        // ❌ All failed
        showError(
          'Activation Failed',
          `Failed to activate all ${failed} bot(s).`
        );
      }
      
    } catch (error) {
      showError('Batch Operation Failed', error.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <button onClick={handleBatchActivate} disabled={processing}>
      {processing ? 'Processing...' : 'Activate Selected'}
    </button>
  );
}

// ==========================================
// EXAMPLE 6: Custom Duration & Callbacks
// ==========================================

export function CustomAlertExample() {
  const { showAlert } = useAlert();

  const handleLongOperation = async () => {
    // Show persistent alert (no auto-dismiss)
    const alertId = showAlert({
      type: 'info',
      title: 'Processing',
      message: 'Large file upload in progress. Please do not close this window.',
      duration: 0, // No auto-dismiss
      dismissible: false, // Cannot be manually dismissed
    });

    try {
      await performLongOperation();
      
      // Manually remove the processing alert
      // (In production, you'd store alertId in state)
      // removeAlert(alertId);
      
      showAlert({
        type: 'success',
        message: 'Upload completed successfully!',
        duration: 3000, // Short duration for success
      });
      
    } catch (error) {
      // Long duration for errors so user can read
      showAlert({
        type: 'error',
        title: 'Upload Failed',
        message: error.message,
        duration: 10000, // 10 seconds
        onClose: () => {
          // Track analytics or perform cleanup
          console.log('Error alert was dismissed');
        }
      });
    }
  };

  return (
    <button onClick={handleLongOperation}>
      Start Long Operation
    </button>
  );
}

// Helper function (mock)
async function performLongOperation() {
  return new Promise(resolve => setTimeout(resolve, 5000));
}

// ==========================================
// EXAMPLE 7: Integration with React Query
// ==========================================

export function ReactQueryExample() {
  const { showSuccess, showApiError } = useAlert();

  // Example with @tanstack/react-query (if you're using it)
  /* 
  const mutation = useMutation({
    mutationFn: (data) => api.createBot(data),
    onSuccess: (result) => {
      showSuccess('Bot Created!', `${result.name} is now active.`);
    },
    onError: (error) => {
      showApiError(error);
    }
  });
  
  const handleSubmit = (data) => {
    mutation.mutate(data);
  };
  */

  return <div>Example component</div>;
}

// ==========================================
// EXAMPLE 8: Error Boundary Integration
// ==========================================

/*
// app/components/ErrorBoundary.jsx
import { Component } from 'react';
import { useAlert } from '@/app/contexts/AlertContext';

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Show critical error alert
    this.props.showError(
      'Critical Error',
      'An unexpected error occurred. Please refresh the page.'
    );
    
    // Log to error tracking service
    console.error('Error boundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return <div>Something went wrong.</div>;
    }

    return this.props.children;
  }
}

// Usage in layout:
export default function RootLayout({ children }) {
  const alertMethods = useAlert();
  
  return (
    <ErrorBoundary {...alertMethods}>
      {children}
    </ErrorBoundary>
  );
}
*/

// ==========================================
// NOTES FOR TEAM MEMBERS
// ==========================================

/*
BEST PRACTICES:
1. Always use showApiError() for API errors - it handles formatting automatically
2. Use showWarning() for validation errors, not showError()
3. Keep messages concise - aim for under 60 characters
4. Use title for context, message for details
5. Don't show too many alerts at once - user experience matters

COMMON PATTERNS:

Success after form submission:
  showSuccess('Saved!', 'Your changes have been saved.');

API error handling:
  catch (error) {
    showApiError(error);
  }

Validation warning:
  if (!isValid) {
    showWarning('Invalid Input', 'Please check your form fields.');
    return;
  }

Info for user guidance:
  showInfo('Pro Tip', 'You can use keyboard shortcuts to navigate faster.');

Custom duration for critical errors:
  showError('Critical', 'Database connection lost.', 0); // 0 = no auto-dismiss
*/

