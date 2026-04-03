import React, { useState } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { Account, AccountType, CURRENCIES } from '../types';
import { Plus, Trash2, Wallet, Landmark, Smartphone, X, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency, cn } from '../lib/utils';

interface AccountManagerProps {
  accounts: Account[];
  currency: string;
}

export const AccountManager: React.FC<AccountManagerProps> = ({ accounts, currency: baseCurrency }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('Cash');
  const [balance, setBalance] = useState('');
  const [accountCurrency, setAccountCurrency] = useState(baseCurrency);
  const [loading, setLoading] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !name || !balance) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'accounts'), {
        userId: auth.currentUser.uid,
        name,
        type,
        balance: parseFloat(balance),
        currency: accountCurrency,
        createdAt: new Date().toISOString(),
      });
      setName('');
      setBalance('');
      setAccountCurrency(baseCurrency);
      setShowAdd(false);
    } catch (error) {
      console.error('Error adding account:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Are you sure? This will not delete transactions associated with this account.')) {
      try {
        await deleteDoc(doc(db, 'accounts', id));
      } catch (error) {
        console.error('Error deleting account:', error);
      }
    }
  };

  const getIcon = (type: AccountType) => {
    switch (type) {
      case 'Bank': return <Landmark className="w-5 h-5" />;
      case 'E-Wallet': return <Smartphone className="w-5 h-5" />;
      default: return <Wallet className="w-5 h-5" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold neon-text-cyan">My Accounts</h2>
        <button
          onClick={() => setShowAdd(true)}
          className="p-2 rounded-lg bg-neon-cyan/10 text-neon-cyan hover:bg-neon-cyan/20 transition-all"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleAdd} className="bg-white/5 p-4 rounded-2xl border border-white/10 space-y-4 mb-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold text-gray-400">New Account</span>
                <button type="button" onClick={() => setShowAdd(false)}><X className="w-4 h-4 text-gray-500" /></button>
              </div>
              <input
                type="text"
                placeholder="Account Name (e.g. BPI, GCash)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-4 focus:outline-none focus:border-neon-cyan"
                required
              />
              <div className="grid grid-cols-3 gap-2">
                {(['Cash', 'Bank', 'E-Wallet'] as AccountType[]).map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={cn(
                      "py-2 rounded-lg text-xs font-medium border transition-all",
                      type === t ? 'bg-neon-cyan/20 border-neon-cyan text-neon-cyan' : 'bg-white/5 border-white/10 text-gray-400'
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <select
                    value={accountCurrency}
                    onChange={(e) => setAccountCurrency(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 focus:outline-none focus:border-neon-cyan appearance-none text-sm"
                  >
                    {CURRENCIES.map(c => (
                      <option key={c.code} value={c.code} className="bg-dark-card">{c.code} ({c.symbol})</option>
                    ))}
                  </select>
                </div>
                <input
                  type="number"
                  placeholder="Initial Balance"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-4 focus:outline-none focus:border-neon-cyan"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 rounded-xl bg-neon-cyan text-dark-bg font-bold hover:bg-neon-cyan/80 transition-all disabled:opacity-50"
              >
                {loading ? 'Adding...' : 'Add Account'}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 gap-3">
        {accounts.map((account) => (
          <div key={account.id} className="bg-dark-card p-4 rounded-2xl border border-white/10 flex items-center justify-between group">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-neon-cyan">
                {getIcon(account.type)}
              </div>
              <div>
                <h4 className="font-bold text-gray-200">{account.name}</h4>
                <p className="text-xs text-gray-500">{account.type} • {account.currency || baseCurrency}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-bold text-lg">{formatCurrency(account.balance, account.currency || baseCurrency)}</span>
              <button
                onClick={() => account.id && handleDelete(account.id)}
                className="p-2 rounded-lg hover:bg-neon-pink/10 text-gray-600 hover:text-neon-pink transition-all opacity-0 group-hover:opacity-100"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
