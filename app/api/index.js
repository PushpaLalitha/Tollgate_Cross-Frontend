/**
 * ============================================
 * API MODULE - CENTRAL EXPORT
 * ============================================
 * Single entry point for all API-related imports
 * 
 * Usage:
 * import { api, API_ROUTES } from '@/api';
 * import { api } from '@/api/services';
 * import { API_ROUTES } from '@/api/routes';
 */

export { api, apiCall, getAuthHeaders, saveToken, getLoginType, clearAuth } from './services';
export { API_ROUTES, BASE_API_URL, isProduction, isDevelopment } from './routes';

// Default export
export { api as default } from './services';

