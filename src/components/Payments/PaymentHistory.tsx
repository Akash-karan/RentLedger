import React, { useState, useMemo } from 'react';
import {
  Edit3,
  Trash2,
  Download,
  AlertTriangle,
  X,
} from 'lucide-react';
import { WhatsAppIcon } from '../Common/WhatsAppIcon';
import type { ColInfo } from 'xlsx';
import { toast } from '../Common/Toast';
import { House, Payment, CurrencySymbol, getUserDisplayName, isActivePayment } from '../../types';
import { currencyService } from '../../services/currencyService';
import { formatFullDate, formatReadableTime } from '../../utils/dateUtils';
import { buildReceiptFromPayment, openWhatsAppRentReceipt } from '../../utils/whatsappReceipt';
import { ModalPortal } from '../Common/ModalPortal';
import { ModalOverlay } from '../Common/ModalOverlay';
import { CustomSelect } from '../Common/CustomSelect';
import { Button } from '../Common/Button';

interface PaymentHistoryProps {
  payments: Payment[];
  houses: House[];
  currency: CurrencySymbol;
  onEditPayment: (payment: Payment) => void;
  onDeletePayment: (paymentId: string) => void;
  onExportCSV: () => void;
}

const actorLabel = (name?: string, email?: string): string => {
  if (name && name.trim()) return name.trim();
  if (email) return getUserDisplayName(email);
  return 'Unknown User';
};

const deletedByLabel = (p: Payment): string =>
  `Deleted by ${actorLabel(p.deletedByName, p.deletedByEmail)}`;

export const PaymentHistory: React.FC<PaymentHistoryProps> = ({
  payments,
  houses,
  currency,
  onEditPayment,
  onDeletePayment,
}) => {
  const [selectedHouseId, setSelectedHouseId] = useState<string>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all');
  const [selectedMode, setSelectedMode] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'>('date-desc');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const houseMap = useMemo(() => new Map(houses.map(h => [h.id, h])), [houses]);

  const isFiltersActive =
    selectedHouseId !== 'all' ||
    selectedPeriod !== 'all' ||
    selectedMode !== 'all' ||
    selectedStatus !== 'all' ||
    sortBy !== 'date-desc';

  const clearFilters = () => {
    setSelectedHouseId('all');
    setSelectedPeriod('all');
    setSelectedMode('all');
    setSelectedStatus('all');
    setSortBy('date-desc');
  };

  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      if (selectedHouseId !== 'all' && p.houseId !== selectedHouseId) return false;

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

      if (selectedMode !== 'all' && p.paymentMode !== selectedMode) return false;
      if (selectedStatus !== 'all' && p.status !== selectedStatus) return false;

      return true;
    }).sort((a, b) => {
      if (sortBy === 'date-desc' || sortBy === 'date-asc') {
        const aKey = `${a.paymentDate}T${a.createdAt || ''}`;
        const bKey = `${b.paymentDate}T${b.createdAt || ''}`;
        const cmp = bKey.localeCompare(aKey);
        return sortBy === 'date-desc' ? cmp : -cmp;
      }
      if (sortBy === 'amount-desc') return b.amount - a.amount;
      if (sortBy === 'amount-asc') return a.amount - b.amount;
      return 0;
    });
  }, [payments, selectedHouseId, selectedPeriod, selectedMode, selectedStatus, sortBy]);

  const totalFilteredAmount = useMemo(
    () => filteredPayments.filter(isActivePayment).reduce((s, p) => s + p.amount, 0),
    [filteredPayments]
  );

  const autoFitCols = (data: (string | number)[][]): ColInfo[] => {
    if (data.length === 0) return [];
    return Array.from({ length: data[0].length }, (_, ci) => {
      const max = data.reduce((m, row) => {
        const len = row[ci] === null || row[ci] === undefined ? 0 : String(row[ci]).length;
        return Math.max(m, len);
      }, 0);
      return { wch: Math.min(max + 4, 60) };
    });
  };

  const handleExportXLSX = async () => {
    let XLSX: typeof import('xlsx');
    try {
      XLSX = await import('xlsx');
    } catch {
      toast.show('Could not load the Excel exporter. Check your connection.', 'error');
      return;
    }
    const headers = [
      'Date', 'Time', 'Property Name', 'Room / Portion', 'Tenant Name',
      `Amount (${currency})`, 'Payment Mode', 'Status', 'Entered By', 'Notes', 'Deleted',
    ];
    const dataRows = filteredPayments.map(p => {
      const house = houseMap.get(p.houseId);
      const roomDetail = house?.roomsDetails?.find(r => r.name === p.room);
      const tenantName = roomDetail?.tenantName || house?.tenantName || 'Vacant';
      const safe = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);
      const entryAt = p.createdAt || p.paymentDate;
      return [
        formatFullDate(p.paymentDate),
        formatReadableTime(entryAt) || '—',
        safe(house?.name || 'Unknown Property'),
        safe(p.room || 'N/A'),
        safe(tenantName),
        p.deletedAt ? 0 : p.amount,
        safe(p.paymentMode || ''),
        p.deletedAt ? 'Deleted' : (p.status || ''),
        safe(actorLabel(p.createdByName, p.createdByEmail)),
        safe(p.deletedAt ? deletedByLabel(p) : (p.notes || '')),
        p.deletedAt ? 'Yes' : 'No',
      ];
    });
    const allRows = [headers, ...dataRows];
    const ws = XLSX.utils.aoa_to_sheet(allRows);
    ws['!cols'] = autoFitCols(allRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Payment History');
    XLSX.writeFile(wb, `Rento_Payment_History_${new Date().toISOString().substring(0, 10)}.xlsx`);
  };

  return (
    <div className="space-y-6 pb-12 animate-fadeIn">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Payment History
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
            Shared activity log across owners and co-hosts — who entered or deleted each record, and when.
          </p>
        </div>
        <Button variant="primary" icon={Download} onClick={handleExportXLSX}>
          Export as Excel
        </Button>
      </div>

      <div className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Filters</span>
          {isFiltersActive && (
            <button
              type="button"
              onClick={clearFilters}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors flex items-center space-x-1.5 cursor-pointer bg-transparent"
            >
              <X className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
              <span>Clear</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">

          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Time Period</label>
            <CustomSelect value={selectedPeriod} onChange={setSelectedPeriod} options={[
              { value: 'all', label: 'All Time' },
              { value: 'this_month', label: 'This Month' },
              { value: 'last_month', label: 'Last Month' },
              { value: 'last_3_months', label: 'Last 3 Months' },
              { value: 'last_6_months', label: 'Last 6 Months' },
              { value: 'this_year', label: 'This Year' },
            ]} />
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Property</label>
            <CustomSelect value={selectedHouseId} onChange={setSelectedHouseId} options={[
              { value: 'all', label: `All Properties (${houses.length})` },
              ...houses.map(h => ({ value: h.id, label: h.name })),
            ]} />
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Payment Mode</label>
            <CustomSelect value={selectedMode} onChange={setSelectedMode} options={[
              { value: 'all', label: 'All Modes' },
              { value: 'UPI', label: 'UPI' },
              { value: 'Bank Transfer', label: 'Bank Transfer' },
              { value: 'Cash', label: 'Cash' },
              { value: 'Other', label: 'Other' },
            ]} />
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Status</label>
            <CustomSelect value={selectedStatus} onChange={setSelectedStatus} options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'Paid', label: 'Paid' },
              { value: 'Partial', label: 'Partial' },
              { value: 'Advance', label: 'Advance' },
            ]} />
          </div>

          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Sort By</label>
            <CustomSelect value={sortBy} onChange={(val) => setSortBy(val as any)} options={[
              { value: 'date-desc', label: 'Date (Newest First)' },
              { value: 'date-asc', label: 'Date (Oldest First)' },
              { value: 'amount-desc', label: 'Amount (Highest First)' },
              { value: 'amount-asc', label: 'Amount (Lowest First)' },
            ]} />
          </div>

        </div>
      </div>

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

      <div className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-sm">
        {filteredPayments.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center">
            <img src="/Record.png" alt="No records" className="w-[120px] h-[120px] object-contain mx-auto mb-1" />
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
                  <th className="px-4 py-3.5">Date &amp; Time</th>
                  <th className="px-4 py-3.5">Property &amp; Room</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Mode</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Entered By</th>
                  <th className="px-4 py-3.5">Notes</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
                {filteredPayments.map(p => {
                  const house = houseMap.get(p.houseId);
                  const isDeleted = Boolean(p.deletedAt);
                  const enteredBy = actorLabel(p.createdByName, p.createdByEmail);
                  const dateLabel = isDeleted && p.deletedAt ? p.deletedAt : p.paymentDate;
                  const timeLabel = isDeleted && p.deletedAt ? p.deletedAt : (p.createdAt || p.paymentDate);
                  const propertyName = house ? house.name : 'Unknown Property';
                  const roomLabel = p.room || '—';

                  return (
                    <tr
                      key={p.id}
                      className={`transition-colors ${
                        isDeleted
                          ? 'bg-slate-50/90 dark:bg-zinc-900/50'
                          : 'hover:bg-slate-50/80 dark:hover:bg-zinc-900/40'
                      }`}
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap font-sans text-xs text-slate-700 dark:text-zinc-300 font-semibold align-top">
                        <div>{formatFullDate(dateLabel)}</div>
                        <div className="text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
                          {formatReadableTime(timeLabel) || '—'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <div className={`font-bold ${isDeleted ? 'text-slate-500 dark:text-zinc-400' : 'text-slate-900 dark:text-white'}`}>
                          {propertyName}
                        </div>
                        <div className="text-xs text-slate-400 dark:text-zinc-500 font-medium">
                          {roomLabel}
                        </div>
                      </td>
                      <td className={`px-4 py-3.5 whitespace-nowrap font-outfit font-extrabold align-top ${
                        isDeleted
                          ? 'text-slate-400 dark:text-zinc-600'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}>
                        {isDeleted ? '—' : currencyService.formatCurrency(p.amount, currency)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap align-top">
                        {isDeleted ? (
                          <span className="text-xs text-slate-400 dark:text-zinc-600">—</span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 text-xs font-semibold border border-slate-200/50 dark:border-zinc-800">
                            {p.paymentMode}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap align-top">
                        {isDeleted ? (
                          <div className="space-y-1">
                            <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50">
                              Deleted
                            </span>
                            <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                              {deletedByLabel(p)}
                            </div>
                          </div>
                        ) : (
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            p.status === 'Paid'
                              ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : p.status === 'Advance'
                              ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800'
                              : 'bg-slate-100 dark:bg-zinc-900 text-slate-500 dark:text-zinc-400 border border-slate-200 dark:border-zinc-800'
                          }`}>
                            {p.status}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top whitespace-nowrap">
                        <div className={`text-xs font-semibold ${isDeleted ? 'text-slate-400 dark:text-zinc-500' : 'text-slate-800 dark:text-zinc-200'}`}>
                          {enteredBy}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 dark:text-zinc-400 max-w-xs truncate font-medium align-top">
                        {isDeleted ? '—' : (p.notes || '---')}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap align-top">
                        {isDeleted ? (
                          <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-zinc-500">Removed</span>
                        ) : (
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => {
                                const { message, digits, contact } = buildReceiptFromPayment(p, house, currency);
                                openWhatsAppRentReceipt(message, digits);
                                if (digits) {
                                  toast.show(`WhatsApp opened for ${contact.name || 'tenant'}. Tap Send to deliver.`, 'info', 5000);
                                } else {
                                  toast.show('No tenant phone on file — pick a WhatsApp chat, then tap Send.', 'info', 6000);
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                              title="Send via WhatsApp"
                            >
                              <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
                            </button>
                            {house?.userRole === 'viewer' ? (
                              <span className="text-[10px] font-bold uppercase text-slate-400 dark:text-zinc-500 pl-1">View only</span>
                            ) : (
                              <>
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
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {deleteConfirmId && (
        <ModalPortal>
          <ModalOverlay onClose={() => setDeleteConfirmId(null)}>
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center space-x-3 text-rose-600">
                <AlertTriangle className="w-6 h-6" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Transaction?</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                This removes the amount from revenue totals, but keeps a deletion record in History so co-hosts can see who deleted it and when.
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
          </ModalOverlay>
        </ModalPortal>
      )}

    </div>
  );
};
