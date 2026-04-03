import React, { useState } from 'react';
import { Transaction, Category } from '../types';
import { db } from '../firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { 
  Trash2, Search, Filter, ArrowUpCircle, ArrowDownCircle, Calendar, 
  ArrowUpDown, SortAsc, SortDesc, Wallet, X, Pencil, FileText, AlertTriangle
} from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { getCategoryIcon, getCategoryColor } from '../lib/icons';
import { motion, AnimatePresence } from 'motion/react';
import { useDebounce } from '../hooks/useDebounce';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface TransactionListProps {
  transactions: Transaction[];
  currency: string;
  customCategories: Category[];
  onEdit: (transaction: Transaction) => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({ transactions, currency, customCategories, onEdit }) => {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [sortField, setSortField] = useState<'date' | 'amount' | 'category'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [transactionToDelete, setTransactionToDelete] = useState<string | null>(null);
  const [hoveredNoteId, setHoveredNoteId] = useState<string | null>(null);
  const debouncedSearch = useDebounce(search, 300);

  const getTransactionColor = (categoryName: string) => {
    const custom = customCategories.find(c => c.name === categoryName);
    return custom?.color || getCategoryColor(categoryName);
  };

  const filteredTransactions = transactions
    .filter(t => {
      const matchesSearch = t.note?.toLowerCase().includes(debouncedSearch.toLowerCase()) || 
                           t.category.toLowerCase().includes(debouncedSearch.toLowerCase());
      const matchesType = filterType === 'all' || t.type === filterType;
      
      const transactionDate = new Date(t.date).getTime();
      const matchesStartDate = !startDate || transactionDate >= new Date(startDate).getTime();
      const matchesEndDate = !endDate || transactionDate <= new Date(endDate).getTime() + 86400000; // Include full end day
      
      return matchesSearch && matchesType && matchesStartDate && matchesEndDate;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortField === 'date') {
        comparison = new Date(a.date).getTime() - new Date(b.date).getTime();
      } else if (sortField === 'amount') {
        comparison = a.amount - b.amount;
      } else if (sortField === 'category') {
        comparison = a.category.localeCompare(b.category);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const handleDeleteClick = (id: string) => {
    setTransactionToDelete(id);
  };

  const confirmDelete = async () => {
    if (!transactionToDelete) return;
    try {
      await deleteDoc(doc(db, 'transactions', transactionToDelete));
      setTransactionToDelete(null);
    } catch (error) {
      console.error('Error deleting transaction:', error);
    }
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    
    // Summary Calculations
    const income = filteredTransactions.filter(t => t.type === 'income').reduce((acc, t) => acc + t.amount, 0);
    const expense = filteredTransactions.filter(t => t.type === 'expense').reduce((acc, t) => acc + t.amount, 0);
    const net = income - expense;

    // Add title
    doc.setFontSize(20);
    doc.setTextColor(0, 243, 255); // Neon Cyan
    doc.text('FinTrack Neon Report', 14, 20);
    
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 28);
    
    // Add Summary Section
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text('Summary', 14, 40);
    
    doc.setFontSize(11);
    doc.text(`Total Income: ${formatCurrency(income, currency)}`, 14, 48);
    doc.text(`Total Expense: ${formatCurrency(expense, currency)}`, 14, 54);
    doc.text(`Net Balance: ${formatCurrency(net, currency)}`, 14, 60);

    const tableColumn = ["Date", "Type", "Category", "Amount", "Note"];
    const tableRows = filteredTransactions.map(t => [
      new Date(t.date).toLocaleDateString(),
      t.type.toUpperCase(),
      t.category,
      formatCurrency(t.amount, t.currency || currency),
      t.note || '-'
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 70,
      theme: 'striped',
      headStyles: { fillColor: [0, 243, 255], textColor: [21, 21, 30], fontStyle: 'bold' },
      margin: { top: 70 },
      didDrawPage: (data) => {
        doc.setFontSize(10);
        doc.text(`Page ${doc.getNumberOfPages()}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
      }
    });

    doc.save(`transactions_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search transactions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl py-2 pl-10 pr-4 focus:outline-none focus:border-neon-cyan transition-colors"
          />
        </div>
        
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
            <div className="flex items-center gap-1 px-2">
              <Calendar className="w-3.5 h-3.5 text-neon-cyan/60" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent text-[10px] uppercase font-bold text-gray-400 focus:outline-none cursor-pointer w-24"
                title="Start Date"
              />
              <span className="text-gray-600 text-xs">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent text-[10px] uppercase font-bold text-gray-400 focus:outline-none cursor-pointer w-24"
                title="End Date"
              />
              {(startDate || endDate) && (
                <button 
                  onClick={() => { setStartDate(''); setEndDate(''); }}
                  className="ml-1 p-1 hover:bg-white/10 rounded-full text-neon-pink transition-colors"
                  title="Clear Dates"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10 flex-1 md:flex-none">
            {['all', 'income', 'expense'].map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type as any)}
                className={cn(
                  "flex-1 md:px-4 py-1.5 rounded-lg text-xs font-medium transition-all capitalize",
                  filterType === type ? "bg-neon-cyan/20 text-neon-cyan shadow-lg shadow-neon-cyan/10" : "text-gray-400 hover:text-gray-200"
                )}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value as any)}
              className="bg-transparent text-xs font-medium text-gray-300 focus:outline-none px-2 py-1.5 cursor-pointer"
            >
              <option value="date" className="bg-dark-card">Date</option>
              <option value="amount" className="bg-dark-card">Amount</option>
              <option value="category" className="bg-dark-card">Category</option>
            </select>
            <button
              onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
              className="p-1.5 hover:bg-white/5 rounded-lg text-neon-cyan transition-colors"
              title={sortOrder === 'asc' ? 'Sort Descending' : 'Sort Ascending'}
            >
              {sortOrder === 'asc' ? <SortAsc className="w-4 h-4" /> : <SortDesc className="w-4 h-4" />}
            </button>
          </div>

          <button
            onClick={exportToPDF}
            className="p-2.5 rounded-xl bg-neon-purple/10 text-neon-purple hover:bg-neon-purple/20 border border-neon-purple/20 transition-all flex items-center gap-2 text-xs font-bold"
            title="Export to PDF"
          >
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">PDF</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {filteredTransactions.map((t, i) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: i * 0.03 }}
              className="group glass-card p-5 rounded-3xl hover:border-neon-cyan/30 hover:bg-dark-card/60 transition-all flex items-center gap-5 shadow-lg"
            >
              <div className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-inner transition-colors",
                getTransactionColor(t.category) === 'neon-cyan' && "bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20 shadow-[0_0_10px_#00f3ff10]",
                getTransactionColor(t.category) === 'neon-pink' && "bg-neon-pink/10 text-neon-pink border border-neon-pink/20 shadow-[0_0_10px_#ff00ff10]",
                getTransactionColor(t.category) === 'neon-green' && "bg-neon-green/10 text-neon-green border border-neon-green/20 shadow-[0_0_10px_#39ff1410]",
                getTransactionColor(t.category) === 'neon-purple' && "bg-neon-purple/10 text-neon-purple border border-neon-purple/20 shadow-[0_0_10px_#9d00ff10]",
                getTransactionColor(t.category) === 'neon-orange' && "bg-neon-orange/10 text-neon-orange border border-neon-orange/20 shadow-[0_0_10px_#ffae0010]",
                getTransactionColor(t.category) === 'neon-blue' && "bg-neon-blue/10 text-neon-blue border border-neon-blue/20 shadow-[0_0_10px_#0070ff10]",
                getTransactionColor(t.category) === 'neon-red' && "bg-neon-red/10 text-neon-red border border-neon-red/20 shadow-[0_0_10px_#ff005510]",
                getTransactionColor(t.category) === 'gray-500' && "bg-white/5 text-gray-500 border border-white/10"
              )}>
                {getCategoryIcon(t.category, "w-6 h-6")}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-gray-100 text-lg tracking-tight truncate">{t.category}</h4>
                    {t.type === 'income' ? (
                      <ArrowUpCircle className="w-3.5 h-3.5 text-neon-green opacity-50" />
                    ) : (
                      <ArrowDownCircle className="w-3.5 h-3.5 text-neon-pink opacity-50" />
                    )}
                  </div>
                  <span className={cn(
                    "font-black text-xl tracking-tighter",
                    t.type === 'income' ? "text-neon-green" : "text-neon-pink"
                  )}>
                    {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount, t.currency || currency)}
                  </span>
                </div>
                
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="flex items-center gap-1.5 text-gray-400 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-neon-cyan/60" />
                    {new Date(t.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  {t.note && (
                    <div className="relative">
                      <span 
                        className="text-gray-500 italic truncate max-w-[200px] flex items-center gap-1.5 cursor-help"
                        onMouseEnter={() => setHoveredNoteId(t.id || null)}
                        onMouseLeave={() => setHoveredNoteId(null)}
                      >
                        <span className="w-1 h-1 rounded-full bg-gray-700" />
                        {t.note}
                      </span>
                      <AnimatePresence>
                        {hoveredNoteId === t.id && t.note.length > 25 && (
                          <motion.div
                            initial={{ opacity: 0, y: 5, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="absolute z-[110] bottom-full left-0 mb-2 p-3 bg-dark-card border border-neon-cyan/30 rounded-xl shadow-2xl shadow-neon-cyan/10 min-w-[200px] max-w-[300px] pointer-events-none"
                          >
                            <div className="text-xs font-bold text-neon-cyan uppercase tracking-widest mb-1">Full Note</div>
                            <p className="text-sm text-gray-200 leading-relaxed break-words">{t.note}</p>
                            <div className="absolute top-full left-4 w-2 h-2 bg-dark-card border-r border-b border-neon-cyan/30 rotate-45 -mt-1" />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => onEdit(t)}
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-neon-cyan/20 text-gray-500 hover:text-neon-cyan transition-all opacity-0 group-hover:opacity-100 shadow-sm"
                  title="Edit Transaction"
                >
                  <Pencil className="w-4.5 h-4.5" />
                </button>
                <button
                  onClick={() => t.id && handleDeleteClick(t.id)}
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-neon-pink/20 text-gray-500 hover:text-neon-pink transition-all opacity-0 group-hover:opacity-100 shadow-sm"
                  title="Delete Transaction"
                >
                  <Trash2 className="w-4.5 h-4.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {filteredTransactions.length === 0 && (
          <div className="text-center py-12 text-gray-500 italic">
            No transactions found matching your criteria.
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {transactionToDelete && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTransactionToDelete(null)}
              className="absolute inset-0 bg-dark-bg/90 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-sm bg-dark-card border border-white/10 p-8 rounded-3xl shadow-2xl text-center"
            >
              <div className="w-16 h-16 bg-neon-pink/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <AlertTriangle className="w-8 h-8 text-neon-pink" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2 tracking-tight">Delete Transaction?</h3>
              <p className="text-gray-400 mb-8 text-sm leading-relaxed">
                This action cannot be undone. Are you sure you want to permanently remove this transaction?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setTransactionToDelete(null)}
                  className="flex-1 py-3 rounded-xl bg-white/5 text-gray-300 font-bold hover:bg-white/10 transition-all border border-white/10"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="flex-1 py-3 rounded-xl bg-neon-pink text-white font-bold hover:bg-neon-pink/80 transition-all shadow-lg shadow-neon-pink/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
