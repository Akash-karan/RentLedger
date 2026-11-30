import { CurrencySymbol, House, Payment } from '../types';
import { currencyService } from '../services/currencyService';
import { formatFullDate } from './dateUtils';

export interface TenantContact {
  name?: string;
  phone?: string;
  countryCode?: string;
}

export interface ReceiptPayload {
  houseName: string;
  room?: string;
  tenantName?: string;
  amount: number;
  currency: CurrencySymbol;
  paymentMode: string;
  status: string;
  paymentDate: string;
  notes?: string;
}

/** Digits-only international number for wa.me (e.g. 919876543210). */
export const toWhatsAppDigits = (countryCode?: string, phone?: string): string | null => {
  const codeDigits = (countryCode || '+91').replace(/\D/g, '');
  let local = (phone || '').replace(/\D/g, '');
  if (!local) return null;

  // Strip leading 0 from local Indian-style numbers
  if (local.startsWith('0') && local.length > 10) local = local.replace(/^0+/, '');

  // If user already pasted full intl number, prefer that
  if (local.length >= 11 && local.startsWith(codeDigits)) return local;
  if (local.length >= 12) return local;

  return `${codeDigits}${local}`;
};

export const resolveTenantContact = (house?: House, roomName?: string): TenantContact => {
  if (!house) return {};
  const room = house.roomsDetails?.find((r) => r.name === roomName);
  if (room) {
    return {
      name: room.tenantName?.trim() || undefined,
      phone: room.tenantPhone?.trim() || undefined,
      countryCode: room.tenantCountryCode || '+91',
    };
  }
  return {
    name: house.tenantName?.trim() || undefined,
    phone: house.tenantPhone?.trim() || undefined,
    countryCode: '+91',
  };
};

export const buildRentReceiptMessage = (payload: ReceiptPayload): string => {
  const amountLabel = currencyService.formatCurrency(payload.amount, payload.currency);
  const dateLabel = formatFullDate(payload.paymentDate) || payload.paymentDate;
  const lines = [
    '*Rento Rent Receipt*',
    '',
    `*Property:* ${payload.houseName}`,
  ];
  if (payload.room) lines.push(`*Room:* ${payload.room}`);
  if (payload.tenantName) lines.push(`*Tenant:* ${payload.tenantName}`);
  lines.push(
    '',
    `*Amount:* ${amountLabel}`,
    `*Mode:* ${payload.paymentMode}`,
    `*Status:* ${payload.status}`,
    `*Date:* ${dateLabel}`,
  );
  if (payload.notes?.trim()) {
    lines.push(`*Notes:* ${payload.notes.trim()}`);
  }
  lines.push('', 'Thank you for your payment.', '— Sent via Rento');
  return lines.join('\n');
};

export const buildReceiptFromPayment = (
  payment: Payment,
  house: House | undefined,
  currency: CurrencySymbol,
): { message: string; digits: string | null; contact: TenantContact } => {
  const contact = resolveTenantContact(house, payment.room);
  const message = buildRentReceiptMessage({
    houseName: house?.name || 'Property',
    room: payment.room,
    tenantName: contact.name,
    amount: payment.amount,
    currency,
    paymentMode: String(payment.paymentMode),
    status: payment.status,
    paymentDate: payment.paymentDate,
    notes: payment.notes,
  });
  const digits = toWhatsAppDigits(contact.countryCode, contact.phone);
  return { message, digits, contact };
};

/**
 * Opens WhatsApp (app/web) with a pre-filled receipt. User still taps Send.
 * If no phone is on file, opens the chat picker with the same text.
 */
export const openWhatsAppRentReceipt = (message: string, digits?: string | null): void => {
  const encoded = encodeURIComponent(message);
  const url = digits
    ? `https://wa.me/${digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
  window.open(url, '_blank', 'noopener,noreferrer');
};
