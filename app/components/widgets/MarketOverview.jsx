export default function MarketOverview() {
  const markets = [
    { name: 'S&P 500', value: '4,783.45', change: '+1.24%', trend: 'up' },
    { name: 'NASDAQ', value: '15,089.90', change: '+0.98%', trend: 'up' },
    { name: 'DOW', value: '37,440.34', change: '+0.45%', trend: 'up' },
    { name: 'BTC/USD', value: '$43,234.56', change: '-2.15%', trend: 'down' },
    { name: 'ETH/USD', value: '$2,345.78', change: '-1.89%', trend: 'down' },
    { name: 'GOLD', value: '$2,056.30', change: '+0.35%', trend: 'up' },
  ];

  return (
    <div className="bg-zinc-50 rounded-lg border border-zinc-200 p-6">
      <h2 className="text-lg font-bold text-zinc-900 mb-4">
        Market Overview
      </h2>
      <div className="space-y-3">
        {markets.map((market, index) => (
          <div
            key={index}
            className="flex items-center justify-between p-3 rounded-lg bg-white border border-zinc-100 hover:shadow-sm transition-all cursor-pointer"
          >
            <div className="flex-1">
              <p className="text-sm font-medium text-zinc-900">
                {market.name}
              </p>
              <p className="text-xs text-zinc-600 mt-0.5">
                {market.value}
              </p>
            </div>
            <span
              className={`text-sm font-semibold ${
                market.trend === 'up' ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {market.change}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

