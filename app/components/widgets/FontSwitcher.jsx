'use client';

import { useState } from 'react';
import { useTheme } from '../../contexts/ThemeContext';

export default function FontSwitcher() {
  const { currentFont, changeFont, fontPairs } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const fontIcons = {
    inter: 'Aa',
    roboto: 'Aa',
    sourceSans: 'Aa',
    openSans: 'Aa',
    manrope: 'Aa',
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors"
        title="Change Font"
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
            d="M4 6h16M4 12h16M4 18h7"
          />
        </svg>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-zinc-200 z-40 p-3">
            <p className="text-xs font-semibold text-zinc-600 mb-2 px-2">
              Choose Font
            </p>
            <div className="space-y-2">
              {Object.keys(fontPairs).map((fontName) => {
                const font = fontPairs[fontName];
                return (
                  <button
                    key={fontName}
                    onClick={() => {
                      changeFont(fontName);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-start gap-3 p-3 rounded-lg transition-all text-left ${
                      currentFont === fontName
                        ? 'bg-zinc-100 ring-2 ring-offset-1 ring-zinc-400'
                        : 'hover:bg-zinc-50'
                    }`}
                    title={font.name}
                  >
                    <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gradient-to-br from-zinc-100 to-zinc-200 flex items-center justify-center">
                      <span className="text-lg font-bold text-zinc-700">
                        {fontIcons[fontName] || 'Aa'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-zinc-900">
                        {font.name}
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5">
                        {font.description}
                      </div>
                      <div className="text-xs text-zinc-400 mt-1">
                        {font.sans} + {font.mono}
                      </div>
                    </div>
                    {currentFont === fontName && (
                      <div className="flex-shrink-0">
                        <svg
                          className="w-5 h-5 text-green-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

