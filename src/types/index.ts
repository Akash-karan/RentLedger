export type PaymentStatus = 'Paid' | 'Partial' | 'Advance';

export type PaymentMode = 'UPI' | 'Bank Transfer' | 'Cash' | 'Other';

export type AddressProofType = 'Aadhaar Card' | 'PAN Card' | 'Driving License' | 'Passport' | 'Voter ID' | 'Other';

export interface AddressProofFile {
  fileName: string;
  fileData?: string; // Base64 data URL: demo mode, or a cloud upload that has not been saved yet
  storagePath?: string; // Object path in the private `address-proofs` bucket
  fileType: string;
  fileSize?: number;
}

export const PROOF_MAX_BYTES = 5 * 1024 * 1024;
export const PROOF_ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export interface RoomDetails {
  id: string;
  name: string;
  monthlyRent: number; // Rent for this room
  advanceAmount?: number; // Advance Amount / Security Deposit
  tenantName?: string;
  tenantPhone?: string;
  tenantCountryCode?: string;
  tenantAddressProofType?: AddressProofType | string;
  tenantAddressProof?: string;
  tenantAddressProofFile?: AddressProofFile;
  isOccupied?: boolean;
}

export const isRoomOccupied = (room: RoomDetails): boolean => {
  if (typeof room.isOccupied === 'boolean') return room.isOccupied;
  return Boolean(room.tenantName && room.tenantName.trim().length > 0);
};

export type ShareRole = 'viewer' | 'editor';

export interface PropertyInvite {
  id: string;
  token: string;
  ownerId: string;
  ownerEmail: string;
  inviteeEmail: string;
  houseIds: string[];
  houseNames?: string[];
  role: ShareRole;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt: string;
  expiresAt: string;
}

export interface PropertyShare {
  id: string;
  inviteId: string;
  houseId: string;
  sharedWithUserId: string;
  sharedWithEmail: string;
  ownerUserId: string;
  ownerEmail?: string;
  role: ShareRole;
  createdAt: string;
}

export interface House {
  id: string;
  name: string;
  address?: string; // Complete Property Address
  location?: string; // City / Area (e.g., Chennai)
  dueDay: number; // Day of month rent is due (e.g. 5)
  rooms?: string[]; // Simple room names list
  roomsDetails?: RoomDetails[]; // Detailed room records
  createdAt: string;
  updatedAt: string;
  // Sharing & RBAC metadata
  userRole?: ShareRole; // Role of current user on this property (undefined = owner)
  isOwner?: boolean;
  sharedUsers?: PropertyShare[];
  // Legacy optional fields for backward compatibility
  monthlyRent?: number;
  tenantName?: string;
  tenantPhone?: string;
}

export const getHouseMonthlyRent = (house: House): number => {
  if (house.roomsDetails && house.roomsDetails.length > 0) {
    return house.roomsDetails
      .filter(r => isRoomOccupied(r))
      .reduce((sum, r) => sum + (Number(r.monthlyRent) || 0), 0);
  }
  if (house.tenantName && house.tenantName.trim().length > 0) {
    return house.monthlyRent || 0;
  }
  return 0;
};

export const getHouseOccupiedMonthlyRent = getHouseMonthlyRent;

export interface Payment {
  id: string;
  houseId: string;
  room?: string; // Selected room if applicable
  amount: number;
  paymentDate: string; // ISO date format YYYY-MM-DD
  paymentMode: PaymentMode | string;
  status: PaymentStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  /** Actor who recorded the payment (shared audit trail). */
  createdBy?: string;
  createdByName?: string;
  createdByEmail?: string;
  /** Soft-delete tombstone — row stays visible in History. */
  deletedAt?: string;
  deletedBy?: string;
  deletedByName?: string;
  deletedByEmail?: string;
}

/** Active ledger rows (exclude soft-deleted tombstones from totals/analytics). */
export const isActivePayment = (p: Payment): boolean => !p.deletedAt;

export type DateRangePreset = 
  | 'this_month'
  | 'last_month'
  | 'last_3_months'
  | 'last_6_months'
  | 'this_year'
  | 'all_time'
  | 'custom';

export type CurrencySymbol = '₹' | '$' | '€' | '£';

export interface AnalyticsSummary {
  totalHouses: number;
  occupiedHouses: number;
  totalRooms: number;
  occupiedRoomsCount: number;
  vacantRoomsCount: number;
  totalExpectedMonthlyRent: number;
  totalCollectedThisMonth: number;
  totalCollectedLastMonth: number;
  pendingRentThisMonth: number;
  collectionRateThisMonth: number; // percentage
  thisYearCollection: number;
  averageMonthlyIncome: number;
  highestCollectionMonth: { month: string; amount: number };
  highestEarningHouse: { name: string; amount: number };
  totalPaymentsCount: number;
  averagePaymentAmount: number;
}

export interface ImportExportData {
  version: string;
  exportedAt: string;
  houses: House[];
  payments: Payment[];
  currencySymbol: CurrencySymbol;
}

export const extractUserFullName = (user: any): string => {
  if (!user) return '';

  const meta = user.user_metadata || user.raw_user_meta_data || {};
  if (meta.full_name && typeof meta.full_name === 'string' && meta.full_name.trim()) {
    return meta.full_name.trim();
  }
  if (meta.name && typeof meta.name === 'string' && meta.name.trim()) {
    return meta.name.trim();
  }
  if (meta.given_name || meta.first_name) {
    const fn = meta.given_name || meta.first_name || '';
    const ln = meta.family_name || meta.last_name || '';
    const combined = `${fn} ${ln}`.trim();
    if (combined) return combined;
  }
  if (Array.isArray(user.identities)) {
    for (const identity of user.identities) {
      const idData = identity.identity_data || {};
      if (idData.full_name && typeof idData.full_name === 'string' && idData.full_name.trim()) {
        return idData.full_name.trim();
      }
      if (idData.name && typeof idData.name === 'string' && idData.name.trim()) {
        return idData.name.trim();
      }
    }
  }
  return '';
};

export const getUserDisplayName = (user: any): string => {
  if (!user) return 'User';

  if (typeof user === 'string') {
    if (user.includes('@')) {
      const localPart = user.split('@')[0];
      const words = localPart.replace(/[._\-+]/g, ' ').split(' ').filter(Boolean);
      if (words.length > 0) {
        return words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      }
    }
    return user;
  }

  const extracted = extractUserFullName(user);
  if (extracted) return extracted;

  if (user.email && typeof user.email === 'string') {
    return getUserDisplayName(user.email);
  }

  return 'User';
};
