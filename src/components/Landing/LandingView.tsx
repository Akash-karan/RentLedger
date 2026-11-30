import React, { useState } from 'react';
import { 
  Building2, 
  DoorOpen, 
  FileText, 
  Users, 
  CheckCircle2, 
  ShieldCheck, 
  Receipt, 
  Eye, 
  Sparkles,
  Lock,
  ChevronRight,
  TrendingUp,
  Download,
  Share2,
  Calendar,
  Wallet,
  Phone,
  MessageSquare,
  AlertCircle,
  FileCheck,
  Check,
  ArrowRight,
  Sliders,
  Clock,
  Calculator,
  Table,
  BookOpen,
  CreditCard,
  Search,
  BarChart3,
  Filter
} from 'lucide-react';
import { CurrencySymbol } from '../../types';
import { FloatingHeroObject3D } from './FloatingHeroObject3D';

interface LandingViewProps {
  onOpenAuth: () => void;
  currency?: CurrencySymbol;
  isDarkMode?: boolean;
}

export const LandingView: React.FC<LandingViewProps> = ({ 
  onOpenAuth, 
  currency = '₹',
  isDarkMode = true,
}) => {
  // =========================================================================
  // Interactive State for "How it Works" (4 Cards)
  // =========================================================================
  // Card 1: Property & Room Setup
  const [selectedPropertyId, setSelectedPropertyId] = useState<number>(0);
  const [selectedRoomIndex, setSelectedRoomIndex] = useState<number>(0);

  // Card 2: Record Collections
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'Cash' | 'Bank'>('UPI');
  const [rentAmount, setRentAmount] = useState<number>(14000);
  const [includeElectricity, setIncludeElectricity] = useState<boolean>(true);

  // Card 3: WhatsApp Dispatch
  const [receiptSent, setReceiptSent] = useState<boolean>(false);
  const [isSendingReceipt, setIsSendingReceipt] = useState<boolean>(false);

  // Card 4: Live Ledger View
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'paid' | 'pending'>('all');

  // =========================================================================
  // Interactive State for "What we provide?" (3 Cards)
  // =========================================================================
  // Card 1: Search & Filter
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchFilter, setSearchFilter] = useState<'all' | 'paid' | 'pending'>('all');

  // Card 2: Visual Collection Graph
  const [activeChartMonth, setActiveChartMonth] = useState<string>('Apr');

  // Card 3: Feature Tabs
  const [featureTab, setFeatureTab] = useState<'receipt' | 'units'>('receipt');
  const [demoReceiptSent, setDemoReceiptSent] = useState<boolean>(false);

  // Properties Mock Data for Card 1 (How it works)
  const propertiesData = [
    { 
      id: 0, 
      name: 'Anna Nagar Villa', 
      units: '4 Rooms', 
      occupancy: '100%', 
      totalRent: `${currency}48,000/mo`,
      rooms: [
        { name: 'Room 101', tenant: 'Arun Kumar', rent: `${currency}14,000`, status: 'Occupied' },
        { name: 'Room 102', tenant: 'Priya Sharma', rent: `${currency}16,500`, status: 'Occupied' },
        { name: 'Room 103', tenant: 'Karthik Raja', rent: `${currency}17,500`, status: 'Occupied' }
      ]
    },
    { 
      id: 1, 
      name: 'Madhuravayol Residency', 
      units: '6 Rooms', 
      occupancy: '83%', 
      totalRent: `${currency}62,500/mo`,
      rooms: [
        { name: 'Flat 2A', tenant: 'Vikram Seth', rent: `${currency}22,000`, status: 'Occupied' },
        { name: 'Flat 2B', tenant: 'Anita Desai', rent: `${currency}20,500`, status: 'Occupied' },
        { name: 'Flat 3A', tenant: 'Vacant', rent: `${currency}20,000`, status: 'Available' }
      ]
    },
    { 
      id: 2, 
      name: 'T-Nagar Studio Suite', 
      units: '2 Rooms', 
      occupancy: '100%', 
      totalRent: `${currency}32,000/mo`,
      rooms: [
        { name: 'Studio 1', tenant: 'Meera Nair', rent: `${currency}16,000`, status: 'Occupied' },
        { name: 'Studio 2', tenant: 'Rohan Joshi', rent: `${currency}16,000`, status: 'Occupied' }
      ]
    },
  ];

  const currentProperty = propertiesData[selectedPropertyId];
  const currentRoom = currentProperty.rooms[selectedRoomIndex] || currentProperty.rooms[0];

  // Handler for dispatching receipt in Card 3
  const handleDispatchReceipt = () => {
    setIsSendingReceipt(true);
    setTimeout(() => {
      setIsSendingReceipt(false);
      setReceiptSent(true);
      setTimeout(() => {
        setReceiptSent(false);
      }, 4000);
    }, 700);
  };

  // Search dataset for "What we provide" Card 1
  const searchDataset = [
    { id: 1, name: 'Arun Kumar', room: 'Room 101', property: 'Anna Nagar Villa', amount: `${currency}14,000`, status: 'paid', date: '02 Oct' },
    { id: 2, name: 'Priya Sharma', room: 'Room 102', property: 'Anna Nagar Villa', amount: `${currency}16,500`, status: 'pending', date: 'Due 05 Oct' },
    { id: 3, name: 'Vikram Seth', room: 'Flat 2A', property: 'Madhuravayol', amount: `${currency}22,000`, status: 'paid', date: '01 Oct' },
    { id: 4, name: 'Anita Desai', room: 'Flat 2B', property: 'Madhuravayol', amount: `${currency}20,500`, status: 'paid', date: '03 Oct' },
    { id: 5, name: 'Rohan Joshi', room: 'Studio 2', property: 'T-Nagar Suite', amount: `${currency}16,000`, status: 'pending', date: 'Due 07 Oct' },
    { id: 6, name: 'Meera Nair', room: 'Studio 1', property: 'T-Nagar Suite', amount: `${currency}16,000`, status: 'paid', date: '04 Oct' },
  ];

  const filteredTenants = searchDataset.filter(item => {
    const query = searchQuery.toLowerCase().trim();
    const matchesQuery = !query || 
      item.name.toLowerCase().includes(query) ||
      item.room.toLowerCase().includes(query) ||
      item.property.toLowerCase().includes(query);
    const matchesFilter = searchFilter === 'all' || item.status === searchFilter;
    return matchesQuery && matchesFilter;
  });

  // Chart dataset for "What we provide" Card 2
  const monthlyChartData = [
    { month: 'Nov', collected: `${currency}1,12,000`, overdue: `${currency}18,000`, rate: '86%', barHeight: '56%' },
    { month: 'Dec', collected: `${currency}1,24,000`, overdue: `${currency}14,000`, rate: '90%', barHeight: '64%' },
    { month: 'Jan', collected: `${currency}1,36,000`, overdue: `${currency}11,000`, rate: '92%', barHeight: '72%' },
    { month: 'Feb', collected: `${currency}1,42,000`, overdue: `${currency}9,500`, rate: '94%', barHeight: '80%' },
    { month: 'Mar', collected: `${currency}1,54,000`, overdue: `${currency}8,000`, rate: '95%', barHeight: '88%' },
    { month: 'Apr', collected: `${currency}1,64,500`, overdue: `${currency}6,500`, rate: '96%', barHeight: '96%' },
  ];
  const activeMonthData = monthlyChartData.find(d => d.month === activeChartMonth) || monthlyChartData[5];

  // Ledger items for "How it works" Card 4
  const ledgerItems = [
    { name: 'Arun Kumar', room: 'Room 101', amount: `${currency}14,000`, status: 'paid' },
    { name: 'Priya Sharma', room: 'Room 102', amount: `${currency}16,500`, status: 'paid' },
    { name: 'Karthik Raja', room: 'Room 103', amount: `${currency}17,500`, status: 'pending' },
    { name: 'Vikram Seth', room: 'Flat 2A', amount: `${currency}22,000`, status: 'paid' },
  ];
  const filteredLedgerItems = ledgerItems.filter(item => {
    if (ledgerFilter === 'all') return true;
    return item.status === ledgerFilter;
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black text-slate-900 dark:text-zinc-100 font-sans selection:bg-slate-900 selection:text-white dark:selection:bg-white dark:selection:text-black overflow-x-hidden transition-colors duration-200">
      
      {/* Background Subtle Dot Ambience */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[340px] bg-slate-200/40 dark:bg-zinc-800/20 blur-3xl rounded-full opacity-60" />
        <div className="absolute inset-0 bg-[radial-gradient(rgba(15,23,42,0.04)_1px,transparent_1px)] dark:bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:24px_24px] opacity-60" />
      </div>

      {/* ========================================================================= */}
      {/* 1. HERO SECTION                                                           */}
      {/* ========================================================================= */}
      <div className="relative w-full overflow-hidden">
        {/* Interactive Floating 3D Mobile App Platform (Left Side) */}
        <FloatingHeroObject3D 
          isDarkMode={isDarkMode}
          position="left"
          imageSrc="/assets/hero section image.png"
          altText="3D Smart Rent Mobile App Platform"
          floatPhase={2.1}
          className="hidden xl:block"
        />

        {/* Interactive Floating 3D Property Diorama (Right Side) */}
        <FloatingHeroObject3D 
          isDarkMode={isDarkMode}
          position="right"
          imageSrc="/hero-3d-property-cutout.png?v=v3-perfect"
          altText="3D Smart Rent Property Element"
          floatPhase={0}
          className="hidden lg:block"
        />

        <section className="relative z-10 pt-10 sm:pt-14 pb-8 sm:pb-12 max-w-6xl mx-auto px-4 sm:px-6 lg:px-44 xl:px-52 text-center flex flex-col items-center min-h-[560px]">
        
        {/* Top Product Badge */}
        <div className="pill-badge mb-5 whitespace-nowrap">
          <span>✦</span>
          <span>RENTO CORE · SMART RENT PLATFORM</span>
        </div>

        {/* Shortened, Punchy Hero Headline (No dot next to Rento) */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight font-outfit text-slate-900 dark:text-white max-w-4xl mx-auto leading-[1.08] mb-4">
          Smart Rent Collection <br />
          <span className="text-slate-600 dark:text-zinc-400">Powered By Rento</span>
        </h1>

        {/* Subtitle with expanded width */}
        <p className="text-sm sm:text-base md:text-lg text-slate-600 dark:text-zinc-400 max-w-2xl sm:max-w-3xl mx-auto font-normal leading-relaxed mb-8 font-sans">
          Track room occupancy, log collections, and issue instant WhatsApp receipts across your properties.
        </p>

        {/* CTA Buttons (Primary 'Get Started' + Secondary 'Learn More') */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-10">
          <button
            onClick={onOpenAuth}
            className="primary-action-btn text-sm px-8 py-3.5 group shadow-lg cursor-pointer w-full sm:w-auto"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={() => {
              const el = document.getElementById('how-it-works');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth' });
              }
            }}
            className="secondary-action-btn text-sm px-7 py-3.5 group cursor-pointer w-full sm:w-auto"
          >
            <span>Learn More</span>
          </button>
        </div>

        {/* Tools You No Longer Need To Switch Between (Only Excel, WhatsApp, Calculator, Paper Receipts) */}
        <div className="w-full max-w-4xl pt-6 pb-2 text-center select-none">
          <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.2em] text-slate-400 dark:text-zinc-500 uppercase mb-5">
            TOOLS YOU NO LONGER NEED TO SWITCH BETWEEN
          </p>

          <div className="flex flex-wrap items-center justify-center gap-x-8 sm:gap-x-12 md:gap-x-14 gap-y-3 text-slate-600 dark:text-zinc-400 text-xs sm:text-sm font-medium">
            <div className="flex items-center space-x-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-default group">
              <MessageSquare className="w-4 h-4 text-slate-400 dark:text-zinc-500 group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors" />
              <span>WhatsApp Chat</span>
            </div>

            <div className="flex items-center space-x-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-default group">
              <Table className="w-4 h-4 text-slate-400 dark:text-zinc-500 group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition-colors" />
              <span>Excel Sheets</span>
            </div>

            <div className="flex items-center space-x-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-default group">
              <Calculator className="w-4 h-4 text-slate-400 dark:text-zinc-500 group-hover:text-amber-500 dark:group-hover:text-amber-400 transition-colors" />
              <span>Calculator App</span>
            </div>

            <div className="flex items-center space-x-2 hover:text-slate-900 dark:hover:text-white transition-colors cursor-default group">
              <Receipt className="w-4 h-4 text-slate-400 dark:text-zinc-500 group-hover:text-rose-500 dark:group-hover:text-rose-400 transition-colors" />
              <span>Paper Receipts</span>
            </div>
          </div>
        </div>

      </section>
      </div>

      {/* ========================================================================= */}
      {/* 2. SECTION 1: WHAT IS RENTO ? (3 Wide Cyber Cards)                       */}
      {/* ========================================================================= */}
      <section className="relative z-10 py-16 sm:py-20 max-w-6xl mx-auto px-4 sm:px-6 text-center">
        
        <div className="pill-badge mb-3">
          <span>✦</span>
          <span>INTRODUCTION</span>
        </div>

        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white font-outfit tracking-tight mb-3">
          What is Rento ?
        </h2>

        {/* Subtitle with expanded width */}
        <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 max-w-2xl sm:max-w-3xl mx-auto mb-10 leading-relaxed">
          A dedicated property and rent management platform built on real-time sync — connecting offline tenant operations with instant digital receipts.
        </p>

        {/* 3 Horizontal Cyber Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
          
          <div className="cyber-card p-6 flex items-start space-x-4 group">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 group-hover:border-slate-300 dark:group-hover:border-white/30 transition-colors shadow-2xs">
              <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-outfit tracking-tight mb-1">
                Multi-Room Architecture
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Manage residential villas, apartments, and rooms with live occupancy and security deposit records.
              </p>
            </div>
          </div>

          <div className="cyber-card p-6 flex items-start space-x-4 group">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 group-hover:border-slate-300 dark:group-hover:border-white/30 transition-colors shadow-2xs">
              <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-outfit tracking-tight mb-1">
                Instant WhatsApp Receipts
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Log UPI, cash, or bank collections in seconds and dispatch branded digital receipts with a single click.
              </p>
            </div>
          </div>

          <div className="cyber-card p-6 flex items-start space-x-4 group">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 group-hover:border-slate-300 dark:group-hover:border-white/30 transition-colors shadow-2xs">
              <ShieldCheck className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-outfit tracking-tight mb-1">
                Co-Host & Staff Permissions
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Share property access with partners, family, and accountants with scoped Editor or Read-Only Viewer rights.
              </p>
            </div>
          </div>

        </div>

      </section>

      {/* ========================================================================= */}
      {/* 3. SECTION 2: HOW IT WORKS (4 Practical Landlord Workflow Cards)         */}
      {/* ========================================================================= */}
      <section id="how-it-works" className="relative z-10 py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 text-center scroll-mt-10">
        
        <div className="pill-badge mb-3">
          <span>✦</span>
          <span>SETUP · RECORD · DISPATCH · TRACK</span>
        </div>

        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white font-outfit tracking-tight mb-3">
          How it Works
        </h2>

        {/* Subtitle with expanded width */}
        <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 max-w-2xl sm:max-w-3xl mx-auto mb-12">
          Add your properties, log rental collections with automatic math, dispatch instant WhatsApp receipts, and inspect balances in seconds.
        </p>

        {/* 4 Tall Vertical Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
          
          {/* Card 1: Setup Properties & Rooms */}
          <div className="cyber-card p-6 flex flex-col justify-between h-[460px] group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-zinc-300 font-bold">
                  STEP 01
                </span>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                  {currentProperty.occupancy} Active
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-outfit mb-1">
                Set Up Property & Rooms
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mb-3">
                Configure buildings, set base room rent, and link assigned tenants.
              </p>

              {/* Selectable Property Buttons */}
              <div className="space-y-1.5 mb-3">
                {propertiesData.map((prop) => (
                  <button
                    key={prop.id}
                    onClick={() => {
                      setSelectedPropertyId(prop.id);
                      setSelectedRoomIndex(0);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-[11px] font-medium transition-all flex items-center justify-between border cursor-pointer ${
                      selectedPropertyId === prop.id 
                        ? 'bg-slate-100 dark:bg-white/10 border-slate-300 dark:border-white/30 text-slate-900 dark:text-white font-bold' 
                        : 'bg-slate-50 dark:bg-zinc-950/60 border-slate-200 dark:border-white/5 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="truncate">{prop.name}</span>
                    <span className="font-mono text-[10px] text-slate-400">{prop.units}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Room Inspector Visual Card */}
            <div className="p-3 rounded-2xl bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-white/10 space-y-2 mt-auto">
              <div className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex justify-between">
                <span>Rooms in {currentProperty.name.split(' ')[0]}</span>
                <span className="text-slate-900 dark:text-white font-bold">{currentProperty.totalRent}</span>
              </div>
              <div className="space-y-1">
                {currentProperty.rooms.map((room, idx) => (
                  <button
                    key={room.name}
                    onClick={() => setSelectedRoomIndex(idx)}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-[10px] font-mono flex items-center justify-between border transition-all cursor-pointer ${
                      selectedRoomIndex === idx 
                        ? 'bg-white dark:bg-zinc-800 border-indigo-500/40 text-slate-900 dark:text-white font-bold shadow-2xs' 
                        : 'bg-slate-50/50 dark:bg-zinc-900/40 border-transparent text-slate-600 dark:text-zinc-400 hover:border-slate-300 dark:hover:border-white/10'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${room.status === 'Occupied' ? 'bg-emerald-500' : 'bg-amber-400'}`} />
                      {room.name}: {room.tenant}
                    </span>
                    <span>{room.rent}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Card 2: Record Collections with Payment Math */}
          <div className="cyber-card p-6 flex flex-col justify-between h-[460px] group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-zinc-300 font-bold">
                  STEP 02
                </span>
                <span className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400">
                  Instant Math
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-outfit mb-1">
                Record Collections
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mb-4">
                Log payments via UPI, Cash, or Bank with split utility charges.
              </p>
            </div>

            {/* Interactive Payment Logger */}
            <div className="space-y-3 my-auto">
              {/* Payment Mode Selector */}
              <div>
                <label className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 uppercase tracking-wider block mb-1.5">
                  Payment Mode
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['UPI', 'Cash', 'Bank'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setPaymentMode(mode)}
                      className={`py-1.5 rounded-xl text-[11px] font-mono font-medium border text-center transition-all cursor-pointer ${
                        paymentMode === mode
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-black border-transparent font-bold shadow-xs'
                          : 'bg-slate-100 dark:bg-zinc-900 border-slate-200 dark:border-white/10 text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Amount Chips */}
              <div>
                <label className="text-[10px] font-mono text-slate-500 dark:text-zinc-400 uppercase tracking-wider block mb-1.5">
                  Base Rent Amount
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[10000, 14000, 18000].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setRentAmount(amt)}
                      className={`py-1.5 rounded-xl text-[11px] font-mono border text-center transition-all cursor-pointer ${
                        rentAmount === amt
                          ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500/50 text-indigo-600 dark:text-indigo-300 font-bold'
                          : 'bg-slate-50 dark:bg-zinc-950 border-slate-200 dark:border-white/5 text-slate-600 dark:text-zinc-400'
                      }`}
                    >
                      {currency}{amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Utility Toggle */}
              <button
                onClick={() => setIncludeElectricity(!includeElectricity)}
                className={`w-full p-2 rounded-xl text-[11px] font-mono border flex items-center justify-between transition-all cursor-pointer ${
                  includeElectricity
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-50 dark:bg-zinc-950 border-slate-200 dark:border-white/5 text-slate-500 dark:text-zinc-500'
                }`}
              >
                <span>+ Electricity Meter Charges</span>
                <span className="font-bold">{includeElectricity ? `+${currency}1,250` : 'None'}</span>
              </button>
            </div>

            {/* Calculated Total Box */}
            <div className="p-2.5 rounded-xl bg-slate-900 text-white dark:bg-zinc-950 border border-slate-800 dark:border-white/10 flex items-center justify-between text-xs font-mono">
              <span className="text-zinc-400">Total Logged:</span>
              <span className="font-bold text-emerald-400 text-sm">
                {currency}{(rentAmount + (includeElectricity ? 1250 : 0)).toLocaleString()} ({paymentMode})
              </span>
            </div>
          </div>

          {/* Card 3: Dispatch WhatsApp Receipt */}
          <div className="cyber-card p-6 flex flex-col justify-between h-[460px] group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-zinc-300 font-bold">
                  STEP 03
                </span>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                  Direct WhatsApp
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-outfit mb-1">
                Dispatch Receipts
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mb-3">
                Auto-generate branded digital receipts and deliver straight to tenant WhatsApp.
              </p>
            </div>

            {/* WhatsApp Digital Receipt Slip Preview */}
            <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 my-auto text-left space-y-2">
              <div className="flex items-center justify-between border-b border-emerald-500/10 pb-1.5">
                <div className="flex items-center space-x-1.5 text-emerald-600 dark:text-emerald-400">
                  <Receipt className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-bold font-mono">RENTO RECEIPT</span>
                </div>
                <span className="text-[9px] font-mono text-slate-400 dark:text-zinc-500">#RC-9042</span>
              </div>

              <div className="space-y-1 text-[11px] font-mono text-slate-700 dark:text-zinc-300">
                <div className="flex justify-between">
                  <span className="text-slate-400 dark:text-zinc-500">Tenant:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{currentRoom.tenant}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 dark:text-zinc-500">Room:</span>
                  <span>{currentRoom.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400 dark:text-zinc-500">Amount:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{currentRoom.rent}</span>
                </div>
              </div>

              {receiptSent && (
                <div className="pt-1 border-t border-emerald-500/10 flex items-center justify-between text-[10px] font-mono text-emerald-600 dark:text-emerald-400 animate-fadeIn">
                  <span>✓ Delivered to WhatsApp</span>
                  <span>Double Tick ✓✓</span>
                </div>
              )}
            </div>

            {/* Interactive Dispatch Button */}
            <button
              onClick={handleDispatchReceipt}
              disabled={isSendingReceipt}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-outfit font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer shadow-sm ${
                receiptSent 
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-emerald-400 fill-current" />
              <span>
                {isSendingReceipt ? 'Formatting PDF...' : receiptSent ? 'Receipt Delivered ✓' : 'Send WhatsApp Receipt'}
              </span>
            </button>
          </div>

          {/* Card 4: Automated Live Ledger */}
          <div className="cyber-card p-6 flex flex-col justify-between h-[460px] group">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-zinc-300 font-bold">
                  STEP 04
                </span>
                <span className="text-[10px] font-mono text-purple-600 dark:text-purple-400">
                  Live Audit
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-outfit mb-1">
                Live Ledger & Balances
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed mb-3">
                Inspect synchronized rent payments, overdue alerts, and collection ledgers.
              </p>
            </div>

            {/* Interactive Filter Pills */}
            <div className="flex items-center space-x-1.5 mb-2">
              {(['all', 'paid', 'pending'] as const).map((filter) => (
                <button
                  key={filter}
                  onClick={() => setLedgerFilter(filter)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-mono uppercase transition-colors cursor-pointer ${
                    ledgerFilter === filter
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-black font-bold'
                      : 'bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {filter}
                </button>
              ))}
            </div>

            {/* Realtime Ledger Rows */}
            <div className="space-y-1.5 my-auto max-h-44 overflow-y-auto">
              {filteredLedgerItems.map((item) => (
                <div
                  key={item.name}
                  className="p-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-white/5 flex items-center justify-between text-[11px] font-mono"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{item.name}</div>
                    <div className="text-[9px] text-slate-400">{item.room}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-900 dark:text-white">{item.amount}</div>
                    <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                      item.status === 'paid'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                    }`}>
                      {item.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Live Collection Progress */}
            <div className="pt-2 text-[10px] font-mono text-slate-500 dark:text-zinc-400 flex items-center justify-between border-t border-slate-200 dark:border-white/10">
              <span>Collection Pace</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">88% Reconciled</span>
            </div>
          </div>

        </div>

      </section>

      {/* ========================================================================= */}
      {/* 4. SECTION 3: WHAT WE PROVIDE (Feature Cards: Search, Graphs, WhatsApp)  */}
      {/* ========================================================================= */}
      <section className="relative z-10 py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 text-center">
        
        <div className="pill-badge mb-3">
          <span>✦</span>
          <span>POWERFUL APP FEATURES</span>
        </div>

        <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white font-outfit tracking-tight mb-3">
          What We Provide
        </h2>

        {/* Subtitle with expanded width */}
        <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-400 max-w-2xl sm:max-w-3xl mx-auto mb-12">
          Purpose-built features designed specifically for landlords, property owners, and rental managers to stay organized without spreadsheets.
        </p>

        {/* 3 Rich Feature Cards Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
          
          {/* Card 1: Global Search & Tenant Filtering */}
          <div className="cyber-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-full rounded-2xl bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-white/10 p-3.5 mb-4">
                {/* Search Bar Input */}
                <div className="relative mb-2.5">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tenant, room, status..."
                    className="w-full h-8 pl-8 pr-3 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 text-[11px] font-mono text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none focus:border-slate-400 dark:focus:border-white/30 transition-colors"
                  />
                </div>

                {/* Status Filter Buttons */}
                <div className="flex items-center space-x-1.5 mb-2.5">
                  {(['all', 'paid', 'pending'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setSearchFilter(filter)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase transition-colors cursor-pointer ${
                        searchFilter === filter
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-black font-bold'
                          : 'bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-white/5'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>

                {/* Filtered Results Stream */}
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {filteredTenants.length > 0 ? (
                    filteredTenants.slice(0, 3).map((item) => (
                      <div 
                        key={item.id} 
                        className="p-2 rounded-xl bg-white dark:bg-zinc-900/60 border border-slate-200 dark:border-white/5 flex items-center justify-between text-[11px] font-mono"
                      >
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{item.name}</div>
                          <div className="text-[9px] text-slate-400">{item.room} • {item.property}</div>
                        </div>
                        <div className="text-right">
                          <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${
                            item.status === 'paid'
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                              : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
                          }`}>
                            {item.status.toUpperCase()}
                          </span>
                          <div className="text-[10px] font-bold text-slate-800 dark:text-zinc-200 mt-0.5">{item.amount}</div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-4 text-xs font-mono text-slate-400">
                      No matching records found
                    </div>
                  )}
                </div>
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white font-outfit mb-1">
                Instant Search & Smart Filters
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Locate any tenant, room number, or payment status instantly across all properties. Filter between paid collections and pending dues with zero manual scrolling.
              </p>
            </div>
          </div>

          {/* Card 2: Visual Collection Graphs & Revenue Analytics */}
          <div className="cyber-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-full rounded-2xl bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-white/10 p-3.5 mb-4">
                {/* Header Stats */}
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200 dark:border-white/10">
                  <div className="flex items-center space-x-1.5">
                    <BarChart3 className="w-4 h-4 text-indigo-500" />
                    <span className="text-[11px] font-bold font-mono text-slate-900 dark:text-white">{activeChartMonth} Trend</span>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-bold font-mono text-emerald-600 dark:text-emerald-400">{activeMonthData.collected}</div>
                    <div className="text-[9px] font-mono text-slate-400">{activeMonthData.rate} on-time</div>
                  </div>
                </div>

                {/* Interactive Bar Chart */}
                <div className="h-28 flex items-end justify-between gap-2 pt-2 px-1">
                  {monthlyChartData.map((d) => (
                    <button
                      key={d.month}
                      onClick={() => setActiveChartMonth(d.month)}
                      className="flex-1 flex flex-col items-center group/bar cursor-pointer"
                    >
                      <div className="w-full bg-slate-200 dark:bg-zinc-800 rounded-t-md relative flex items-end h-20 overflow-hidden">
                        <div
                          style={{ height: d.barHeight }}
                          className={`w-full rounded-t-md transition-all duration-300 ${
                            activeChartMonth === d.month
                              ? 'bg-indigo-600 dark:bg-white shadow-md'
                              : 'bg-slate-400 dark:bg-zinc-600 group-hover/bar:bg-indigo-400'
                          }`}
                        />
                      </div>
                      <span className={`text-[9px] font-mono mt-1 ${
                        activeChartMonth === d.month
                          ? 'font-bold text-slate-900 dark:text-white'
                          : 'text-slate-400 dark:text-zinc-500'
                      }`}>
                        {d.month}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Bottom Metric Pill */}
                <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-zinc-400">
                  <span>Pending Arrears:</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{activeMonthData.overdue}</span>
                </div>
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white font-outfit mb-1">
                Visual Revenue & Collection Analytics
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Interactive financial charts that showcase monthly collection trends, occupancy rates, and pending arrears visually — replacing messy spreadsheets forever.
              </p>
            </div>
          </div>

          {/* Card 3: WhatsApp Digital Receipts & Multi-Property Units */}
          <div className="cyber-card p-6 flex flex-col justify-between group">
            <div>
              <div className="w-full rounded-2xl bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-white/10 p-3.5 mb-4">
                {/* Mode Tabs */}
                <div className="flex items-center space-x-2 pb-2 mb-2 border-b border-slate-200 dark:border-white/10">
                  <button
                    onClick={() => setFeatureTab('receipt')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-mono transition-colors cursor-pointer ${
                      featureTab === 'receipt'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-black font-bold'
                        : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    WhatsApp Receipt
                  </button>
                  <button
                    onClick={() => setFeatureTab('units')}
                    className={`px-2 py-0.5 rounded-lg text-[10px] font-mono transition-colors cursor-pointer ${
                      featureTab === 'units'
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-black font-bold'
                        : 'text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Portfolio Units
                  </button>
                </div>

                {featureTab === 'receipt' ? (
                  <div className="space-y-2 text-left">
                    <div className="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/5 space-y-1 text-[11px] font-mono">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900 dark:text-white">Arun Kumar</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">{currency}14,000</span>
                      </div>
                      <div className="text-[10px] text-slate-400">Anna Nagar Villa • Room 101</div>
                      <div className="text-[9px] text-slate-500">Paid via UPI • 12 Oct 2026</div>
                    </div>

                    <button
                      onClick={() => setDemoReceiptSent(!demoReceiptSent)}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-mono font-bold flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{demoReceiptSent ? '✓ Sent to WhatsApp' : 'Dispatch via WhatsApp'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5 text-left">
                    <div className="p-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/5 flex justify-between items-center text-[11px] font-mono">
                      <span>3 Active Properties</span>
                      <span className="font-bold text-slate-900 dark:text-white">12 Rooms</span>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/5 flex justify-between items-center text-[11px] font-mono">
                      <span>Total Monthly Run-rate</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">{currency}1,42,500</span>
                    </div>
                    <div className="p-2 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/5 flex justify-between items-center text-[11px] font-mono">
                      <span>Occupancy Index</span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">94.2%</span>
                    </div>
                  </div>
                )}
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white font-outfit mb-1">
                WhatsApp Receipts & Portfolio Management
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                Dispatch branded digital receipts straight to tenant WhatsApp chats with one tap, and manage multiple villas, apartments, and floors in unified harmony.
              </p>
            </div>
          </div>

        </div>

      </section>

      {/* ========================================================================= */}
      {/* 5. CLOSING CALL TO ACTION                                                 */}
      {/* ========================================================================= */}
      <section className="relative z-10 py-16 sm:py-20 max-w-6xl mx-auto px-4 sm:px-6 text-center">
        <div className="rounded-3xl bg-slate-900 text-white dark:bg-zinc-950 p-8 sm:p-14 md:py-16 lg:py-20 border border-slate-800 dark:border-white/10 shadow-xl relative overflow-hidden flex flex-col items-center justify-center min-h-[360px] md:min-h-[400px]">
          
          {/* Left 3D Building Illustration */}
          <div className="hidden md:block absolute left-2 lg:left-6 xl:left-8 -translate-x-[10px] bottom-0 pointer-events-none select-none z-0">
            <img 
              src="/cta-building.png" 
              alt="3D Rental Property Illustration" 
              className="w-44 md:w-52 lg:w-64 xl:w-72 h-auto object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.7)]"
            />
          </div>

          {/* Center Content */}
          <div className="relative z-10 max-w-lg lg:max-w-xl mx-auto space-y-4">
            <div className="pill-badge !bg-white/10 !border-white/20 !text-white mx-auto">
              <span>✦</span>
              <span>GET STARTED TODAY</span>
            </div>

            <h2 className="text-2xl sm:text-4xl md:text-5xl font-extrabold font-outfit tracking-tight leading-tight">
              Take total control of your rental business.
            </h2>

            {/* Subtitle with expanded width */}
            <p className="text-xs sm:text-sm text-zinc-400 max-w-md sm:max-w-lg mx-auto">
              Join property owners who replaced spreadsheet chaos with the precision of Rento.
            </p>

            <div className="pt-2 flex items-center justify-center">
              <button
                onClick={onOpenAuth}
                className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-white text-slate-950 hover:bg-zinc-200 font-bold text-sm font-outfit transition-all shadow-lg inline-flex items-center justify-center space-x-2 group cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>

          {/* Right 3D Clipboard Illustration */}
          <div className="hidden md:block absolute right-2 lg:right-6 xl:right-8 bottom-0 pointer-events-none select-none z-0">
            <img 
              src="/cta-clipboard.png" 
              alt="3D Verified Rental Ledger Illustration" 
              className="w-40 md:w-48 lg:w-56 xl:w-64 h-auto object-contain drop-shadow-[0_20px_30px_rgba(0,0,0,0.7)]"
            />
          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. MINIMALIST FOOTER                                                      */}
      {/* ========================================================================= */}
      <footer className="relative z-10 py-8 border-t border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-zinc-500 bg-white dark:bg-black transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <img src="/logo.png?v=3" alt="Rento Logo" className="w-6 h-6 object-contain" />
            <span className="font-bold text-slate-900 dark:text-white font-outfit text-sm">Rento</span>
            <span>•</span>
            <span>Smart Property & Rent Management</span>
          </div>

          <div className="flex items-center space-x-5 text-xs font-medium">
            <div className="flex items-center space-x-1.5 text-emerald-600 dark:text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>All Systems Operational</span>
            </div>
            <button onClick={onOpenAuth} className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer font-bold">
              Get Started
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
};
