'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

/**
 * ============================================
 * PROTECTED ROUTE COMPONENT
 * ============================================
 * Wraps pages that require authentication
 * Redirects to /auth if no token is found
 * 
 * Usage:
 * import { ProtectedRoute } from '@/app/components/ProtectedRoute';
 * 
 * export default function MyPage() {
 *   return (
 *     <ProtectedRoute>
 *       <div>Protected content</div>
 *     </ProtectedRoute>
 *   );
 * }
 */

export function ProtectedRoute({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkAuth = () => {
      // Check if we're on the auth page (root) - if so, allow access
      if (pathname === '/') {
        setIsAuthenticated(true);
        setIsLoading(false);
        return;
      }

      // Check for token in sessionStorage
      const token = sessionStorage.getItem('token');
      
      if (!token) {
        // No token found, redirect to auth page
        router.push('/');
        return;
      }

      // Token found, allow access
      setIsAuthenticated(true);
      setIsLoading(false);
    };

    checkAuth();
  }, [router, pathname]);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-purple-500 border-t-transparent"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  // Only render children if authenticated
  return isAuthenticated ? children : null;
}

/**
 * ============================================
 * USE AUTH HOOK
 * ============================================
 * Custom hook to check authentication status
 * and get user info
 * 
 * Usage:
 * const { isAuthenticated, user, logout } = useAuth();
 */
export function useAuth() {
  const router = useRouter();
  
  // Lazy initialization - compute initial state from sessionStorage
  const [user, setUser] = useState(() => {
    const userData = sessionStorage.getItem('user');
    if (userData) {
      try {
        return JSON.parse(userData);
      } catch (e) {
        console.error('Failed to parse user data:', e);
        return null;
      }
    }
    return null;
  });
  
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!sessionStorage.getItem('token');
  });

  const logout = () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    setIsAuthenticated(false);
    setUser(null);
    router.push('/');
  };

  return {
    isAuthenticated,
    user,
    logout,
  };
}

