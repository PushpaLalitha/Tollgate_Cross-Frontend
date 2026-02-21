'use client';

export default function SimpleTable({ 
  headers = [],
  rows = [],
  variant = 'default',
  size = 'md'
}) {
  const variants = {
    default: 'border-zinc-200',
    primary: 'border-blue-200',
    minimal: 'border-transparent',
  };

  const sizes = {
    sm: 'text-xs px-2 py-1',
    md: 'text-sm px-4 py-2',
    lg: 'text-base px-6 py-3',
  };

  const headerSizes = {
    sm: 'text-sm px-2 py-1',
    md: 'px-4 py-2',
    lg: 'text-base px-6 py-3',
  };

  return (
    <div className="w-full overflow-x-auto overflow-y-auto max-h-[calc(100vh-300px)]">
      <table className={`w-full border ${variants[variant]} rounded-lg`}>
        {headers.length > 0 && (
          <thead className="bg-zinc-100 sticky top-0 z-10">
            <tr>
              {headers.map((header, index) => (
                <th
                  key={index}
                  className={`
                    ${headerSizes[size]}
                    text-left font-bold text-zinc-700
                    border-b border-zinc-200
                  `}
                  style={size === 'md' ? { fontSize: '0.875rem' } : undefined}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              className="border-b border-zinc-200 last:border-b-0 hover:bg-zinc-50 transition-colors"
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={`${sizes[size]} font-semibold text-zinc-900`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

