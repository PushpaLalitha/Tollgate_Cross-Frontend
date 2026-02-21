/**
 * ============================================
 * API SERVICES
 * ============================================
 * Centralized API service functions using axios
 * All HTTP requests go through these functions
 *
 * Usage:
 * import { api } from '@/api/services';
 * const response = await api.login({ email, password });
 */

import axios from "axios";
import { API_ROUTES } from "./routes";
import { logger } from "../utils/logger";

/**
 * Get authentication headers from session storage
 * @returns {Object} Headers object with Authorization token
 */
const getAuthHeaders = () => {
  if (typeof window === "undefined") return {};

  const token = sessionStorage.getItem("token");
  
  if (!token) {
    logger.warn('⚠️ No authentication token found in sessionStorage');
  } else {
    logger.info('🔑 Token found:', token.substring(0, 20) + '...');
  }
  
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * Generic API caller with error handling
 * @param {string} method - HTTP method (get, post, put, delete, patch)
 * @param {string} url - API endpoint URL
 * @param {Object|null} data - Request body data
 * @param {Object|null} params - URL query parameters
 * @param {Object|null} customHeaders - Additional custom headers
 * @param {boolean} skipAuth - Skip adding auth headers (for login/signup)
 * @returns {Promise} Axios response promise
 */
const apiCall = async (
  method,
  url,
  data = null,
  params = null,
  customHeaders = {},
  skipAuth = false
) => {
  try {
    const shouldSkipAuth =
      skipAuth || url.includes('/login') || url.includes('/signup');

    const config = {
      method,
      url,
      headers: {
        ...(shouldSkipAuth ? {} : getAuthHeaders()),
        ...customHeaders,
      },
      ...(data && { data }),
      ...(params && { params }),
      timeout: 30000, // 30 second timeout
    };

    logger.info('🚀 Making API request:', {
      method: method.toUpperCase(),
      url,
      params,
      data,
      headers: config.headers,
      skipAuth: shouldSkipAuth
    });

    const response = await axios(config);
    logger.info("✅ API Response:", response);
    return response;
  } catch (error) {
    // Log the full error for debugging
    logger.error('🔴 Full error object:', error);
    logger.error('🔴 Error response:', error.response);
    logger.error('🔴 Error message:', error.message);
    logger.error('🔴 Request config:', {
      method,
      url,
      params,
      data
    });
    
    // Enhanced error logging
    const errorDetails = {
      method: method.toUpperCase(),
      url,
      status: error.response?.status,
      statusText: error.response?.statusText,
      // Backend returns { error: "..." }, not { message: "..." }
      message:
        error.response?.data?.error ||
        error.response?.data?.message ||
        error.message,
      data: error.response?.data,
    };

    logger.error(
      `❌ API ${method.toUpperCase()} ${url} failed:`,
      errorDetails
    );

    // Re-throw with enhanced error object
    throw {
      ...error,
      apiError: errorDetails,
    };
  }
};

/**
 * Helper function: Makes API call and extracts data
 * This is the preferred way to make API calls - returns response.data directly
 *
 * @param {string} method - HTTP method
 * @param {string} url - API endpoint URL
 * @param {Object|null} data - Request body data
 * @param {Object|null} params - URL query parameters
 * @param {Object|null} customHeaders - Additional headers
 * @param {boolean} skipAuth - Skip adding auth headers
 * @returns {Promise} Response data (not full Axios response)
 */
const apiData = async (
  method,
  url,
  data = null,
  params = null,
  customHeaders = {},
  skipAuth = false
) => {
  const response = await apiCall(
    method,
    url,
    data,
    params,
    customHeaders,
    skipAuth
  );
  return response.data;
};

/**
 * Save authentication token and login type to sessionStorage
 * @param {string} token - Authentication token
 * @param {string} loginType - Login type (Admin/Superadmin)
 */
const saveToken = (token, loginType) => {
  if (typeof window !== "undefined") {
    sessionStorage.setItem("token", token);
    sessionStorage.setItem("LoginType", loginType);
    logger.info(`🔐 Token saved for ${loginType}`);
  }
};

/**
 * Get login type from sessionStorage
 * @returns {string|null} Login type or null
 */
const getLoginType = () => {
  if (typeof window !== "undefined") {
    return sessionStorage.getItem("LoginType");
  }
  return null;
};

/**
 * Clear authentication data from sessionStorage
 */
const clearAuth = () => {
  if (typeof window !== "undefined") {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("LoginType");
    logger.info("🚪 Authentication cleared");
  }
};

/**
 * ============================================
 * EXPORTED API SERVICE OBJECT
 * ============================================
 *
 * NOTE: All API functions return response.data directly (not the full Axios response).
 * This provides a consistent interface across all endpoints.
 *
 * If you need the full response object (status, headers, etc.), use apiCall directly.
 */
export const api = {
  // ============================================
  // AUTHENTICATION
  // ============================================

  /**
   * User login
   * @param {Object} data - { email, password }
   */
  login: (data) => apiData("post", API_ROUTES.AUTH.LOGIN, data),

  /**
   * User signup
   * @param {Object} data - { email, password, name, ... }
   */
  signup: (data) => apiData("post", API_ROUTES.AUTH.SIGNUP, data),

  /**
   * User logout
   */
  logout: () => apiData("post", API_ROUTES.AUTH.LOGOUT),

  // ============================================
  // ACCOUNTS MANAGEMENT
  // ============================================

  /**
   * Add a new trading account
   * @param {Object} data - Account details
   */
  addAccount: (data) => apiData("post", API_ROUTES.ACCOUNTS.ADD_ACCOUNT, data),

  /**
   * Add a tip account
   * @param {Object} data - Tip account details
   */
  addTipAccount: (data) =>
    apiData("post", API_ROUTES.ACCOUNTS.ADD_TIP_ACCOUNT, data),

  /**
   * Get all accounts
   */
  getAccounts: () => apiData("get", API_ROUTES.ACCOUNTS.GET_ACCOUNTS),

  /**
   * Get all tip accounts
   */
  getTipAccounts: () => apiData("get", API_ROUTES.ACCOUNTS.GET_TIP_ACCOUNTS),

  /**
   * Update account
   * @param {string} id - Account ID
   * @param {Object} data - Updated account data
   */
  updateAccount: (id, data) =>
    apiData("put", API_ROUTES.ACCOUNTS.UPDATE_ACCOUNT(id), data),

  /**
   * Delete account
   * @param {string} id - Account ID
   */
  deleteAccount: (id) =>
    apiData("delete", API_ROUTES.ACCOUNTS.DELETE_ACCOUNT(id)),

  // ============================================
  // BOTS & AGENTS
  // ============================================

  /**
   * Add ratio bot
   * @param {Object} data - Bot configuration
   */
  addRatiobot: (data) => apiData("post", API_ROUTES.BOTS.ADD_RATIO_BOT, data),

  /**
   * Add DEX ratio bot
   * @param {Object} data - Bot configuration
   */
  addDexRatiobot: (data) =>
    apiData("post", API_ROUTES.BOTS.ADD_DEX_RATIO_BOT, data),

  /**
   * Add spread ratio bot
   * @param {Object} data - Bot configuration
   */
  addSpreadRatiobot: (data) =>
    apiData("post", API_ROUTES.BOTS.ADD_SPREAD_RATIO_BOT, data),

  /**
   * Add OCO Grid bot
   * @param {Object} data - Bot configuration
   */
  addOCOGridbot: (data) =>
    apiData("post", API_ROUTES.BOTS.ADD_OCO_GRID_BOT, data),

  /**
   * Get all bots
   */
  getBots: () => apiData("get", API_ROUTES.BOTS.GET_BOTS),

  /**
   * Get spread bots
   */
  getSpreadBots: () => apiData("get", API_ROUTES.BOTS.GET_SPREAD_BOTS),

  /**
   * Get OCO Grid bots with filters
   * @param {string|Array} tradeType - Trade type filter (can be array)
   * @param {string} botStatus - Bot status filter
   */
  getOCOGridBots: async (tradeType, botStatus) => {
    try {
      // Build params object only with provided values
      const params = {};
      if (tradeType !== null && tradeType !== undefined) {
        params.Trade_type = tradeType;
      }
      if (botStatus !== null && botStatus !== undefined) {
        params.Bot_status = botStatus;
      }
      
      console.log('🔍 Fetching OCO Grid Bots with params:', params);
      
      const response = await apiData("get", API_ROUTES.BOTS.GET_OCO_GRID_BOTS, null, params);
      
      console.log('✅ OCO Grid Bots response:', response);
      
      // Return bots array if it exists, otherwise return the response as-is
      return response?.bots || response;
    } catch (error) {
      console.error('❌ Error in getOCOGridBots:', error);
      throw error;
    }
  },

  /**
   * Get all OCO Grid bots for a botGroupId (optionally filter by status)
   */
  getOCOGridBotsByGroup: async (botGroupId, botStatus) => {
    try {
      if (!botGroupId) throw new Error("botGroupId is required");
      const params = {};
      if (botStatus !== null && botStatus !== undefined) {
        params.Bot_status = botStatus;
      }
      const response = await apiData(
        "get",
        API_ROUTES.BOTS.GET_OCO_GRID_BOTS_BY_GROUP(botGroupId),
        null,
        params
      );
      return response?.bots || response;
    } catch (error) {
      console.error("❌ Error in getOCOGridBotsByGroup:", error);
      throw error;
    }
  },

  /**
   * Get net avg prices for a botGroupId
   */
  getOCONetAvgPricesByGroup: async (botGroupId) => {
    try {
      if (!botGroupId) throw new Error("botGroupId is required");
      return await apiData("get", API_ROUTES.BOTS.GET_OCO_GRID_NET_AVG_PRICES(botGroupId));
    } catch (error) {
      console.error("❌ Error in getOCONetAvgPricesByGroup:", error);
      throw error;
    }
  },

  /**
   * Get OCO Grid Orders with Order IDs
   * @returns {Promise} - OCO Grid orders data
   */
  getOCOGridOrders: () => apiData("get", API_ROUTES.BOTS.GET_OCO_GRID_ORDERS),

  /**
   * Get filtered spread bots
   * @param {string} botType - Bot type
   * @param {string} botStatus - Bot status
   */
  getFilteredSpreadBots: async (botType, botStatus) => {
    const response = await apiCall(
      "post",
      API_ROUTES.BOTS.GET_FILTERED_SPREAD_BOTS,
      {
        Bot_type: botType,
        Bot_status: botStatus,
      }
    );
    return response.data;
  },

  /**
   * Get filtered spread bots by name
   * @param {string} botName - Bot name to filter
   */
  getFilteredSpreadBotsByName: async (botName) => {
    const response = await apiCall(
      "post",
      API_ROUTES.BOTS.GET_FILTERED_SPREAD_BOTS_BY_NAME,
      {
        Bot_name: botName,
      }
    );
    return response.data;
  },

  /**
   * Cancel a bot
   * @param {string} id - Bot ID
   */
  cancelBot: (id) => apiData("delete", API_ROUTES.BOTS.CANCEL_BOT(id)),

  /**
   * Cancel bot (POST method)
   * @param {Object} data - Bot cancellation data { bot_name, Token_A, Token_B, Bot_type }
   */
  cancelBotPost: (data) => apiData("post", API_ROUTES.BOTS.CANCEL_BOT_POST, data),

  /**
   * Cancel spread bot
   * @param {Object} data - Bot cancellation data
   */
  cancelSpreadBot: (data) =>
    apiData("post", API_ROUTES.BOTS.CANCEL_SPREAD_BOT, data),

  /**
   * Activate/edit bot
   * @param {Object} data - Bot activation data
   */
  activateBot: (data) => apiData("post", API_ROUTES.BOTS.ACTIVATE_BOT, data),

  // ============================================
  // TRANSACTIONS
  // ============================================

  /**
   * Get all transactions
   */
  getTransactions: () => apiData("get", API_ROUTES.TRANSACTIONS.GET_ALL),

  /**
   * Get CEX transactions
   */
  getCexTransactions: () => apiData("get", API_ROUTES.TRANSACTIONS.GET_CEX),

  /**
   * Get Binance ratio transactions
   */
  getBinanceRatioTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BINANCE_RATIO),

  /**
   * Get filtered ratio transactions
   * @param {string} botName - Bot name filter
   */
  getFilteredRatioTransactions: async (botName) => {
    const response = await apiCall(
      "post",
      API_ROUTES.TRANSACTIONS.GET_FILTERED_RATIO,
      {
        Bot_name: botName,
      }
    );
    return response.data;
  },

  /**
   * Get transactions for a specific bot
   * @param {string} botId - Bot ID
   */
  getBotTransactions: (botId) =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BOT_TRANSACTIONS(botId)),

  /**
   * Get selling HFT transactions (USDM)
   */
  getSellingHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_SELLING_HFT),

  /**
   * Get buying HFT transactions (USDM)
   */
  getBuyingHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BUYING_HFT),

  /**
   * Get selling Spot HFT transactions
   */
  getSellingSpotHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_SELLING_SPOT_HFT),

  /**
   * Get buying Spot HFT transactions
   */
  getBuyingSpotHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BUYING_SPOT_HFT),

  /**
   * Get selling CoinM HFT transactions
   */
  getSellingCoinMHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_SELLING_COINM_HFT),

  /**
   * Get buying CoinM HFT transactions
   */
  getBuyingCoinMHFTTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BUYING_COINM_HFT),

  /**
   * Get selling Mean Spread transactions
   */
  getSellingMeanSpreadTransactions: async () => {
    const response = await apiCall(
      "get",
      API_ROUTES.TRANSACTIONS.GET_SELLING_MEAN_SPREAD
    );
    return response.data;
  },

  /**
   * Get buying Mean Spread transactions
   */
  getBuyingMeanSpreadTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BUYING_MEAN_SPREAD),

  /**
   * Get Bybit transactions (all variants available in routes)
   */
  getBybitLinearTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BYBIT_FUT_LINEAR),
  getBybitSpotTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BYBIT_SPOT),
  getBybitInverseTransactions: () =>
    apiData("get", API_ROUTES.TRANSACTIONS.GET_BYBIT_FUT_INVERSE),

  // ============================================
  // ORDER BOOKS
  // ============================================

  /**
   * Get selling HFT orders (USDM)
   */
  getSellingHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_SELLING_HFT),

  /**
   * Get buying HFT orders (USDM)
   */
  getBuyingHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_BUYING_HFT),

  /**
   * Get Spot HFT orders
   */
  getSellingSpotHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_SELLING_SPOT_HFT),
  getBuyingSpotHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_BUYING_SPOT_HFT),

  /**
   * Get CoinM HFT orders
   */
  getSellingCoinMHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_SELLING_COINM_HFT),
  getBuyingCoinMHFTOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_BUYING_COINM_HFT),

  /**
   * Get ratio orders
   */
  getRatioOrders: () => apiData("get", API_ROUTES.ORDER_BOOKS.GET_RATIO_ORDERS),
  getCoinMRatioOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_COINM_RATIO_ORDERS),
  getSpotRatioOrders: () =>
    apiData("get", API_ROUTES.ORDER_BOOKS.GET_SPOT_RATIO_ORDERS),

  // ============================================
  // SYMBOLS & MARKETS
  // ============================================

  /**
   * Get Binance spot symbols
   */
  getBinanceSpotSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BINANCE_SPOT),

  /**
   * Get Binance USDM symbols
   */
  getBinanceUSDMSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BINANCE_USDM),

  /**
   * Alias for getBinanceUSDMSymbols (for backward compatibility)
   */
  getBinanceUsdMSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BINANCE_USDM),

  /**
   * Get Binance CoinM symbols
   */
  getBinanceCoinMSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BINANCE_COINM),
  /**
   * Get Asterdex Fut symbols
   */
  getAsterdexFutSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_ASTERDEX_FUT),


  /**
   * Get Apex symbols
   */
  getApexSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_APEX_SYMBOLS),
  /**
   * Get Bybit symbols
   */
  getBybitSpotSymbols: () => apiData("get", API_ROUTES.SYMBOLS.GET_BYBIT_SPOT),
  getBybitLinearSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BYBIT_LINEAR),
  getBybitInverseSymbols: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_BYBIT_INVERSE),

  /**
   * Get Deribit symbols
   * @param {string} currency - Currency filter
   */
  getDeribitSymbols: (currency) =>
    apiData("post", API_ROUTES.SYMBOLS.GET_DERIBIT_SYMBOLS, { currency }),

  /**
   * Get Deribit currencies
   */
  getDeribitCurrencies: () =>
    apiData("get", API_ROUTES.SYMBOLS.GET_DERIBIT_CURRENCIES),

  /**
   * Get Hyperliquid symbols
   * @param {string} type - 'perp' or 'spot'
   */
  getHyperLiqSymbols: (currency) =>
    apiData("post", API_ROUTES.SYMBOLS.GET_HYPERLIQUID_SYMBOLS, {currency}),
  /**
   * Get Gate.io spot symbols
   */
  getGateSpotSymbols: () => apiData("get", API_ROUTES.SYMBOLS.GET_GATE_SPOT),

  /**
   * Get Gate.io futures symbols
   */
  getGateFutSymbols: () => apiData("get", API_ROUTES.SYMBOLS.GET_GATE_FUT),

  // ============================================
  // DASHBOARD & ANALYTICS
  // ============================================

  /**
   * Get dashboard data
   */
  getDashboard: () => apiData("get", API_ROUTES.DASHBOARD.GET_DASHBOARD),

  /**
   * Get chart data (stock prices)
   */
  getChartData: () => apiData("get", API_ROUTES.DASHBOARD.GET_CHART_DATA),

  /**
   * Get scanning logs
   */
  getScanningLogs: () => apiData("get", API_ROUTES.DASHBOARD.GET_SCANNING_LOGS),

  /**
   * Get portfolio data
   */
  getPortfolio: () => apiData("get", API_ROUTES.DASHBOARD.GET_PORTFOLIO),

  /**
   * Get active volume 2PM data
   */
  getActiveVolume2PM: () =>
    apiData("get", API_ROUTES.DASHBOARD.GET_ACTIVE_VOLUME_2PM),
  getActiveVolume2PMTotal: () =>
    apiData("get", API_ROUTES.DASHBOARD.GET_ACTIVE_VOLUME_2PM_TOTAL),

  // ============================================
  // REPORTS
  // ============================================

  getVolumeReportTotal: () =>
    apiData("get", API_ROUTES.REPORTS.GET_VOLUME_REPORT_TOTAL),
  getVolumeReportByTimeTotal: () =>
    apiData("get", API_ROUTES.REPORTS.GET_VOLUME_REPORT_BY_TIME_TOTAL),

  // ============================================
  // UTILITIES
  // ============================================

  /**
   * Get current price for a symbol
   * @param {string} symbol - Trading symbol
   * @param {string} priceSource - Price source (exchange)
   */
  getCurrentPrice: (symbol, priceSource) =>
    apiData("post", API_ROUTES.UTILS.GET_PRICE, { symbol, priceSource }),

  /**
   * Get bot configuration
   * @param {string} botName - Bot name
   */
  getBotConfig: (botName) =>
    apiData("post", API_ROUTES.UTILS.GET_BOT_CONFIG, { Bot_name: botName }),

  /**
   * Update spread quantities
   * @param {Object} data - Quantity update data
   */
  updateSpreadQuantities: (data) =>
    apiData("post", API_ROUTES.UTILS.UPDATE_SPREAD_QUANTITIES, data),

  /**
   * Update threshold
   * @param {Object} data - Threshold data
   */
  updateThreshold: (data) =>
    apiData("post", API_ROUTES.UTILS.UPDATE_THRESHOLD, data),

  // ============================================
  // ALERTS
  // ============================================

  /**
   * Add alert
   * @param {Object} data - Alert configuration
   */
  addAlert: (data) => apiData("post", API_ROUTES.ALERTS.ADD_ALERT, data),

  /**
   * Get all alerts
   */
  getAlerts: () => apiData("get", API_ROUTES.ALERTS.GET_ALERTS),

  // ============================================
  // DEX (Decentralized Exchange)
  // ============================================

  /**
   * Add DEX configuration
   * @param {Object} data - DEX config
   */
  addDex: (data) => apiData("post", API_ROUTES.DEX.ADD_DEX, data),

  /**
   * Get DEX token pairs
   */
  getDexPairs: () => apiData("get", API_ROUTES.DEX.GET_PAIRS),

  /**
   * Get DEX pairs from external service (with auto-login)
   * @returns {Promise} DEX pairs data
   */
  getDexPairsExternal: async () => {
    try {
      // Auto-login to external DEX service
      const loginRes = await axios.post(API_ROUTES.DEX_EXTERNAL.LOGIN, {
        Email: "admin@gmail.com",
        Password: "String@369",
      });

      const token = loginRes.data.accessToken;

      // Fetch DEX pairs with token
      const res = await axios.get(API_ROUTES.DEX_EXTERNAL.GET_PAIRS, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return res.data;
    } catch (error) {
      console.error("❌ External DEX API failed:", error.message);
      throw error;
    }
  },

  /**
   * Get wallet from external DEX service
   * @returns {Promise} Wallet data
   */
  getDexWallet: async () => {
    try {
      const loginRes = await axios.post(API_ROUTES.DEX_EXTERNAL.LOGIN, {
        Email: "admin@gmail.com",
        Password: "String@369",
      });

      const token = loginRes.data.accessToken;
      const res = await axios.get(API_ROUTES.DEX_EXTERNAL.GET_WALLET, {
        headers: { Authorization: `Bearer ${token}` },
      });

      return res.data;
    } catch (error) {
      console.error("❌ External DEX Wallet API failed:", error.message);
      throw error;
    }
  },

  /**
   * Get DEX pairs (alias for getDexPairsExternal for backward compatibility)
   * @returns {Promise} Pairs data with dex_Del array
   */
  getPairs: async () => {
    try {
      const loginRes = await axios.post(API_ROUTES.DEX_EXTERNAL.LOGIN, {
        Email: "admin@gmail.com",
        Password: "String@369",
      }, {
        timeout: 5000, // 5 second timeout
      });

      const token = loginRes.data.accessToken;
      const res = await axios.get(API_ROUTES.DEX_EXTERNAL.GET_PAIRS, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 5000, // 5 second timeout
      });

      return res.data;
    } catch (error) {
      // Silently handle network errors - return empty structure instead of throwing
      // This allows Promise.allSettled to work gracefully without logging errors
      // The component already handles empty pairs array correctly
      if (process.env.NODE_ENV === 'development') {
        // Only show warning in dev, not error
        console.warn("⚠️ getPairs unavailable (using empty pairs):", error.message || 'Network error');
      }
      return { dex_Del: [] };
    }
  },

  /**
   * Get wallet ledger from external DEX service
   * @returns {Promise} Wallet ledger data with wallets array
   */
  getWalletLedger: async () => {
    try {
      const loginRes = await axios.post(API_ROUTES.DEX_EXTERNAL.LOGIN, {
        Email: "admin@gmail.com",
        Password: "String@369",
      }, {
        timeout: 5000, // 5 second timeout
      });

      const token = loginRes.data.accessToken;
      const res = await axios.get(API_ROUTES.DEX_EXTERNAL.GET_WALLET, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 5000, // 5 second timeout
      });

      return res.data;
    } catch (error) {
      // Silently handle network errors - return empty structure instead of throwing
      if (process.env.NODE_ENV === 'development') {
        console.warn("⚠️ getWalletLedger unavailable (using empty wallets):", error.message || 'Network error');
      }
      return { wallets: [] };
    }
  },

  /**
   * Get multi-wallet ledger from external DEX service
   * @returns {Promise} Multi-wallet ledger data with walletgroup array
   */
  getMultiWalletLedger: async () => {
    try {
      const loginRes = await axios.post(API_ROUTES.DEX_EXTERNAL.LOGIN, {
        Email: "admin@gmail.com",
        Password: "String@369",
      }, {
        timeout: 5000, // 5 second timeout
      });

      const token = loginRes.data.accessToken;
      const res = await axios.get(API_ROUTES.DEX_EXTERNAL.GET_MULTI_WALLET, {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 5000, // 5 second timeout
      });

      return res.data;
    } catch (error) {
      // Silently handle network errors - return empty structure instead of throwing
      if (process.env.NODE_ENV === 'development') {
        console.warn("⚠️ getMultiWalletLedger unavailable (using empty wallet groups):", error.message || 'Network error');
      }
      return { walletgroup: [] };
    }
  },

  // ============================================
  // QUOTING ENGINE
  // ============================================

  /**
   * Add a new quoting engine agent
   * @param {Object} data - Agent configuration
   */
  addTollGateAgent: (data) => apiData("post", API_ROUTES.TOLL_GATE_ENGINE.ADD_AGENT, data),
  
  /**
   * Get all quoting engine agents
   */
  getTollGateAgents: () => apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_AGENTS),

  /**
   * Get snapshot (live bids/asks) for an agent
   * @param {string} agentName - Agent name
   */
  getTollGateSnapshot: (agentName) => apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_SNAPSHOT(agentName)),

  /**
   * Kill/stop a quoting agent
   * @param {string} id - Agent ID
   */
  killTollGateAgent: (id) => apiData("post", API_ROUTES.TOLL_GATE_ENGINE.KILL_AGENT(id)),

  /**
   * Get transactions for a quoting agent
   * @param {string} agentId - Agent ID
   */
  getTollGateTransactions: (agentId) => apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_TRANSACTIONS(agentId)),

  /**
   * Get open orders for quoting engine
   */
  getTollGateOpenOrders: () => apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_OPEN_ORDERS),
  
  /**
   * Get trade summary (buy/sell VWAP, qty, value) for an agent
   * @param {string} agentName - Agent name
   */
  getTollGateTradeSummary: (agentName) =>
    apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_TRADE_SUMMARY(encodeURIComponent(agentName))),
  // Backwards/short alias
  getTradeSummary: (agentName) =>
    apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_TRADE_SUMMARY(encodeURIComponent(agentName))),

  /**
   * Get agent trade summary (round trips, PnL, entry/target stats from get_Agent_report)
   * @param {string} agentId - Agent ID
   */
  getAgentTradeSummary: (agentId) =>
    apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_AGENT_TRADE_SUMMARY(agentId)),

  // ============================================
  // PNL STRATEGY
  // ============================================

  createPnlStrategy: (data) => apiData("post", API_ROUTES.PNL_STRATEGY.CREATE, data),
  getPnlStrategies: (status) => apiData("get", API_ROUTES.PNL_STRATEGY.GET_ALL, null, status ? { status } : {}),
  getPnlStrategyById: (id) => apiData("get", API_ROUTES.PNL_STRATEGY.GET_BY_ID(id)),
  getPnlStrategyPnl: (id) => apiData("get", API_ROUTES.PNL_STRATEGY.GET_PNL(id)),
  updatePnlStrategy: (id, data) => apiData("put", API_ROUTES.PNL_STRATEGY.UPDATE(id), data),
  cancelPnlStrategy: (id) => apiData("post", API_ROUTES.PNL_STRATEGY.CANCEL(id)),
  deletePnlStrategy: (id) => apiData("delete", API_ROUTES.PNL_STRATEGY.DELETE(id)),
  
  // Backwards-compatible aliases for original "Quoting Engine" API names
  addQuotingAgent: (data) => apiData("post", API_ROUTES.TOLL_GATE_ENGINE.ADD_AGENT, data),
  getQuotingAgents: () => apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_AGENTS),
  getActiveQuotingAgents: () => apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_AGENTS, null, { Agent_status: 'Active' }),
  getQuotingSnapshot: (agentName) => apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_SNAPSHOT(agentName)),
  killQuotingAgent: (id) => apiData("post", API_ROUTES.TOLL_GATE_ENGINE.KILL_AGENT(id)),
  getQuotingTransactions: (agentId) => apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_TRANSACTIONS(agentId)),
  getQuotingOpenOrders: () => apiData("get", API_ROUTES.TOLL_GATE_ENGINE.GET_OPEN_ORDERS),
};

/**
 * Export helper functions for direct use
 */
export { getAuthHeaders, apiCall, saveToken, getLoginType, clearAuth };

/**
 * Export default as api object
 */
export default api;
