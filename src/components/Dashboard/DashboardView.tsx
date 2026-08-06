import React from 'react';
import { 
  Building2, 
  Wallet, 
  AlertCircle, 
  TrendingUp, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Plus, 
  ArrowUpRight,
  User,
  Phone,
  Receipt,
  FolderOpen
} from 'lucide-react';
import { House, Payment, PaymentStatus, CurrencySymbol, AnalyticsSummary, getHouseMonthlyRent } from '../../types';
import { formatDueDate } from '../../utils/dateUtils';
import { currencyService } from '../../services/currencyService';

interface DashboardViewProps {
  houses: House[];
  payments: Payment[];
  summary: AnalyticsSummary;
  currency: CurrencySymbol;
  onOpenRecordPayment: (houseId?: string) => void;
  onOpenAddHouse: () => void;
  onNavigateTab: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  houses,
  payments,
  summary,
  currency,
  onOpenRecordPayment,
  onOpenAddHouse,
  onNavigateTab,
}) => {
  const currentMonthName = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

  // Map houses and calculate status for each house
  const houseStatusMap = houses.map(house => {
    const currentMonthPayments = payments.filter(p => {
      const d = new Date(p.paymentDate);
      const now = new Date();
      return p.houseId === house.id && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });

    const paidAmount = currentMonthPayments.reduce((sum, p) => sum + p.amount, 0);
    const expectedRent = getHouseMonthlyRent(house);
    const pendingAmount = Math.max(0, expectedRent - paidAmount);

    let status: PaymentStatus | 'Pending' = 'Pending';
    if (paidAmount >= expectedRent && expectedRent > 0) {
      status = 'Paid';
    } else if (paidAmount > 0) {
      status = 'Partial';
    }

    return {
      house,
      paidAmount,
      pendingAmount,
      expectedRent,
      status,
    };
  });

  const recentPayments = [...payments]
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))
    .slice(0, 6);

  const houseNameMap = new Map(houses.map(h => [h.id, h]));

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header Banner - Dashboard Hero Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 dark:bg-[#121212] p-6 sm:p-7 rounded-2xl border border-slate-800 dark:border-zinc-800 shadow-xl text-white">
        <div>
          <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight">RentLedger Dashboard</h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            {summary.totalHouses === 0 ? (
              <span>No properties added yet — get started below.</span>
            ) : (
              <span>Managing <span className="font-semibold text-white">{summary.totalHouses} {summary.totalHouses === 1 ? 'property' : 'properties'}</span></span>
            )}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {/* Header Action Button */}
          {summary.totalHouses === 0 ? (
            <button
              onClick={onOpenAddHouse}
              className="flex items-center space-x-2 px-5 py-3 rounded-xl bg-white hover:bg-zinc-100 active:bg-zinc-200 text-slate-950 font-bold text-sm shadow-md transition-all duration-150 hover:scale-[1.02] active:scale-95 cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              <span>Add Property</span>
            </button>
          ) : (
            <button
              onClick={() => onOpenRecordPayment()}
              className="flex items-center space-x-2 px-5 py-3 rounded-xl bg-white hover:bg-zinc-100 active:bg-zinc-200 text-slate-950 font-bold text-sm shadow-md transition-all duration-150 hover:scale-[1.02] active:scale-95 cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              <span>Record Rent Received</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards Grid (3 Monochrome Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        {/* Total Properties */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Total Properties</span>
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 flex items-center justify-center border border-slate-200 dark:border-zinc-700">
              <Building2 className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="font-outfit text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {summary.totalHouses}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-zinc-400 font-medium">
            Registered properties
          </div>
        </div>

        {/* Total Collected This Month */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Collected (This Month)</span>
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 flex items-center justify-center border border-slate-200 dark:border-zinc-700">
              <Wallet className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="font-outfit text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {currencyService.formatCurrency(summary.totalCollectedThisMonth, currency)}
            </span>
          </div>
          <div className="mt-2 flex items-center text-xs text-slate-500 dark:text-zinc-400 font-medium">
            <span className="font-bold text-slate-900 dark:text-zinc-100 mr-1">
              {summary.totalExpectedMonthlyRent > 0 ? `${summary.collectionRateThisMonth}%` : '0%'}
            </span> collection rate
          </div>
        </div>

        {/* Pending Rent This Month */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 shadow-sm hover:shadow-md transition-all duration-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">Pending Rent (This Month)</span>
            <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 flex items-center justify-center border border-slate-200 dark:border-zinc-700">
              <AlertCircle className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="font-outfit text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {currencyService.formatCurrency(summary.pendingRentThisMonth, currency)}
            </span>
          </div>
          <div className="mt-2 text-xs text-slate-500 dark:text-zinc-400 font-medium">
            Remaining to be collected
          </div>
        </div>

      </div>

      {/* Main Content Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        
        {/* Left 2 Cols: Current Month Property Rent Status */}
        <div className="lg:col-span-2 flex flex-col h-full space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Property Rent Status</h2>
            </div>
            <button
              onClick={() => onNavigateTab('houses')}
              className="flex items-center text-xs font-medium text-indigo-600 dark:text-zinc-300 hover:underline"
            >
              Manage Properties <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>

          <div className="flex-1 bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm flex flex-col justify-center">
            {houseStatusMap.length === 0 ? (
              <div className="p-8 text-center text-slate-500 dark:text-zinc-400 font-medium my-auto">
                <Building2 className="w-10 h-10 mx-auto mb-2 opacity-40 text-slate-400 dark:text-zinc-500" />
                <p className="text-xs sm:text-sm text-slate-400 dark:text-zinc-500 font-medium">No properties added yet</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                {houseStatusMap.map(({ house, paidAmount, pendingAmount, status }) => (
                  <div key={house.id} className="p-4 hover:bg-slate-50/60 dark:hover:bg-zinc-900/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    
                    {/* House Info */}
                    <div className="flex items-start space-x-3">
                      <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-900 flex items-center justify-center text-slate-600 dark:text-zinc-300 font-bold text-xs mt-0.5">
                        {house.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center">
                          {house.name}
                        </h3>
                        <div className="flex items-center space-x-3 text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                          <span className="flex items-center">
                            <Building2 className="w-3 h-3 mr-1 text-slate-400" />
                            {house.roomsDetails?.length || house.rooms?.length || 0} Rooms
                          </span>
                          <span className="font-medium text-slate-400">{formatDueDate(house.dueDay)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Status & Actions */}
                    <div className="flex items-center justify-between sm:justify-end space-x-4 pl-12 sm:pl-0">
                      <div className="text-right">
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {currencyService.formatCurrency(paidAmount, currency)}
                        </div>
                        {pendingAmount > 0 && (
                          <div className="text-[11px] text-amber-500 font-medium">
                            Pending {currencyService.formatCurrency(pendingAmount, currency)}
                          </div>
                        )}
                      </div>

                      {/* Status Badge */}
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 ${
                        status === 'Paid'
                          ? 'bg-slate-200 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-300 dark:border-zinc-700'
                          : 'bg-slate-100 dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-800'
                      }`}>
                        {status === 'Paid' ? <CheckCircle2 className="w-3 h-3 mr-1" /> : <Clock className="w-3 h-3 mr-1" />}
                        <span>{status}</span>
                      </span>

                      {/* Quick Record Button */}
                      {status !== 'Paid' && (
                        <button
                          onClick={() => onOpenRecordPayment(house.id)}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-950 hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer"
                          title="Record Rent for this property"
                        >
                          Record Rent
                        </button>
                      )}
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Recent Records Feed */}
        <div className="flex flex-col h-full space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent Records</h2>
            </div>
            <button
              onClick={() => onNavigateTab('history')}
              className="flex items-center text-xs font-medium text-indigo-600 dark:text-zinc-300 hover:underline"
            >
              Full Ledger <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>

          <div className="flex-1 bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-4 shadow-sm flex flex-col justify-center">
            {recentPayments.length === 0 ? (
              <div className="p-8 text-center text-slate-500 dark:text-zinc-400 font-medium my-auto">
                <FolderOpen className="w-10 h-10 mx-auto mb-2 opacity-40 text-slate-400 dark:text-zinc-500 stroke-[1.5]" />
                <p className="text-xs sm:text-sm text-slate-400 dark:text-zinc-500 font-medium">No records added yet</p>
              </div>
            ) : (
              recentPayments.map(p => {
                const house = houseNameMap.get(p.houseId);
                return (
                  <div key={p.id} className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/60 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {house ? house.name : 'Unknown Property'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-zinc-400 flex items-center space-x-2 mt-0.5">
                        <span>{p.paymentDate}</span>
                        <span>•</span>
                        <span className="font-medium text-slate-700 dark:text-zinc-300">{p.paymentMode}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                        +{currencyService.formatCurrency(p.amount, currency)}
                      </div>
                      <span className="text-[10px] uppercase font-bold text-slate-400">
                        {p.status}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
