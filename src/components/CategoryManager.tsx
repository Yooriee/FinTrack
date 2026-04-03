import React, { useState } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { Category, TransactionType, PREDEFINED_CATEGORIES, NEON_COLORS } from '../types';
import { Plus, Trash2, Tag, X, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

interface CategoryManagerProps {
  customCategories: Category[];
}

export const CategoryManager: React.FC<CategoryManagerProps> = ({ customCategories }) => {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [selectedColor, setSelectedColor] = useState(NEON_COLORS[0].class);
  const [loading, setLoading] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser || !name) return;

    setLoading(true);
    try {
      await addDoc(collection(db, 'categories'), {
        userId: auth.currentUser.uid,
        name,
        type,
        isCustom: true,
        color: selectedColor,
      });
      setName('');
      setShowAdd(false);
    } catch (error) {
      console.error('Error adding category:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'categories', id));
    } catch (error) {
      console.error('Error deleting category:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold neon-text-purple">Custom Categories</h2>
        <button
          onClick={() => setShowAdd(true)}
          className="p-2 rounded-lg bg-neon-purple/10 text-neon-purple hover:bg-neon-purple/20 transition-all"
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
                <span className="text-sm font-bold text-gray-400">New Category</span>
                <button type="button" onClick={() => setShowAdd(false)}><X className="w-4 h-4 text-gray-500" /></button>
              </div>
              <input
                type="text"
                placeholder="Category Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl py-2 px-4 focus:outline-none focus:border-neon-purple"
                required
              />
              <div className="flex p-1 bg-white/5 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setType('expense')}
                  className={cn(
                    "flex-1 py-1.5 rounded-lg text-xs font-medium transition-all",
                    type === 'expense' ? "bg-neon-pink/20 text-neon-pink" : "text-gray-400"
                  )}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => setType('income')}
                  className={cn(
                    "flex-1 py-1.5 rounded-lg text-xs font-medium transition-all",
                    type === 'income' ? "bg-neon-green/20 text-neon-green" : "text-gray-400"
                  )}
                >
                  Income
                </button>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Pick Color</label>
                <div className="flex flex-wrap gap-2">
                  {NEON_COLORS.map((color) => (
                    <button
                      key={color.class}
                      type="button"
                      onClick={() => setSelectedColor(color.class)}
                      className={cn(
                        "w-6 h-6 rounded-full border-2 transition-all flex items-center justify-center",
                        selectedColor === color.class ? "border-white scale-110" : "border-transparent hover:scale-105"
                      )}
                      style={{ backgroundColor: color.hex }}
                    >
                      {selectedColor === color.class && <Check className="w-3 h-3 text-dark-bg" />}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 rounded-xl bg-neon-purple text-white font-bold hover:bg-neon-purple/80 transition-all disabled:opacity-50"
              >
                {loading ? 'Adding...' : 'Add Category'}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-2 gap-2">
        {customCategories.map((cat) => (
          <div key={cat.id} className="bg-dark-card p-3 rounded-xl border border-white/10 flex items-center justify-between group">
            <div className="flex items-center gap-2 min-w-0">
              <div className={cn(
                "w-2 h-2 rounded-full shrink-0",
                cat.color === 'neon-cyan' && "bg-neon-cyan shadow-[0_0_5px_#00f3ff]",
                cat.color === 'neon-pink' && "bg-neon-pink shadow-[0_0_5px_#ff00ff]",
                cat.color === 'neon-purple' && "bg-neon-purple shadow-[0_0_5px_#9d00ff]",
                cat.color === 'neon-green' && "bg-neon-green shadow-[0_0_5px_#39ff14]",
                cat.color === 'neon-orange' && "bg-neon-orange shadow-[0_0_5px_#ffae00]",
                cat.color === 'neon-blue' && "bg-neon-blue shadow-[0_0_5px_#0070ff]",
                cat.color === 'neon-red' && "bg-neon-red shadow-[0_0_5px_#ff0055]",
                !cat.color && (cat.type === 'income' ? "bg-neon-green" : "bg-neon-pink")
              )} />
              <span className="text-sm text-gray-300 truncate">{cat.name}</span>
            </div>
            <button
              onClick={() => cat.id && handleDelete(cat.id)}
              className="p-1 rounded-lg hover:bg-neon-pink/10 text-gray-600 hover:text-neon-pink transition-all opacity-0 group-hover:opacity-100"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
      
      <div className="pt-4">
        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Predefined</h4>
        <div className="flex flex-wrap gap-2">
          {[...PREDEFINED_CATEGORIES.expense, ...PREDEFINED_CATEGORIES.income].slice(0, 8).map(c => (
            <span key={c} className="px-2 py-1 bg-white/5 border border-white/10 rounded text-[10px] text-gray-500">{c}</span>
          ))}
          <span className="text-[10px] text-gray-600 self-center">...and more</span>
        </div>
      </div>
    </div>
  );
};
