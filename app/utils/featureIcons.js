import {
  MdDashboard,
  MdAccountCircle,
  MdTrendingUp,
  MdCalculate,
  MdGridOn,
  MdAdd,
  MdCheckCircle,
  MdPauseCircle,
  MdSettings,
  MdVisibility,
  MdOutlineWallet,
  MdBook,
  MdDescription,
} from "react-icons/md";
import {
  HiLightningBolt,
  HiDocumentReport,
  HiCurrencyDollar,
} from "react-icons/hi";
import { RiRobotFill, RiBookOpenFill } from "react-icons/ri";
import { IoCheckmarkCircle, IoCloseCircle } from "react-icons/io5";
import {
  FaChartBar,
  FaExchangeAlt,
  FaUsersCog,
  FaUserTie,
  FaLayerGroup,
} from "react-icons/fa";
import {
  BsArrowUpCircleFill,
  BsArrowDownCircleFill,
  BsFillFileTextFill,
} from "react-icons/bs";

/**
 * Icon mapping for all features in the trading dashboard
 * Maps feature/route names to React Icon components
 */
export const FEATURE_ICONS = {
  // Main features
  dashboard: MdDashboard,
  analytics: FaChartBar,
  // "agent-activity": HiLightningBolt, // REMOVED
  accounts: MdAccountCircle,
  "single-spread-agent": MdTrendingUp,
  "spread-num-den-v4": MdCalculate,
  "oco-grid-agent": MdGridOn,
  "summary-report": HiDocumentReport,
  "total-investment-apy": HiCurrencyDollar,
  agents: RiRobotFill,
  settings: MdSettings,

  // Sub-features
  "oco-num-spread-v3": FaChartBar,
  add: MdAdd,
  "add-account": MdAdd,
  "add-tip-wallet": MdOutlineWallet,
  "active-ledger": MdCheckCircle,
  "inactive-ledger": MdPauseCircle,
  view: MdVisibility,
  "order-book": MdBook,

  // Agent types
  active: MdCheckCircle,
  "active-dual": FaUsersCog,
  "active-grid": FaLayerGroup,
  inactive: MdPauseCircle,

  // ============================================
  // REMOVED: Ledgers
  // ============================================
  // "active-binance-ledger": IoCheckmarkCircle,
  // "active-bybit-ledger": IoCheckmarkCircle,
  // "inactive-binance-ledger": IoCloseCircle,
  // "inactive-bybit-ledger": IoCloseCircle,

  // Other
  "other-ledger": RiBookOpenFill,
  "agent-ledger": MdDescription,
  "accounts-ledger": MdDescription,
  "volume-rtps-report": BsFillFileTextFill,

  // Trading types
  usdm: BsFillFileTextFill,
  spot: BsFillFileTextFill,
  coinm: BsFillFileTextFill,
  linear: BsFillFileTextFill,
  inverse: BsFillFileTextFill,
  selling: BsArrowDownCircleFill,
  buying: BsArrowUpCircleFill,
};

/**
 * Get icon component for a feature name
 * @param {string} featureName - Feature name (kebab-case)
 * @returns {Component} React Icon component
 */
export const getFeatureIcon = (featureName) => {
  return FEATURE_ICONS[featureName] || MdDashboard;
};
