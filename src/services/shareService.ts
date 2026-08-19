import { PropertyInvite, PropertyShare, ShareRole } from '../types';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { emailService } from './emailService';

const LOCAL_STORAGE_KEYS = {
  INVITES: 'rentledger_property_invites_v1',
  SHARES: 'rentledger_property_shares_v1',
};

class ShareService {
  // Helper to generate unique invite token
  private generateToken(): string {
    return 'inv_' + Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
  }

  // --- Local Storage Helpers ---
  private getLocalInvites(): PropertyInvite[] {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_KEYS.INVITES);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  private saveLocalInvites(invites: PropertyInvite[]): void {
    localStorage.setItem(LOCAL_STORAGE_KEYS.INVITES, JSON.stringify(invites));
  }

  private getLocalShares(): PropertyShare[] {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_KEYS.SHARES);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  private saveLocalShares(shares: PropertyShare[]): void {
    localStorage.setItem(LOCAL_STORAGE_KEYS.SHARES, JSON.stringify(shares));
  }

  // --- Public API ---

  /**
   * Create a property invite for 1 or more houses
   */
  public async createInvite(params: {
    ownerId: string;
    ownerEmail: string;
    inviteeEmail: string;
    houseIds: string[];
    houseNames: string[];
    role: ShareRole;
  }): Promise<{ invite: PropertyInvite; shareUrl: string }> {
    const token = this.generateToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const inviteData: PropertyInvite = {
      id: `inv-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      token,
      ownerId: params.ownerId,
      ownerEmail: params.ownerEmail,
      inviteeEmail: params.inviteeEmail.trim().toLowerCase(),
      houseIds: params.houseIds,
      houseNames: params.houseNames,
      role: params.role,
      status: 'pending',
      createdAt: now.toISOString(),
      expiresAt,
    };

    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase.from('property_invites').insert({
          token: inviteData.token,
          owner_id: inviteData.ownerId,
          owner_email: inviteData.ownerEmail,
          invitee_email: inviteData.inviteeEmail,
          house_ids: inviteData.houseIds,
          role: inviteData.role,
          status: 'pending',
          created_at: inviteData.createdAt,
          expires_at: inviteData.expiresAt,
        }).select().single();

        if (error) console.warn('Supabase invite insert warning:', error);
        if (data) inviteData.id = data.id;
      } catch (err) {
        console.warn('Failed to insert invite in Supabase:', err);
      }
    }

    // Always cache locally
    const localInvites = this.getLocalInvites();
    localInvites.push(inviteData);
    this.saveLocalInvites(localInvites);

    const shareUrl = `${window.location.origin}/?invite_token=${inviteData.token}`;
    return { invite: inviteData, shareUrl };
  }

  /**
   * Fetch invite by token
   */
  public async getInviteByToken(token: string): Promise<PropertyInvite | null> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('property_invites')
          .select('*')
          .eq('token', token)
          .single();

        if (!error && data) {
          return {
            id: data.id,
            token: data.token,
            ownerId: data.owner_id,
            ownerEmail: data.owner_email,
            inviteeEmail: data.invitee_email,
            houseIds: data.house_ids || [],
            role: data.role as ShareRole,
            status: data.status,
            createdAt: data.created_at,
            expiresAt: data.expires_at,
          };
        }
      } catch (err) {
        console.warn('Error fetching invite token from Supabase:', err);
      }
    }

    const localInvites = this.getLocalInvites();
    return localInvites.find(i => i.token === token) || null;
  }

  /**
   * Accept an invite and grant scoped property shares
   */
  public async acceptInvite(params: {
    token: string;
    currentUser: { id: string; email: string };
  }): Promise<{ success: boolean; message: string; houseIds: string[] }> {
    const invite = await this.getInviteByToken(params.token);

    if (!invite) {
      return { success: false, message: 'Invalid or expired invite token.', houseIds: [] };
    }

    if (invite.status === 'revoked') {
      return { success: false, message: 'This invite was revoked by the property owner.', houseIds: [] };
    }

    const now = new Date();
    if (new Date(invite.expiresAt) < now) {
      return { success: false, message: 'This invite link has expired.', houseIds: [] };
    }

    // Create property shares for each house in invite
    const createdShares: PropertyShare[] = [];

    for (const houseId of invite.houseIds) {
      const shareRow: PropertyShare = {
        id: `sh-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
        inviteId: invite.id,
        houseId,
        sharedWithUserId: params.currentUser.id,
        sharedWithEmail: params.currentUser.email.toLowerCase(),
        ownerUserId: invite.ownerId,
        ownerEmail: invite.ownerEmail,
        role: invite.role,
        createdAt: now.toISOString(),
      };

      if (isSupabaseConfigured()) {
        try {
          await supabase.from('property_shares').upsert({
            invite_id: invite.id,
            house_id: houseId,
            shared_with_user_id: params.currentUser.id,
            shared_with_email: params.currentUser.email.toLowerCase(),
            owner_user_id: invite.ownerId,
            owner_email: invite.ownerEmail,
            role: invite.role,
            created_at: shareRow.createdAt,
          }, { onConflict: 'house_id, shared_with_user_id' });
        } catch (err) {
          console.warn('Supabase share upsert warning:', err);
        }
      }

      createdShares.push(shareRow);
    }

    // Update invite status to accepted
    if (isSupabaseConfigured()) {
      try {
        await supabase
          .from('property_invites')
          .update({ status: 'accepted' })
          .eq('id', invite.id);
      } catch (err) {
        console.warn('Failed to mark invite accepted:', err);
      }
    }

    // Update local storage
    const localInvites = this.getLocalInvites();
    const invIdx = localInvites.findIndex(i => i.id === invite.id || i.token === invite.token);
    if (invIdx !== -1) {
      localInvites[invIdx].status = 'accepted';
      this.saveLocalInvites(localInvites);
    }

    const localShares = this.getLocalShares();
    createdShares.forEach(s => {
      if (!localShares.some(existing => existing.houseId === s.houseId && existing.sharedWithUserId === s.sharedWithUserId)) {
        localShares.push(s);
      }
    });
    this.saveLocalShares(localShares);

    return {
      success: true,
      message: `Successfully accepted property share access (${invite.role === 'editor' ? 'Editor - Full Edit' : 'Viewer - Read Only'}).`,
      houseIds: invite.houseIds,
    };
  }

  /**
   * Directly grant property share access by email (no link/token required).
   * Resolves access immediately for existing accounts or automatically upon future sign-up with that email.
   */
  public async addDirectShare(params: {
    ownerId: string;
    ownerEmail: string;
    inviteeEmail: string;
    houseId: string;
    houseName: string;
    role: ShareRole;
  }): Promise<{ success: boolean; message: string }> {
    const cleanEmail = params.inviteeEmail.trim().toLowerCase();
    const now = new Date().toISOString();

    const shareRow: PropertyShare = {
      id: `sh-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      inviteId: 'direct',
      houseId: params.houseId,
      sharedWithUserId: '',
      sharedWithEmail: cleanEmail,
      ownerUserId: params.ownerId,
      ownerEmail: params.ownerEmail,
      role: params.role,
      createdAt: now,
    };

    if (isSupabaseConfigured()) {
      try {
        await supabase.from('property_shares').upsert({
          house_id: params.houseId,
          shared_with_email: cleanEmail,
          owner_user_id: params.ownerId,
          owner_email: params.ownerEmail,
          role: params.role,
          created_at: now,
        }, { onConflict: 'house_id, shared_with_email' });
      } catch (err) {
        console.warn('Supabase direct share upsert warning:', err);
      }
    }

    // Always update local cache
    const localShares = this.getLocalShares();
    const existingIdx = localShares.findIndex(s => s.houseId === params.houseId && s.sharedWithEmail?.toLowerCase() === cleanEmail);
    if (existingIdx !== -1) {
      localShares[existingIdx].role = params.role;
    } else {
      localShares.push(shareRow);
    }
    this.saveLocalShares(localShares);

    // Automatically send transactional invite email directly from backend/service
    const emailResult = await emailService.sendPropertyInviteEmail({
      toEmail: cleanEmail,
      ownerEmail: params.ownerEmail,
      houseName: params.houseName,
      role: params.role,
    });

    if (!emailResult.success) {
      throw new Error(emailResult.message || 'Failed to send invite email.');
    }

    return {
      success: true,
      message: `Invite sent to ${cleanEmail} (${params.role === 'editor' ? 'Editor' : 'Viewer'})!`,
    };
  }

  /**
   * Syncs any pending invite or share records matching the user's email upon signup/login.
   * Automatically attaches shared properties to their account immediately.
   */
  public async syncPendingInvitesForUser(userId: string, userEmail: string): Promise<void> {
    if (!userEmail) return;
    const cleanEmail = userEmail.trim().toLowerCase();

    if (isSupabaseConfigured()) {
      try {
        // 1. Link existing property_shares matching shared_with_email to shared_with_user_id
        await supabase
          .from('property_shares')
          .update({ shared_with_user_id: userId })
          .eq('shared_with_email', cleanEmail);

        // 2. Check pending property_invites for userEmail and convert to shares
        const { data: pendingInvites } = await supabase
          .from('property_invites')
          .select('*')
          .eq('invitee_email', cleanEmail)
          .eq('status', 'pending');

        if (pendingInvites && pendingInvites.length > 0) {
          for (const inv of pendingInvites) {
            for (const hId of (inv.house_ids || [])) {
              await supabase.from('property_shares').upsert({
                invite_id: inv.id,
                house_id: hId,
                shared_with_user_id: userId,
                shared_with_email: cleanEmail,
                owner_user_id: inv.owner_id,
                owner_email: inv.owner_email,
                role: inv.role,
                created_at: new Date().toISOString(),
              }, { onConflict: 'house_id, shared_with_user_id' });
            }

            await supabase
              .from('property_invites')
              .update({ status: 'accepted' })
              .eq('id', inv.id);
          }
        }
      } catch (err) {
        console.warn('Error syncing pending invites in Supabase:', err);
      }
    }

    // Update local storage shares
    const localShares = this.getLocalShares();
    let updated = false;
    localShares.forEach(s => {
      if (s.sharedWithEmail?.toLowerCase() === cleanEmail && (!s.sharedWithUserId || s.sharedWithUserId !== userId)) {
        s.sharedWithUserId = userId;
        updated = true;
      }
    });
    if (updated) {
      this.saveLocalShares(localShares);
    }
  }

  /**
   * Get all active property shares for a user (incoming + outgoing) matched by userId or email
   */
  public async getSharesForUser(userId: string, userEmail?: string): Promise<PropertyShare[]> {
    const cleanEmail = userEmail?.trim().toLowerCase();

    if (isSupabaseConfigured()) {
      try {
        let query = supabase.from('property_shares').select('*');
        if (cleanEmail) {
          query = query.or(`shared_with_user_id.eq.${userId},owner_user_id.eq.${userId},shared_with_email.eq.${cleanEmail}`);
        } else {
          query = query.or(`shared_with_user_id.eq.${userId},owner_user_id.eq.${userId}`);
        }
        const { data, error } = await query;

        if (!error && data) {
          return data.map(s => ({
            id: s.id,
            inviteId: s.invite_id || 'direct',
            houseId: s.house_id,
            sharedWithUserId: s.shared_with_user_id || '',
            sharedWithEmail: s.shared_with_email,
            ownerUserId: s.owner_user_id,
            ownerEmail: s.owner_email,
            role: s.role as ShareRole,
            createdAt: s.created_at,
          }));
        }
      } catch (err) {
        console.warn('Failed to fetch shares from Supabase:', err);
      }
    }

    const localShares = this.getLocalShares();
    return localShares.filter(s => 
      s.sharedWithUserId === userId || 
      s.ownerUserId === userId || 
      (cleanEmail && s.sharedWithEmail?.toLowerCase() === cleanEmail)
    );
  }

  /**
   * Get pending invites created by property owner
   */
  public async getPendingInvites(ownerId: string): Promise<PropertyInvite[]> {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('property_invites')
          .select('*')
          .eq('owner_id', ownerId)
          .eq('status', 'pending');

        if (!error && data) {
          return data.map(d => ({
            id: d.id,
            token: d.token,
            ownerId: d.owner_id,
            ownerEmail: d.owner_email,
            inviteeEmail: d.invitee_email,
            houseIds: d.house_ids || [],
            role: d.role as ShareRole,
            status: d.status,
            createdAt: d.created_at,
            expiresAt: d.expires_at,
          }));
        }
      } catch (err) {
        console.warn('Failed to fetch pending invites from Supabase:', err);
      }
    }

    const localInvites = this.getLocalInvites();
    return localInvites.filter(i => i.ownerId === ownerId && i.status === 'pending');
  }

  /**
   * Revoke a shared access record
   */
  public async revokeShare(shareId: string): Promise<boolean> {
    if (isSupabaseConfigured()) {
      try {
        await supabase.from('property_shares').delete().eq('id', shareId);
      } catch (err) {
        console.warn('Failed to delete share in Supabase:', err);
      }
    }

    const localShares = this.getLocalShares().filter(s => s.id !== shareId);
    this.saveLocalShares(localShares);
    return true;
  }

  /**
   * Revoke a pending invite
   */
  public async revokeInvite(inviteId: string): Promise<boolean> {
    if (isSupabaseConfigured()) {
      try {
        await supabase.from('property_invites').update({ status: 'revoked' }).eq('id', inviteId);
      } catch (err) {
        console.warn('Failed to revoke invite in Supabase:', err);
      }
    }

    const localInvites = this.getLocalInvites();
    const idx = localInvites.findIndex(i => i.id === inviteId);
    if (idx !== -1) {
      localInvites[idx].status = 'revoked';
      this.saveLocalInvites(localInvites);
    }
    return true;
  }

  /**
   * Trigger mail notification when a shared property is updated
   */
  public notifyShareActivity(params: {
    houseId: string;
    houseName: string;
    action: string;
    performerEmail: string;
  }): void {
    const shares = this.getLocalShares().filter(s => s.houseId === params.houseId);
    if (shares.length === 0) return;

    shares.forEach(s => {
      const recipientEmail = s.sharedWithEmail === params.performerEmail ? s.ownerEmail : s.sharedWithEmail;
      if (!recipientEmail) return;

      console.log(`[RentLedger Notification] Scoped Activity on ${params.houseName}: "${params.action}" by ${params.performerEmail} -> Notify ${recipientEmail}`);
    });
  }
}

export const shareService = new ShareService();
