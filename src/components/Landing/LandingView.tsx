import React from 'react';
import { 
  ArrowRight, 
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
  Download
} from 'lucide-react';
import { CurrencySymbol } from '../../types';

interface LandingViewProps {
  onOpenAuth: () => void;
  currency?: CurrencySymbol;
}

export const LandingView: React.FC<LandingViewProps> = ({ onOpenAuth, currency = '₹' }) => {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-white selection:text-black overflow-x-hidden">
      
      {/* Background Subtle Mesh & Grid */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f29370f_1px,transparent_1px),linear-gradient(to_bottom,#1f29370f_1px,transparent_1px)] bg-[size:4rem_4rem]" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-b from-indigo-500/10 via-purple-500/5 to-transparent blur-3xl rounded-full opacity-60" />
      </div>

      {/* Hero Section */}
      <section className="relative z-10 pt-20 pb-20 md:pt-28 md:pb-28 max-w-6xl mx-auto px-4 sm:px-6 text-center">
        
        {/* Badge */}
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-zinc-900/80 border border-zinc-800 text-zinc-300 text-xs font-medium mb-8 backdrop-blur-md shadow-inner animate-fadeIn">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>The Modern Property Ledger for Landlords</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight font-outfit text-white max-w-4xl mx-auto leading-[1.1] mb-6">
          Property management, <br className="hidden sm:inline" />
          <span className="bg-gradient-to-r from-white via-zinc-200 to-zinc-500 bg-clip-text text-transparent">
            simplified for modern landlords.
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto font-normal leading-relaxed mb-10">
          Track houses, rooms, rent payments, documents, and co-owner access in one unified ledger.
        </p>

        {/* Primary CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <button
            onClick={onOpenAuth}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-white text-zinc-950 font-bold text-sm hover:bg-zinc-200 transition-all shadow-lg hover:shadow-white/10 flex items-center justify-center space-x-2 group cursor-pointer"
          >
            <span>Get Started</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>

          <button
            onClick={onOpenAuth}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-zinc-900/90 text-zinc-300 font-semibold text-sm border border-zinc-800 hover:border-zinc-700 hover:text-white transition-all flex items-center justify-center cursor-pointer"
          >
            Sign In to Account
          </button>
        </div>

        {/* Contextual Product Mockup Preview */}
        <div className="relative max-w-4xl mx-auto rounded-3xl border border-zinc-800/80 bg-zinc-950/70 p-3 sm:p-5 shadow-2xl shadow-indigo-500/5 backdrop-blur-xl group overflow-hidden">
          
          {/* Window Bar Header */}
          <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800/60 mb-4 text-xs text-zinc-500">
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-zinc-800" />
              <div className="w-3 h-3 rounded-full bg-zinc-800" />
              <div className="w-3 h-3 rounded-full bg-zinc-800" />
              <span className="ml-2 font-mono text-[11px] text-zinc-400">app.rentledger.internal</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-semibold border border-emerald-500/20">Live Sync</span>
            </div>
          </div>

          {/* Simulated App Dashboard Layout */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
            
            {/* Metric Card 1 */}
            <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80">
              <div className="text-xs font-medium text-zinc-400 mb-1">Monthly Expected Rent</div>
              <div className="text-2xl font-extrabold text-white font-outfit">{currency} 1,25,000</div>
              <div className="text-[11px] text-emerald-400 font-medium mt-2 flex items-center space-x-1">
                <TrendingUp className="w-3 h-3" />
                <span>+100% Collected this month</span>
              </div>
            </div>

            {/* Metric Card 2 */}
            <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80">
              <div className="text-xs font-medium text-zinc-400 mb-1">Active Properties</div>
              <div className="text-2xl font-extrabold text-white font-outfit">4 Houses / 12 Rooms</div>
              <div className="text-[11px] text-zinc-500 font-medium mt-2">Madhuravayol, Anna Nagar & T-Nagar</div>
            </div>

            {/* Metric Card 3 */}
            <div className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80">
              <div className="text-xs font-medium text-zinc-400 mb-1">Collaborators</div>
              <div className="text-2xl font-extrabold text-white font-outfit">2 Active Co-Owners</div>
              <div className="text-[11px] text-indigo-400 font-medium mt-2 flex items-center space-x-1">
                <ShieldCheck className="w-3 h-3" />
                <span>Scoped Role Permissions Active</span>
              </div>
            </div>

          </div>

          {/* Simulated Recent Property Card */}
          <div className="mt-4 p-4 rounded-2xl bg-zinc-900/40 border border-zinc-800/60 text-left flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-zinc-800 text-white flex items-center justify-center font-bold">
                <Building2 className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <div className="text-sm font-bold text-white">Madhuravayol Villa</div>
                <div className="text-xs text-zinc-400">3 Rooms • 3 Active Tenants • Rent Due 1st</div>
              </div>
            </div>
            <div className="flex items-center space-x-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 font-medium">Editor Role Shared</span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">All Paid</span>
            </div>
          </div>

        </div>

      </section>

      {/* Feature Highlights Section */}
      <section className="relative z-10 py-20 border-t border-zinc-900 max-w-6xl mx-auto px-4 sm:px-6 space-y-24">
        
        {/* Feature 1: Multi-Property & Room Architecture */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-outfit">
              Organize houses and individual rooms seamlessly.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
              Manage multi-story residential buildings, individual rooms, and tenant details without confusing spreadsheets. Assign monthly rent amounts, due dates, and deposit records per room effortlessly.
            </p>
            <ul className="space-y-2 pt-2 text-xs sm:text-sm text-zinc-300">
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Multi-room house hierarchy with individual room statuses.</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Instant tenant profile management and contact details.</span>
              </li>
            </ul>
          </div>

          <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800/80 shadow-2xl space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400 pb-2 border-b border-zinc-800">
              <span className="font-bold text-white">House Details Preview</span>
              <span className="text-emerald-400">3/3 Occupied</span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 flex justify-between items-center text-xs">
              <div className="flex items-center space-x-2">
                <DoorOpen className="w-4 h-4 text-indigo-400" />
                <span className="font-semibold text-white">Room 101 — Deluxe Suite</span>
              </div>
              <span className="text-zinc-400 font-mono">{currency} 15,000/mo</span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 flex justify-between items-center text-xs">
              <div className="flex items-center space-x-2">
                <DoorOpen className="w-4 h-4 text-indigo-400" />
                <span className="font-semibold text-white">Room 102 — Studio Apartment</span>
              </div>
              <span className="text-zinc-400 font-mono">{currency} 18,500/mo</span>
            </div>
          </div>
        </div>

        {/* Feature 2: In-App Document Storage & Viewing */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center md:flex-row-reverse">
          <div className="space-y-4 md:order-2">
            <div className="w-10 h-10 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-outfit">
              Secure in-app document storage with instant viewing.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
              Store lease agreements, Aadhaar/ID proof cards, and tenant verification documents securely. Inspect files directly in-app with built-in zoom controls without downloading external files.
            </p>
            <ul className="space-y-2 pt-2 text-xs sm:text-sm text-zinc-300">
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Supports PDFs, PNGs, and JPEGs with zero quality loss.</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>In-canvas zoom, rotation, and exact filename previews.</span>
              </li>
            </ul>
          </div>

          <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800/80 shadow-2xl space-y-4 md:order-1">
            <div className="flex items-center justify-between text-xs pb-3 border-b border-zinc-800">
              <div className="flex items-center space-x-2 text-zinc-300 font-bold">
                <FileText className="w-4 h-4 text-purple-400" />
                <span>Tenant_Aadhaar_Card.pdf</span>
              </div>
              <span className="text-xs text-zinc-500 font-mono">1.2 MB</span>
            </div>
            <div className="h-36 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-center text-center p-4">
              <div className="space-y-2">
                <div className="w-8 h-8 mx-auto rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
                  <Eye className="w-4 h-4" />
                </div>
                <div className="text-xs text-zinc-300 font-medium">In-App High-Resolution Document Canvas</div>
                <div className="text-[10px] text-zinc-500">Zoom In • Zoom Out • Instant Download</div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature 3: Automated Rent Ledger & PDF Receipts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="space-y-4">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
              <Receipt className="w-5 h-5" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-outfit">
              Record rent payments and generate instant PDF receipts.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
              Record single-month or bulk multi-month rent collection in seconds. Track UPI, Bank Transfer, and Cash payments while generating professional PDF rent receipts for tenants automatically.
            </p>
            <ul className="space-y-2 pt-2 text-xs sm:text-sm text-zinc-300">
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Multi-month payment recording with automated split ledgers.</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>One-click PDF rent receipt export for WhatsApp & Email sharing.</span>
              </li>
            </ul>
          </div>

          <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800/80 shadow-2xl space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400 pb-2 border-b border-zinc-800">
              <span className="font-bold text-white">Payment Ledger Entry</span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold text-[10px]">COMPLETED</span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 flex justify-between items-center text-xs">
              <div>
                <div className="font-bold text-white">August 2026 Rent Payment</div>
                <div className="text-[10px] text-zinc-500">Paid via UPI • Ref: #RENT-8921</div>
              </div>
              <div className="text-right font-mono font-bold text-emerald-400">
                {currency} 15,000
              </div>
            </div>
          </div>
        </div>

        {/* Feature 4: Property Collaboration & Scoped Sharing */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center md:flex-row-reverse">
          <div className="space-y-4 md:order-2">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-outfit">
              Share property access with scoped role permissions.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed font-normal">
              Collaborate with family members, partners, or property managers by sharing specific properties via email. Assign **Viewer** (read-only) or **Editor** (read + write) roles with strict access boundaries.
            </p>
            <ul className="space-y-2 pt-2 text-xs sm:text-sm text-zinc-300">
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Single-input Collaborate modal with instant email delivery.</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Automatic property linking upon recipient login or signup.</span>
              </li>
            </ul>
          </div>

          <div className="p-6 rounded-3xl bg-zinc-950 border border-zinc-800/80 shadow-2xl space-y-3 md:order-1">
            <div className="flex items-center space-x-2 text-xs font-bold text-white pb-2 border-b border-zinc-800">
              <Lock className="w-4 h-4 text-amber-400" />
              <span>Collaborate & Access Control</span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 flex justify-between items-center text-xs">
              <span className="text-zinc-300">co-owner@example.com</span>
              <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 font-semibold text-[10px]">Editor Role</span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800 flex justify-between items-center text-xs">
              <span className="text-zinc-300">accountant@example.com</span>
              <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 font-semibold text-[10px]">Viewer (Read-Only)</span>
            </div>
          </div>
        </div>

      </section>

      {/* Trust & Credibility Section */}
      <section className="relative z-10 py-16 bg-zinc-950/60 border-t border-zinc-900 text-center">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <p className="text-sm font-semibold tracking-wider text-zinc-400 uppercase mb-3">
            Built For Landlords & Property Managers
          </p>
          <h3 className="text-xl sm:text-2xl font-bold text-white font-outfit max-w-xl mx-auto leading-relaxed">
            Designed specifically for landlords managing single & multi-family properties with zero clutter.
          </h3>
        </div>
      </section>

      {/* Closing CTA Section */}
      <section className="relative z-10 py-24 max-w-5xl mx-auto px-4 sm:px-6 text-center">
        <div className="p-10 sm:p-14 rounded-3xl bg-gradient-to-b from-zinc-900 to-zinc-950 border border-zinc-800 shadow-2xl relative overflow-hidden">
          <div className="relative z-10 space-y-6">
            <h2 className="text-3xl sm:text-5xl font-extrabold text-white font-outfit tracking-tight">
              Start managing your properties effortlessly.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 max-w-xl mx-auto">
              Join modern landlords who track rent payments, documents, and co-owner access with complete clarity.
            </p>
            <div className="pt-2">
              <button
                onClick={onOpenAuth}
                className="px-8 py-4 rounded-2xl bg-white text-zinc-950 font-bold text-sm hover:bg-zinc-200 transition-all shadow-xl hover:shadow-white/10 inline-flex items-center space-x-2 group cursor-pointer"
              >
                <span>Get Started Now</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Minimal Footer */}
      <footer className="relative z-10 py-8 border-t border-zinc-900 text-xs text-zinc-500">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded-lg bg-white text-zinc-950 flex items-center justify-center font-black text-xs font-outfit">
              R
            </div>
            <span className="font-bold text-zinc-200 text-sm font-outfit">RentLedger</span>
            <span className="text-zinc-600">• Property & Rent Management System</span>
          </div>
          <div className="flex items-center space-x-6">
            <button onClick={onOpenAuth} className="hover:text-zinc-300 transition-colors">Sign In</button>
            <button onClick={onOpenAuth} className="hover:text-zinc-300 transition-colors">Get Started</button>
          </div>
        </div>
      </footer>

    </div>
  );
};
