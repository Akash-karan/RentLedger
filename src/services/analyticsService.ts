import { House, Payment, AnalyticsSummary, DateRangePreset, getHouseMonthlyRent, isRoomOccupied } from '../types';

export const analyticsService = {
  filterPaymentsByDateRange(payments: Payment[], preset: DateRangePreset, customStart?: string, customEnd?: string): Payment[] {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    return payments.filter(p => {
      const pDate = new Date(p.paymentDate);

      switch (preset) {
        case 'this_month': {
          return pDate.getFullYear() === currentYear && pDate.getMonth() === currentMonth;
        }
        case 'last_month': {
          const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
          return pDate.getFullYear() === lastMonthDate.getFullYear() && pDate.getMonth() === lastMonthDate.getMonth();
        }
        case 'last_3_months': {
          const threeMonthsAgo = new Date(currentYear, currentMonth - 2, 1);
          return pDate >= threeMonthsAgo;
        }
        case 'last_6_months': {
          const sixMonthsAgo = new Date(currentYear, currentMonth - 5, 1);
          return pDate >= sixMonthsAgo;
        }
        case 'this_year': {
          return pDate.getFullYear() === currentYear;
        }
        case 'custom': {
          if (!customStart && !customEnd) return true;
          const pTime = pDate.getTime();
          const start = customStart ? new Date(customStart).getTime() : 0;
          const end = customEnd ? new Date(customEnd).getTime() + 86400000 : Infinity; // end of day
          return pTime >= start && pTime <= end;
        }
        case 'all_time':
        default:
          return true;
      }
    });
  },

  getSummaryMetrics(houses: House[], payments: Payment[]): AnalyticsSummary {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const totalHouses = houses.length;

    let totalRooms = 0;
    let occupiedRoomsCount = 0;
    let vacantRoomsCount = 0;
    let totalExpectedMonthlyRent = 0;

    houses.forEach(h => {
      if (h.roomsDetails && h.roomsDetails.length > 0) {
        h.roomsDetails.forEach(r => {
          totalRooms += 1;
          if (isRoomOccupied(r)) {
            occupiedRoomsCount += 1;
            totalExpectedMonthlyRent += Number(r.monthlyRent) || 0;
          } else {
            vacantRoomsCount += 1;
          }
        });
      } else if (h.rooms && h.rooms.length > 0) {
        totalRooms += h.rooms.length;
        occupiedRoomsCount += h.rooms.length;
        totalExpectedMonthlyRent += getHouseMonthlyRent(h);
      } else if (h.tenantName) {
        totalRooms += 1;
        occupiedRoomsCount += 1;
        totalExpectedMonthlyRent += h.monthlyRent || 0;
      }
    });

    const occupiedHouses = houses.reduce((count, h) => {
      if (h.roomsDetails && h.roomsDetails.length > 0) {
        const hasTenant = h.roomsDetails.some(r => isRoomOccupied(r));
        return count + (hasTenant ? 1 : 0);
      }
      return count + (h.tenantName ? 1 : 0);
    }, 0);

    // Current month payments
    const thisMonthPayments = payments.filter(p => {
      const d = new Date(p.paymentDate);
      return d.getFullYear() === currentYear && d.getMonth() === currentMonth;
    });

    const totalCollectedThisMonth = thisMonthPayments.reduce((sum, p) => sum + p.amount, 0);

    // Previous month payments
    const lastMonthDate = new Date(currentYear, currentMonth - 1, 1);
    const lastMonthYear = lastMonthDate.getFullYear();
    const lastMonthNum = lastMonthDate.getMonth();

    const lastMonthPayments = payments.filter(p => {
      const d = new Date(p.paymentDate);
      return d.getFullYear() === lastMonthYear && d.getMonth() === lastMonthNum;
    });

    const totalCollectedLastMonth = lastMonthPayments.reduce((sum, p) => sum + p.amount, 0);

    const pendingRentThisMonth = Math.max(0, totalExpectedMonthlyRent - totalCollectedThisMonth);

    const collectionRateThisMonth = totalExpectedMonthlyRent > 0 
      ? Math.min(100, Math.round((totalCollectedThisMonth / totalExpectedMonthlyRent) * 100))
      : 0;

    // This year collection
    const thisYearPayments = payments.filter(p => new Date(p.paymentDate).getFullYear() === currentYear);
    const thisYearCollection = thisYearPayments.reduce((sum, p) => sum + p.amount, 0);

    // Group payments by Month (YYYY-MM)
    const monthTotals = new Map<string, number>();
    payments.forEach(p => {
      const monthKey = p.paymentDate.substring(0, 7); // e.g. "2026-08"
      monthTotals.set(monthKey, (monthTotals.get(monthKey) || 0) + p.amount);
    });

    let highestMonthKey = '';
    let highestMonthAmount = 0;
    monthTotals.forEach((amt, key) => {
      if (amt > highestMonthAmount) {
        highestMonthAmount = amt;
        highestMonthKey = key;
      }
    });

    let highestMonthFormatted = 'N/A';
    if (highestMonthKey) {
      const [y, m] = highestMonthKey.split('-');
      highestMonthFormatted = new Date(parseInt(y), parseInt(m) - 1, 1).toLocaleString('default', { month: 'short', year: 'numeric' });
    }

    // Group payments by House
    const houseTotals = new Map<string, number>();
    const houseMap = new Map(houses.map(h => [h.id, h.name]));
    payments.forEach(p => {
      houseTotals.set(p.houseId, (houseTotals.get(p.houseId) || 0) + p.amount);
    });

    let highestHouseName = 'N/A';
    let highestHouseAmount = 0;
    houseTotals.forEach((amt, hId) => {
      if (amt > highestHouseAmount) {
        highestHouseAmount = amt;
        highestHouseName = houseMap.get(hId) || 'Unknown House';
      }
    });

    const totalPaymentsCount = payments.length;
    const averagePaymentAmount = totalPaymentsCount > 0 
      ? Math.round(payments.reduce((sum, p) => sum + p.amount, 0) / totalPaymentsCount) 
      : 0;

    const activeMonthsCount = Math.max(1, monthTotals.size);
    const averageMonthlyIncome = Math.round(payments.reduce((sum, p) => sum + p.amount, 0) / activeMonthsCount);

    return {
      totalHouses,
      occupiedHouses,
      totalRooms,
      occupiedRoomsCount,
      vacantRoomsCount,
      totalExpectedMonthlyRent,
      totalCollectedThisMonth,
      totalCollectedLastMonth,
      pendingRentThisMonth,
      collectionRateThisMonth,
      thisYearCollection,
      averageMonthlyIncome,
      highestCollectionMonth: { month: highestMonthFormatted, amount: highestMonthAmount },
      highestEarningHouse: { name: highestHouseName, amount: highestHouseAmount },
      totalPaymentsCount,
      averagePaymentAmount,
    };
  },

  getMonthlyCollectionChartData(payments: Payment[]): { month: string; amount: number; count: number }[] {
    const monthTotals = new Map<string, { amount: number; count: number }>();

    // Process last 12 months in order
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthTotals.set(key, { amount: 0, count: 0 });
    }

    payments.forEach(p => {
      const key = p.paymentDate.substring(0, 7);
      if (monthTotals.has(key)) {
        const curr = monthTotals.get(key)!;
        monthTotals.set(key, {
          amount: curr.amount + p.amount,
          count: curr.count + 1,
        });
      }
    });

    const result: { month: string; amount: number; count: number }[] = [];
    monthTotals.forEach((val, key) => {
      const [y, m] = key.split('-');
      const monthLabel = new Date(parseInt(y), parseInt(m) - 1, 1).toLocaleString('default', { month: 'short', year: '2-digit' });
      result.push({
        month: monthLabel,
        amount: val.amount,
        count: val.count,
      });
    });

    return result;
  },

  getRunningIncomeChartData(payments: Payment[]): { date: string; cumulative: number }[] {
    const sorted = [...payments].sort((a, b) => a.paymentDate.localeCompare(b.paymentDate));
    let runningTotal = 0;
    
    // Group by date
    const dateMap = new Map<string, number>();
    sorted.forEach(p => {
      dateMap.set(p.paymentDate, (dateMap.get(p.paymentDate) || 0) + p.amount);
    });

    const result: { date: string; cumulative: number }[] = [];
    dateMap.forEach((amt, date) => {
      runningTotal += amt;
      result.push({
        date,
        cumulative: runningTotal,
      });
    });

    return result;
  },

  getHouseWiseCollectionChartData(houses: House[], payments: Payment[]): { houseName: string; amount: number; percentage: number }[] {
    const houseTotals = new Map<string, number>();
    const totalAll = payments.reduce((sum, p) => sum + p.amount, 0);

    houses.forEach(h => houseTotals.set(h.id, 0));
    payments.forEach(p => {
      houseTotals.set(p.houseId, (houseTotals.get(p.houseId) || 0) + p.amount);
    });

    const houseMap = new Map(houses.map(h => [h.id, h.name]));
    const result: { houseName: string; amount: number; percentage: number }[] = [];

    houseTotals.forEach((amt, hId) => {
      const name = houseMap.get(hId) || 'Property';
      const percentage = totalAll > 0 ? Math.round((amt / totalAll) * 100) : 0;
      result.push({
        houseName: name.length > 18 ? name.substr(0, 18) + '...' : name,
        amount: amt,
        percentage,
      });
    });

    return result.sort((a, b) => b.amount - a.amount);
  },

  getPaymentModeDistribution(payments: Payment[]): { name: string; value: number; color: string }[] {
    const counts = new Map<string, number>();
    payments.forEach(p => {
      counts.set(p.paymentMode, (counts.get(p.paymentMode) || 0) + p.amount);
    });

    const colorMap: Record<string, string> = {
      'UPI': '#18181b',
      'Bank Transfer': '#52525b',
      'Cash': '#a1a1aa',
      'Cheque': '#d4d4d8',
      'Other': '#71717a',
    };

    const result: { name: string; value: number; color: string }[] = [];
    counts.forEach((val, mode) => {
      result.push({
        name: mode,
        value: val,
        color: colorMap[mode] || '#94a3b8',
      });
    });

    return result;
  },
};
