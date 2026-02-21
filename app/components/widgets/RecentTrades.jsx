'use client';

import { useTheme } from '../../contexts/ThemeContext';
import { getTextHoverClasses } from '../../utils/themeClasses';

export default function RecentTrades() {
  const { currentTheme } = useTheme();
  const trades = [
    {
      symbol: 'AAPL',
      type: 'BUY',
      shares: 50,
      price: '$184.50',
      time: '2 min ago',
      status: 'completed',
    },
    {
      symbol: 'TSLA',
      type: 'SELL',
      shares: 25,
      price: '$242.80',
      time: '15 min ago',
      status: 'completed',
    },
    {
      symbol: 'GOOGL',
      type: 'BUY',
      shares: 30,
      price: '$141.20',
      time: '1 hour ago',
      status: 'completed',
    },
    {
      symbol: 'MSFT',
      type: 'BUY',
      shares: 40,
      price: '$384.90',
      time: '2 hours ago',
      status: 'pending',
    },
  ];

  return (
    <div className="bg-zinc-50 rounded-lg border border-zinc-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-zinc-900">
          Recent Trades
        </h2>
        <button className={`text-sm ${getTextHoverClasses(currentTheme)} font-medium`}>
          View All
        </button>
      </div>
      <div className="space-y-3">
        {trades.map((trade, index) => (
          <div
            key={index}
            className="flex items-center justify-between p-3 rounded-lg bg-white border border-zinc-100 hover:shadow-sm transition-all"
          >
            <div className="flex items-center gap-3 flex-1">
              <div
                className={`px-2 py-1 rounded text-xs font-bold ${
                  trade.type === 'BUY'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-red-100 text-red-700'
                }`}
              >
                {trade.type}
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  {trade.symbol}
                </p>
                <p className="text-xs text-zinc-600">
                  {trade.shares} shares @ {trade.price}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p
                className={`text-xs font-medium ${
                  trade.status === 'completed'
                    ? 'text-green-600'
                    : 'text-yellow-600'
                }`}
              >
                {trade.status}
              </p>
              <p className="text-xs text-zinc-600 mt-0.5">
                {trade.time}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

