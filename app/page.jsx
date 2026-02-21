'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api, saveToken, getLoginType } from '@/app/api';
import { useAlert } from '@/app/contexts/AlertContext';
import { useTheme } from '@/app/contexts/ThemeContext';
import { MdEmail, MdLock, MdVisibility, MdVisibilityOff, MdLogin, MdPersonAdd } from 'react-icons/md';

const LOGIN_ROUTE_MAP = {
  Superadmin: '/dashboard',
  Admin: '/dashboard',
};

const DEFAULT_LOGIN_TYPE = 'Superadmin';

export default function AuthPage() {
  const [activeTab, setActiveTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [user, setUser] = useState({
    email: '',
    password: '',
  });

  const [signupData, setSignupData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
  });

  const router = useRouter();
  const { showSuccess, showError, showWarning } = useAlert();
  const { theme } = useTheme();

  // Set mounted to true after component mounts to prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  // Redirect to dashboard if already logged in
  useEffect(() => {
    const token = sessionStorage.getItem('token');

    if (token) {
      const storedLoginType = getLoginType();
      const redirectPath =
        (storedLoginType && LOGIN_ROUTE_MAP[storedLoginType]) ||
        LOGIN_ROUTE_MAP[DEFAULT_LOGIN_TYPE];

      router.push(redirectPath);
    }
  }, [router]);

  const handleLoginChange = (e) => {
    setUser({
      ...user,
      [e.target.name]: e.target.value,
    });
  };

  const handleSignupChange = (e) => {
    setSignupData({
      ...signupData,
      [e.target.name]: e.target.value,
    });
  };

  const validateLogin = () => {
    if (!user.email || !user.password) {
      showWarning('Validation Error', 'Please fill in all fields');
      return false;
    }

    if (!user.email.includes('@')) {
      showWarning('Invalid Email', 'Please enter a valid email address');
      return false;
    }

    if (user.password.length < 6) {
      showWarning('Invalid Password', 'Password must be at least 6 characters');
      return false;
    }

    return true;
  };

  const validateSignup = () => {
    if (!signupData.email || !signupData.password || !signupData.confirmPassword) {
      showWarning('Validation Error', 'Please fill in all fields');
      return false;
    }

    if (!signupData.email.includes('@')) {
      showWarning('Invalid Email', 'Please enter a valid email address');
      return false;
    }

    if (signupData.password.length < 6) {
      showWarning('Invalid Password', 'Password must be at least 6 characters');
      return false;
    }

    if (signupData.password !== signupData.confirmPassword) {
      showWarning('Password Mismatch', 'Passwords do not match');
      return false;
    }

    return true;
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!validateLogin()) return;

    setLoading(true);

    try {
      // Send in exact format required by backend API (Capital E and P)
      const response = await api.login({
        Email: user.email,
        Password: user.password,
      });

      if (!response.accessToken) {
        throw new Error('Invalid response from server');
      }

      const loginType = response.LoginType || DEFAULT_LOGIN_TYPE;
      saveToken(response.accessToken, loginType);

      // Show success message
      showSuccess('Login Successful!', 'Welcome back to your trading dashboard.');

      // Redirect based on login type
      const redirectPath =
        LOGIN_ROUTE_MAP[loginType] || LOGIN_ROUTE_MAP[DEFAULT_LOGIN_TYPE];
      router.push(redirectPath);
    } catch (err) {
      console.error('Login error:', err);
      showError('Login Failed', err.apiError?.message || 'Please check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    if (!validateSignup()) return;

    setLoading(true);

    try {
      // Send in exact format required by backend API (Capital E and P)
      const response = await api.signup({
        Email: signupData.email,
        Password: signupData.password,
      });

      if (!response.accessToken) {
        throw new Error('Invalid response from server');
      }

      const loginType = response.LoginType || DEFAULT_LOGIN_TYPE;
      saveToken(response.accessToken, loginType);

      // Show success message
      showSuccess('Account Created!', 'Welcome! Your account has been successfully created.');

      // Redirect based on login type
      const redirectPath =
        LOGIN_ROUTE_MAP[loginType] || LOGIN_ROUTE_MAP[DEFAULT_LOGIN_TYPE];
      router.push(redirectPath);
    } catch (err) {
      console.error('Signup error:', err);
      showError('Signup Failed', err.apiError?.message || 'Unable to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-4 bg-gray-50 relative overflow-hidden">
      {/* Animated background with horizontal and vertical lines */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Horizontal lines */}
        {[...Array(8)].map((_, i) => (
          <div
            key={`h-${i}`}
            className="absolute h-px animate-slide-horizontal"
            style={{
              top: `${(i + 1) * 12.5}%`,
              width: '100%',
              animationDelay: `${i * 0.5}s`,
              animationDuration: `${8 + i}s`,
              ...(mounted ? {
                background: `linear-gradient(to right, transparent, rgba(${theme.primaryRgb}, 0.2), transparent)`,
              } : {
                background: `linear-gradient(to right, transparent, rgba(37, 99, 235, 0.2), transparent)`,
              }),
            }}
            suppressHydrationWarning
          />
        ))}

        {/* Vertical lines */}
        {[...Array(8)].map((_, i) => (
          <div
            key={`v-${i}`}
            className="absolute w-px animate-slide-vertical"
            style={{
              left: `${(i + 1) * 12.5}%`,
              height: '100%',
              animationDelay: `${i * 0.5}s`,
              animationDuration: `${8 + i}s`,
              ...(mounted ? {
                background: `linear-gradient(to bottom, transparent, rgba(${theme.primaryRgb}, 0.2), transparent)`,
              } : {
                background: `linear-gradient(to bottom, transparent, rgba(37, 99, 235, 0.2), transparent)`,
              }),
            }}
            suppressHydrationWarning
          />
        ))}
      </div>

      {/* Main Card */}
      <div className="w-full max-w-md relative z-10 space-y-4">
        {/* Tabs */}
        <div className="bg-white rounded-4xl shadow-sm p-1 grid grid-cols-2 gap-1">
          <button
            onClick={() => {
              setActiveTab('login');
            }}
            className={`rounded-2xl py-3 px-6 text-base font-semibold transition-all flex items-center justify-center gap-2 ${activeTab === 'login'
              ? 'text-white shadow-lg'
              : 'bg-transparent text-gray-700'
              }`}
            style={activeTab === 'login' && mounted ? {
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
            } : activeTab === 'login' ? {
              background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
              boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
            } : {}}
            suppressHydrationWarning
          >
            <MdLogin className="w-5 h-5" />
            Login
          </button>
          <button
            onClick={() => {
              setActiveTab('signup');
            }}
            className={`rounded-2xl py-3 px-6 text-base font-semibold transition-all flex items-center justify-center gap-2 ${activeTab === 'signup'
              ? 'text-white shadow-lg'
              : 'bg-transparent text-gray-700'
              }`}
            style={activeTab === 'signup' && mounted ? {
              background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
              boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
            } : activeTab === 'signup' ? {
              background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
              boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
            } : {}}
            suppressHydrationWarning
          >
            <MdPersonAdd className="w-5 h-5" />
            Sign Up
          </button>
        </div>

        {/* Login Tab Content */}
        {activeTab === 'login' && (
          <div className="bg-white rounded-4xl shadow-2xl p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-800 mb-1">WELCOME BACK</h1>
              <p className="text-xl font-bold" style={{ color: mounted ? theme.primary : '#2563eb' }} suppressHydrationWarning>LOGIN PAGE</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-5">
              {/* Email Field */}
              <div>
                <label className="block text-sm text-gray-500 mb-2 ml-1">Email address</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center">
                    <MdEmail className="w-5 h-5 text-white" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    value={user.email}
                    onChange={handleLoginChange}
                    placeholder="test123@gmail.com"
                    className="w-full pl-16 pr-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900 placeholder-gray-400"
                    disabled={loading}
                    suppressHydrationWarning
                    onFocus={(e) => {
                      if (mounted) {
                        e.target.style.borderColor = theme.primary;
                        e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-sm text-gray-500 mb-2 ml-1">Password</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                    <MdLock className="w-5 h-5 text-white" />
                  </div>
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    name="password"
                    value={user.password}
                    onChange={handleLoginChange}
                    placeholder="••••••••"
                    className="w-full pl-16 pr-12 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900"
                    suppressHydrationWarning
                    onFocus={(e) => {
                      if (mounted) {
                        e.target.style.borderColor = theme.primary;
                        e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    tabIndex={-1}
                  >
                    {showLoginPassword ? (
                      <MdVisibilityOff className="w-5 h-5" />
                    ) : (
                      <MdVisibility className="w-5 h-5" />
                    )}
                  </button>
                </div>

                <div className="mt-2 text-right">
                  <button
                    type="button"
                    className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Forget password?
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full text-white font-bold py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-6"
                style={mounted ? {
                  background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
                } : {
                  background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
                  boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
                }}
                suppressHydrationWarning
                onMouseEnter={(e) => {
                  if (!loading && mounted) {
                    e.target.style.boxShadow = `0 6px 20px rgba(${theme.primaryRgb}, 0.4)`;
                  }
                }}
                onMouseLeave={(e) => {
                  if (mounted) {
                    e.target.style.boxShadow = `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`;
                  }
                }}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  'SIGN IN'
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-6 text-center text-sm">
              <span className="text-gray-700 font-semibold">DON&apos;T HAVE AN ACCOUNT? </span>
              <button
                onClick={() => setActiveTab('signup')}
                className="font-bold transition-colors"
                style={{ color: theme.primary }}
                onMouseEnter={(e) => {
                  e.target.style.color = theme.dark;
                }}
                onMouseLeave={(e) => {
                  e.target.style.color = theme.primary;
                }}
              >
                CREATE AN ACCOUNT
              </button>
            </div>
          </div>
        )}

        {/* Signup Tab Content */}
        {activeTab === 'signup' && (
          <div className="bg-white rounded-4xl shadow-2xl p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-gray-800 mb-1">CREATE ACCOUNT</h1>
              <p className="text-xl font-bold" style={{ color: mounted ? theme.primary : '#2563eb' }} suppressHydrationWarning>SIGNUP PAGE</p>
            </div>

            <form onSubmit={handleSignup} className="space-y-5">
              {/* Email Field */}
              <div>
                <label className="block text-sm text-gray-500 mb-2 ml-1">Email address</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center">
                    <MdEmail className="w-5 h-5 text-white" />
                  </div>
                  <input
                    type="email"
                    name="email"
                    value={signupData.email}
                    onChange={handleSignupChange}
                    placeholder="test123@gmail.com"
                    className="w-full pl-16 pr-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900 placeholder-gray-400"
                    disabled={loading}
                    suppressHydrationWarning
                    onFocus={(e) => {
                      if (mounted) {
                        e.target.style.borderColor = theme.primary;
                        e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label className="block text-sm text-gray-500 mb-2 ml-1">Password</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                    <MdLock className="w-5 h-5 text-white" />
                  </div>
                  <input
                    type={showSignupPassword ? 'text' : 'password'}
                    name="password"
                    value={signupData.password}
                    onChange={handleSignupChange}
                    placeholder="••••••••"
                    className="w-full pl-16 pr-12 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900"
                    suppressHydrationWarning
                    onFocus={(e) => {
                      if (mounted) {
                        e.target.style.borderColor = theme.primary;
                        e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignupPassword(!showSignupPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    tabIndex={-1}
                  >
                    {showSignupPassword ? (
                      <MdVisibilityOff className="w-5 h-5" />
                    ) : (
                      <MdVisibility className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm Password Field */}
              <div>
                <label className="block text-sm text-gray-500 mb-2 ml-1">Confirm Password</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                    <MdLock className="w-5 h-5 text-white" />
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={signupData.confirmPassword}
                    onChange={handleSignupChange}
                    placeholder="••••••••"
                    className="w-full pl-16 pr-12 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 transition-all bg-gray-50 text-gray-900"
                    suppressHydrationWarning
                    onFocus={(e) => {
                      if (mounted) {
                        e.target.style.borderColor = theme.primary;
                        e.target.style.boxShadow = `0 0 0 2px rgba(${theme.primaryRgb}, 0.2)`;
                      }
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.boxShadow = 'none';
                    }}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                    tabIndex={-1}
                  >
                    {showConfirmPassword ? (
                      <MdVisibilityOff className="w-5 h-5" />
                    ) : (
                      <MdVisibility className="w-5 h-5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full text-white font-bold py-3 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-6"
                style={mounted ? {
                  background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                  boxShadow: `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`,
                } : {
                  background: `linear-gradient(135deg, #2563eb, #3b82f6)`,
                  boxShadow: `0 4px 12px rgba(37, 99, 235, 0.3)`,
                }}
                suppressHydrationWarning
                onMouseEnter={(e) => {
                  if (!loading && mounted) {
                    e.target.style.boxShadow = `0 6px 20px rgba(${theme.primaryRgb}, 0.4)`;
                  }
                }}
                onMouseLeave={(e) => {
                  if (mounted) {
                    e.target.style.boxShadow = `0 4px 12px rgba(${theme.primaryRgb}, 0.3)`;
                  }
                }}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg
                      className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                    Creating account...
                  </span>
                ) : (
                  'SIGN UP'
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-6 text-center text-sm">
              <span className="text-gray-700 font-semibold">ALREADY HAVE AN ACCOUNT? </span>
              <button
                onClick={() => setActiveTab('login')}
                className="font-bold transition-colors"
                style={{ color: theme.primary }}
                onMouseEnter={(e) => {
                  e.target.style.color = theme.dark;
                }}
                onMouseLeave={(e) => {
                  e.target.style.color = theme.primary;
                }}
              >
                SIGN IN
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
