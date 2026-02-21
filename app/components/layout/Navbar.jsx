'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { ThemeSwitcher, FontSwitcher } from '../widgets';
import { MdLogout, MdPerson, MdSettings } from 'react-icons/md';

export default function Navbar({ toggleSidebar }) {
  const pathname = usePathname();
  const router = useRouter();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const userEmail = 'User'; // Default display name
  const userInitial = 'S'; // Default initial

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showUserMenu && !e.target.closest('.user-menu-container')) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showUserMenu]);

  // Get page title based on current route
  const getPageTitle = () => {
    if (pathname === '/dashboard') return 'Dashboard';
    return 'Dashboard';
  };

  const handleLogout = () => {
    sessionStorage.removeItem('token');
    router.push('/');
  };

  return (
    <header className="h-16 bg-white rounded-lg shadow-sm z-30">
      <div className="h-full px-6 flex items-center justify-between">
        {/* Left Section - Page Title */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu Button */}
          <button
            onClick={toggleSidebar}
            className="lg:hidden text-zinc-600 hover:text-zinc-900 transition-colors"
            aria-label="Toggle sidebar"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>

          {/* Page Title */}
          <h1 className="text-xl font-bold text-zinc-900">
            {getPageTitle()}
          </h1>
        </div>

        {/* Right Section - Actions & Profile */}
        <div className="flex items-center gap-2">
          {/* Market Status Indicator */}
          <div 
            className="hidden xl:flex items-center gap-2 px-3 py-1.5 rounded-lg border"
            style={{
              backgroundColor: 'rgba(var(--theme-primary-rgb), 0.08)',
              borderColor: 'rgba(var(--theme-primary-rgb), 0.2)'
            }}
          >
            <div 
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: 'var(--theme-primary)' }}
            />
            <span className="text-xs font-medium" style={{ color: 'var(--theme-dark)' }}>
              Markets Open
            </span>
          </div>

          {/* Notifications */}
          <button 
            className="relative p-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors"
            aria-label="Notifications"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
              />
            </svg>
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
          </button>

          {/* Font Switcher */}
          <FontSwitcher />

          {/* Theme Switcher */}
          <ThemeSwitcher />

          {/* Profile Avatar with Dropdown */}
          <div className="relative ml-2 user-menu-container">
            <button 
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 p-1 hover:bg-zinc-50 rounded-lg transition-colors"
              aria-label="User profile"
            >
              <div 
                className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shadow-md hover:shadow-lg transition-shadow"
                style={{
                  background: 'linear-gradient(135deg, var(--theme-primary) 0%, var(--theme-secondary) 100%)'
                }}
              >
                {userInitial}
              </div>
            </button>

            {/* Dropdown Menu */}
            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-zinc-200 overflow-hidden z-50">
                {/* User Info */}
                <div 
                  className="px-4 py-3 border-b border-zinc-200"
                  style={{
                    background: 'linear-gradient(135deg, rgba(var(--theme-primary-rgb), 0.08) 0%, rgba(var(--theme-primary-rgb), 0.12) 100%)'
                  }}
                >
                  <p className="text-sm font-semibold text-zinc-900">Signed in as</p>
                  <p className="text-sm text-zinc-600 truncate">{userEmail || 'user@example.com'}</p>
                </div>

                {/* Menu Items */}
                <div className="py-2">
                  <button
                    onClick={() => {
                      router.push('/features/settings');
                      setShowUserMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    <MdPerson className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
                    <span>Profile</span>
                  </button>

                  <button
                    onClick={() => {
                      router.push('/features/settings');
                      setShowUserMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 transition-colors"
                  >
                    <MdSettings className="w-5 h-5" style={{ color: 'var(--theme-primary)' }} />
                    <span>Settings</span>
                  </button>

                  <hr className="my-2 border-zinc-200" />

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <MdLogout className="w-5 h-5" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

