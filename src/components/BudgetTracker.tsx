import React, { useState, useMemo } from 'react';
import { Transaction, Budget, PREDEFINED_CATEGORIES, Bill, CURRENCIES, Category } from '../types';
import { db, auth } from '../firebase';
import { collection, addDoc, query, where, onSnapshot, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { PieChart, Plus, Target, AlertTriangle, CheckCircle2, Receipt, Calendar, Clock, Trash2 } from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { getCategoryIcon, getCategoryColor } from '../lib/icons';
import { motion, AnimatePresence } from 'motion/react';

interface BudgetTrackerProps {
  transactions: Transaction[];
  budgets: Budget[];
  bills: Bill[];
  currency: string;
  customCategories: Category[];
  exchangeRates: Record<string, number>;
}

export const BudgetTracker: React.FC<BudgetTrackerProps> = ({ transactions, budgets, bills, currency, customCategories, exchangeRates }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [showAddBill, setShowAddBill] = useState(false);
  
  // Budget Form State
  const [category, setCategory] = useState(PREDEFINED_CATEGORIES.expense[0]);
  const [limit, setLimit] = useState('');
  
  // Bill Form State
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billCurrency, setBillCurrency] = useState(currency);
  const [billDueDate, setBillDueDate] = useState('');
  const [billCategory, setBillCategory] = useState(PREDEFINED_CATEGORIES.expense[0]);
  
  const [loading, setLoading] = useState(false);

  const getTransactionColor = (categoryName: string) => {
    const custom = customCategories.find(c => c.name === categoryName);
    return custom?.color || getCategoryColor(categoryName);
  };

  const convertToMain = (amount: number, fromCurrency: string) => {
    if (!fromCurrency || fromCurrency === currency) return amount;
    const rate = exchangeRates[fromCurrency];
    if (!rate) return amount; // Fallback if rate not found
    return amount / rate;
  };

  const currentMonth = new Date().toISOString().slice(0, 7);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const getBillStatus = (bill: Bill) => {
    if (bill.isPaid) return 'paid';
    const dueDate = new Date(bill.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    
    if (dueDate < today) return 'overdue';
    
    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays <= 3) return 'upcoming';
    return 'pending';
  };

  const budgetStats = useMemo(() => {
    return budgets
      .filter(b => b.month === currentMonth)
      .map(budget => {
        const spent = transactions
          .filter(t => t.type === 'expense' && t.category === budget.category && t.date.startsWith(currentMonth))
          .reduce((acc, t) => acc + convertToMain(t.amount, t.currency || 'USD'), 0);
        const percent = (spent / budget.limit) * 100;
        return { ...budget, spent, percent };
      });
  }, [transactions, budgets, currentMonth, currency, exchangeRates]);

  const handleAddBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !limit) return;

    setLoading(true);
    try {
      // Check if budget already exists for this category/month
      const existing = budgets.find(b => b.category === category && b.month === currentMonth);
      if (existing && existing.id) {
        await updateDoc(doc(db, 'budgets', existing.id), { limit: parseFloat(limit) });
      } else {
        await addDoc(collection(db, 'budgets'), {
          userId: auth.currentUser.uid,
          category,
          limit: parseFloat(limit),
          month: currentMonth,
        });
      }
      setLimit('');
      setShowAdd(false);
    } catch (error) {
      console.error('Error saving budget:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !billName || !billAmount || !billDueDate) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'bills'), {
        userId: auth.currentUser.uid,
        name: billName,
        amount: parseFloat(billAmount),
        currency: billCurrency,
        dueDate: billDueDate,
        category: billCategory,
        isPaid: false,
        frequency: 'monthly',
      });
      setBillName('');
      setBillAmount('');
      setBillDueDate('');
      setBillCurrency(currency);
      setShowAddBill(false);
    } catch (error) {
      console.error('Error saving bill:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleBillPaid = async (bill: Bill) => {
    if (!bill.id) return;
    try {
      await updateDoc(doc(db, 'bills', bill.id), {
        isPaid: !bill.isPaid
      });
    } catch (error) {
      console.error('Error updating bill:', error);
    }
  };

  const deleteBill = async (id: string) => {
    if (!window.confirm('Delete this bill?')) return;
    try {
      await deleteDoc(doc(db, 'bills', id));
    } catch (error) {
      console.error('Error deleting bill:', error);
    }
  };

  return (
    <div className="space-y-12">
      {/* Budgets Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-black tracking-tighter flex items-center gap-3">
            <div className="w-10 h-10 bg-neon-cyan/10 rounded-xl flex items-center justify-center">
              <Target className="w-6 h-6 text-neon-cyan" />
            </div>
            Monthly Budgets
          </h2>
          <button
            onClick={() => setShowAdd(!showAdd)}
            className="btn-neon-cyan"
          >
            <Plus className="w-5 h-5" />
            <span>Set Budget</span>
          </button>
        </div>

        <AnimatePresence>
          {showAdd && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              onSubmit={handleAddBudget}
              className="bg-dark-card p-6 rounded-2xl border border-white/10 grid grid-cols-1 md:grid-cols-3 gap-4 items-end shadow-xl overflow-hidden"
            >
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 focus:outline-none focus:border-neon-cyan transition-colors"
                >
                  {PREDEFINED_CATEGORIES.expense.map(cat => (
                    <option key={cat} value={cat} className="bg-dark-card">{cat}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Monthly Limit</label>
                <input
                  type="number"
                  required
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 focus:outline-none focus:border-neon-cyan transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-neon-cyan text-dark-bg font-bold hover:bg-neon-cyan/80 transition-all disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Save Budget'}
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {budgetStats.map((budget, i) => (
            <motion.div
              key={budget.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.1 }}
              className="glass-card p-6 rounded-3xl relative overflow-hidden group hover:border-neon-cyan/30 transition-colors"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center shadow-inner transition-colors",
                    getTransactionColor(budget.category) === 'neon-cyan' && "bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20 shadow-[0_0_10px_#00f3ff10]",
                    getTransactionColor(budget.category) === 'neon-pink' && "bg-neon-pink/10 text-neon-pink border border-neon-pink/20 shadow-[0_0_10px_#ff00ff10]",
                    getTransactionColor(budget.category) === 'neon-green' && "bg-neon-green/10 text-neon-green border border-neon-green/20 shadow-[0_0_10px_#39ff1410]",
                    getTransactionColor(budget.category) === 'neon-purple' && "bg-neon-purple/10 text-neon-purple border border-neon-purple/20 shadow-[0_0_10px_#9d00ff10]",
                    getTransactionColor(budget.category) === 'neon-orange' && "bg-neon-orange/10 text-neon-orange border border-neon-orange/20 shadow-[0_0_10px_#ffae0010]",
                    getTransactionColor(budget.category) === 'neon-blue' && "bg-neon-blue/10 text-neon-blue border border-neon-blue/20 shadow-[0_0_10px_#0070ff10]",
                    getTransactionColor(budget.category) === 'neon-red' && "bg-neon-red/10 text-neon-red border border-neon-red/20 shadow-[0_0_10px_#ff005510]",
                    getTransactionColor(budget.category) === 'gray-500' && "bg-white/5 text-gray-500 border border-white/10"
                  )}>
                    {getCategoryIcon(budget.category, "w-5 h-5")}
                  </div>
                  <h3 className="font-bold text-lg">{budget.category}</h3>
                </div>
                <div className={cn(
                  "flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full",
                  budget.percent >= 100 ? "bg-neon-pink/10 text-neon-pink" : 
                  budget.percent >= 80 ? "bg-neon-purple/10 text-neon-purple" : "bg-neon-green/10 text-neon-green"
                )}>
                  {budget.percent >= 100 ? <AlertTriangle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                  {Math.round(budget.percent)}%
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Spent: {formatCurrency(budget.spent, currency)}</span>
                  <span className="text-gray-400">Limit: {formatCurrency(budget.limit, currency)}</span>
                </div>
                <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(budget.percent, 100)}%` }}
                    className={cn(
                      "h-full rounded-full transition-all duration-1000",
                      budget.percent >= 100 ? "bg-neon-pink shadow-[0_0_10px_#ff00ff]" : 
                      budget.percent >= 80 ? "bg-neon-purple shadow-[0_0_10px_#9d00ff]" : "bg-neon-green shadow-[0_0_10px_#39ff14]"
                    )}
                  />
                </div>
                <div className="text-right text-xs font-medium text-gray-500">
                  {budget.limit - budget.spent > 0 
                    ? `${formatCurrency(budget.limit - budget.spent, currency)} remaining`
                    : `${formatCurrency(budget.spent - budget.limit, currency)} over limit`}
                </div>
              </div>
            </motion.div>
          ))}
          
          {budgetStats.length === 0 && (
            <div className="col-span-full text-center py-12 border-2 border-dashed border-white/5 rounded-2xl text-gray-500 italic">
              No budgets set for this month. Start by setting a budget for a category!
            </div>
          )}
        </div>
      </div>

      {/* Bills Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-black tracking-tighter flex items-center gap-3">
            <div className="w-10 h-10 bg-neon-purple/10 rounded-xl flex items-center justify-center">
              <Receipt className="w-6 h-6 text-neon-purple" />
            </div>
            Bills & Subscriptions
          </h2>
          <button
            onClick={() => setShowAddBill(!showAddBill)}
            className="btn-neon-outline"
          >
            <Plus className="w-5 h-5" />
            <span>Add Bill</span>
          </button>
        </div>

        <AnimatePresence>
          {showAddBill && (
            <motion.form
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              onSubmit={handleAddBill}
              className="bg-dark-card p-6 rounded-2xl border border-white/10 grid grid-cols-1 md:grid-cols-5 gap-4 items-end shadow-xl overflow-hidden"
            >
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Bill Name</label>
                <input
                  type="text"
                  required
                  value={billName}
                  onChange={(e) => setBillName(e.target.value)}
                  placeholder="Netflix, Rent, etc."
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 focus:outline-none focus:border-neon-purple transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Currency</label>
                <select
                  value={billCurrency}
                  onChange={(e) => setBillCurrency(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 focus:outline-none focus:border-neon-purple transition-colors appearance-none text-sm"
                >
                  {CURRENCIES.map(c => (
                    <option key={c.code} value={c.code} className="bg-dark-card">{c.code} ({c.symbol})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Amount</label>
                <input
                  type="number"
                  required
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 focus:outline-none focus:border-neon-purple transition-colors"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Due Date</label>
                <input
                  type="date"
                  required
                  value={billDueDate}
                  onChange={(e) => setBillDueDate(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 focus:outline-none focus:border-neon-purple transition-colors"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-neon-purple text-white font-bold hover:bg-neon-purple/80 transition-all disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Add Bill'}
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {bills.map((bill, i) => {
              const status = getBillStatus(bill);
              return (
                <motion.div
                  key={bill.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: i * 0.05 }}
                  className={cn(
                    "glass-card p-5 rounded-3xl border transition-all group relative",
                    status === 'overdue' ? "border-neon-pink/30 bg-neon-pink/5" : 
                    status === 'upcoming' ? "border-neon-purple/30 bg-neon-purple/5" : 
                    bill.isPaid ? "border-neon-green/20 opacity-60" : "border-white/10"
                  )}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center shadow-inner transition-colors",
                        getTransactionColor(bill.category) === 'neon-cyan' && "bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20 shadow-[0_0_10px_#00f3ff10]",
                        getTransactionColor(bill.category) === 'neon-pink' && "bg-neon-pink/10 text-neon-pink border border-neon-pink/20 shadow-[0_0_10px_#ff00ff10]",
                        getTransactionColor(bill.category) === 'neon-green' && "bg-neon-green/10 text-neon-green border border-neon-green/20 shadow-[0_0_10px_#39ff1410]",
                        getTransactionColor(bill.category) === 'neon-purple' && "bg-neon-purple/10 text-neon-purple border border-neon-purple/20 shadow-[0_0_10px_#9d00ff10]",
                        getTransactionColor(bill.category) === 'neon-orange' && "bg-neon-orange/10 text-neon-orange border border-neon-orange/20 shadow-[0_0_10px_#ffae0010]",
                        getTransactionColor(bill.category) === 'neon-blue' && "bg-neon-blue/10 text-neon-blue border border-neon-blue/20 shadow-[0_0_10px_#0070ff10]",
                        getTransactionColor(bill.category) === 'neon-red' && "bg-neon-red/10 text-neon-red border border-neon-red/20 shadow-[0_0_10px_#ff005510]",
                        getTransactionColor(bill.category) === 'gray-500' && "bg-white/5 text-gray-500 border border-white/10"
                      )}>
                        {getCategoryIcon(bill.category, "w-5 h-5")}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-100">{bill.name}</h4>
                        <p className="text-xs text-gray-500">{bill.category}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-lg">{formatCurrency(bill.amount, bill.currency || currency)}</div>
                      <div className={cn(
                        "text-[10px] font-black uppercase tracking-widest",
                        status === 'overdue' ? "text-neon-pink" : 
                        status === 'upcoming' ? "text-neon-purple" : 
                        bill.isPaid ? "text-neon-green" : "text-gray-500"
                      )}>
                        {status}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <Calendar className="w-3 h-3" />
                      {new Date(bill.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleBillPaid(bill)}
                        className={cn(
                          "px-3 py-1 rounded-lg text-xs font-bold transition-all",
                          bill.isPaid 
                            ? "bg-neon-green/20 text-neon-green" 
                            : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"
                        )}
                      >
                        {bill.isPaid ? 'Paid' : 'Mark Paid'}
                      </button>
                      <button
                        onClick={() => bill.id && deleteBill(bill.id)}
                        className="p-1.5 rounded-lg hover:bg-neon-pink/10 text-gray-600 hover:text-neon-pink transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {bills.length === 0 && (
            <div className="col-span-full text-center py-12 border-2 border-dashed border-white/5 rounded-2xl text-gray-500 italic">
              No bills or subscriptions tracked yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
