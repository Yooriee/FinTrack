import React, { useMemo, useState, useEffect } from 'react';
import { Transaction, Account, Budget, Category } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area 
} from 'recharts';
import { ArrowUpRight, ArrowDownRight, Wallet, TrendingUp, Sparkles, RefreshCw, ChevronDown, ChevronUp, AlertTriangle, Lightbulb, PiggyBank } from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { getCategoryIcon, getCategoryColor } from '../lib/icons';
import { motion, AnimatePresence } from 'motion/react';
import { generateSmartInsights, Insight } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';

interface DashboardProps {
  transactions: Transaction[];
  accounts: Account[];
  currency: string;
  budgets: Budget[];
  customCategories: Category[];
  exchangeRates: Record<string, number>;
}

export const Dashboard: React.FC<DashboardProps> = ({ transactions, accounts, currency, budgets, customCategories, exchangeRates }) => {
  const [insights, setInsights] = useState<Insight[]>([]);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [isInsightsExpanded, setIsInsightsExpanded] = useState(true);

  const convertToMain = (amount: number, fromCurrency: string) => {
    if (!fromCurrency || fromCurrency === currency) return amount;
    const rate = exchangeRates[fromCurrency];
    if (!rate) return amount; // Fallback if rate not found
    return amount / rate;
  };

  const getInsightIcon = (type: Insight['type']) => {
    switch (type) {
      case 'trend': return <TrendingUp className="w-6 h-6 text-neon-cyan" />;
      case 'alert': return <AlertTriangle className="w-6 h-6 text-neon-pink" />;
      case 'suggestion': return <Lightbulb className="w-6 h-6 text-neon-yellow" />;
      case 'budget': return <PiggyBank className="w-6 h-6 text-neon-green" />;
      default: return <Sparkles className="w-6 h-6 text-neon-purple" />;
    }
  };

  const fetchInsights = async () => {
    if (transactions.length === 0) return;
    setLoadingInsights(true);
    
    const now = new Date();
    const currentMonth = now.toISOString().slice(0, 7);
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonth = prevMonthDate.toISOString().slice(0, 7);

    // Convert transactions to base currency for AI analysis
    const convertedTransactions = transactions.map(t => ({
      ...t,
      amount: convertToMain(t.amount, t.currency || 'USD')
    }));

    const currentTransactions = convertedTransactions.filter(t => t.date.startsWith(currentMonth));
    const previousTransactions = convertedTransactions.filter(t => t.date.startsWith(prevMonth));

    const result = await generateSmartInsights(currentTransactions, previousTransactions, budgets);
    setInsights(result);
    setLoadingInsights(false);
  };

  useEffect(() => {
    if (transactions.length > 0 && !insights) {
      fetchInsights();
    }
  }, [transactions, exchangeRates]);

  const stats = useMemo(() => {
    const totalBalance = accounts.reduce((acc, a) => acc + convertToMain(a.balance, a.currency || 'USD'), 0);
    const income = transactions
      .filter(t => t.type === 'income')
      .reduce((acc, t) => acc + convertToMain(t.amount, t.currency || 'USD'), 0);
    const expenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((acc, t) => acc + convertToMain(t.amount, t.currency || 'USD'), 0);
    return {
      balance: totalBalance,
      income,
      expenses,
      expenseRate: income > 0 ? (expenses / income) * 100 : 0
    };
  }, [transactions, accounts, currency, exchangeRates]);

  const categoryData = useMemo(() => {
    const data: Record<string, number> = {};
    transactions
      .filter(t => t.type === 'expense')
      .forEach(t => {
        const convertedAmount = convertToMain(t.amount, t.currency || 'USD');
        data[t.category] = (data[t.category] || 0) + convertedAmount;
      });
    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [transactions, currency, exchangeRates]);

  const monthlyData = useMemo(() => {
    const data: Record<string, { income: number, expense: number }> = {};
    transactions.forEach(t => {
      const month = new Date(t.date).toLocaleDateString('en-US', { month: 'short' });
      const convertedAmount = convertToMain(t.amount, t.currency || 'USD');
      if (!data[month]) data[month] = { income: 0, expense: 0 };
      if (t.type === 'income') data[month].income += convertedAmount;
      else data[month].expense += convertedAmount;
    });
    return Object.entries(data).map(([name, values]) => ({ name, ...values }));
  }, [transactions, currency, exchangeRates]);

  const COLORS = ['#00f3ff', '#ff00ff', '#9d00ff', '#39ff14', '#ffae00', '#ff0055'];

  const getTransactionColor = (categoryName: string) => {
    const custom = customCategories.find(c => c.name === categoryName);
    return custom?.color || getCategoryColor(categoryName);
  };

  return (
    <div className="space-y-8">
      {/* AI Insights Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-8 rounded-3xl relative overflow-hidden group border-neon-purple/20 hover:border-neon-purple/50 hover:shadow-[0_0_30px_rgba(157,0,255,0.15)] transition-all duration-300"
      >
        <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
          <Sparkles className="w-32 h-32 text-neon-purple" />
        </div>
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-neon-purple/5 rounded-full blur-3xl" />
        
        <div className="flex items-center justify-between mb-6 relative z-10">
          <button 
            onClick={() => setIsInsightsExpanded(!isInsightsExpanded)}
            className="text-xl font-black flex items-center gap-3 neon-text-purple hover:opacity-80 transition-opacity tracking-tighter"
          >
            <div className="w-10 h-10 bg-neon-purple/10 rounded-xl flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            AI Financial Advisor
            {isInsightsExpanded ? <ChevronUp className="w-5 h-5 ml-1" /> : <ChevronDown className="w-5 h-5 ml-1" />}
          </button>
          <div className="flex items-center gap-2">
            <button 
              onClick={fetchInsights}
              disabled={loadingInsights}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-neon-purple/20 text-gray-400 hover:text-neon-purple transition-all disabled:opacity-50 border border-white/5"
              title="Refresh Insights"
            >
              <RefreshCw className={`w-4 h-4 ${loadingInsights ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {isInsightsExpanded && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              className="relative z-10 overflow-hidden"
            >
              {loadingInsights ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-32 bg-white/5 rounded-2xl animate-pulse" />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
                  {insights.length > 0 ? (
                    insights.map((insight, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-dark-card/50 border border-white/5 p-5 rounded-2xl hover:border-neon-purple/30 transition-all"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <div className="p-2 bg-white/5 rounded-xl">
                            {getInsightIcon(insight.type)}
                          </div>
                          <h4 className="font-bold text-white tracking-tight">{insight.title}</h4>
                        </div>
                        <p className="text-sm text-gray-400 leading-relaxed">{insight.content}</p>
                      </motion.div>
                    ))
                  ) : (
                    <p className="italic text-gray-500 text-center py-8 col-span-full">No insights generated yet. Click refresh to analyze your spending.</p>
                  )}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Spending Chart */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-2 glass-card p-8 rounded-3xl"
        >
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-black tracking-tighter flex items-center gap-3">
              <div className="w-10 h-10 bg-neon-cyan/10 rounded-xl flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-neon-cyan" />
              </div>
              Cash Flow
            </h3>
            <div className="flex items-center gap-4 text-xs font-bold uppercase tracking-widest">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-neon-green" />
                <span className="text-gray-400">Income</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-neon-pink" />
                <span className="text-gray-400">Expense</span>
              </div>
            </div>
          </div>
          <div className="h-[250px] md:h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#39ff14" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#39ff14" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff00ff" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#ff00ff" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  stroke="#ffffff20" 
                  fontSize={10} 
                  fontWeight="bold"
                  tickLine={false} 
                  axisLine={false} 
                  dy={10}
                />
                <YAxis 
                  stroke="#ffffff20" 
                  fontSize={10} 
                  fontWeight="bold"
                  tickLine={false} 
                  axisLine={false} 
                  tickFormatter={(v) => `${v}`} 
                  dx={-10}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'rgba(21, 21, 30, 0.8)', 
                    backdropFilter: 'blur(12px)',
                    border: '1px solid rgba(255, 255, 255, 0.1)', 
                    borderRadius: '16px',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
                  }}
                  itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                  cursor={{ stroke: 'rgba(255,255,255,0.1)', strokeWidth: 2 }}
                />
                <Area type="monotone" dataKey="income" stroke="#39ff14" fillOpacity={1} fill="url(#colorIncome)" strokeWidth={3} />
                <Area type="monotone" dataKey="expense" stroke="#ff00ff" fillOpacity={1} fill="url(#colorExpense)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Category Breakdown */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="glass-card p-8 rounded-3xl flex flex-col"
        >
          <h3 className="text-xl font-black tracking-tighter mb-8 flex items-center gap-3">
            <div className="w-10 h-10 bg-neon-pink/10 rounded-xl flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-neon-pink" />
            </div>
            Categories
          </h3>
          <div className="h-[250px] w-full flex items-center justify-center relative">
            {categoryData.length > 0 ? (
              <>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Total</span>
                  <span className="text-2xl font-black text-white tracking-tighter">
                    {formatCurrency(categoryData.reduce((acc, curr) => acc + curr.value, 0), currency)}
                  </span>
                </div>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={90}
                      paddingAngle={8}
                      dataKey="value"
                      stroke="none"
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'rgba(21, 21, 30, 0.8)', 
                        backdropFilter: 'blur(12px)',
                        border: '1px solid rgba(255, 255, 255, 0.1)', 
                        borderRadius: '16px' 
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </>
            ) : (
              <div className="text-gray-500 text-sm italic">No expense data yet</div>
            )}
          </div>
          <div className="space-y-4 mt-8 flex-1 overflow-y-auto max-h-[250px] pr-2 custom-scrollbar">
            {categoryData.map((item, i) => (
              <div key={item.name} className="flex items-center gap-4 group p-2 rounded-2xl hover:bg-white/5 transition-all">
                <div 
                  className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-inner transition-transform group-hover:scale-110",
                    getTransactionColor(item.name) === 'neon-cyan' && "bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20 shadow-[0_0_10px_#00f3ff10]",
                    getTransactionColor(item.name) === 'neon-pink' && "bg-neon-pink/10 text-neon-pink border border-neon-pink/20 shadow-[0_0_10px_#ff00ff10]",
                    getTransactionColor(item.name) === 'neon-green' && "bg-neon-green/10 text-neon-green border border-neon-green/20 shadow-[0_0_10px_#39ff1410]",
                    getTransactionColor(item.name) === 'neon-purple' && "bg-neon-purple/10 text-neon-purple border border-neon-purple/20 shadow-[0_0_10px_#9d00ff10]",
                    getTransactionColor(item.name) === 'neon-orange' && "bg-neon-orange/10 text-neon-orange border border-neon-orange/20 shadow-[0_0_10px_#ffae0010]",
                    getTransactionColor(item.name) === 'neon-blue' && "bg-neon-blue/10 text-neon-blue border border-neon-blue/20 shadow-[0_0_10px_#0070ff10]",
                    getTransactionColor(item.name) === 'neon-red' && "bg-neon-red/10 text-neon-red border border-neon-red/20 shadow-[0_0_10px_#ff005510]",
                    getTransactionColor(item.name) === 'gray-500' && "bg-white/5 text-gray-500 border border-white/10"
                  )}
                >
                  {getCategoryIcon(item.name, "w-5 h-5")}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-sm font-bold text-gray-300 truncate group-hover:text-white transition-colors">{item.name}</span>
                    <span className="text-sm font-black text-gray-100">{formatCurrency(item.value, currency)}</span>
                  </div>
                  <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(item.value / categoryData.reduce((acc, curr) => acc + curr.value, 0)) * 100}%` }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};
