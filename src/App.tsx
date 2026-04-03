import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { collection, query, where, onSnapshot, orderBy, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { TransactionList } from './components/TransactionList';
import { BudgetTracker } from './components/BudgetTracker';
import { TransactionForm } from './components/TransactionForm';
import { AccountManager } from './components/AccountManager';
import { CategoryManager } from './components/CategoryManager';
import { Transaction, Budget, Account, Category, CURRENCIES, Bill } from './types';
import { handleFirestoreError, OperationType } from './lib/firestore-errors';
import { formatCurrency, cn } from './lib/utils';
import { Plus, Wallet, LogIn, Settings, Globe, Landmark, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { NotificationCenter } from './components/NotificationCenter';
import { AIChat } from './components/AIChat';
import { PlaidLink } from './components/PlaidLink';
import { addDoc, getDocs, limit } from 'firebase/firestore';
import axios from 'axios';

export default function App() {
  const [user, loading] = useAuthState(auth);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [customCategories, setCustomCategories] = useState<Category[]>([]);
  const [currency, setCurrency] = useState('USD');
  const [exchangeRates, setExchangeRates] = useState<Record<string, number>>({});
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  useEffect(() => {
    if (!user) {
      setTransactions([]);
      setBudgets([]);
      setAccounts([]);
      setBills([]);
      setCustomCategories([]);
      return;
    }

    // User Profile (Currency)
    const userRef = doc(db, 'users', user.uid);
    getDoc(userRef).then((docSnap) => {
      if (docSnap.exists()) {
        setCurrency(docSnap.data().currency || 'USD');
      } else {
        setDoc(userRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          currency: 'USD',
          createdAt: new Date().toISOString(),
        }).catch(err => handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`));
      }
    }).catch(err => handleFirestoreError(err, OperationType.GET, `users/${user.uid}`));

    // Real-time transactions
    const qTransactions = query(
      collection(db, 'transactions'),
      where('userId', '==', user.uid),
      orderBy('date', 'desc')
    );

    const unsubscribeTransactions = onSnapshot(qTransactions, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Transaction[];
      setTransactions(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'transactions');
    });

    // Real-time budgets
    const qBudgets = query(
      collection(db, 'budgets'),
      where('userId', '==', user.uid)
    );

    const unsubscribeBudgets = onSnapshot(qBudgets, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Budget[];
      setBudgets(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'budgets');
    });

    // Real-time accounts
    const qAccounts = query(
      collection(db, 'accounts'),
      where('userId', '==', user.uid)
    );

    const unsubscribeAccounts = onSnapshot(qAccounts, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Account[];
      setAccounts(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'accounts');
    });

    // Real-time bills
    const qBills = query(
      collection(db, 'bills'),
      where('userId', '==', user.uid)
    );

    const unsubscribeBills = onSnapshot(qBills, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Bill[];
      setBills(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'bills');
    });

    // Real-time categories
    const qCategories = query(
      collection(db, 'categories'),
      where('userId', '==', user.uid)
    );

    const unsubscribeCategories = onSnapshot(qCategories, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Category[];
      setCustomCategories(data);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'categories');
    });

    return () => {
      unsubscribeTransactions();
      unsubscribeBudgets();
      unsubscribeAccounts();
      unsubscribeBills();
      unsubscribeCategories();
    };
  }, [user]);

  // Fetch Exchange Rates
  useEffect(() => {
    const fetchRates = async () => {
      try {
        const response = await axios.get(`/api/exchange_rates?base=${currency}`);
        setExchangeRates(response.data.rates || response.data.conversion_rates || {});
      } catch (error) {
        console.error('Error fetching exchange rates:', error);
      }
    };
    fetchRates();
  }, [currency]);

  // Auto-sync Bank Transactions
  useEffect(() => {
    if (!user || accounts.length === 0) return;

    const syncBankTransactions = async () => {
      const bankAccounts = accounts.filter(a => a.plaidAccessToken);
      for (const account of bankAccounts) {
        try {
          const endDate = new Date().toISOString().slice(0, 10);
          const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
          
          const response = await axios.post('/api/get_transactions', {
            access_token: account.plaidAccessToken,
            start_date: startDate,
            end_date: endDate,
          });

          const plaidTransactions = response.data.transactions;
          
          for (const pt of plaidTransactions) {
            // Check if transaction already exists
            const q = query(
              collection(db, 'transactions'),
              where('userId', '==', user.uid),
              where('accountId', '==', account.id),
              where('amount', '==', Math.abs(pt.amount)),
              where('date', '==', pt.date),
              limit(1)
            );
            const snap = await getDocs(q);
            
            if (snap.empty) {
              await addDoc(collection(db, 'transactions'), {
                userId: user.uid,
                accountId: account.id,
                amount: Math.abs(pt.amount),
                type: pt.amount > 0 ? 'expense' : 'income',
                category: pt.category?.[0] || 'Other',
                date: pt.date,
                note: pt.name,
                createdAt: new Date().toISOString(),
              });
            }
          }
        } catch (error) {
          console.error(`Error syncing transactions for account ${account.name}:`, error);
        }
      }
    };

    // Run sync once per session or on interval
    syncBankTransactions();
  }, [user, accounts.length]); // Only run when accounts list changes or user changes

  // Budget Monitoring Logic
  useEffect(() => {
    if (!user || budgets.length === 0 || transactions.length === 0) return;

    const currentMonth = new Date().toISOString().slice(0, 7);
    budgets.forEach(async (budget) => {
      const spent = transactions
        .filter(t => t.type === 'expense' && t.category === budget.category && t.date.startsWith(currentMonth))
        .reduce((acc, t) => acc + convertToMain(t.amount, t.currency || 'USD'), 0);

      if (spent > budget.limit) {
        // Check if notification already exists for this budget/month
        const q = query(
          collection(db, 'notifications'),
          where('userId', '==', user.uid),
          where('type', '==', 'budget'),
          where('title', '==', `Budget Exceeded: ${budget.category}`),
          limit(1)
        );
        const snap = await getDocs(q);
        if (snap.empty) {
          await addDoc(collection(db, 'notifications'), {
            userId: user.uid,
            title: `Budget Exceeded: ${budget.category}`,
            message: `You've spent ${formatCurrency(spent, currency)} which is over your ${formatCurrency(budget.limit, currency)} limit for ${budget.category}.`,
            type: 'budget',
            isRead: false,
            createdAt: new Date().toISOString(),
          });
        }
      }
    });
  }, [user, budgets, transactions, currency]);

  // Bill Reminders
  useEffect(() => {
    if (!user || bills.length === 0) return;

    const today = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(today.getDate() + 3);

    bills.forEach(async (bill) => {
      if (bill.isPaid) return;
      
      const dueDate = new Date(bill.dueDate);
      if (dueDate >= today && dueDate <= threeDaysFromNow) {
        const q = query(
          collection(db, 'notifications'),
          where('userId', '==', user.uid),
          where('type', '==', 'bill'),
          where('title', '==', `Bill Reminder: ${bill.name}`),
          limit(1)
        );
        const snap = await getDocs(q);
        if (snap.empty) {
          await addDoc(collection(db, 'notifications'), {
            userId: user.uid,
            title: `Bill Reminder: ${bill.name}`,
            message: `Your bill for ${bill.name} (${formatCurrency(bill.amount, bill.currency || currency)}) is due on ${bill.dueDate}.`,
            type: 'bill',
            isRead: false,
            createdAt: new Date().toISOString(),
          });
        }
      }
    });
  }, [user, bills, currency, exchangeRates]);

  // Weekly Summary (Every Sunday)
  useEffect(() => {
    if (!user || transactions.length === 0) return;

    const today = new Date();
    if (today.getDay() !== 0) return; // Only Sunday

    const checkSummary = async () => {
      const weekStart = new Date();
      weekStart.setDate(today.getDate() - 7);
      const weekStartStr = weekStart.toISOString().slice(0, 10);

      const q = query(
        collection(db, 'notifications'),
        where('userId', '==', user.uid),
        where('type', '==', 'summary'),
        where('createdAt', '>=', today.toISOString().slice(0, 10)),
        limit(1)
      );
      const snap = await getDocs(q);
      
      if (snap.empty) {
        const weekTransactions = transactions.filter(t => t.date >= weekStartStr);
        const income = weekTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + convertToMain(t.amount, t.currency || 'USD'), 0);
        const expense = weekTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + convertToMain(t.amount, t.currency || 'USD'), 0);

        await addDoc(collection(db, 'notifications'), {
          userId: user.uid,
          title: 'Weekly Financial Summary',
          message: `This week you earned ${formatCurrency(income, currency)} and spent ${formatCurrency(expense, currency)}. Check your dashboard for more details!`,
          type: 'summary',
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }
    };

    checkSummary();
  }, [user, transactions, currency]);

  const handleCurrencyChange = async (code: string) => {
    if (!user) return;
    setCurrency(code);
    await updateDoc(doc(db, 'users', user.uid), { currency: code });
  };

  const convertToMain = (amount: number, fromCurrency: string) => {
    if (!fromCurrency || fromCurrency === currency) return amount;
    const rate = exchangeRates[fromCurrency];
    if (!rate) return amount;
    return amount / rate;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-neon-cyan/30 border-t-neon-cyan rounded-full animate-spin" />
          <span className="text-neon-cyan font-bold tracking-widest animate-pulse">LOADING FINTRACK</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-dark-bg flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-dark-card p-8 rounded-3xl border border-white/10 text-center shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-cyan via-neon-purple to-neon-pink" />
          <div className="w-20 h-20 bg-neon-cyan/10 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-neon-cyan/10">
            <Wallet className="w-10 h-10 text-neon-cyan" />
          </div>
          <h1 className="text-3xl font-bold mb-2 neon-text-cyan tracking-tighter">FINTRACK NEON</h1>
          <p className="text-gray-400 mb-8">Take control of your finances with real-time analytics and a sleek neon interface.</p>
          
          <button
            onClick={() => import('./firebase').then(f => f.signIn())}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-neon-cyan to-neon-purple text-white font-bold shadow-lg shadow-neon-cyan/20 hover:shadow-neon-cyan/40 transition-all flex items-center justify-center gap-3 group"
          >
            <LogIn className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            Get Started with Google
          </button>
          
          <p className="mt-6 text-xs text-gray-500">Secure authentication via Firebase Auth</p>
          
          {window.self !== window.top && (
            <p className="mt-4 text-xs text-neon-pink font-bold">
              If sign-in is not working, please <a href={window.location.href} target="_blank" rel="noopener noreferrer" className="underline">open in a new tab</a>.
            </p>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.2 }}
        >
          {activeTab === 'dashboard' && (
            <div className="space-y-8">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-4xl font-black tracking-tighter neon-text-cyan">Dashboard</h1>
                  <p className="text-gray-400 text-sm font-medium">Welcome back, <span className="text-gray-200">{user.displayName?.split(' ')[0]}</span></p>
                </div>
                <div className="flex items-center gap-3">
                  <NotificationCenter />
                  <button
                    onClick={() => { setEditingTransaction(null); setShowAddForm(true); }}
                    className="btn-neon-cyan"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Add Transaction</span>
                  </button>
                </div>
              </div>

              {/* Net Worth Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-card p-6 rounded-3xl relative overflow-hidden group"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-neon-cyan/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-neon-cyan/10 transition-colors" />
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Net Worth</p>
                  <h2 className="text-3xl font-black tracking-tighter text-white">
                    {formatCurrency(accounts.reduce((acc, a) => acc + convertToMain(a.balance, a.currency || 'USD'), 0), currency)}
                  </h2>
                  <div className="mt-4 flex items-center gap-2 text-xs font-bold text-neon-green bg-neon-green/10 w-fit px-2 py-1 rounded-lg">
                    <TrendingUp className="w-3 h-3" />
                    <span>+2.4% this month</span>
                  </div>
                </motion.div>

                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="glass-card p-6 rounded-3xl relative overflow-hidden group"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-neon-pink/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-neon-pink/10 transition-colors" />
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Total Expenses</p>
                  <h2 className="text-3xl font-black tracking-tighter text-white">
                    {formatCurrency(transactions.filter(t => t.type === 'expense' && t.date.startsWith(new Date().toISOString().slice(0, 7))).reduce((acc, t) => acc + convertToMain(t.amount, t.currency || 'USD'), 0), currency)}
                  </h2>
                  <p className="mt-4 text-xs text-gray-400 font-medium">Monthly spending</p>
                </motion.div>

                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="glass-card p-6 rounded-3xl relative overflow-hidden group"
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-neon-green/5 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-neon-green/10 transition-colors" />
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Total Income</p>
                  <h2 className="text-3xl font-black tracking-tighter text-white">
                    {formatCurrency(transactions.filter(t => t.type === 'income' && t.date.startsWith(new Date().toISOString().slice(0, 7))).reduce((acc, t) => acc + convertToMain(t.amount, t.currency || 'USD'), 0), currency)}
                  </h2>
                  <p className="mt-4 text-xs text-gray-400 font-medium">Monthly earnings</p>
                </motion.div>
              </div>

              <Dashboard 
                transactions={transactions} 
                accounts={accounts} 
                currency={currency} 
                budgets={budgets} 
                customCategories={customCategories}
                exchangeRates={exchangeRates} 
              />
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="space-y-8">
              <div className="flex items-center justify-between">
                <h1 className="text-4xl font-black tracking-tighter neon-text-cyan">Transactions</h1>
                <button
                  onClick={() => { setEditingTransaction(null); setShowAddForm(true); }}
                  className="btn-neon-outline p-3"
                >
                  <Plus className="w-6 h-6" />
                </button>
              </div>
              <TransactionList 
                transactions={transactions} 
                currency={currency} 
                customCategories={customCategories}
                onEdit={(t) => {
                  setEditingTransaction(t);
                  setShowAddForm(true);
                }}
              />
            </div>
          )}

          {activeTab === 'budget' && (
            <BudgetTracker 
              transactions={transactions} 
              budgets={budgets} 
              bills={bills} 
              currency={currency} 
              customCategories={customCategories}
              exchangeRates={exchangeRates} 
            />
          )}

          {activeTab === 'settings' && (
            <div className="space-y-8">
              <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="bg-dark-card p-6 rounded-2xl border border-white/10">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <Globe className="w-5 h-5 text-neon-cyan" />
                      Currency Preference
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {CURRENCIES.map(c => (
                        <button
                          key={c.code}
                          onClick={() => handleCurrencyChange(c.code)}
                          className={cn(
                            "p-3 rounded-xl border text-sm font-medium transition-all flex flex-col items-center gap-1",
                            currency === c.code ? "bg-neon-cyan/20 border-neon-cyan text-neon-cyan" : "bg-white/5 border-white/10 text-gray-400 hover:bg-white/10"
                          )}
                        >
                          <span className="text-lg">{c.symbol}</span>
                          <span>{c.code}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="bg-dark-card p-6 rounded-2xl border border-white/10">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <Landmark className="w-5 h-5 text-neon-cyan" />
                      Bank Integration
                    </h3>
                    <p className="text-sm text-gray-400 mb-4">Securely link your bank accounts to automatically sync transactions and get real-time updates.</p>
                    <PlaidLink />
                  </div>
                  <AccountManager accounts={accounts} currency={currency} />
                </div>
                
                <CategoryManager customCategories={customCategories} />
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Floating Add Button for Mobile */}
      <button
        onClick={() => { setEditingTransaction(null); setShowAddForm(true); }}
        className="fixed bottom-24 right-6 md:hidden w-14 h-14 rounded-full bg-neon-cyan text-dark-bg shadow-lg shadow-neon-cyan/40 flex items-center justify-center z-40 active:scale-90 transition-transform"
      >
        <Plus className="w-8 h-8" />
      </button>

      {/* Transaction Form Modal */}
      <AnimatePresence>
        {showAddForm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddForm(false)}
              className="absolute inset-0 bg-dark-bg/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-lg"
            >
              <TransactionForm 
                accounts={accounts} 
                customCategories={customCategories} 
                currency={currency}
                transaction={editingTransaction}
                onClose={() => {
                  setShowAddForm(false);
                  setEditingTransaction(null);
                }} 
                onGoToSettings={() => setActiveTab('settings')}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AIChat />
    </Layout>
  );
}

