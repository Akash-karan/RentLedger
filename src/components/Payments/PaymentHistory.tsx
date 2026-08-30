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
import { formatReadableDate } from '../../utils/dateUtils';
import { ModalPortal } from '../Common/ModalPortal';
import { CustomSelect } from '../Common/CustomSelect';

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
  const [selectedHouseId, setSelectedHouseId] = useState<string>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');
  const [selectedMode, setSelectedMode] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const houseMap = useMemo(() => new Map(houses.map(h => [h.id, h])), [houses]);

  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      // House filter
      if (selectedHouseId !== 'all' && p.houseId !== selectedHouseId) return false;
      
      // Time Period Filter
      if (selectedPeriod !== 'all') {
        const pDate = new Date(p.paymentDate);
        const now = new Date();
        if (selectedPeriod === 'this_month') {
          if (pDate.getMonth() !== now.getMonth() || pDate.getFullYear() !== now.getFullYear()) return false;
        } else if (selectedPeriod === 'last_month') {
          const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          if (pDate.getMonth() !== lm.getMonth() || pDate.getFullYear() !== lm.getFullYear()) return false;
        } else if (selectedPeriod === 'last_3_months') {
          const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
          if (pDate < threeMonthsAgo) return false;
        } else if (selectedPeriod === 'last_6_months') {
          const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
          if (pDate < sixMonthsAgo) return false;
        } else if (selectedPeriod === 'this_year') {
          if (pDate.getFullYear() !== now.getFullYear()) return false;
        }
      }

      // Mode filter
      if (selectedMode !== 'all' && p.paymentMode !== selectedMode) return false;

      // Status filter
      if (selectedStatus !== 'all' && p.status !== selectedStatus) return false;

      return true;
    }).sort((a, b) => {
      if (sortBy === 'date-desc') return b.paymentDate.localeCompare(a.paymentDate);
      if (sortBy === 'date-asc') return a.paymentDate.localeCompare(b.paymentDate);
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      if (sortBy === 'amount-asc') return a.amount - b.amount;
      return 0;
    });
  }, [payments, selectedHouseId, selectedPeriod, selectedMode, selectedStatus, sortBy]);

  const totalFilteredAmount = useMemo(() => {
    return filteredPayments.reduce((sum, p) => sum + p.amount, 0);
  }, [filteredPayments]);

  const handleExportFilteredCSV = () => {
    const headers = [
      'Date',
      'Property Name',
      'Room / Portion',
      'Tenant Name',
      `Amount (${currency})`,
      'Payment Mode',
      'Status',
      'Notes'
    ];

    const rows = filteredPayments.map(p => {
      const house = houseMap.get(p.houseId);
      const roomDetail = house?.roomsDetails?.find(r => r.name === p.room);
      const tenantName = roomDetail?.tenantName || house?.tenantName || 'Vacant / No Tenant';
      const readableDate = formatReadableDate(p.paymentDate);

      return [
        `"${readableDate.replace(/"/g, '""')}"`,
        `"${(house?.name || 'Unknown Property').replace(/"/g, '""')}"`,
        `"${(p.room || 'N/A').replace(/"/g, '""')}"`,
        `"${tenantName.replace(/"/g, '""')}"`,
        p.amount,
        `"${(p.paymentMode || '').replace(/"/g, '""')}"`,
        `"${(p.status || '').replace(/"/g, '""')}"`,
        `"${(p.notes || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `RentLedger_Filtered_History_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Payment History
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
            Filter transactions, issue PDF receipts, and export CSV logs.
          </p>
        </div>

        <button
          onClick={handleExportFilteredCSV}
          className="btn-primary text-xs sm:text-sm font-semibold py-2.5 px-4 rounded-xl flex items-center space-x-2 shadow-sm cursor-pointer self-start sm:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4 stroke-[2.5]" />
          <span>Export CSV ({filteredPayments.length})</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl p-4 shadow-sm">
        
        {/* Filters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          
          {/* Time Period Filter */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Time Period</label>
            <CustomSelect
              value={selectedPeriod}
              onChange={setSelectedPeriod}
              options={[
                { value: 'all', label: 'All Time' },
                { value: 'this_month', label: 'This Month' },
                { value: 'last_month', label: 'Last Month' },
                { value: 'last_3_months', label: 'Last 3 Months' },
                { value: 'last_6_months', label: 'Last 6 Months' },
                { value: 'this_year', label: 'This Year' },
              ]}
            />
          </div>

          {/* Property Filter */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Property</label>
            <CustomSelect
              value={selectedHouseId}
              onChange={setSelectedHouseId}
              options={[
                { value: 'all', label: `All Properties (${houses.length})` },
                ...houses.map(h => ({ value: h.id, label: h.name }))
              ]}
            />
          </div>

          {/* Mode Filter */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Payment Mode</label>
            <CustomSelect
              value={selectedMode}
              onChange={setSelectedMode}
              options={[
                { value: 'all', label: 'All Modes' },
                { value: 'UPI', label: 'UPI' },
                { value: 'Bank Transfer', label: 'Bank Transfer' },
                { value: 'Cash', label: 'Cash' },
                { value: 'Other', label: 'Other' },
              ]}
            />
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Status</label>
            <CustomSelect
              value={selectedStatus}
              onChange={setSelectedStatus}
              options={[
                { value: 'all', label: 'All Statuses' },
                { value: 'Paid', label: 'Paid' },
                { value: 'Partial', label: 'Partial' },
                { value: 'Advance', label: 'Advance' },
              ]}
            />
          </div>

          {/* Sort By Filter */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Sort By</label>
            <CustomSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as any)}
              options={[
                { value: 'date-desc', label: 'Date (Newest First)' },
                { value: 'date-asc', label: 'Date (Oldest First)' },
                { value: 'amount-desc', label: 'Amount (Highest First)' },
                { value: 'amount-asc', label: 'Amount (Lowest First)' },
              ]}
            />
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
          <div className="p-12 text-center bg-white dark:bg-[#141414] flex flex-col items-center justify-center">
            <img 
              src="/Record.png" 
              alt="No records" 
              className="w-[120px] h-[120px] object-contain mx-auto mb-1"
            />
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
                  const roomDetail = house?.roomsDetails?.find(r => r.name === p.room);
                  const tenantName = roomDetail?.tenantName || house?.tenantName || 'Vacant / No Tenant';

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-zinc-900/40 transition-colors">
                      <td className="px-4 py-3.5 whitespace-nowrap font-sans text-xs text-slate-700 dark:text-zinc-300 font-semibold">
                        {formatReadableDate(p.paymentDate)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {house ? house.name : 'Unknown Property'}
                        </div>
                        <div className="text-xs text-slate-400 dark:text-zinc-500 font-medium">
                          {tenantName}{p.room ? ` • ${p.room}` : ''}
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
        <ModalPortal>
          <div className="modal-overlay">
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
        </ModalPortal>
      )}

    </div>
  );
};
