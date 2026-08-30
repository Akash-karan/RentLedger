import { supabase, isSupabaseConfigured } from './supabaseClient';
import { storageService } from './storageService';
import { House, Payment, CurrencySymbol } from '../types';

export const supabaseService = {
  isConfigured(): boolean {
    return isSupabaseConfigured();
  },

  async fetchHouses(userEmail?: string): Promise<House[]> {
    if (!isSupabaseConfigured()) {
      return storageService.getHouses();
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData?.user?.id;
      const cleanEmail = (userEmail || authData?.user?.email)?.trim().toLowerCase();

      // Fetch shared house IDs first
      let sharedHouseIds: string[] = [];
      if (userId || cleanEmail) {
        let query = supabase.from('property_shares').select('house_id');
        if (userId && cleanEmail) {
          query = query.or(`shared_with_user_id.eq.${userId},shared_with_email.eq.${cleanEmail}`);
        } else if (userId) {
          query = query.eq('shared_with_user_id', userId);
        } else if (cleanEmail) {
          query = query.eq('shared_with_email', cleanEmail);
        }
        const { data: shareRows } = await query;
        if (shareRows) {
          sharedHouseIds = shareRows.map(s => s.house_id);
        }
      }

      let housesQuery = supabase.from('houses').select('*');
      if (userId) {
        if (sharedHouseIds.length > 0) {
          housesQuery = housesQuery.or(`user_id.eq.${userId},id.in.("${sharedHouseIds.join('","')}")`);
        } else {
          housesQuery = housesQuery.eq('user_id', userId);
        }
      } else if (sharedHouseIds.length > 0) {
        housesQuery = housesQuery.in('id', sharedHouseIds);
      }

      const { data: housesData, error: houseErr } = await housesQuery.order('created_at', { ascending: false });

      if (houseErr) throw houseErr;
      if (!housesData) return storageService.getHouses();

      const { data: roomsData } = await supabase.from('rooms').select('*');

      const roomMap = new Map<string, any[]>();
      if (roomsData) {
        roomsData.forEach(r => {
          const list = roomMap.get(r.house_id) || [];
          list.push({
            id: r.id,
            name: r.name,
            monthlyRent: Number(r.monthly_rent) || 0,
            advanceAmount: r.advance_amount !== null ? Number(r.advance_amount) : undefined,
            tenantName: r.tenant_name || undefined,
            tenantPhone: r.tenant_phone || undefined,
            tenantCountryCode: r.tenant_country_code || '+91',
            tenantAddressProofType: r.tenant_address_proof_type || undefined,
            tenantAddressProof: r.tenant_address_proof_type || undefined,
            tenantAddressProofFile: r.tenant_address_proof_url ? {
              fileName: r.tenant_address_proof_type ? `${r.tenant_address_proof_type.replace(/\s+/g, '_')}_Document.pdf` : 'Tenant_Document.pdf',
              fileData: r.tenant_address_proof_url,
              fileType: 'application/pdf',
            } : undefined,
            isOccupied: Boolean(r.tenant_name && r.tenant_name.trim().length > 0),
          });
          roomMap.set(r.house_id, list);
        });
      }

      const result: House[] = housesData.map(h => ({
        id: h.id,
        name: h.name,
        address: h.address,
        location: h.location,
        dueDay: h.due_day,
        rooms: h.rooms || [],
        roomsDetails: roomMap.get(h.id) || [],
        createdAt: h.created_at,
        updatedAt: h.updated_at,
      }));

      // Cache locally for instant loading
      storageService.saveHouses(result);
      return result;
    } catch (err) {
      console.warn('Supabase fetch houses error, falling back to local cache:', err);
      return storageService.getHouses();
    }
  },

  async saveHouse(houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<House> {
    const localHouse = storageService.addOrUpdateHouse(houseData);

    if (!isSupabaseConfigured()) {
      return localHouse;
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData?.user?.id;

      const nowIso = new Date().toISOString();
      const houseRow: any = {
        name: houseData.name,
        address: houseData.address || null,
        location: houseData.location || null,
        due_day: houseData.dueDay,
        rooms: houseData.rooms || [],
        updated_at: nowIso,
      };

      if (userId) {
        houseRow.user_id = userId;
      }

      let houseId = houseData.id;

      if (houseId) {
        await supabase.from('houses').update(houseRow).eq('id', houseId);
      } else {
        const { data, error } = await supabase.from('houses').insert({ ...houseRow, created_at: nowIso }).select().single();
        if (error) throw error;
        if (data) houseId = data.id;
      }

      if (houseId && houseData.roomsDetails) {
        // Clear existing rooms for house and re-insert
        await supabase.from('rooms').delete().eq('house_id', houseId);

        const roomRows = houseData.roomsDetails.map(r => ({
          id: r.id || `rm-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          house_id: houseId,
          user_id: userId || null,
          name: r.name,
          monthly_rent: r.monthlyRent,
          advance_amount: r.advanceAmount !== undefined ? r.advanceAmount : null,
          tenant_name: r.tenantName || null,
          tenant_phone: r.tenantPhone || null,
          tenant_country_code: r.tenantCountryCode || '+91',
          tenant_address_proof_type: r.tenantAddressProofType || null,
          tenant_address_proof_url: r.tenantAddressProofFile?.fileData || null,
        }));

        if (roomRows.length > 0) {
          await supabase.from('rooms').insert(roomRows);
        }
      }

      await this.fetchHouses();
      return localHouse;
    } catch (err) {
      console.warn('Supabase save house error:', err);
      return localHouse;
    }
  },

  async deleteHouse(houseId: string): Promise<void> {
    storageService.deleteHouse(houseId);

    if (!isSupabaseConfigured()) return;

    try {
      await supabase.from('houses').delete().eq('id', houseId);
    } catch (err) {
      console.warn('Supabase delete house error:', err);
    }
  },

  async fetchPayments(): Promise<Payment[]> {
    if (!isSupabaseConfigured()) {
      return storageService.getPayments();
    }

    try {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .order('payment_date', { ascending: false });

      if (error) throw error;
      if (!data) return storageService.getPayments();

      const result: Payment[] = data.map(p => ({
        id: p.id,
        houseId: p.house_id,
        room: p.room_name,
        amount: Number(p.amount) || 0,
        paymentDate: p.payment_date,
        paymentMode: p.payment_mode,
        status: p.status,
        notes: p.notes,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
      }));

      storageService.savePayments(result);
      return result;
    } catch (err) {
      console.warn('Supabase fetch payments error, falling back to local cache:', err);
      return storageService.getPayments();
    }
  },

  async savePayment(paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<Payment> {
    const localPayment = storageService.addOrUpdatePayment(paymentData);

    if (!isSupabaseConfigured()) {
      return localPayment;
    }

    try {
      const { data: authData } = await supabase.auth.getUser();
      const userId = authData?.user?.id;

      const nowIso = new Date().toISOString();
      const pId = paymentData.id || localPayment.id;

      const row: any = {
        id: pId,
        house_id: paymentData.houseId,
        user_id: userId || null,
        room_name: paymentData.room || null,
        amount: paymentData.amount,
        payment_date: paymentData.paymentDate,
        payment_mode: paymentData.paymentMode,
        status: paymentData.status,
        notes: paymentData.notes || null,
        updated_at: nowIso,
      };

      const { error } = await supabase.from('payments').upsert(row);
      if (error) throw error;

      await this.fetchPayments();
      return localPayment;
    } catch (err) {
      console.warn('Supabase save payment error:', err);
      return localPayment;
    }
  },

  async deletePayment(paymentId: string): Promise<void> {
    storageService.deletePayment(paymentId);

    if (!isSupabaseConfigured()) return;

    try {
      await supabase.from('payments').delete().eq('id', paymentId);
    } catch (err) {
      console.warn('Supabase delete payment error:', err);
    }
  },
};
