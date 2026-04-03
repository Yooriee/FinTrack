import React, { useState, useMemo } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, doc, updateDoc, increment } from 'firebase/firestore';
import { PREDEFINED_CATEGORIES, TransactionType, Account, Category, Transaction, CURRENCIES } from '../types';
import { Plus, X, Calendar, Tag, FileText, CreditCard, Pencil, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface TransactionFormProps {
  accounts: Account[];
  customCategories: Category[];
  currency?: string;
  transaction?: Transaction | null;
  onClose?: () => void;
  onGoToSettings?: () => void;
}

export const TransactionForm: React.FC<TransactionFormProps> = ({ 
  accounts, 
  customCategories, 
  currency: baseCurrency = 'USD',
  transaction,
  onClose, 
  onGoToSettings 
}) => {
  const [type, setType] = useState<TransactionType>(transaction?.type || 'expense');
  const [amount, setAmount] = useState(transaction?.amount.toString() || '');
  const [accountId, setAccountId] = useState(transaction?.accountId || accounts[0]?.id || '');
  
  // Find initial account to set default currency
  const initialAccount = accounts.find(a => a.id === (transaction?.accountId || accounts[0]?.id));
  const [transactionCurrency, setTransactionCurrency] = useState(transaction?.currency || initialAccount?.currency || baseCurrency);
  
  const [category, setCategory] = useState(transaction?.category || PREDEFINED_CATEGORIES.expense[0]);
  const [date, setDate] = useState(transaction?.date ? new Date(transaction.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
  const [note, setNote] = useState(transaction?.note || '');
  const [loading, setLoading] = useState(false);

  const currencySymbol = useMemo(() => {
    try {
      return (0).toLocaleString('en-US', {
        style: 'currency',
        currency: transactionCurrency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).replace(/\d/g, '').trim();
    } catch {
      return '$';
    }
  }, [transactionCurrency]);

  const categories = useMemo(() => {
    const custom = customCategories.filter(c => c.type === type).map(c => c.name);
    return Array.from(new Set([...PREDEFINED_CATEGORIES[type], ...custom]));
  }, [type, customCategories]);

  const handleAccountChange = (id: string) => {
    setAccountId(id);
    const account = accounts.find(a => a.id === id);
    if (account && !transaction) {
      setTransactionCurrency(account.currency || baseCurrency);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !amount || !accountId) return;

    setLoading(true);
    try {
      const numAmount = parseFloat(amount);
      const transactionData = {
        userId: auth.currentUser.uid,
        accountId,
        amount: numAmount,
        currency: transactionCurrency,
        type,
        category,
        date: new Date(date).toISOString(),
        note,
        updatedAt: new Date().toISOString(),
      };

      if (transaction?.id) {
        // 1. Update Transaction
        const oldAmount = transaction.amount;
        const oldType = transaction.type;
        const oldAccountId = transaction.accountId;

        await updateDoc(doc(db, 'transactions', transaction.id), transactionData);

        // 2. Adjust Account Balances (Simplified: assuming accounts are in their own currency)
        // Note: Real multi-currency would need to convert if account currency != transaction currency
        // For now, we assume transaction currency matches account currency for balance updates
        const reverseOldChange = oldType === 'income' ? -oldAmount : oldAmount;
        await updateDoc(doc(db, 'accounts', oldAccountId), {
          balance: increment(reverseOldChange)
        });

        const newChange = type === 'income' ? numAmount : -numAmount;
        await updateDoc(doc(db, 'accounts', accountId), {
          balance: increment(newChange)
        });
      } else {
        // 1. Add Transaction
        await addDoc(collection(db, 'transactions'), {
          ...transactionData,
          createdAt: new Date().toISOString(),
        });

        // 2. Update Account Balance
        const balanceChange = type === 'income' ? numAmount : -numAmount;
        await updateDoc(doc(db, 'accounts', accountId), {
          balance: increment(balanceChange)
        });
      }

      setAmount('');
      setNote('');
      onClose?.();
    } catch (error) {
      console.error('Error saving transaction:', error);
    } finally {
      setLoading(false);
    }
  };

  if (accounts.length === 0) {
    return (
      <div className="bg-dark-card p-8 rounded-2xl border border-white/10 text-center shadow-2xl">
        <div className="w-16 h-16 bg-neon-pink/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <CreditCard className="w-8 h-8 text-neon-pink" />
        </div>
        <h3 className="text-xl font-bold mb-2 text-gray-100">No Financial Accounts Found</h3>
        <p className="text-gray-400 mb-6 text-sm">
          You need to add at least one financial account (like Cash or Bank) in the <strong>Settings</strong> tab before you can record transactions.
        </p>
        <div className="space-y-2">
          {onGoToSettings && (
            <button 
              onClick={() => { onGoToSettings(); onClose?.(); }} 
              className="w-full py-3 rounded-xl bg-neon-cyan text-dark-bg font-bold shadow-lg shadow-neon-cyan/20 hover:shadow-neon-cyan/40 transition-all"
            >
              Go to Settings
            </button>
          )}
          <button 
            onClick={onClose} 
            className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-gray-300 font-bold hover:bg-white/10 transition-all"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      transition={{ duration: 0.3, ease: "easeInOut" }}
      className="bg-dark-card p-6 rounded-2xl border border-white/10 shadow-2xl"
    >
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold neon-text-cyan">{transaction ? 'Edit Transaction' : 'Add Transaction'}</h2>
        {onClose && (
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg text-gray-400">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex p-1 bg-white/5 rounded-xl border border-white/10">
          <button
            type="button"
            onClick={() => { setType('expense'); setCategory(PREDEFINED_CATEGORIES.expense[0]); }}
            className={cn(
              "flex-1 py-2 rounded-lg text-sm font-medium transition-all",
              type === 'expense' ? "bg-neon-pink/20 text-neon-pink shadow-lg shadow-neon-pink/10" : "text-gray-400 hover:text-gray-200"
            )}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => { setType('income'); setCategory(PREDEFINED_CATEGORIES.income[0]); }}
            className={cn(
              "flex-1 py-2 rounded-lg text-sm font-medium transition-all",
              type === 'income' ? "bg-neon-green/20 text-neon-green shadow-lg shadow-neon-green/10" : "text-gray-400 hover:text-gray-200"
            )}
          >
            Income
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Currency</label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <select
                value={transactionCurrency}
                onChange={(e) => setTransactionCurrency(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 focus:outline-none focus:border-neon-cyan transition-colors appearance-none text-sm"
              >
                {CURRENCIES.map(c => (
                  <option key={c.code} value={c.code} className="bg-dark-card">{c.code} ({c.symbol})</option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Amount</label>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center text-gray-500 font-bold text-lg">
                {currencySymbol}
              </div>
              <input
                type="number"
                step="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 focus:outline-none focus:border-neon-cyan transition-colors text-xl font-bold"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Account</label>
            <div className="relative">
              <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <select
                value={accountId}
                onChange={(e) => handleAccountChange(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-10 pr-4 focus:outline-none focus:border-neon-cyan transition-colors appearance-none"
              >
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id} className="bg-dark-card">{acc.name} ({acc.type})</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Category</label>
            <div className="relative">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 focus:outline-none focus:border-neon-cyan transition-colors appearance-none"
              >
                {categories.map(cat => (
                  <option key={cat} value={cat} className="bg-dark-card">{cat}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Date</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 focus:outline-none focus:border-neon-cyan transition-colors"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Note (Optional)</label>
          <div className="relative">
            <FileText className="absolute left-3 top-3 w-4 h-4 text-gray-500" />
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What was this for?"
              className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 focus:outline-none focus:border-neon-cyan transition-colors h-20 resize-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-4 rounded-xl bg-gradient-to-r from-neon-cyan to-neon-purple text-white font-bold shadow-lg shadow-neon-cyan/20 hover:shadow-neon-cyan/40 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              {transaction ? <Pencil className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
              {transaction ? 'Update Transaction' : 'Add Transaction'}
            </>
          )}
        </button>
      </form>
    </motion.div>
  );
};
