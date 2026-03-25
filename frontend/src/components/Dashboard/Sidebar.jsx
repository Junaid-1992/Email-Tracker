import { useState } from 'react';
import { RefreshCw, Plus, Trash2, Mail, LogOut, AlertCircle, CheckCircle, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import {
  useImapAccounts,
  useDeleteImapAccount,
  useSyncImapAccount,
} from '../../hooks/useEmails';
import AddAccountModal from './AddAccountModal';
import { formatDistanceToNow } from 'date-fns';

export default function Sidebar({ selectedAccountId, onSelectAccount }) {
  const { user, logout } = useAuth();
  const { data: accounts = [], isLoading } = useImapAccounts();
  const deleteAccount = useDeleteImapAccount();
  const syncAccount = useSyncImapAccount();
  const [showAdd, setShowAdd] = useState(false);

  return (
    <aside className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col h-full">

      {/* Header */}
      <div className="flex-shrink-0 p-4 border-b border-gray-800">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-upwork-green rounded-md flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-xs">U</span>
          </div>
          <span className="font-semibold text-white text-sm">Upwork Tracker</span>
        </div>
        <p className="text-xs text-gray-500 mt-1 truncate">{user?.email}</p>
      </div>

      {/* All Accounts tab */}
      <div className="flex-shrink-0 p-3 border-b border-gray-800">
        <button
          onClick={() => onSelectAccount(null)}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            selectedAccountId === null
              ? 'bg-upwork-green text-white'
              : 'text-gray-400 hover:text-white hover:bg-gray-800'
          }`}
        >
          <Mail size={15} />
          All Accounts
        </button>
      </div>

      {/* Account list */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-3 mb-2">
          Accounts
        </p>

        {isLoading && (
          <p className="text-xs text-gray-500 px-3">Loading…</p>
        )}

        {accounts.map((account) => (
          <div key={account._id} className="group">
            <button
              onClick={() => onSelectAccount(account._id)}
              className={`w-full flex items-start gap-2 px-3 py-2.5 rounded-lg text-left transition-colors ${
                selectedAccountId === account._id
                  ? 'bg-gray-700 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{account.email}</p>
                <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                  {account.syncError ? (
                    <>
                      <AlertCircle size={10} className="text-red-400 flex-shrink-0" />
                      <span className="text-red-400 truncate">Sync error</span>
                    </>
                  ) : account.lastSyncAt ? (
                    <>
                      <CheckCircle size={10} className="text-green-500 flex-shrink-0" />
                      <span className="truncate">
                        {formatDistanceToNow(new Date(account.lastSyncAt), { addSuffix: true })}
                      </span>
                    </>
                  ) : (
                    <span>Never synced</span>
                  )}
                </p>
              </div>
            </button>

            {/* Account actions */}
            <div className="flex gap-1 px-3 pb-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => syncAccount.mutate(account._id)}
                disabled={syncAccount.isPending}
                className="btn-ghost p-1 text-xs"
                title="Sync now"
              >
                <RefreshCw size={12} className={syncAccount.isPending ? 'animate-spin' : ''} />
              </button>
              <button
                onClick={() => {
                  if (confirm(`Remove ${account.email}?`)) deleteAccount.mutate(account._id);
                }}
                className="btn-ghost p-1 text-xs text-red-400 hover:text-red-300"
                title="Remove"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        ))}

        <button
          onClick={() => setShowAdd(true)}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-gray-800 transition-colors mt-1"
        >
          <Plus size={15} />
          Add Account
        </button>
      </div>

      {/* Footer */}
      <div className="flex-shrink-0 p-3 border-t border-gray-800">
        <button
          onClick={logout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
        >
          <LogOut size={15} />
          Sign out
        </button>
      </div>

      {showAdd && <AddAccountModal onClose={() => setShowAdd(false)} />}
    </aside>
  );
}