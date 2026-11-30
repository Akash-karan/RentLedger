import { House, Payment, CurrencySymbol, ImportExportData, RoomDetails, AddressProofFile, PROOF_ALLOWED_TYPES } from '../types';

const getCleanEmailKey = (userEmail?: string | null): string => {
  if (!userEmail || !userEmail.trim()) return 'guest';
  return userEmail.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
};

const getHousesKey = (userEmail?: string | null): string => `rentledger_houses_v4_${getCleanEmailKey(userEmail)}`;
const getPaymentsKey = (userEmail?: string | null): string => `rentledger_payments_v4_${getCleanEmailKey(userEmail)}`;
const getCurrencyKey = (userEmail?: string | null): string => `rentledger_currency_v4_${getCleanEmailKey(userEmail)}`;
const getCacheKey = (userId: string): string => `rentledger_cache_v5_${userId}`;

const CURRENCIES: CurrencySymbol[] = ['₹', '$', '€', '£'];
const PAYMENT_STATUSES = ['Paid', 'Partial', 'Advance'];
const MAX_IMPORT_HOUSES = 500;
const MAX_IMPORT_PAYMENTS = 50000;
const MAX_INLINE_PROOF_CHARS = 7_500_000;
const SAFE_DATA_URL = /^data:(application\/pdf|image\/(jpeg|png|webp));base64,/i;

const readJson = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key: string, value: unknown): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Quota exceeded (large ID documents in demo mode) – keep the in-memory state.
    return false;
  }
};

/** Cached copies never hold document bytes; cloud documents are fetched on demand. */
const stripProofData = (houses: House[]): House[] =>
  houses.map((h) => ({
    ...h,
    roomsDetails: h.roomsDetails?.map((r) =>
      r.tenantAddressProofFile?.fileData && r.tenantAddressProofFile.storagePath
        ? { ...r, tenantAddressProofFile: { ...r.tenantAddressProofFile, fileData: undefined } }
        : r.tenantAddressProofFile?.fileData
          ? { ...r, tenantAddressProofFile: undefined }
          : r,
    ),
  }));

const csvCell = (value: unknown): string => {
  let s = String(value ?? '');
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

const str = (v: unknown, max: number): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;
const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(n, 99999999) : 0;
};

const sanitizeProof = (v: any): AddressProofFile | undefined => {
  if (!v || typeof v !== 'object') return undefined;
  if (typeof v.fileData !== 'string' || !SAFE_DATA_URL.test(v.fileData) || v.fileData.length > MAX_INLINE_PROOF_CHARS) {
    return undefined;
  }
  const fileType = v.fileData.slice(5, v.fileData.indexOf(';')).toLowerCase();
  if (!PROOF_ALLOWED_TYPES.includes(fileType)) return undefined;
  return { fileName: str(v.fileName, 200) || 'Tenant_Document', fileData: v.fileData, fileType, fileSize: num(v.fileSize) || undefined };
};

const sanitizeRoom = (v: any, idx: number): RoomDetails => ({
  id: str(v?.id, 64) || `room-${idx}`,
  name: str(v?.name, 80) || `Room ${idx + 1}`,
  monthlyRent: num(v?.monthlyRent),
  advanceAmount: v?.advanceAmount !== undefined && v?.advanceAmount !== null ? num(v.advanceAmount) : undefined,
  tenantName: str(v?.tenantName, 120),
  tenantPhone: str(v?.tenantPhone, 20),
  tenantCountryCode: str(v?.tenantCountryCode, 6) || '+91',
  tenantAddressProofType: str(v?.tenantAddressProofType, 40),
  tenantAddressProofFile: sanitizeProof(v?.tenantAddressProofFile),
});

export const storageService = {
  // ---- Demo mode (no Supabase project) – data lives only in this browser ----

  getHouses(userEmail?: string | null): House[] {
    return readJson<House[]>(getHousesKey(userEmail), []);
  },

  saveHouses(houses: House[], userEmail?: string | null): boolean {
    return writeJson(getHousesKey(userEmail), houses);
  },

  getPayments(userEmail?: string | null): Payment[] {
    return readJson<Payment[]>(getPaymentsKey(userEmail), []);
  },

  savePayments(payments: Payment[], userEmail?: string | null): boolean {
    return writeJson(getPaymentsKey(userEmail), payments);
  },

  getCurrency(userKey?: string | null): CurrencySymbol {
    const saved = localStorage.getItem(getCurrencyKey(userKey));
    return saved && CURRENCIES.includes(saved as CurrencySymbol) ? (saved as CurrencySymbol) : '₹';
  },

  setCurrency(currency: CurrencySymbol, userKey?: string | null): void {
    localStorage.setItem(getCurrencyKey(userKey), currency);
  },

  /** Removes the pre-cloud, email-keyed copy once it has been uploaded. */
  clearLegacyData(userEmail: string): void {
    localStorage.removeItem(getHousesKey(userEmail));
    localStorage.removeItem(getPaymentsKey(userEmail));
  },

  // ---- Cloud mode – per-user cache for instant first paint ----

  readCache(userId: string): { houses: House[]; payments: Payment[] } | null {
    const cached = readJson<{ houses?: House[]; payments?: Payment[] } | null>(getCacheKey(userId), null);
    if (!cached || !Array.isArray(cached.houses) || !Array.isArray(cached.payments)) return null;
    return { houses: cached.houses, payments: cached.payments };
  },

  writeCache(userId: string, houses: House[], payments: Payment[]): void {
    writeJson(getCacheKey(userId), { houses: stripProofData(houses), payments });
  },

  clearCache(userId: string): void {
    localStorage.removeItem(getCacheKey(userId));
  },

  // ---- Export / import (operates on what the user currently sees) ----

  exportJSON(houses: House[], payments: Payment[], currency: CurrencySymbol): string {
    const data: ImportExportData = {
      version: '5.0',
      exportedAt: new Date().toISOString(),
      houses: stripProofData(houses).map(({ userRole, isOwner, sharedUsers, ...h }) => h),
      payments,
      currencySymbol: currency,
    };
    return JSON.stringify(data, null, 2);
  },

  exportCSV(houses: House[], payments: Payment[]): string {
    const houseMap = new Map(houses.map((h) => [h.id, h.name]));
    const headers = [
      'Payment ID',
      'Property Name',
      'Room',
      'Amount',
      'Payment Date',
      'Payment Mode',
      'Status',
      'Entered By',
      'Entered At',
      'Deleted At',
      'Deleted By',
      'Notes',
    ];
    const rows = payments.map((p) => [
      csvCell(p.id),
      csvCell(houseMap.get(p.houseId) || 'Unknown Property'),
      csvCell(p.room || ''),
      p.deletedAt ? 0 : p.amount,
      csvCell(p.paymentDate),
      csvCell(p.paymentMode || ''),
      csvCell(p.deletedAt ? 'Deleted' : p.status),
      csvCell(p.createdByName || p.createdByEmail || ''),
      csvCell(p.createdAt || ''),
      csvCell(p.deletedAt || ''),
      csvCell(p.deletedByName || p.deletedByEmail || ''),
      csvCell(p.notes || ''),
    ]);
    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  },

  /** Parses and sanitises a backup file. Nothing is saved here. */
  parseImport(jsonString: string): { houses: House[]; payments: Payment[]; currency?: CurrencySymbol } {
    let parsed: any;
    try {
      parsed = JSON.parse(jsonString);
    } catch {
      throw new Error('This file is not valid JSON.');
    }
    if (!parsed || !Array.isArray(parsed.houses) || !Array.isArray(parsed.payments)) {
      throw new Error('This is not a Rento backup file.');
    }
    if (parsed.houses.length > MAX_IMPORT_HOUSES || parsed.payments.length > MAX_IMPORT_PAYMENTS) {
      throw new Error('This backup is too large to import.');
    }

    const now = new Date().toISOString();
    const houses: House[] = parsed.houses
      .filter((h: any) => h && typeof h === 'object' && str(h.id, 64) && str(h.name, 120))
      .map((h: any) => {
        const roomsDetails = Array.isArray(h.roomsDetails) ? h.roomsDetails.slice(0, 200).map(sanitizeRoom) : [];
        const dueDay = Math.round(Number(h.dueDay));
        return {
          id: str(h.id, 64)!,
          name: str(h.name, 120)!,
          address: str(h.address, 500),
          location: str(h.location, 500),
          dueDay: dueDay >= 1 && dueDay <= 31 ? dueDay : 5,
          rooms: roomsDetails.map((r: RoomDetails) => r.name),
          roomsDetails,
          createdAt: str(h.createdAt, 40) || now,
          updatedAt: now,
        };
      });

    const houseIds = new Set(houses.map((h) => h.id));
    const payments: Payment[] = parsed.payments
      .filter((p: any) =>
        p && typeof p === 'object' && houseIds.has(p.houseId) &&
        typeof p.paymentDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.paymentDate) &&
        Number(p.amount) > 0,
      )
      .map((p: any) => ({
        id: str(p.id, 64) || crypto.randomUUID(),
        houseId: p.houseId,
        room: str(p.room, 80),
        amount: num(p.amount),
        paymentDate: p.paymentDate,
        paymentMode: str(p.paymentMode, 40) || 'Other',
        status: PAYMENT_STATUSES.includes(p.status) ? p.status : 'Paid',
        notes: str(p.notes, 1000),
        createdAt: str(p.createdAt, 40) || now,
        updatedAt: now,
      }));

    const currency = CURRENCIES.includes(parsed.currencySymbol) ? parsed.currencySymbol : undefined;
    return { houses, payments, currency };
  },
};
