'use client';

export default function DataTable({ 
  columns = [],
  data = [],
  striped = true,
  hoverable = true,
  bordered = false,
  compact = false,
  onRowClick = null
}) {
  return (
    <div className="w-full overflow-x-auto overflow-y-auto max-h-[calc(100vh-300px)] rounded-lg border border-zinc-200">
      <table className="w-full">
        <thead className="bg-zinc-50 border-b border-zinc-200 sticky top-0 z-10">
          <tr>
            {columns.map((column, index) => (
              <th
                key={index}
                className={`
                  ${compact ? 'px-3 py-2' : 'px-6 py-3'}
                  text-left font-bold text-zinc-700 uppercase tracking-wider
                `}
                style={{ fontSize: '0.875rem' }}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-zinc-200">
          {data.map((row, rowIndex) => (
            <tr
              key={rowIndex}
              onClick={() => onRowClick && onRowClick(row)}
              className={`
                ${striped && rowIndex % 2 === 1 ? 'bg-zinc-50' : 'bg-white'}
                ${hoverable ? 'hover:bg-blue-50 transition-colors' : ''}
                ${onRowClick ? 'cursor-pointer' : ''}
                ${bordered ? 'border-b border-zinc-200' : ''}
              `}
            >
              {columns.map((column, colIndex) => (
                <td
                  key={colIndex}
                  className={`
                    ${compact ? 'px-3 py-2' : 'px-6 py-4'}
                    text-base font-semibold text-zinc-900
                  `}
                >
                  {column.render 
                    ? column.render(row[column.accessor], row) 
                    : row[column.accessor]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      
      {data.length === 0 && (
        <div className="text-center py-12 text-zinc-500">
          No data available
        </div>
      )}
    </div>
  );
}

