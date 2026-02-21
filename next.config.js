/**
 * ============================================
 * NEXT.JS CONFIG - PRODUCTION OPTIMIZED
 * ============================================
 * 
 * Performance optimizations:
 * - React strict mode for better development experience
 * - SWC minification for smaller bundles
 * - Compression enabled
 * - Console logs removed in production
 * - Image optimization with modern formats
 */

const nextConfig = {
  /* React Strict Mode - helps identify potential problems */
  reactStrictMode: true,

  /* Dev indicators - Disable all dev indicators */
  devIndicators: {
    buildActivity: false,
    buildActivityPosition: 'bottom-right',
  },

  /* Disable Next.js error overlay in development */
  onDemandEntries: {
    maxInactiveAge: 25 * 1000,
    pagesBufferLength: 2,
  },

  /* Compiler optimizations */
  compiler: {
    // Remove console logs in production (logger utility handles dev logging)
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error'], // Keep console.error for production debugging
    } : false,
  },

  /* Enable compression */
  compress: true,

  /* Image optimization */
  images: {
    formats: ['image/avif', 'image/webp'],
  },
};

export default nextConfig;

