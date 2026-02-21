'use client';

/**
 * Pagination Demo Component
 * 
 * Interactive demo showcasing all features of the Pagination component
 * Use this page to test and visualize the pagination
 */

import { useState } from 'react';
import Pagination from './Pagination';

// Sample data generator
const generateSampleData = (count) => {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `Item ${i + 1}`,
    description: `This is sample item number ${i + 1}`,
    category: ['Electronics', 'Books', 'Clothing', 'Food'][i % 4],
    price: `$${(Math.random() * 100).toFixed(2)}`,
  }));
};

export default function PaginationDemo() {
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(250);
  
  // Generate sample data
  const allData = generateSampleData(totalItems);
  
  // Calculate paginated data
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedData = allData.slice(startIndex, endIndex);

  const handleItemsPerPageChange = (newItemsPerPage) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1); // Reset to first page
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Pagination Component Demo
          </h1>
          <p className="text-gray-600">
            Interactive demo showcasing all features of the pagination component
          </p>
        </div>

        {/* Controls */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Demo Controls</h2>
          <div className="flex gap-4 flex-wrap">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Total Items
              </label>
              <input
                type="number"
                value={totalItems}
                onChange={(e) => {
                  setTotalItems(parseInt(e.target.value) || 0);
                  setCurrentPage(1);
                }}
                className="px-3 py-2 border border-gray-300 rounded-md w-32"
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Current Page
              </label>
              <span className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-md inline-block w-32">
                {currentPage}
              </span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Items Per Page
              </label>
              <span className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-md inline-block w-32">
                {itemsPerPage}
              </span>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Total Pages
              </label>
              <span className="px-3 py-2 bg-gray-100 border border-gray-300 rounded-md inline-block w-32">
                {Math.ceil(totalItems / itemsPerPage)}
              </span>
            </div>
          </div>
        </div>

        {/* Data Display */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">Sample Data</h2>
          
          {paginatedData.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No items to display
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      #
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Description
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Price
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {paginatedData.map((item, index) => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {startIndex + index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {item.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {item.description}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {item.price}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination Component */}
        <Pagination
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={handleItemsPerPageChange}
          showProgressBar={true}
          showItemRange={true}
          itemsPerPageOptions={[5, 10, 20, 50, 100]}
        />

        {/* Features List */}
        <div className="bg-white rounded-lg shadow-sm p-6 mt-6">
          <h2 className="text-lg font-semibold mb-4">Features Demonstrated</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✓</span>
              <span className="text-sm text-gray-600">Smart ellipsis placement</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✓</span>
              <span className="text-sm text-gray-600">Dynamic theme colors</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✓</span>
              <span className="text-sm text-gray-600">Keyboard navigation (← →)</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✓</span>
              <span className="text-sm text-gray-600">Items per page selector</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✓</span>
              <span className="text-sm text-gray-600">Progress bar with animation</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✓</span>
              <span className="text-sm text-gray-600">Item range display</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✓</span>
              <span className="text-sm text-gray-600">Responsive design</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✓</span>
              <span className="text-sm text-gray-600">Accessibility (ARIA)</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✓</span>
              <span className="text-sm text-gray-600">Boundary handling</span>
            </div>
            <div className="flex items-start gap-2">
              <span className="text-green-500 mt-1">✓</span>
              <span className="text-sm text-gray-600">Smooth transitions</span>
            </div>
          </div>
        </div>

        {/* Try These Section */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mt-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">Try These:</h3>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>• Change total items to see ellipsis behavior (try 0, 50, 500, 1000)</li>
            <li>• Use keyboard arrows (← →) to navigate pages</li>
            <li>• Change items per page and see how it resets to page 1</li>
            <li>• Navigate to last page and try clicking next (disabled)</li>
            <li>• Watch the progress bar animate as you change pages</li>
            <li>• Resize your browser to see responsive behavior</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

