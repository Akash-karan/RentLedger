import React, { useState, useMemo } from 'react';
import { 
  History, 
  Search, 
  Filter, 
  Download, 
  Edit3, 
  Trash2, 
  Building2, 
  Calendar, 
  ArrowUpDown,
  FileSpreadsheet,
  AlertTriangle,
  X,
  FolderOpen
} from 'lucide-react';
import { House, Payment, PaymentMode, PaymentStatus, CurrencySymbol } from '../../types';
import { currencyService } from '../../services/currencyService';

interface PaymentHistoryProps {
  payments: Payment[];
  houses: House[];
  currency: CurrencySymbol;
  onEditPayment: (payment: Payment) => void;
  onDeletePayment: (paymentId: string) => void;
  onExportCSV: () => void;
}

export const PaymentHistory: React.FC<PaymentHistoryProps> = ({
  payments,
  houses,
  currency,
  onEditPayment,
  onDeletePayment,
  onExportCSV,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedHouseId, setSelectedHouseId] = useState<string>('all');
  const [selectedMode, setSelectedMode] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const houseMap = useMemo(() => new Map(houses.map(h => [h.id, h])), [houses]);

  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      // House filter
      if (selectedHouseId !== 'all' && p.houseId !== selectedHouseId) return false;
      
      // Mode filter
      if (selectedMode !== 'all' && p.paymentMode !== selectedMode) return false;

      // Status filter
      if (selectedStatus !== 'all' && p.status !== selectedStatus) return false;

      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const house = houseMap.get(p.houseId);
        const houseName = house?.name.toLowerCase() || '';
        const tenantName = house?.tenantName?.toLowerCase() || '';
        const notes = p.notes?.toLowerCase() || '';
        const date = p.paymentDate.toLowerCase();
        const mode = p.paymentMode.toLowerCase();
        const amountStr = p.amount.toString();

        return houseName.includes(query) || 
               tenantName.includes(query) || 
               notes.includes(query) || 
               date.includes(query) || 
               mode.includes(query) ||
               amountStr.includes(query);
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === 'date-desc') return b.paymentDate.localeCompare(a.paymentDate);
      if (sortBy === 'date-asc') return a.paymentDate.localeCompare(b.paymentDate);
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      if (sortBy === 'amount-asc') return a.amount - b.amount;
      return 0;
    });
  }, [payments, searchQuery, selectedHouseId, selectedMode, selectedStatus, sortBy, houseMap]);

  const totalFilteredAmount = useMemo(() => {
    return filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  }, [filteredPayments]);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header & Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            History
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium">View, search, filter, and export all recorded rent transactions</p>
        </div>
        <button
          onClick={onExportCSV}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-bold text-sm shadow-md transition-all duration-150 cursor-pointer"
        >
          <FileSpreadsheet className="w-5 h-5 stroke-[2.5]" />
          <span>Export Ledger (CSV)</span>
        </button>
      </div>

      {/* Search & Filters Bar */}
      <div className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl p-4 shadow-sm space-y-3">
        
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by property, tenant name, date, or notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-search"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          
          {/* Property Filter */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Property</label>
            <select
              value={selectedHouseId}
              onChange={(e) => setSelectedHouseId(e.target.value)}
              className="form-select w-full"
            >
              <option value="all">All Properties ({houses.length})</option>
              {houses.map(h => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </div>

          {/* Mode Filter */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Payment Mode</label>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="form-select w-full"
            >
              <option value="all">All Modes</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="form-select w-full"
            >
              <option value="all">All Statuses</option>
              <option value="Paid">Paid</option>
              <option value="Partial">Partial</option>
              <option value="Advance">Advance</option>
            </select>
          </div>

          {/* Sort By */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Sort Order</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="form-select w-full"
            >
              <option value="date-desc">Date (Newest First)</option>
              <option value="date-asc">Date (Oldest First)</option>
              <option value="amount-desc">Amount (Highest First)</option>
              <option value="amount-asc">Amount (Lowest First)</option>
            </select>
          </div>

        </div>

      </div>

      {/* Summary Counter Bar */}
      <div className="flex items-center justify-between px-1 py-1">
        <div className="flex items-baseline space-x-2">
          <span className="font-outfit text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {filteredPayments.length}
          </span>
          <span className="text-xs font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
            {filteredPayments.length === 1 ? 'Record' : 'Records'}
          </span>
        </div>

        <div className="flex items-baseline space-x-2 text-right">
          <span className="text-xs font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
            Filtered Total:
          </span>
          <span className="font-outfit text-xl font-extrabold text-slate-900 dark:text-zinc-100">
            {currencyService.formatCurrency(totalFilteredAmount, currency)}
          </span>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-sm">
        {filteredPayments.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-[#141414]">
            <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-40 text-slate-400 dark:text-zinc-500 stroke-[1.5]" />
            <h3 className="font-outfit text-lg font-bold text-slate-800 dark:text-zinc-200">No Records Found</h3>
            <p className="text-sm text-slate-400 dark:text-zinc-500 mt-1 max-w-sm mx-auto font-medium">
              No rent records match your selected filter criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-zinc-900/70 text-slate-500 dark:text-zinc-400 text-xs uppercase font-bold border-b border-slate-100 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Property & Tenant</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Mode</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Notes</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
                {filteredPayments.map(p => {
                  const house = houseMap.get(p.houseId);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-zinc-900/40 transition-colors">
                      <td className="px-4 py-3.5 whitespace-nowrap font-mono text-xs text-slate-600 dark:text-zinc-300 font-semibold">
                        {p.paymentDate}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {house ? house.name : 'Unknown Property'}
                        </div>
                        <div className="text-xs text-slate-400 dark:text-zinc-500 font-medium">
                          {house?.tenantName || 'No tenant record'}{p.room ? ` • ${p.room}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap font-outfit font-extrabold text-emerald-600 dark:text-emerald-400">
                        {currencyService.formatCurrency(p.amount, currency)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 text-xs font-semibold border border-slate-200/50 dark:border-zinc-800">
                          {p.paymentMode}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          p.status === 'Paid'
                            ? 'bg-slate-200 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-300 dark:border-zinc-700'
                            : 'bg-slate-100 dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-800'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-zinc-400 max-w-xs truncate font-medium">
                        {p.notes || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-1">
                          <button
                            onClick={() => onEditPayment(p)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            title="Edit Record"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(p.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            title="Delete Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Transaction?</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Are you sure you want to delete this payment transaction? This will adjust your overall revenue and monthly analytics metrics.
            </p>
            <div className="flex justify-end space-x-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="form-btn text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onDeletePayment(deleteConfirmId);
                  setDeleteConfirmId(null);
                }}
                className="form-btn text-white bg-rose-600 hover:bg-rose-500 text-sm font-semibold shadow-md"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
