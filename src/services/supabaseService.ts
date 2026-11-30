import { supabase, isSupabaseConfigured } from './supabaseClient';
import { House, Payment, RoomDetails, AddressProofFile, ShareRole } from '../types';

const PROOF_BUCKET = 'address-proofs';
const PAGE_SIZE = 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string | undefined | null): boolean => Boolean(value && UUID_PATTERN.test(value));

export class DataError extends Error {}

const friendlyError = (error: { code?: string; message?: string } | null | undefined, fallback: string): DataError => {
  if (!error) return new DataError(fallback);
  if (error.code === '42501' || /row-level security/i.test(error.message || '')) {
    return new DataError("You don't have permission to change this property.");
  }
  if (error.code === '23514') return new DataError('Some values are invalid or too long.');
  if (error.code === '23505') return new DataError('This record already exists.');
  if (/fetch|network/i.test(error.message || '')) return new DataError('Network error. Check your connection and try again.');
  return new DataError(fallback);
};

const dataUrlToBlob = (dataUrl: string): Blob => {
  const [header, base64] = dataUrl.split(',');
  const mime = header.match(/data:([^;]+)/)?.[1] || 'application/octet-stream';
  const bytes = atob(base64);
  const buffer = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) buffer[i] = bytes.charCodeAt(i);
  return new Blob([buffer], { type: mime });
};

const safeFileName = (name: string): string =>
  name.normalize('NFKD').replace(/[^\w.-]+/g, '_').replace(/_+/g, '_').slice(-80) || 'document';

const mapRoom = (r: any): RoomDetails => {
  const proofRef: string | null = r.tenant_address_proof_url;
  let proofFile: AddressProofFile | undefined;
  if (proofRef) {
    const isLegacyInline = proofRef.startsWith('data:');
    proofFile = {
      fileName: r.tenant_address_proof_name || 'Tenant_Document',
      fileType: r.tenant_address_proof_mime || (isLegacyInline ? proofRef.slice(5, proofRef.indexOf(';')) : 'application/pdf'),
      fileSize: r.tenant_address_proof_size ?? undefined,
      ...(isLegacyInline ? { fileData: proofRef } : { storagePath: proofRef }),
    };
  }
  return {
    id: r.id,
    name: r.name,
    monthlyRent: Number(r.monthly_rent) || 0,
    advanceAmount: r.advance_amount !== null && r.advance_amount !== undefined ? Number(r.advance_amount) : undefined,
    tenantName: r.tenant_name || undefined,
    tenantPhone: r.tenant_phone || undefined,
    tenantCountryCode: r.tenant_country_code || '+91',
    tenantAddressProofType: r.tenant_address_proof_type || undefined,
    tenantAddressProof: r.tenant_address_proof_type || undefined,
    tenantAddressProofFile: proofFile,
    isOccupied: Boolean(r.tenant_name && r.tenant_name.trim().length > 0),
  };
};

const mapPayment = (p: any): Payment => ({
  id: p.id,
  houseId: p.house_id,
  room: p.room_name || undefined,
  amount: Number(p.amount) || 0,
  paymentDate: p.payment_date,
  paymentMode: p.payment_mode,
  status: p.status,
  notes: p.notes || undefined,
  createdAt: p.created_at,
  updatedAt: p.updated_at,
  createdBy: p.created_by || undefined,
  createdByName: p.created_by_name || undefined,
  createdByEmail: p.created_by_email || undefined,
  deletedAt: p.deleted_at || undefined,
  deletedBy: p.deleted_by || undefined,
  deletedByName: p.deleted_by_name || undefined,
  deletedByEmail: p.deleted_by_email || undefined,
});

const houseRow = (house: House) => ({
  name: house.name,
  address: house.address || null,
  location: house.location || null,
  due_day: house.dueDay,
  rooms: (house.roomsDetails && house.roomsDetails.length > 0
    ? house.roomsDetails.map((r) => r.name)
    : house.rooms) || [],
});

const paymentRowCore = (payment: Payment) => ({
  id: payment.id,
  house_id: payment.houseId,
  room_name: payment.room || null,
  amount: payment.amount,
  payment_date: payment.paymentDate,
  payment_mode: payment.paymentMode,
  status: payment.status,
  notes: payment.notes || null,
});

const paymentRow = (payment: Payment) => ({
  ...paymentRowCore(payment),
  created_by: payment.createdBy || null,
  created_by_name: payment.createdByName || null,
  created_by_email: payment.createdByEmail || null,
  deleted_at: payment.deletedAt || null,
  deleted_by: payment.deletedBy || null,
  deleted_by_name: payment.deletedByName || null,
  deleted_by_email: payment.deletedByEmail || null,
});

const isMissingAuditColumn = (error: { message?: string; code?: string } | null | undefined): boolean =>
  Boolean(
    error &&
      (error.code === '42703' ||
        /created_by|deleted_at|deleted_by|column .* does not exist/i.test(error.message || '')),
  );

async function fetchAllPayments(): Promise<Payment[]> {
  const all: Payment[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .order('payment_date', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw friendlyError(error, 'Could not load payments.');
    all.push(...(data || []).map(mapPayment));
    if (!data || data.length < PAGE_SIZE) return all;
  }
}

async function uploadProof(houseId: string, roomId: string, file: AddressProofFile): Promise<AddressProofFile> {
  if (!file.fileData || file.storagePath) return file;
  const blob = dataUrlToBlob(file.fileData);
  const path = `${houseId}/${roomId}/${Date.now()}-${safeFileName(file.fileName)}`;
  const { error } = await supabase.storage.from(PROOF_BUCKET).upload(path, blob, {
    contentType: blob.type,
    upsert: false,
  });
  if (error) {
    if (/size|too large/i.test(error.message)) throw new DataError('The ID document is larger than 5 MB.');
    if (/mime|type/i.test(error.message)) throw new DataError('The ID document must be a PDF, JPG, PNG or WebP file.');
    throw new DataError('Could not upload the ID document. Please try again.');
  }
  return { fileName: file.fileName, fileType: blob.type, fileSize: file.fileSize ?? blob.size, storagePath: path };
}

async function removeProofs(paths: string[]): Promise<void> {
  const storagePaths = paths.filter((p) => p && !p.startsWith('data:'));
  if (storagePaths.length === 0) return;
  const { error } = await supabase.storage.from(PROOF_BUCKET).remove(storagePaths);
  if (error) console.warn('Could not remove old ID documents', error.message);
}

export const supabaseService = {
  isConfigured(): boolean {
    return isSupabaseConfigured();
  },

  /** Everything the signed-in user can see. RLS decides which rows come back. */
  async fetchAll(userId: string): Promise<{ houses: House[]; payments: Payment[] }> {
    const [housesRes, sharesRes, payments] = await Promise.all([
      supabase.from('houses').select('*, room_rows:rooms(*)').order('created_at', { ascending: false }),
      supabase.from('property_shares').select('house_id, role, owner_user_id').neq('owner_user_id', userId),
      fetchAllPayments(),
    ]);

    if (housesRes.error) throw friendlyError(housesRes.error, 'Could not load properties.');
    if (sharesRes.error) throw friendlyError(sharesRes.error, 'Could not load shared properties.');

    const roleByHouse = new Map<string, ShareRole>();
    for (const s of sharesRes.data || []) {
      // Editor wins if the user was shared the same house twice (by id and by email).
      if (roleByHouse.get(s.house_id) !== 'editor') roleByHouse.set(s.house_id, s.role as ShareRole);
    }

    const houses: House[] = (housesRes.data || []).map((h: any) => {
      const isOwner = h.user_id === userId;
      const order: string[] = h.rooms || [];
      const rank = (name: string) => {
        const i = order.indexOf(name);
        return i === -1 ? Number.MAX_SAFE_INTEGER : i;
      };
      const rooms = [...(h.room_rows || [])]
        .sort((a: any, b: any) => rank(a.name) - rank(b.name) || String(a.created_at).localeCompare(String(b.created_at)))
        .map(mapRoom);
      return {
        id: h.id,
        name: h.name,
        address: h.address || undefined,
        location: h.location || undefined,
        dueDay: h.due_day,
        rooms: rooms.length > 0 ? rooms.map((r) => r.name) : order,
        roomsDetails: rooms,
        createdAt: h.created_at,
        updatedAt: h.updated_at,
        isOwner,
        userRole: isOwner ? undefined : roleByHouse.get(h.id) || 'viewer',
      };
    });

    return { houses, payments };
  },

  /**
   * Creates or updates a house and its rooms. Uploads pending ID documents and
   * deletes files and rooms that were removed. Returns the house as stored.
   */
  async saveHouse(house: House, isNew: boolean): Promise<House> {
    if (!isUuid(house.id)) throw new DataError('Invalid property id.');

    if (isNew) {
      const { error } = await supabase.from('houses').insert({ id: house.id, ...houseRow(house) });
      if (error) throw friendlyError(error, 'Could not create the property.');
    } else {
      const { data, error } = await supabase.from('houses').update(houseRow(house)).eq('id', house.id).select('id');
      if (error) throw friendlyError(error, 'Could not update the property.');
      if (!data || data.length === 0) throw new DataError("You don't have permission to change this property.");
    }

    const { data: existingRooms, error: existingError } = isNew
      ? { data: [] as any[], error: null }
      : await supabase.from('rooms').select('id, tenant_address_proof_url').eq('house_id', house.id);
    if (existingError) throw friendlyError(existingError, 'Could not update rooms.');

    const rooms = house.roomsDetails || [];
    const savedRooms: RoomDetails[] = [];
    for (const room of rooms) {
      const proof = room.tenantAddressProofFile
        ? await uploadProof(house.id, room.id, room.tenantAddressProofFile)
        : undefined;
      savedRooms.push({ ...room, tenantAddressProofFile: proof });
    }

    if (savedRooms.length > 0) {
      const rows = savedRooms.map((r) => ({
        id: r.id,
        house_id: house.id,
        name: r.name,
        monthly_rent: r.monthlyRent,
        advance_amount: r.advanceAmount ?? null,
        tenant_name: r.tenantName || null,
        tenant_phone: r.tenantPhone || null,
        tenant_country_code: r.tenantCountryCode || '+91',
        tenant_address_proof_type: r.tenantAddressProofType || null,
        tenant_address_proof_url: r.tenantAddressProofFile?.storagePath || r.tenantAddressProofFile?.fileData || null,
        tenant_address_proof_name: r.tenantAddressProofFile?.fileName || null,
        tenant_address_proof_mime: r.tenantAddressProofFile?.fileType || null,
        tenant_address_proof_size: r.tenantAddressProofFile?.fileSize ?? null,
      }));
      const { error } = await supabase.from('rooms').upsert(rows, { onConflict: 'id' });
      if (error) throw friendlyError(error, 'Could not save rooms.');
    }

    const keptIds = new Set(savedRooms.map((r) => r.id));
    const keptPaths = new Set(savedRooms.map((r) => r.tenantAddressProofFile?.storagePath).filter(Boolean));
    const removedRoomIds = (existingRooms || []).filter((r: any) => !keptIds.has(r.id)).map((r: any) => r.id);
    if (removedRoomIds.length > 0) {
      const { error } = await supabase.from('rooms').delete().in('id', removedRoomIds);
      if (error) throw friendlyError(error, 'Could not remove deleted rooms.');
    }
    await removeProofs(
      (existingRooms || [])
        .map((r: any) => r.tenant_address_proof_url as string | null)
        .filter((p): p is string => Boolean(p) && !keptPaths.has(p as string)),
    );

    return { ...house, roomsDetails: savedRooms, rooms: savedRooms.map((r) => r.name) };
  },

  async deleteHouse(house: House): Promise<void> {
    const proofPaths = (house.roomsDetails || [])
      .map((r) => r.tenantAddressProofFile?.storagePath)
      .filter((p): p is string => Boolean(p));
    const { data, error } = await supabase.from('houses').delete().eq('id', house.id).select('id');
    if (error) throw friendlyError(error, 'Could not delete the property.');
    if (!data || data.length === 0) throw new DataError('Only the property owner can delete it.');
    await removeProofs(proofPaths);
  },

  async savePayment(payment: Payment): Promise<void> {
    let { data, error } = await supabase.from('payments').upsert(paymentRow(payment), { onConflict: 'id' }).select('id');
    if (error && isMissingAuditColumn(error)) {
      ({ data, error } = await supabase.from('payments').upsert(paymentRowCore(payment), { onConflict: 'id' }).select('id'));
    }
    if (error) throw friendlyError(error, 'Could not save the payment.');
    if (!data || data.length === 0) throw new DataError("You don't have permission to record payments here.");
  },

  async softDeletePayment(
    paymentId: string,
    actor: { id?: string; name?: string; email?: string },
  ): Promise<Payment> {
    const deletedAt = new Date().toISOString();
    const { data, error } = await supabase
      .from('payments')
      .update({
        deleted_at: deletedAt,
        deleted_by: actor.id || null,
        deleted_by_name: actor.name || null,
        deleted_by_email: actor.email || null,
      })
      .eq('id', paymentId)
      .is('deleted_at', null)
      .select('*')
      .maybeSingle();
    if (error && isMissingAuditColumn(error)) {
      throw new DataError(
        'Audit trail is not enabled on the database yet. Run supabase/migrations/20261130_payment_audit_trail.sql in the Supabase SQL Editor, then try again.',
      );
    }
    if (error) throw friendlyError(error, 'Could not delete the payment.');
    if (!data) throw new DataError("You don't have permission to delete this payment.");
    return mapPayment(data);
  },

  /** @deprecated Prefer softDeletePayment — hard delete removes the audit trail. */
  async deletePayment(paymentId: string): Promise<void> {
    const { data, error } = await supabase.from('payments').delete().eq('id', paymentId).select('id');
    if (error) throw friendlyError(error, 'Could not delete the payment.');
    if (!data || data.length === 0) throw new DataError("You don't have permission to delete this payment.");
  },

  /**
   * Uploads houses/payments from a backup file or this device's pre-cloud data.
   * Every record gets a fresh id so imports never collide with existing rows.
   */
  async importData(houses: House[], payments: Payment[]): Promise<{ houses: number; payments: number }> {
    const houseIdMap = new Map<string, string>();
    let houseCount = 0;
    for (const h of houses) {
      const id = crypto.randomUUID();
      houseIdMap.set(h.id, id);
      const roomsDetails = (h.roomsDetails || []).map((r) => ({ ...r, id: crypto.randomUUID() }));
      await this.saveHouse({ ...h, id, roomsDetails, userRole: undefined, isOwner: true }, true);
      houseCount++;
    }

    const rows = payments
      .filter((p) => houseIdMap.has(p.houseId))
      .map((p) => paymentRow({ ...p, id: crypto.randomUUID(), houseId: houseIdMap.get(p.houseId)! }));
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await supabase.from('payments').insert(rows.slice(i, i + 500));
      if (error) throw friendlyError(error, 'Could not import payments.');
    }
    return { houses: houseCount, payments: rows.length };
  },

  /** Short-lived signed URL for a private ID document. */
  async getProofUrl(storagePath: string, downloadName?: string): Promise<string> {
    const { data, error } = await supabase.storage
      .from(PROOF_BUCKET)
      .createSignedUrl(storagePath, 300, downloadName ? { download: downloadName } : undefined);
    if (error || !data?.signedUrl) throw new DataError('Could not load the document.');
    return data.signedUrl;
  },
};
