import React from 'react';
import { Auth } from './Auth';
import { Wallet, LayoutDashboard, History, PieChart, Settings, Sun, Moon } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { useTheme } from '../context/ThemeContext';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const { theme, toggleTheme } = useTheme();
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: History },
    { id: 'budget', label: 'Budget', icon: PieChart },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-[var(--bg)] selection:bg-neon-cyan/30">
      {/* Sidebar / Bottom Nav */}
      <nav className="fixed bottom-4 left-4 right-4 md:relative md:bottom-0 md:left-0 md:right-0 md:w-72 glass-card md:bg-[var(--card)]/20 md:backdrop-blur-none border-t-0 md:border-r border-white/5 p-2 md:p-4 z-50 rounded-3xl md:rounded-none shadow-2xl md:shadow-none">
        <div className="flex md:flex-col items-center md:items-stretch justify-around md:justify-start gap-2 md:gap-4 h-full">
          <div className="hidden md:flex items-center gap-3 mb-12 px-4 py-2">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-neon-cyan via-neon-purple to-neon-pink flex items-center justify-center shadow-lg shadow-neon-cyan/20 rotate-3 group-hover:rotate-0 transition-transform">
              <Wallet className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-black tracking-tighter neon-text-cyan">FINTRACK</span>
          </div>

          <div className="flex md:flex-col items-center md:items-stretch justify-around md:justify-start gap-1 md:gap-2 w-full">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-2xl transition-all relative group flex-1 md:flex-none justify-center md:justify-start",
                    isActive 
                      ? 'bg-neon-cyan/10 text-neon-cyan shadow-[inset_0_0_20px_rgba(0,243,255,0.05)]' 
                      : 'text-gray-500 hover:text-[var(--text)] hover:bg-white/5'
                  )}
                >
                  <div className={cn(
                    "relative z-10 transition-transform group-hover:scale-110",
                    isActive ? "neon-text-cyan" : ""
                  )}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="hidden md:inline font-bold text-sm tracking-tight relative z-10">{item.label}</span>
                  
                  {isActive && (
                    <motion.div
                      layoutId="active-nav-bg"
                      className="absolute inset-0 bg-gradient-to-r from-neon-cyan/5 to-transparent rounded-2xl hidden md:block border-l-2 border-neon-cyan"
                      initial={false}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  
                  {isActive && (
                    <motion.div
                      layoutId="active-nav-indicator"
                      className="absolute -bottom-1 md:hidden w-1 h-1 bg-neon-cyan rounded-full shadow-[0_0_8px_#00f3ff]"
                    />
                  )}
                </button>
              );
            })}
          </div>
          
          <div className="md:mt-auto flex items-center justify-between px-4 py-6 border-t border-white/5">
            <Auth />
            <button onClick={toggleTheme} className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-[var(--text)] transition-colors">
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-12 pb-24 md:pb-12 overflow-y-auto custom-scrollbar">
        <header className="flex md:hidden items-center justify-between mb-8 px-2">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-neon-cyan to-neon-purple flex items-center justify-center">
              <Wallet className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-black tracking-tighter neon-text-cyan">FINTRACK</span>
          </div>
          <Auth />
        </header>
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
