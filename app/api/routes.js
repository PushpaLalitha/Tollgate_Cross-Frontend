/**
 * ============================================
 * API ROUTES CONFIGURATION
 * ============================================
 * Centralized API endpoint definitions
 * Organized by feature and functionality
 * 
 * Usage:
 * import { API_ROUTES } from '@/api/routes';
 * const url = API_ROUTES.AUTH.LOGIN;
 */

// const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081";
// const BASE_URL = "https://hyperliquid.stringx.io/hypeapi";
const BASE_URL = "http://localhost:8081";

/**
 * All API endpoints organized by domain
 * Dynamic routes are exported as functions
 */
export const API_ROUTES = {
  // ============================================
  // AUTHENTICATION
  // ============================================
  AUTH: {
    LOGIN: `${BASE_URL}/login`,
    SIGNUP: `${BASE_URL}/signup`,
    LOGOUT: `${BASE_URL}/logout`,
  },

  // ============================================
  // ACCOUNTS MANAGEMENT
  // ============================================
  ACCOUNTS: {
    ADD_ACCOUNT: `${BASE_URL}/addaccount`,
    ADD_TIP_ACCOUNT: `${BASE_URL}/addtipaccount`,
    GET_ACCOUNTS: `${BASE_URL}/getaccount`,
    GET_TIP_ACCOUNTS: `${BASE_URL}/gettipaccount`,
    UPDATE_ACCOUNT: (id) => `${BASE_URL}/updateaccount/${id}`,
    DELETE_ACCOUNT: (id) => `${BASE_URL}/deleteaccount/${id}`,
  },

  // ============================================
  // BOTS & AGENTS
  // ============================================
  BOTS: {
    // Add bots
    ADD_RATIO_BOT: `${BASE_URL}/addratiobot`,
    ADD_DEX_RATIO_BOT: `${BASE_URL}/adddexratiobot`,
    ADD_SPREAD_RATIO_BOT: `${BASE_URL}/addspreadratiobot`,
    ADD_OCO_GRID_BOT: `${BASE_URL}/addbot`,
    
    // Get bots
    GET_BOTS: `${BASE_URL}/getbots`,
    GET_SPREAD_BOTS: `${BASE_URL}/getspreadbots`,
    GET_OCO_GRID_BOTS: `${BASE_URL}/getbot`,
    GET_OCO_GRID_BOTS_BY_GROUP: (botGroupId) => `${BASE_URL}/getbotsbygroup/${botGroupId}`,
    GET_OCO_GRID_NET_AVG_PRICES: (botGroupId) => `${BASE_URL}/getnetavgprices/${botGroupId}`,
    GET_FILTERED_SPREAD_BOTS: `${BASE_URL}/get_filtered_spreadbots`,
    GET_FILTERED_SPREAD_BOTS_BY_NAME: `${BASE_URL}/get_filtered_spreadbotsByname`,
    GET_OCO_GRID_ORDERS: `${BASE_URL}/getorderswithorderid`,
    
    // Bot actions
    CANCEL_BOT: (id) => `${BASE_URL}/cancelbot/${id}`,
    CANCEL_BOT_POST: `${BASE_URL}/cancelbot`,
    CANCEL_SPREAD_BOT: `${BASE_URL}/cancelspreadbot`,
    ACTIVATE_BOT: `${BASE_URL}/editbot`,
    UPDATE_BOT: (id) => `${BASE_URL}/updatebot/${id}`,
  },

  // ============================================
  // TRANSACTIONS - ALL TYPES
  // ============================================
  TRANSACTIONS: {
    // General
    GET_ALL: `${BASE_URL}/gettransactions`,
    GET_CEX: `${BASE_URL}/getCextransactions`,
    GET_FUTURE: `${BASE_URL}/getfuturetransactions`,
    GET_PRICING: `${BASE_URL}/getPricingtransactions`,
    GET_BASE_PRICING: `${BASE_URL}/getBasePricingtransactions`,
    
    // Deribit
    GET_DERIBIT: `${BASE_URL}/getDeribitDetransactions`,
    
    // Binance - USDM
    GET_COINM: `${BASE_URL}/getCoinMDetransactions`,
    GET_USDM_TO_SPOT: `${BASE_URL}/getusdMToSpottransactions`,
    GET_USDM_TO_COINM: `${BASE_URL}/getusdMToCoinMtransactions`,
    GET_COINM_TO_USDM: `${BASE_URL}/getCoinMTousdMtransactions`,
    GET_COINM_TO_SPOT: `${BASE_URL}/getCoinMToSpottransactions`,
    
    // Bybit
    GET_BYBIT_SPOT: `${BASE_URL}/getBybitSpottransactions`,
    GET_BYBIT_FUT_LINEAR: `${BASE_URL}/getBybitFutLineartransactions`,
    GET_BYBIT_FUT_INVERSE: `${BASE_URL}/getBybitFutInversetransactions`,
    
    // HFT - Spot
    GET_SELLING_SPOT_HFT: `${BASE_URL}/getSellingSpotMHFTtransactions`,
    GET_BUYING_SPOT_HFT: `${BASE_URL}/getBuyingSpotMHFTtransactions`,
    
    // HFT - USDM
    GET_SELLING_HFT: `${BASE_URL}/getSellingHFTtransactions`,
    GET_BUYING_HFT: `${BASE_URL}/getBuyingHFTtransactions`,
    
    // HFT - CoinM
    GET_SELLING_COINM_HFT: `${BASE_URL}/getSellingCoinMHFTtransactions`,
    GET_BUYING_COINM_HFT: `${BASE_URL}/getBuyingCoinMHFTtransactions`,
    
    // HFT - Bybit Linear
    GET_SELLING_BYBIT_HFT: `${BASE_URL}/getSellingBybitLinearHFTtransactions`,
    GET_BUYING_BYBIT_HFT: `${BASE_URL}/getBuyingBybitLinearHFTtransactions`,
    
    // HFT - Bybit Spot
    GET_SELLING_BYBIT_SPOT_HFT: `${BASE_URL}/getSellingBybitSpotHFTtransactions`,
    GET_BUYING_BYBIT_SPOT_HFT: `${BASE_URL}/getBuyingBybitSpotHFTtransactions`,
    
    // HFT - Bybit Inverse
    GET_SELLING_BYBIT_COINM_HFT: `${BASE_URL}/getSellingBybitInverseHFTtransactions`,
    GET_BUYING_BYBIT_COINM_HFT: `${BASE_URL}/getBuyingBybitInverseHFTtransactions`,
    
    // Mean Spread
    GET_SELLING_MEAN_SPREAD: `${BASE_URL}/getsellingMeanSpreadtransaction`,
    GET_BUYING_MEAN_SPREAD: `${BASE_URL}/getbuyingMeanSpreadtransaction`,
    
    // Ratio transactions
    GET_BINANCE_COINM_RATIO: `${BASE_URL}/get_coinmratio_transactions`,
    GET_BINANCE_SPOT_RATIO: `${BASE_URL}/get_spotratio_transactions`,
    GET_BINANCE_RATIO: `${BASE_URL}/get_ratio_transactions`,
    GET_DERIBIT_RATIO: `${BASE_URL}/get_deribitratio_transactions`,
    GET_FILTERED_RATIO: `${BASE_URL}/get_filtered_ratio_transactions`,
    
    // Bot-specific transactions
    GET_BOT_TRANSACTIONS: (botId) => `${BASE_URL}/getbottransactions/${botId}`,
  },

  // ============================================
  // ORDER BOOKS
  // ============================================
  ORDER_BOOKS: {
    // Spot HFT
    GET_SELLING_SPOT_HFT: `${BASE_URL}/getSellingSpotHFTorders`,
    GET_BUYING_SPOT_HFT: `${BASE_URL}/getBuyingSpotHFTorders`,
    
    // USDM HFT
    GET_SELLING_HFT: `${BASE_URL}/getSellingHFTorders`,
    GET_BUYING_HFT: `${BASE_URL}/getBuyingHFTorders`,
    
    // CoinM HFT
    GET_SELLING_COINM_HFT: `${BASE_URL}/getSellingCoinMHFTorders`,
    GET_BUYING_COINM_HFT: `${BASE_URL}/getBuyingCoinMHFTorders`,
    
    // Bybit Linear HFT
    GET_SELLING_BYBIT_HFT: `${BASE_URL}/getSellingBybitLinearHFTorders`,
    GET_BUYING_BYBIT_HFT: `${BASE_URL}/getBuyingBybitLinearHFTorders`,
    
    // Bybit Spot HFT
    GET_SELLING_BYBIT_SPOT_HFT: `${BASE_URL}/getSellingBybitSpotHFTorders`,
    GET_BUYING_BYBIT_SPOT_HFT: `${BASE_URL}/getBuyingBybitSpotHFTorders`,
    
    // Bybit Inverse HFT
    GET_SELLING_BYBIT_COINM_HFT: `${BASE_URL}/getSellingBybitInverseHFTorders`,
    GET_BUYING_BYBIT_COINM_HFT: `${BASE_URL}/getBuyingBybitInverseHFTorders`,
    
    // Mean Spread Orders
    GET_SELLING_MEAN_SPREAD: `${BASE_URL}/getsellingMeanSpreadorders`,
    GET_BUYING_MEAN_SPREAD: `${BASE_URL}/get_buyingMeanSpreadorders`,
    
    // Ratio Orders
    GET_COINM_RATIO_ORDERS: `${BASE_URL}/get_coinmratio_orders`,
    GET_SPOT_RATIO_ORDERS: `${BASE_URL}/get_spotratio_orders`,
    GET_RATIO_ORDERS: `${BASE_URL}/get_ratio_orders`,
    GET_DERIBIT_RATIO_ORDERS: `${BASE_URL}/get_deribtratio_orders`,
  },

  // ============================================
  // ALERTS & NOTIFICATIONS
  // ============================================
  ALERTS: {
    ADD_ALERT: `${BASE_URL}/addalert`,
    GET_ALERTS: `${BASE_URL}/getalerts`,
    UPDATE_ALERT: (id) => `${BASE_URL}/updatealert/${id}`,
    DELETE_ALERT: (id) => `${BASE_URL}/deletealert/${id}`,
  },

  // ============================================
  // DEX (Decentralized Exchange)
  // ============================================
  DEX: {
    ADD_DEX: `${BASE_URL}/adddex`,
    GET_PAIRS: `${BASE_URL}/getdextoken`,
    GET_DEX_DATA: `${BASE_URL}/getdexdata`,
  },

  // ============================================
  // SYMBOLS & MARKETS
  // ============================================
  SYMBOLS: {
    // Deribit
    GET_DERIBIT_CURRENCIES: `${BASE_URL}/getcurrencies`,
    GET_DERIBIT_SYMBOLS: `${BASE_URL}/gtSymbls`,
    
    // Binance
    GET_BINANCE_SPOT: `${BASE_URL}/getSpotBinanceSymbols`,
    GET_BINANCE_USDM: `${BASE_URL}/getUSDMBinanceSymbols`,
    GET_BINANCE_COINM: `${BASE_URL}/getCOINMBinanceSymbols`,
    // Asterdex
    GET_ASTERDEX_FUT: `${BASE_URL}/gtasterSymbls`,
    // Apex
    GET_APEX_SYMBOLS: `${BASE_URL}/gtApexSymbls`,
    // Bybit
    GET_BYBIT_SPOT: `${BASE_URL}/getSpotBybitSymbols`,
    GET_BYBIT_LINEAR: `${BASE_URL}/getLinearBybitSymbols`,
    GET_BYBIT_INVERSE: `${BASE_URL}/getInverseBybitSymbols`,
    
    // Gate.io
    GET_GATE_SPOT: `${BASE_URL}/getSpotGateSymbols`,
    GET_GATE_FUT: `${BASE_URL}/getFutGateSymbols`,

    // Hyperliquid (dynamic endpoint with type parameter)
    GET_HYPERLIQUID_SYMBOLS: `${BASE_URL}/gtHypLqdSymbls`,
  },

  // ============================================
  // DASHBOARD & ANALYTICS
  // ============================================
  DASHBOARD: {
    GET_DASHBOARD: `${BASE_URL}/dashboardData`,
    GET_CHART_DATA: `${BASE_URL}/StockPrice`,
    GET_SCANNING_LOGS: `${BASE_URL}/scanning_logs`,
    GET_ACTIVE_VOLUME_2PM: `${BASE_URL}/getactivevolume2pmdata`,
    GET_ACTIVE_VOLUME_2PM_TOTAL: `${BASE_URL}/getactivevolume2pmdatatotal`,
    GET_PORTFOLIO: `${BASE_URL}/get_portfolio`,
  },

  // ============================================
  // REPORTS
  // ============================================
  REPORTS: {
    // Summary Reports
    ADD_SUMMARY_REPORT: `${BASE_URL}/addsummaryreport`,
    GET_SUMMARY_REPORT: `${BASE_URL}/getsummaryreport`,
    UPDATE_SUMMARY_REPORT: (id) => `${BASE_URL}/updatesummaryreport/${id}`,
    DELETE_SUMMARY_REPORT: (id) => `${BASE_URL}/deletesummaryreport/${id}`,
    GET_SUMMARY_SYMBOLS_PRICE: `${BASE_URL}/getsummaryreportsymbolsprice`,
    
    // Volume Reports
    GET_VOLUME_REPORT: `${BASE_URL}/getvolumereport`,
    GET_VOLUME_REPORT_BY_TIME: `${BASE_URL}/getvolumereportbytime`,
    // GET_VOLUME_REPORT_TOTAL: `${BASE_URL}/getvolumereportTotal`,
    GET_VOLUME_REPORT_TOTAL: `${BASE_URL}/getvolumereport`,
    // GET_VOLUME_REPORT_BY_TIME_TOTAL: `${BASE_URL}/getvolumereportbytimeTotal`,
    GET_VOLUME_REPORT_BY_TIME_TOTAL: `${BASE_URL}/getvolumereportbytime`,
    
    // Investment Reports
    GET_RTPS_BY_EXCHANGE: `${BASE_URL}/getrtpsbyexchange`,
    ADD_TOTAL_INVESTMENT_APY: `${BASE_URL}/addTotalInvestmentApy`,
    GET_TOTAL_INVESTMENT_APY: `${BASE_URL}/getTotalInvestmentApyByExchange`,
    GET_TOTAL_INVESTMENT_APY_TOTAL: `${BASE_URL}/getTotalInvestmentApyByExchangeTotal`,
  },

  // ============================================
  // UTILITIES & CONFIGURATION
  // ============================================
  UTILS: {
    GET_PRICE: `${BASE_URL}/get_price`,
    UPDATE_SPREAD_QUANTITIES: `${BASE_URL}/update_spread_ratio_quantities`,
    GET_BOT_CONFIG: `${BASE_URL}/get_bot_config`,
    UPDATE_THRESHOLD: `${BASE_URL}/update-threshold`,
  },

  // ============================================
  // DEX EXTERNAL (Separate Service)
  // ============================================
  DEX_EXTERNAL: {
    // BASE_URL: process.env.NEXT_PUBLIC_DEX_API_URL || "http://localhost:8085",
    BASE_URL: "https://dex1back.stringx.io",
    LOGIN: "https://dex1back.stringx.io/login",
    GET_PAIRS: "https://dex1back.stringx.io/getdextoken",
    GET_WALLET: "https://dex1back.stringx.io/getwallet",
    GET_MULTI_WALLET: "https://dex1back.stringx.io/getmultiwallet",
  },

  // ============================================
  // PNL STRATEGY
  // ============================================
  PNL_STRATEGY: {
    CREATE: `${BASE_URL}/pnl-strategies`,
    GET_ALL: `${BASE_URL}/pnl-strategies`,
    GET_BY_ID: (id) => `${BASE_URL}/pnl-strategies/${id}`,
    GET_PNL: (id) => `${BASE_URL}/pnl-strategies/${id}/pnl`,
    UPDATE: (id) => `${BASE_URL}/pnl-strategies/${id}`,
    CANCEL: (id) => `${BASE_URL}/pnl-strategies/${id}/cancel`,
    // DELETE: (id) => `${BASE_URL}/pnl-strategies/${id}`,
  },

  // ============================================
  // QUOTING ENGINE
  // ============================================
  TOLL_GATE_ENGINE: {
    ADD_AGENT: `${BASE_URL}/addagent`,
    GET_AGENTS: `${BASE_URL}/getagents`,
    GET_SNAPSHOT: (agentName) => `${BASE_URL}/snapshot/${agentName}`,
    KILL_AGENT: (id) => `${BASE_URL}/killagent/${id}`,
    GET_TRANSACTIONS: (agentId) => `${BASE_URL}/getagenttransactions/${agentId}`,
    // Trade summary (buy/sell VWAPs, quantities, values)
    GET_TRADE_SUMMARY: (agentName) => `${BASE_URL}/gettradesummary/${agentName}`,
    // Agent report trade summary (round trips, PnL, entry stats from get_Agent_report)
    GET_AGENT_TRADE_SUMMARY: (agentId) => `${BASE_URL}/getagenttradesummary/${agentId}`,
    GET_OPEN_ORDERS: `${BASE_URL}/getopenorders`,
  },
};

/**
 * Export base URL for custom endpoint building
 */
export const BASE_API_URL = BASE_URL;

/**
 * Export environment check helpers
 */
export const isProduction = process.env.NODE_ENV === 'production';
export const isDevelopment = process.env.NODE_ENV === 'development';

