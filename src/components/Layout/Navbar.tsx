import React from 'react';
import { 
  Wallet, 
  Check,
  LayoutDashboard, 
  Building2, 
  History, 
  BarChart3, 
  Settings, 
  Moon, 
  Sun,
  User,
  LogOut,
  ArrowRight
} from 'lucide-react';
import { CurrencySymbol } from '../../types';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isDarkMode: boolean;
  setIsDarkMode: (val: boolean) => void;
  currency: CurrencySymbol;
  setCurrency: (cur: CurrencySymbol) => void;
  userEmail?: string | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  isDarkMode,
  setIsDarkMode,
  currency,
  setCurrency,
  userEmail,
  onOpenAuth,
  onSignOut,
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
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 dark:border-zinc-800/80 bg-white/80 dark:bg-[#0a0a0a]/90 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand Logo */}
          <div 
            onClick={() => setActiveTab(userEmail ? 'dashboard' : 'landing')}
            className="flex items-center space-x-3 cursor-pointer group select-none"
          >
            <div className="relative w-10 h-10 rounded-xl bg-slate-900 dark:bg-zinc-100 flex items-center justify-center text-white dark:text-zinc-950 shadow-md group-hover:scale-105 transition-transform duration-200">
              <Wallet className="w-5 h-5 text-white dark:text-zinc-950" />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 dark:bg-zinc-300 border-2 border-white dark:border-[#0a0a0a] flex items-center justify-center">
                <Check className="w-2.5 h-2.5 text-white dark:text-zinc-950 stroke-[3]" />
              </div>
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-zinc-100 font-outfit">
                RentLedger
              </span>
              <span className="hidden sm:block text-[10px] uppercase tracking-wider font-bold text-slate-400 dark:text-zinc-500">
                Personal Rental Ledger
              </span>
            </div>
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
                    className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 ${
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
              onClick={() => setIsDarkMode(!isDarkMode)}
              className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors border border-slate-200/60 dark:border-zinc-800 cursor-pointer"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            </button>

            {/* User Auth Buttons / Profile Indicator */}
            {isLandingMode ? (
              <div className="flex items-center space-x-2">
                <button
                  onClick={onOpenAuth}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  onClick={onOpenAuth}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-zinc-950 text-xs font-bold hover:bg-slate-800 dark:hover:bg-zinc-200 transition-all shadow-sm flex items-center space-x-1 cursor-pointer"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <div className="hidden sm:flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200/60 dark:border-zinc-800 text-xs font-medium text-slate-700 dark:text-zinc-300">
                  <User className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="max-w-[140px] truncate">{userEmail}</span>
                </div>
                <button
                  onClick={onSignOut}
                  className="h-10 w-10 inline-flex items-center justify-center rounded-xl text-rose-500 hover:bg-rose-500/10 transition-colors border border-rose-500/20 cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}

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
