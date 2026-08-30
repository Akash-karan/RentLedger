import { House, Payment, CurrencySymbol, ImportExportData } from '../types';

const getCleanEmailKey = (userEmail?: string | null): string => {
  if (!userEmail || !userEmail.trim()) return 'guest';
  return userEmail.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
};

const getHousesKey = (userEmail?: string | null): string => {
  return `rentledger_houses_v4_${getCleanEmailKey(userEmail)}`;
};

const getPaymentsKey = (userEmail?: string | null): string => {
  return `rentledger_payments_v4_${getCleanEmailKey(userEmail)}`;
};

const getCurrencyKey = (userEmail?: string | null): string => {
  return `rentledger_currency_v4_${getCleanEmailKey(userEmail)}`;
};

export const storageService = {
  getHouses(userEmail?: string | null): House[] {
    const key = getHousesKey(userEmail);
    const data = localStorage.getItem(key);
    if (!data) {
      // Fallback to v3 if v4 is empty
      const legacyData = localStorage.getItem('rentledger_houses_v3');
      if (legacyData && (!userEmail || userEmail === 'guest')) {
        try {
          const parsed = JSON.parse(legacyData);
          this.saveHouses(parsed, userEmail);
          return parsed;
        } catch {
          return [];
        }
      }
      return [];
    }
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  },

  saveHouses(houses: House[], userEmail?: string | null): void {
    const key = getHousesKey(userEmail);
    localStorage.setItem(key, JSON.stringify(houses));
  },

  addOrUpdateHouse(houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }, userEmail?: string | null): House {
    const houses = this.getHouses(userEmail);
    const nowIso = new Date().toISOString();

    if (houseData.id) {
      const index = houses.findIndex(h => h.id === houseData.id);
      if (index !== -1) {
        const updated: House = {
          ...houses[index],
          ...houseData,
          updatedAt: nowIso,
        };
        houses[index] = updated;
        this.saveHouses(houses, userEmail);
        return updated;
      }
    }

    const newHouse: House = {
      ...houseData,
      id: houseData.id || `h-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    houses.push(newHouse);
    this.saveHouses(houses, userEmail);
    return newHouse;
  },

  deleteHouse(houseId: string, userEmail?: string | null): void {
    const houses = this.getHouses(userEmail).filter(h => h.id !== houseId);
    this.saveHouses(houses, userEmail);
    const payments = this.getPayments(userEmail).filter(p => p.houseId !== houseId);
    this.savePayments(payments, userEmail);
  },

  getPayments(userEmail?: string | null): Payment[] {
    const key = getPaymentsKey(userEmail);
    const data = localStorage.getItem(key);
    if (!data) {
      const legacyData = localStorage.getItem('rentledger_payments_v3');
      if (legacyData && (!userEmail || userEmail === 'guest')) {
        try {
          const parsed = JSON.parse(legacyData);
          this.savePayments(parsed, userEmail);
          return parsed;
        } catch {
          return [];
        }
      }
      return [];
    }
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  },

  savePayments(payments: Payment[], userEmail?: string | null): void {
    const key = getPaymentsKey(userEmail);
    localStorage.setItem(key, JSON.stringify(payments));
  },

  addOrUpdatePayment(paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }, userEmail?: string | null): Payment {
    const payments = this.getPayments(userEmail);
    const nowIso = new Date().toISOString();

    if (paymentData.id) {
      const index = payments.findIndex(p => p.id === paymentData.id);
      if (index !== -1) {
        const updated: Payment = {
          ...payments[index],
          ...paymentData,
          updatedAt: nowIso,
        };
        payments[index] = updated;
        this.savePayments(payments, userEmail);
        return updated;
      }
    }

    const newPayment: Payment = {
      ...paymentData,
      id: paymentData.id || `p-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    payments.push(newPayment);
    this.savePayments(payments, userEmail);
    return newPayment;
  },

  deletePayment(paymentId: string, userEmail?: string | null): void {
    const payments = this.getPayments(userEmail).filter(p => p.id !== paymentId);
    this.savePayments(payments, userEmail);
  },

  getCurrency(userEmail?: string | null): CurrencySymbol {
    const key = getCurrencyKey(userEmail);
    const saved = localStorage.getItem(key);
    if (saved && (saved === '₹' || saved === '$' || saved === '€' || saved === '£')) {
      return saved as CurrencySymbol;
    }
    return '₹';
  },

  setCurrency(currency: CurrencySymbol, userEmail?: string | null): void {
    const key = getCurrencyKey(userEmail);
    localStorage.setItem(key, currency);
  },

  exportJSON(userEmail?: string | null): string {
    const data: ImportExportData = {
      version: '3.0',
      exportedAt: new Date().toISOString(),
      houses: this.getHouses(userEmail),
      payments: this.getPayments(userEmail),
      currencySymbol: this.getCurrency(userEmail),
    };
    return JSON.stringify(data, null, 2);
  },

  exportCSV(userEmail?: string | null): string {
    const houses = this.getHouses(userEmail);
    const houseMap = new Map(houses.map(h => [h.id, h.name]));
    const payments = this.getPayments(userEmail);

    const headers = ['Payment ID', 'Property Name', 'Room', 'Amount', 'Payment Date', 'Payment Mode', 'Status', 'Notes'];
    const rows = payments.map(p => [
      `"${p.id}"`,
      `"${(houseMap.get(p.houseId) || 'Unknown Property').replace(/"/g, '""')}"`,
      `"${(p.room || '').replace(/"/g, '""')}"`,
      p.amount,
      `"${p.paymentDate}"`,
      `"${(p.paymentMode || '').replace(/"/g, '""')}"`,
      `"${p.status}"`,
      `"${(p.notes || '').replace(/"/g, '""')}"`
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  },

  importJSON(jsonString: string, userEmail?: string | null): { success: boolean; message?: string } {
    try {
      const parsed = JSON.parse(jsonString) as ImportExportData;
      if (!parsed || !Array.isArray(parsed.houses) || !Array.isArray(parsed.payments)) {
        return { success: false, message: 'Invalid file structure' };
      }

      this.saveHouses(parsed.houses, userEmail);
      this.savePayments(parsed.payments, userEmail);
      if (parsed.currencySymbol) {
        this.setCurrency(parsed.currencySymbol, userEmail);
      }
      return { success: true };
    } catch {
      return { success: false, message: 'Failed to parse JSON file' };
    }
  },

  clearAllData(userEmail?: string | null): void {
    const housesKey = getHousesKey(userEmail);
    const paymentsKey = getPaymentsKey(userEmail);
    const currencyKey = getCurrencyKey(userEmail);
    localStorage.removeItem(housesKey);
    localStorage.removeItem(paymentsKey);
    localStorage.removeItem(currencyKey);
  },
};
