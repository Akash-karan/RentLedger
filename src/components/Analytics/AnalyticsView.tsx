import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  BarChart2,
  PieChart as PieChartIcon, 
  Calendar, 
  Building2, 
  CreditCard,
  FolderOpen,
  X
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  PieChart as RePieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid 
} from 'recharts';
import { House, Payment, DateRangePreset, CurrencySymbol } from '../../types';
import { analyticsService } from '../../services/analyticsService';
import { currencyService } from '../../services/currencyService';
import { CustomSelect } from '../Common/CustomSelect';

export type ChartFormatType = 'bar' | 'pie';

interface AnalyticsViewProps {
  houses: House[];
  payments: Payment[];
  currency: CurrencySymbol;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  houses,
  payments,
  currency,
}) => {
  const [chartFormat, setChartFormat] = useState<ChartFormatType>('bar');
  const [datePreset, setDatePreset] = useState<DateRangePreset>('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [selectedHouseId, setSelectedHouseId] = useState('all');
  const [selectedRoom, setSelectedRoom] = useState('all');

  const selectedHouse = useMemo(() => {
    return houses.find(h => h.id === selectedHouseId);
  }, [houses, selectedHouseId]);

  const roomOptions = useMemo(() => {
    if (selectedHouseId === 'all' || !selectedHouse) {
      return [{ value: 'all', label: 'All Rooms' }];
    }

    let roomsList: string[] = [];
    if (selectedHouse.roomsDetails && selectedHouse.roomsDetails.length > 0) {
      roomsList = selectedHouse.roomsDetails.map(r => r.name);
    } else if (selectedHouse.rooms && selectedHouse.rooms.length > 0) {
      roomsList = selectedHouse.rooms;
    }

    return [
      { value: 'all', label: 'All Rooms' },
      ...roomsList.map(r => ({ value: r, label: r }))
    ];
  }, [selectedHouseId, selectedHouse]);

  const handleHouseChange = (houseId: string) => {
    setSelectedHouseId(houseId);
    setSelectedRoom('all');
  };

  const isFiltersActive = 
    chartFormat !== 'bar' ||
    datePreset !== 'this_month' ||
    customStart !== '' ||
    customEnd !== '' ||
    selectedHouseId !== 'all' ||
    selectedRoom !== 'all';

  const clearFilters = () => {
    setChartFormat('bar');
    setDatePreset('this_month');
    setCustomStart('');
    setCustomEnd('');
    setSelectedHouseId('all');
    setSelectedRoom('all');
  };

  // Filter payments
  const filteredPayments = useMemo(() => {
    let list = analyticsService.filterPaymentsByDateRange(payments, datePreset, customStart, customEnd);
    if (selectedHouseId !== 'all') {
      list = list.filter(p => p.houseId === selectedHouseId);
    }
    if (selectedRoom !== 'all') {
      list = list.filter(p => p.room === selectedRoom);
    }
    return list;
  }, [payments, datePreset, customStart, customEnd, selectedHouseId, selectedRoom]);

  // Chart datasets
  const monthlyData = useMemo(() => {
    return analyticsService.getMonthlyCollectionChartData(filteredPayments);
  }, [filteredPayments]);

  const MONTHLY_PIE_COLORS = [
    '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', 
    '#06b6d4', '#6366f1', '#14b8a6', '#f97316', '#a855f7'
  ];

  const monthlyPieData = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const monthMap = new Map<string, number>();

    if (datePreset === 'this_month') {
      const d = new Date(currentYear, currentMonth, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthMap.set(key, 0);
    } else if (datePreset === 'last_month') {
      const d = new Date(currentYear, currentMonth - 1, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthMap.set(key, 0);
    } else if (datePreset === 'last_3_months') {
      for (let i = 2; i >= 0; i--) {
        const d = new Date(currentYear, currentMonth - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        monthMap.set(key, 0);
      }
    } else if (datePreset === 'last_6_months') {
      for (let i = 5; i >= 0; i--) {
        const d = new Date(currentYear, currentMonth - i, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        monthMap.set(key, 0);
      }
    } else if (datePreset === 'this_year') {
      for (let m = 0; m <= currentMonth; m++) {
        const d = new Date(currentYear, m, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        monthMap.set(key, 0);
      }
    } else {
      // 'all_time' or 'custom'
      filteredPayments.forEach(p => {
        const key = p.paymentDate.substring(0, 7);
        if (!monthMap.has(key)) {
          monthMap.set(key, 0);
        }
      });
      if (monthMap.size === 0) {
        const d = new Date(currentYear, currentMonth, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        monthMap.set(key, 0);
      }
    }

    filteredPayments.forEach(p => {
      const key = p.paymentDate.substring(0, 7);
      if (monthMap.has(key)) {
        monthMap.set(key, monthMap.get(key)! + p.amount);
      } else if (datePreset === 'all_time' || datePreset === 'custom') {
        monthMap.set(key, p.amount);
      }
    });

    const entries: { name: string; value: number; color: string }[] = [];
    let idx = 0;
    monthMap.forEach((amt, key) => {
      const [y, m] = key.split('-').map(Number);
      const label = new Date(y, m - 1, 1).toLocaleString('default', { month: 'short', year: '2-digit' });
      entries.push({
        name: label,
        value: amt,
        color: MONTHLY_PIE_COLORS[idx % MONTHLY_PIE_COLORS.length],
      });
      idx++;
    });

    return entries;
  }, [filteredPayments, datePreset]);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
            Track collection efficiency, revenue trends, and property yield.
          </p>
        </div>
      </div>

      {/* 4 Dropdown Controls Bar */}
      <div className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          
          {/* 1. Format */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Format</label>
            <CustomSelect
              value={chartFormat}
              onChange={(val) => setChartFormat(val as ChartFormatType)}
              options={[
                { value: 'bar', label: 'Bar Chart' },
                { value: 'pie', label: 'Pie Chart' },
              ]}
            />
          </div>

          {/* 2. Time Period */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Time Period</label>
            <CustomSelect
              value={datePreset}
              onChange={(val) => setDatePreset(val as DateRangePreset)}
              options={[
                { value: 'this_month', label: 'This Month' },
                { value: 'last_month', label: 'Last Month' },
                { value: 'last_3_months', label: 'Last 3 Months' },
                { value: 'last_6_months', label: 'Last 6 Months' },
                { value: 'this_year', label: 'This Year' },
                { value: 'all_time', label: 'All Time' },
                { value: 'custom', label: 'Custom Date Range' },
              ]}
            />
          </div>

          {/* 3. Property */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Property</label>
            <CustomSelect
              value={selectedHouseId}
              onChange={handleHouseChange}
              options={[
                { value: 'all', label: `All Properties (${houses.length})` },
                ...houses.map(h => ({ value: h.id, label: h.name }))
              ]}
            />
          </div>

          {/* 4. Room */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Room</label>
            <CustomSelect
              value={selectedRoom}
              onChange={setSelectedRoom}
              options={roomOptions}
            />
          </div>

        </div>

        {/* Custom Date Range Inputs */}
        {datePreset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-zinc-800">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">Start Date</label>
              <input 
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="w-full form-control-plain text-xs font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">End Date</label>
              <input 
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="w-full form-control-plain text-xs font-semibold"
              />
            </div>
          </div>
        )}
      </div>

      {/* Chart Section */}
      {filteredPayments.length === 0 ? (
        <div className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 rounded-2xl p-12 text-center shadow-sm flex flex-col items-center justify-center">
          <img 
            src="/Analytics.png" 
            alt="No analytics data" 
            className="w-[150px] h-[150px] object-contain mx-auto mb-0"
          />
          <h3 className="font-outfit text-lg font-bold text-slate-800 dark:text-zinc-200">No Analytics Data</h3>
          <p className="text-sm text-slate-400 dark:text-zinc-500 mt-1 max-w-sm mx-auto font-medium">
            No rent records match your selected filter criteria to generate charts.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* BAR CHART — Monthly Rent Collection */}
          {chartFormat === 'bar' && (
            <div className="p-6 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 shrink-0 mt-0.5">
                  <BarChart3 className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    Monthly Rent Collection
                  </h3>
                  <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
                    Total rent collected per month over the selected period
                  </p>
                </div>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip 
                      formatter={(value: any) => [currencyService.formatCurrency(Number(value), currency), 'Collection']}
                      contentStyle={{ backgroundColor: '#141414', border: '1px solid #27272a', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                      itemStyle={{ color: '#ffffff' }}
                      cursor={{ fill: 'rgba(255, 255, 255, 0.08)', radius: 6 }}
                    />
                    <Bar 
                      dataKey="amount" 
                      fill="#a1a1aa" 
                      activeBar={{ fill: '#d4d4d8' }} 
                      radius={[6, 6, 0, 0]} 
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* PIE CHART — Monthly Rent Collection */}
          {chartFormat === 'pie' && (
            <div className="p-6 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 shrink-0 mt-0.5">
                  <PieChartIcon className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    Monthly Rent Collection
                  </h3>
                  <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
                    Proportional revenue breakdown per month over the selected period
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RePieChart>
                      <Pie
                        data={monthlyPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={95}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {monthlyPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: any) => [currencyService.formatCurrency(Number(value), currency), 'Collection']}
                        contentStyle={{ 
                          backgroundColor: '#141414', 
                          border: '1px solid #27272a', 
                          borderRadius: '12px', 
                          color: '#ffffff', 
                          fontSize: '12px',
                          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
                        }}
                        itemStyle={{ color: '#ffffff' }}
                      />
                    </RePieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3">
                  {monthlyPieData.map(m => (
                    <div key={m.name} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/60 dark:border-zinc-800/80">
                      <div className="flex items-center space-x-2.5">
                        <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                        <span className="text-sm font-semibold text-slate-800 dark:text-zinc-200">{m.name}</span>
                      </div>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {currencyService.formatCurrency(m.value, currency)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>
      )}

    </div>
  );
};
