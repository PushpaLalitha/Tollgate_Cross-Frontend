'use client';

import { AutoPageHeader } from '../../components/ui';
import { MdAccountCircle, MdAdd, MdOutlineWallet } from 'react-icons/md';
import Link from 'next/link';

export default function AccountsPage() {
  return (
    <div className="space-y-6">
      <AutoPageHeader
        title="Accounts"
        subtitle="Manage your trading accounts and tip wallets"
        icon={MdAccountCircle}
        actions={
          <>
            <Link href="/features/accounts/add-account">
              <button className="px-4 py-2 text-sm font-medium text-white bg-linear-to-r from-indigo-600 to-purple-600 rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all shadow-sm flex items-center gap-2">
                <MdAdd className="w-4 h-4" />
                Add Account
              </button>
            </Link>
          </>
        }
      />

      {/* Page Content */}
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <h3 className="text-lg font-semibold text-zinc-900 mb-4">Account Management</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link href="/features/accounts/add-account">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdAdd className="w-6 h-6 text-green-600 mb-2" />
              <h4 className="font-medium text-zinc-900">Add Account</h4>
              <p className="text-sm text-zinc-600 mt-1">Create a new trading account</p>
            </div>
          </Link>
          
          <Link href="/features/accounts/add-tip-wallet">
            <div className="p-4 rounded-lg border border-zinc-200 hover:bg-zinc-50 transition-colors cursor-pointer">
              <MdOutlineWallet className="w-6 h-6 text-purple-600 mb-2" />
              <h4 className="font-medium text-zinc-900">Add Tip Wallet</h4>
              <p className="text-sm text-zinc-600 mt-1">Add a new tip wallet</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
