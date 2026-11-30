import React, { useEffect, useRef, useState } from 'react';
import { 
  LayoutDashboard, 
  Building2, 
  History, 
  BarChart3, 
  Settings, 
  Moon, 
  Sun,
  Menu,
  X,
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
}) => {
  const isLandingMode = activeTab === 'landing' || !userEmail;
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'houses', label: 'Properties', icon: Building2 },
    { id: 'history', label: 'History', icon: History },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Close hamburger when switching to landing / signing out, or on desktop resize
  useEffect(() => {
    if (isLandingMode) setIsMobileMenuOpen(false);
  }, [isLandingMode]);

  useEffect(() => {
    const onResize = () => {
      if (window.matchMedia('(min-width: 768px)').matches) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (menuRef.current && !menuRef.current.contains(target)) {
        setIsMobileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isMobileMenuOpen]);

  const goToTab = (tabId: string) => {
    setActiveTab(tabId);
    setIsMobileMenuOpen(false);
  };

  return (
    <header
      ref={menuRef}
      className={`sticky top-0 z-40 w-full transition-all duration-300 ${
      isLandingMode 
        ? 'border-b border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-black/80 backdrop-blur-xl' 
        : 'border-b border-slate-200 dark:border-zinc-800/80 bg-white/80 dark:bg-[#0a0a0a]/90 backdrop-blur-md'
    }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand Logo */}
          <div 
            onClick={() => setActiveTab(userEmail ? 'dashboard' : 'landing')}
            className="flex items-center gap-[5px] cursor-pointer group select-none"
          >
            <img 
              src="/logo.png?v=3" 
              alt="Rento Logo" 
              className="w-9 h-9 object-contain transition-transform duration-200 ease-out group-hover:-translate-y-0.5 group-hover:scale-[1.04] drop-shadow-none group-hover:drop-shadow-[0_6px_10px_rgba(0,0,0,0.18)] dark:group-hover:drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)]" 
            />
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
                    type="button"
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
          <div className="flex items-center space-x-2 sm:space-x-3">
            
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

            {/* Mobile hamburger — authenticated app only */}
            {!isLandingMode && (
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen((open) => !open)}
                className="md:hidden h-9 w-9 inline-flex items-center justify-center rounded-xl text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors border border-slate-200 dark:border-zinc-800 cursor-pointer"
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-nav-menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile dropdown — closed by default; full-width under header */}
      {!isLandingMode && isMobileMenuOpen && (
        <div
          id="mobile-nav-menu"
          className="md:hidden border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0a0a0a] px-4 py-3 shadow-lg animate-fadeIn"
        >
          <nav className="flex flex-col gap-1 max-w-7xl mx-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToTab(item.id)}
                  className={`flex items-center gap-3 w-full px-3.5 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer text-left ${
                    isActive
                      ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-950 font-bold'
                      : 'text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
};
