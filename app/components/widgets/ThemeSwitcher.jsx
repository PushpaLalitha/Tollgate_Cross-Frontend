'use client';

import { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

export default function ThemeSwitcher() {
  const { currentTheme, changeTheme, themes } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const themeColors = {
    blue: 'bg-blue-500',
    darkBlue: 'bg-blue-600',
    purple: 'bg-[#4e13f6]',
    indigo: 'bg-[#6072f8]',
    orange: 'bg-orange-500',
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors"
        title="Change Theme"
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
            d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01"
          />
        </svg>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-zinc-200 z-40 p-3">
            <p className="text-xs font-semibold text-zinc-600 mb-2 px-2">
              Choose Theme
            </p>
            <div className="grid grid-cols-3 gap-2 max-h-96 overflow-y-auto">
              {Object.keys(themes).map((themeName) => (
                <button
                  key={themeName}
                  onClick={() => {
                    changeTheme(themeName);
                    setIsOpen(false);
                  }}
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg transition-all ${
                    currentTheme === themeName
                      ? 'bg-zinc-100 ring-2 ring-offset-1 ring-zinc-400'
                      : 'hover:bg-zinc-50'
                  }`}
                  title={themes[themeName].name}
                >
                  <div
                    className={`w-8 h-8 rounded-full ${
                      themeName !== 'purple' && themeName !== 'indigo' ? themeColors[themeName] : ''
                    } ${
                      currentTheme === themeName ? 'ring-2 ring-white' : ''
                    }`}
                    style={{
                      backgroundColor: themeName === 'purple' ? '#4e13f6' : themeName === 'indigo' ? '#6072f8' : undefined
                    }}
                  />
                  <span className="text-xs font-medium text-zinc-700">
                    {themes[themeName].name}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

