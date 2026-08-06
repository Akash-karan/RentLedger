import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  BarChart2,
  PieChart as PieChartIcon, 
  Calendar, 
  Building2, 
  CreditCard,
  FolderOpen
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

export type ChartFormatType = 'all' | 'bar' | 'pie';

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
  const [chartFormat, setChartFormat] = useState<ChartFormatType>('all');
  const [datePreset, setDatePreset] = useState<DateRangePreset>('this_year');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [selectedHouseId, setSelectedHouseId] = useState('all');
  const [selectedMode, setSelectedMode] = useState('all');

  // Filter payments
  const filteredPayments = useMemo(() => {
    let list = analyticsService.filterPaymentsByDateRange(payments, datePreset, customStart, customEnd);
    if (selectedHouseId !== 'all') {
      list = list.filter(p => p.houseId === selectedHouseId);
    }
    if (selectedMode !== 'all') {
      list = list.filter(p => p.paymentMode === selectedMode);
    }
    return list;
  }, [payments, datePreset, customStart, customEnd, selectedHouseId, selectedMode]);

  // Chart datasets
  const monthlyData = useMemo(() => {
    return analyticsService.getMonthlyCollectionChartData(filteredPayments);
  }, [filteredPayments]);

  const houseWiseData = useMemo(() => {
    return analyticsService.getHouseWiseCollectionChartData(houses, filteredPayments);
  }, [houses, filteredPayments]);

  const modeData = useMemo(() => {
    return analyticsService.getPaymentModeDistribution(filteredPayments);
  }, [filteredPayments]);

  return (
    <div className="space-y-6 pb-12">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
            Visual insights and financial trends across your properties
          </p>
        </div>
      </div>

      {/* 4 Dropdown Controls Bar */}
      <div className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          
          {/* 1. Chart Format Dropdown */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Chart Format</label>
            <select
              value={chartFormat}
              onChange={(e) => setChartFormat(e.target.value as ChartFormatType)}
              className="form-select w-full"
            >
              <option value="all">All Formats (Bar & Pie)</option>
              <option value="bar">Bar Chart</option>
              <option value="pie">Pie Chart</option>
            </select>
          </div>

          {/* 2. Time Period Dropdown */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Time Period</label>
            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as DateRangePreset)}
              className="form-select w-full"
            >
              <option value="this_month">This Month</option>
              <option value="last_month">Last Month</option>
              <option value="last_3_months">Quarter (3 Months)</option>
              <option value="last_6_months">Half-Year (6 Months)</option>
              <option value="this_year">This Year</option>
              <option value="all_time">All Time</option>
              <option value="custom">Custom Range</option>
            </select>
          </div>

          {/* 3. Property Filter Dropdown */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Filter by Property</label>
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

          {/* 4. Payment Method Dropdown */}
          <div>
            <label className="block text-slate-400 mb-1 font-semibold text-xs">Filter by Payment Method</label>
            <select
              value={selectedMode}
              onChange={(e) => setSelectedMode(e.target.value)}
              className="form-select w-full"
            >
              <option value="all">All Payment Methods</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
              <option value="Other">Other</option>
            </select>
          </div>

        </div>

        {datePreset === 'custom' && (
          <div className="flex items-center space-x-3 pt-3 border-t border-slate-100 dark:border-zinc-800">
            <span className="text-xs font-semibold text-slate-400">Date Range:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="form-control text-xs"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="form-control text-xs"
            />
          </div>
        )}
      </div>

      {/* Selected Charts Display */}
      {filteredPayments.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-[#141414] rounded-2xl border border-slate-200 dark:border-zinc-800 shadow-sm">
          <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-40 text-slate-400 dark:text-zinc-500 stroke-[1.5]" />
          <h3 className="font-outfit text-lg font-bold text-slate-800 dark:text-zinc-200">No Data Available</h3>
          <p className="text-sm text-slate-400 dark:text-zinc-500 mt-1 max-w-sm mx-auto font-medium">
            No rent records match your selected filter criteria to generate charts.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* BAR CHARTS */}
          {(chartFormat === 'all' || chartFormat === 'bar') && (
            <>
              {/* Monthly Collection Bar Chart */}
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
                      />
                      <Bar dataKey="amount" fill="#a1a1aa" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Property-wise Income Breakdown Horizontal Bar Chart */}
              <div className="p-6 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 shrink-0 mt-0.5">
                    <BarChart2 className="w-4.5 h-4.5" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                      Property Breakdown
                    </h3>
                    <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
                      Total rent collected grouped by individual properties
                    </p>
                  </div>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={houseWiseData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                      <YAxis dataKey="houseName" type="category" width={130} tick={{ fontSize: 11, fill: '#94a3b8' }} />
                      <Tooltip 
                        formatter={(value: any) => [currencyService.formatCurrency(Number(value), currency), 'Revenue']}
                        contentStyle={{ backgroundColor: '#141414', border: '1px solid #27272a', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                      />
                      <Bar dataKey="amount" fill="#71717a" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </>
          )}

          {/* PIE CHART */}
          {(chartFormat === 'all' || chartFormat === 'pie') && (
            <div className="p-6 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 shrink-0 mt-0.5">
                  <PieChartIcon className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    Payment Method Distribution
                  </h3>
                  <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium mt-0.5">
                    Share of revenue breakdown across payment modes
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RePieChart>
                      <Pie
                        data={modeData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={95}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {modeData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value: any) => [currencyService.formatCurrency(Number(value), currency), 'Total']}
                        contentStyle={{ backgroundColor: '#141414', border: '1px solid #27272a', borderRadius: '12px', color: '#fff', fontSize: '12px' }}
                      />
                    </RePieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-3">
                  {modeData.map(m => (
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
