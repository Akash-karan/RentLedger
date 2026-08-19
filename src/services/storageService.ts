import { House, Payment, CurrencySymbol, ImportExportData } from '../types';

const STORAGE_KEYS = {
  HOUSES: 'rentledger_houses_v3',
  PAYMENTS: 'rentledger_payments_v3',
  CURRENCY: 'rentledger_currency_v3',
};

// Optional Sample Data Generator (Available via Settings if requested)
export const generateSampleMazraData = (): { houses: House[]; payments: Payment[] } => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const houses: House[] = [
    {
      id: 'h-1',
      name: 'Mazra Ville',
      location: 'Chennai',
      address: 'No. 12, Main Road, Anna Nagar, Chennai - 600040',
      dueDay: 5,
      rooms: ['Room 1', 'Room 2', 'Room 3', 'Room 4', 'Room 5', 'Room 6'],
      roomsDetails: [
        {
          id: 'rm-101',
          name: 'Room 1',
          tenantName: 'Anand Kumar',
          tenantPhone: '+91 98401 23456',
          tenantAddressProofType: 'Aadhaar Card',
          tenantAddressProof: 'Aadhaar Card',
          monthlyRent: 12000,
          advanceAmount: 50000,
          isOccupied: true,
        },
        {
          id: 'rm-102',
          name: 'Room 2',
          tenantName: 'Karthik Raja',
          tenantPhone: '+91 98402 34567',
          tenantAddressProofType: 'PAN Card',
          tenantAddressProof: 'PAN Card',
          monthlyRent: 12500,
          advanceAmount: 50000,
          isOccupied: true,
        },
        {
          id: 'rm-103',
          name: 'Room 3',
          tenantName: 'Meena Sundaram',
          tenantPhone: '+91 98403 45678',
          tenantAddressProofType: 'Passport',
          tenantAddressProof: 'Passport',
          monthlyRent: 11500,
          advanceAmount: 45000,
          isOccupied: true,
        },
        {
          id: 'rm-104',
          name: 'Room 4',
          tenantName: 'Praveen Nair',
          tenantPhone: '+91 98404 56789',
          tenantAddressProofType: 'Driving License',
          tenantAddressProof: 'Driving License',
          monthlyRent: 13000,
          advanceAmount: 55000,
          isOccupied: true,
        },
        {
          id: 'rm-105',
          name: 'Room 5',
          tenantName: undefined, // Vacant room
          tenantPhone: undefined,
          tenantAddressProofType: undefined,
          tenantAddressProof: undefined,
          monthlyRent: 12000,
          advanceAmount: 0,
          isOccupied: false,
        },
        {
          id: 'rm-106',
          name: 'Room 6',
          tenantName: undefined, // Vacant room
          tenantPhone: undefined,
          tenantAddressProofType: undefined,
          tenantAddressProof: undefined,
          monthlyRent: 12000,
          advanceAmount: 0,
          isOccupied: false,
        },
      ],
      createdAt: new Date(currentYear, currentMonth - 6, 1).toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const modes: Payment['paymentMode'][] = ['UPI', 'Bank Transfer', 'UPI', 'Cash', 'Bank Transfer'];
  const payments: Payment[] = [];

  for (let m = 5; m >= 0; m--) {
    const targetMonthDate = new Date(currentYear, currentMonth - m, 1);
    const yearStr = targetMonthDate.getFullYear();
    const monthStr = String(targetMonthDate.getMonth() + 1).padStart(2, '0');

    const house = houses[0];
    const rooms = house.roomsDetails || [];

    rooms.forEach((room, idx) => {
      if (!room.tenantName || room.tenantName.trim().length === 0) return;
      if (m === 0 && idx === 3) return;

      payments.push({
        id: `p-${yearStr}-${monthStr}-${room.id}`,
        houseId: house.id,
        room: room.name,
        amount: room.monthlyRent,
        paymentDate: `${yearStr}-${monthStr}-${String(house.dueDay + (idx % 3)).padStart(2, '0')}`,
        paymentMode: modes[idx % modes.length],
        status: 'Paid',
        notes: `Rent collected for ${room.name} (${targetMonthDate.toLocaleString('default', { month: 'short', year: 'numeric' })})`,
        createdAt: targetMonthDate.toISOString(),
        updatedAt: targetMonthDate.toISOString(),
      });
    });
  }

  return { houses, payments };
};

export const storageService = {
  getHouses(): House[] {
    const data = localStorage.getItem(STORAGE_KEYS.HOUSES);
    if (!data) {
      this.saveHouses([]);
      return [];
    }
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  },

  saveHouses(houses: House[]): void {
    localStorage.setItem(STORAGE_KEYS.HOUSES, JSON.stringify(houses));
  },

  addOrUpdateHouse(houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): House {
    const houses = this.getHouses();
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
        this.saveHouses(houses);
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
    this.saveHouses(houses);
    return newHouse;
  },

  deleteHouse(houseId: string): void {
    const houses = this.getHouses().filter(h => h.id !== houseId);
    this.saveHouses(houses);
    // Also delete payments for this house
    const payments = this.getPayments().filter(p => p.houseId !== houseId);
    this.savePayments(payments);
  },

  getPayments(): Payment[] {
    const data = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
    if (!data) {
      this.savePayments([]);
      return [];
    }
    try {
      return JSON.parse(data);
    } catch {
      return [];
    }
  },

  savePayments(payments: Payment[]): void {
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
  },

  addOrUpdatePayment(paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Payment {
    const payments = this.getPayments();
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
        this.savePayments(payments);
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
    this.savePayments(payments);
    return newPayment;
  },

  deletePayment(paymentId: string): void {
    const payments = this.getPayments().filter(p => p.id !== paymentId);
    this.savePayments(payments);
  },

  getCurrency(): CurrencySymbol {
    return (localStorage.getItem(STORAGE_KEYS.CURRENCY) as CurrencySymbol) || '₹';
  },

  setCurrency(symbol: CurrencySymbol): void {
    localStorage.setItem(STORAGE_KEYS.CURRENCY, symbol);
  },

  resetToDemo(): { houses: House[]; payments: Payment[] } {
    const sample = generateSampleMazraData();
    this.saveHouses(sample.houses);
    this.savePayments(sample.payments);
    return sample;
  },

  clearAllData(): void {
    localStorage.setItem(STORAGE_KEYS.HOUSES, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify([]));
  },

  exportJSON(): string {
    const exportData: ImportExportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      houses: this.getHouses(),
      payments: this.getPayments(),
      currencySymbol: this.getCurrency(),
    };
    return JSON.stringify(exportData, null, 2);
  },

  exportCSV(): string {
    const houses = this.getHouses();
    const houseMap = new Map(houses.map(h => [h.id, h]));
    const payments = this.getPayments();

    const headers = ['Payment ID', 'Date', 'Property Name', 'Room / Portion', 'Tenant Name', 'Amount', 'Payment Mode', 'Status', 'Notes'];
    const rows = payments.map(p => {
      const house = houseMap.get(p.houseId);
      const roomDetail = house?.roomsDetails?.find(r => r.name === p.room);
      const tenantName = roomDetail?.tenantName || house?.tenantName || 'Vacant / No Tenant';

      return [
        p.id,
        `"${(p.paymentDate || '').replace(/"/g, '""')}"`,
        `"${(house?.name || 'Unknown Property').replace(/"/g, '""')}"`,
        `"${(p.room || 'N/A').replace(/"/g, '""')}"`,
        `"${tenantName.replace(/"/g, '""')}"`,
        p.amount,
        `"${(p.paymentMode || '').replace(/"/g, '""')}"`,
        `"${(p.status || '').replace(/"/g, '""')}"`,
        `"${(p.notes || '').replace(/"/g, '""')}"`,
      ].join(',');
    });

    return '\uFEFF' + [headers.join(','), ...rows].join('\n');
  },

  importJSON(jsonString: string): { success: boolean; message: string } {
    try {
      const parsed: ImportExportData = JSON.parse(jsonString);
      if (!Array.isArray(parsed.houses) || !Array.isArray(parsed.payments)) {
        return { success: false, message: 'Invalid file format: Missing houses or payments array.' };
      }
      this.saveHouses(parsed.houses);
      this.savePayments(parsed.payments);
      if (parsed.currencySymbol) {
        this.setCurrency(parsed.currencySymbol);
      }
      return { success: true, message: `Successfully imported ${parsed.houses.length} houses and ${parsed.payments.length} payment records.` };
    } catch (e: any) {
      return { success: false, message: `Import error: ${e.message || 'Failed to parse JSON file'}` };
    }
  },
};
