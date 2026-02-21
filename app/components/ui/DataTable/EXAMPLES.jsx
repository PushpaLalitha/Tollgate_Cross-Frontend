/**
 * DataTable Component - Usage Examples
 * 
 * This file contains various real-world usage examples for the DataTable component.
 * Copy and adapt these examples to your specific needs.
 */

'use client';

import { useState } from 'react';
import { DataTable } from '@/components/ui';
import { FiMapPin, FiMail, FiPhone, FiDollarSign } from 'react-icons/fi';
import { MdCheckCircle, MdCancel } from 'react-icons/md';

// ============================================
// EXAMPLE 1: Simple User Table
// ============================================

export function SimpleUserTable() {
  const users = [
    { id: 1, name: 'John Doe', email: 'john@example.com', role: 'Admin' },
    { id: 2, name: 'Jane Smith', email: 'jane@example.com', role: 'User' },
    { id: 3, name: 'Bob Johnson', email: 'bob@example.com', role: 'Editor' },
  ];

  const columns = [
    { key: 'name', label: 'Name', width: 'min-w-[180px]' },
    { key: 'email', label: 'Email', width: 'min-w-[200px]' },
    { key: 'role', label: 'Role', width: 'min-w-[120px]' },
  ];

  return <DataTable data={users} columns={columns} />;
}

// ============================================
// EXAMPLE 2: Trading Bot Ledger
// ============================================

export function TradingBotLedger() {
  const [bots] = useState([
    {
      id: 1,
      botName: 'BTC-GRID-001',
      exchange: 'Binance',
      pair: 'BTC/USDT',
      profit: 245.50,
      status: 'Active',
      lastUpdate: '2 mins ago',
      isActive: true,
    },
    {
      id: 2,
      botName: 'ETH-SPREAD-002',
      exchange: 'Bybit',
      pair: 'ETH/USDT',
      profit: -12.30,
      status: 'Paused',
      lastUpdate: '10 mins ago',
      isActive: false,
    },
  ]);

  const columns = [
    {
      key: 'botName',
      label: 'Bot Name',
      width: 'min-w-[180px]',
      render: (row) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-linear-to-br from-blue-500/20 to-cyan-500/40 flex items-center justify-center">
            <span className="text-xs font-bold text-blue-600">
              {row.botName.substring(0, 2)}
            </span>
          </div>
          <span className="font-medium">{row.botName}</span>
        </div>
      ),
    },
    {
      key: 'exchange',
      label: 'Exchange',
      render: (row) => <span className="text-sm">{row.exchange}</span>,
    },
    { key: 'pair', label: 'Pair', render: (row) => <span className="font-mono text-sm">{row.pair}</span> },
    {
      key: 'profit',
      label: 'Profit (USDT)',
      render: (row) => (
        <span className={`font-semibold ${row.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {row.profit >= 0 ? '+' : ''}{row.profit.toFixed(2)}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium
            ${row.status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}
          `}
        >
          {row.status === 'Active' ? <MdCheckCircle /> : <MdCancel />}
          {row.status}
        </span>
      ),
    },
    { key: 'lastUpdate', label: 'Last Update', render: (row) => <span className="text-xs text-zinc-500">{row.lastUpdate}</span> },
  ];

  return (
    <DataTable
      data={bots}
      columns={columns}
      getRowClassName={(row) => (row.isActive ? 'activeRow' : '')}
    />
  );
}

// ============================================
// EXAMPLE 3: Employee Directory with Avatars
// ============================================

export function EmployeeDirectory() {
  const employees = [
    {
      id: 1,
      name: 'Anatoly Belk',
      position: 'Head of Design',
      department: 'Product',
      location: 'Stockholm',
      salary: 115000,
      email: 'anatoly@company.com',
    },
    {
      id: 2,
      name: 'Karina Bator',
      position: 'Fullstack Engineer',
      department: 'Engineering',
      location: 'Miami',
      salary: 160000,
      email: 'karina@company.com',
    },
  ];

  const columns = [
    {
      key: 'name',
      label: 'Employee',
      width: 'min-w-[220px]',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-linear-to-br from-purple-500/20 to-pink-500/40 flex items-center justify-center">
            <span className="text-sm font-semibold text-purple-600">
              {row.name.split(' ').map((n) => n[0]).join('')}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-zinc-900">{row.name}</span>
            <span className="text-xs text-zinc-500">{row.position}</span>
          </div>
        </div>
      ),
    },
    { key: 'department', label: 'Department', render: (row) => <span className="text-sm">{row.department}</span> },
    {
      key: 'location',
      label: 'Location',
      render: (row) => (
        <div className="flex items-center gap-2">
          <FiMapPin className="w-4 h-4 text-zinc-400" />
          <span className="text-sm">{row.location}</span>
        </div>
      ),
    },
    {
      key: 'email',
      label: 'Email',
      width: 'min-w-[180px]',
      render: (row) => (
        <div className="flex items-center gap-2">
          <FiMail className="w-4 h-4 text-zinc-400" />
          <a href={`mailto:${row.email}`} className="text-sm text-blue-600 hover:underline">
            {row.email}
          </a>
        </div>
      ),
    },
    {
      key: 'salary',
      label: 'Salary',
      render: (row) => (
        <div className="flex items-center gap-1">
          <FiDollarSign className="w-4 h-4 text-zinc-400" />
          <span className="text-sm font-medium">{row.salary.toLocaleString()}</span>
        </div>
      ),
    },
  ];

  return <DataTable data={employees} columns={columns} />;
}

// ============================================
// EXAMPLE 4: Transaction History with Loading
// ============================================

export function TransactionHistory() {
  const [loading, setLoading] = useState(false);
  const [transactions] = useState([
    { id: 1, date: '2024-03-15', type: 'Deposit', amount: 1000, status: 'Completed' },
    { id: 2, date: '2024-03-14', type: 'Withdrawal', amount: -250, status: 'Pending' },
    { id: 3, date: '2024-03-13', type: 'Trade', amount: 50, status: 'Completed' },
  ]);

  const columns = [
    { key: 'date', label: 'Date', width: 'min-w-[120px]' },
    {
      key: 'type',
      label: 'Type',
      render: (row) => (
        <span
          className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium
            ${row.type === 'Deposit' ? 'bg-green-50 text-green-700' : ''}
            ${row.type === 'Withdrawal' ? 'bg-red-50 text-red-700' : ''}
            ${row.type === 'Trade' ? 'bg-blue-50 text-blue-700' : ''}
          `}
        >
          {row.type}
        </span>
      ),
    },
    {
      key: 'amount',
      label: 'Amount (USD)',
      render: (row) => (
        <span className={`font-semibold ${row.amount >= 0 ? 'text-green-600' : 'text-red-600'}`}>
          {row.amount >= 0 ? '+' : ''}{row.amount}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => (
        <span
          className={`text-sm
            ${row.status === 'Completed' ? 'text-green-600' : 'text-yellow-600'}
          `}
        >
          {row.status}
        </span>
      ),
    },
  ];

  return (
    <div>
      <button
        onClick={() => {
          setLoading(true);
          setTimeout(() => setLoading(false), 2000);
        }}
        className="mb-4 px-4 py-2 bg-blue-500 text-white rounded-lg"
      >
        Reload Transactions
      </button>
      <DataTable data={transactions} columns={columns} loading={loading} />
    </div>
  );
}

// ============================================
// EXAMPLE 5: Contact List with Selection
// ============================================

export function ContactList() {
  const [selectedContacts, setSelectedContacts] = useState([]);
  
  const contacts = [
    { id: 1, name: 'Alice Johnson', phone: '+1 234 567 8900', email: 'alice@example.com', company: 'Tech Corp' },
    { id: 2, name: 'Bob Williams', phone: '+1 234 567 8901', email: 'bob@example.com', company: 'Design Studio' },
    { id: 3, name: 'Carol Davis', phone: '+1 234 567 8902', email: 'carol@example.com', company: 'Marketing Inc' },
  ];

  const columns = [
    { key: 'name', label: 'Name', width: 'min-w-[180px]' },
    {
      key: 'phone',
      label: 'Phone',
      render: (row) => (
        <div className="flex items-center gap-2">
          <FiPhone className="w-4 h-4 text-zinc-400" />
          <span className="text-sm font-mono">{row.phone}</span>
        </div>
      ),
    },
    { key: 'email', label: 'Email', width: 'min-w-[200px]' },
    { key: 'company', label: 'Company' },
  ];

  const handleSelection = (selectedIds) => {
    setSelectedContacts(selectedIds);
  };

  return (
    <div>
      {selectedContacts.length > 0 && (
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm font-medium text-blue-900">
            {selectedContacts.length} contact{selectedContacts.length !== 1 ? 's' : ''} selected
          </p>
          <div className="mt-2 flex gap-2">
            <button className="px-3 py-1.5 bg-blue-500 text-white rounded text-sm">
              Send Email
            </button>
            <button className="px-3 py-1.5 bg-red-500 text-white rounded text-sm">
              Delete
            </button>
          </div>
        </div>
      )}
      <DataTable data={contacts} columns={columns} onRowSelect={handleSelection} />
    </div>
  );
}

// ============================================
// EXAMPLE 6: Compact Table (No Selection/Serial)
// ============================================

export function CompactProductTable() {
  const products = [
    { id: 1, sku: 'PRD-001', name: 'Widget A', price: 29.99, stock: 150 },
    { id: 2, sku: 'PRD-002', name: 'Widget B', price: 49.99, stock: 75 },
    { id: 3, sku: 'PRD-003', name: 'Widget C', price: 19.99, stock: 0 },
  ];

  const columns = [
    { key: 'sku', label: 'SKU', width: 'min-w-[100px]' },
    { key: 'name', label: 'Product Name', width: 'min-w-[180px]' },
    {
      key: 'price',
      label: 'Price',
      render: (row) => <span className="font-medium">${row.price.toFixed(2)}</span>,
    },
    {
      key: 'stock',
      label: 'Stock',
      render: (row) => (
        <span className={row.stock === 0 ? 'text-red-600 font-semibold' : 'text-zinc-700'}>
          {row.stock === 0 ? 'Out of Stock' : `${row.stock} units`}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      data={products}
      columns={columns}
      selectable={false}
      showSerialNumber={false}
    />
  );
}

