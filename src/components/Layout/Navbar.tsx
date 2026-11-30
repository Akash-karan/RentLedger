import React from 'react';
import { 
  LayoutDashboard, 
  Building2, 
  History, 
  BarChart3, 
  Settings, 
  Moon, 
  Sun,
  ArrowRight
} from 'lucide-react';
import { CurrencySymbol } from '../../types';
import { Button } from '../Common/Button';

import { FigmaPropertiesIcon } from '../Common/FigmaIcons';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  currency: CurrencySymbol;
  setCurrency: (cur: CurrencySymbol) => void;
  userEmail?: string | null;
  currentUser?: any;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  isDarkMode,
  setIsDarkMode,
  userEmail,
  onOpenAuth,
}) => {
  const isLandingMode = activeTab === 'landing' || !userEmail;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'houses', label: 'Properties', icon: Building2 },
    { id: 'history', label: 'History', icon: History },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <header className={`sticky top-0 z-40 w-full transition-all duration-300 ${
      isLandingMode 
        ? 'border-b border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-black/80 backdrop-blur-xl' 
        : 'border-b border-slate-200 dark:border-zinc-800/80 bg-white/80 dark:bg-[#0a0a0a]/90 backdrop-blur-md'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand Logo */}
          <div 
            onClick={() => setActiveTab(userEmail ? 'dashboard' : 'landing')}
            className="flex items-center gap-[8px] cursor-pointer group select-none"
          >
            <div className="relative">
              <img 
                src="/logo.png?v=2" 
                alt="Rento Logo" 
                className="w-9 h-9 object-contain group-hover:scale-105 transition-transform duration-200" 
              />
              <div className="absolute inset-0 bg-slate-900/10 dark:bg-white/20 blur-md rounded-full -z-10 group-hover:bg-slate-900/20 dark:group-hover:bg-white/40 transition-colors" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white font-outfit">
              Rento
            </span>
          </div>

          {/* Desktop Navigation for Authenticated Users */}
          {!isLandingMode && (
            <nav className="hidden md:flex items-center space-x-1 bg-slate-100 dark:bg-zinc-900/80 p-1.5 rounded-xl border border-slate-200/60 dark:border-zinc-800">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-zinc-100 text-slate-900 dark:text-zinc-950 font-bold shadow-sm'
                        : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-200/50 dark:hover:bg-zinc-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Actions & Tools */}
          <div className="flex items-center space-x-3">
            
            {/* Dark/Light Mode Toggle */}
            <button
              id="theme-toggle-btn"
              type="button"
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="h-9 w-9 inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors border border-slate-200 dark:border-zinc-800 cursor-pointer"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (Only for Authenticated Users) */}
      {!isLandingMode && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-[#0a0a0a]/95 backdrop-blur-lg border-t border-slate-200 dark:border-zinc-800 px-2 py-2 flex justify-around items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center py-1 px-3 rounded-lg text-xs font-medium transition-colors ${
                  isActive
                    ? 'text-slate-900 dark:text-zinc-100 font-bold'
                    : 'text-slate-500 dark:text-zinc-500 hover:text-slate-800 dark:hover:text-zinc-300'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
