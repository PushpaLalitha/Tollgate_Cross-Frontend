'use client';

import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { 
  HiTrendingUp
} from 'react-icons/hi';
import { 
  MdAccountBalanceWallet
} from 'react-icons/md';
import { 
  FaExchangeAlt,
  FaBullseye
} from 'react-icons/fa';

const StatsContext = createContext();

export function StatsProvider({ children }) {
  const [statsData, setStatsData] = useState([
    {
      title: "Portfolio Value",
      value: "$124,563.89",
      change: "12.5%",
      icon: <MdAccountBalanceWallet className="text-3xl" />,
      trend: "up",
      variant: "orange"
    },
    {
      title: "Today's P&L",
      value: "$3,245.12",
      change: "5.8%",
      icon: <HiTrendingUp className="text-3xl" />,
      trend: "up",
      variant: "blue"
    },
    {
      title: "Total Trades",
      value: "247",
      change: "18",
      icon: <FaExchangeAlt className="text-3xl" />,
      trend: "up",
      variant: "green"
    },
    {
      title: "Win Rate",
      value: "67.8%",
      change: "3.2%",
      icon: <FaBullseye className="text-3xl" />,
      trend: "up",
      variant: "purple"
    }
  ]);

  // ✅ Memoize update stats function to prevent re-renders
  const updateStats = useCallback((newStats) => {
    setStatsData(newStats);
  }, []);

  // ✅ Memoize update single stat function
  const updateSingleStat = useCallback((index, newData) => {
    setStatsData(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], ...newData };
      return updated;
    });
  }, []);

  // Example: Simulate real-time updates (you can remove this)
  useEffect(() => {
    // Uncomment below to simulate real-time data updates every 5 seconds
    // const interval = setInterval(() => {
    //   setStatsData(prev => prev.map(stat => ({
    //     ...stat,
    //     value: `$${(Math.random() * 200000).toFixed(2)}`,
    //     change: `${(Math.random() * 20).toFixed(1)}%`,
    //     trend: Math.random() > 0.5 ? 'up' : 'down'
    //   })));
    // }, 5000);
    // return () => clearInterval(interval);
  }, []);

  // ✅ Memoize context value to prevent unnecessary re-renders
  const contextValue = useMemo(
    () => ({ 
      statsData, 
      setStatsData,
      updateStats,
      updateSingleStat
    }),
    [statsData, updateStats, updateSingleStat]
  );

  return (
    <StatsContext.Provider value={contextValue}>
      {children}
    </StatsContext.Provider>
  );
}

export function useStats() {
  const context = useContext(StatsContext);
  if (!context) {
    throw new Error('useStats must be used within a StatsProvider');
  }
  return context;
}

