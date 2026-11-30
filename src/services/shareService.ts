import { PropertyShare, ShareRole } from '../types';
import { supabase, isSupabaseConfigured } from './supabaseClient';
import { emailService } from './emailService';

export const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export interface AddShareResult {
  created: boolean;
  emailSent: boolean;
  emailError?: string;
}

const mapShare = (s: any): PropertyShare => ({
  id: s.id,
  inviteId: s.invite_id || 'direct',
  houseId: s.house_id,
  sharedWithUserId: s.shared_with_user_id || '',
  sharedWithEmail: s.shared_with_email,
  ownerUserId: s.owner_user_id,
  ownerEmail: s.owner_email || undefined,
  role: s.role as ShareRole,
  createdAt: s.created_at,
});

class ShareService {
  public isAvailable(): boolean {
    return isSupabaseConfigured();
  }

  /**
   * Grants `inviteeEmail` access to a house owned by `ownerId`.
   * Access works immediately for verified accounts with that email, or as soon as
   * someone signs up and verifies it. Ownership is enforced by RLS.
   */
  public async addShare(params: {
    ownerId: string;
    ownerEmail: string;
    houseId: string;
    inviteeEmail: string;
    role: ShareRole;
  }): Promise<AddShareResult> {
    if (!isSupabaseConfigured()) {
      throw new Error('Sharing needs a cloud account. It is unavailable in offline demo mode.');
    }

    const email = params.inviteeEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email) || email.length > 254) {
      throw new Error('Enter a valid email address.');
    }
    if (email === params.ownerEmail.trim().toLowerCase()) {
      throw new Error('You already own this property.');
    }

    const { data: existing, error: lookupError } = await supabase
      .from('property_shares')
      .select('id, role')
      .eq('house_id', params.houseId)
      .eq('shared_with_email', email)
      .maybeSingle();
    if (lookupError) throw new Error('Could not check existing access. Please try again.');

    if (existing) {
      if (existing.role !== params.role) {
        const { error } = await supabase.from('property_shares').update({ role: params.role }).eq('id', existing.id);
        if (error) throw new Error('Could not update access. Please try again.');
      }
      // Re-send invite email for an existing collaborator (fixes failed first delivery).
      const emailResult = await emailService.sendShareInviteEmail(existing.id, true);
      return {
        created: false,
        emailSent: emailResult.sent,
        emailError: emailResult.error,
      };
    }

    const { data: inserted, error: insertError } = await supabase
      .from('property_shares')
      .insert({
        house_id: params.houseId,
        owner_user_id: params.ownerId,
        shared_with_email: email,
        role: params.role,
      })
      .select('id')
      .single();

    if (insertError || !inserted) {
      if (insertError?.code === '42501') throw new Error('Only the property owner can share this property.');
      throw new Error('Could not share the property. Please try again.');
    }

    const emailResult = await emailService.sendShareInviteEmail(inserted.id, true);
    return { created: true, emailSent: emailResult.sent, emailError: emailResult.error };
  }

  /** Shares the current user owns or has been granted (RLS limits the rows). */
  public async getShares(): Promise<PropertyShare[]> {
    if (!isSupabaseConfigured()) return [];
    const { data, error } = await supabase
      .from('property_shares')
      .select('id, invite_id, house_id, shared_with_user_id, shared_with_email, owner_user_id, owner_email, role, created_at')
      .order('created_at', { ascending: true });
    if (error) throw new Error('Could not load collaborators.');
    return (data || []).map(mapShare);
  }

  /** Owner revokes a collaborator, or a collaborator leaves a shared property. */
  public async removeShare(shareId: string): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const { data, error } = await supabase.from('property_shares').delete().eq('id', shareId).select('id');
    if (error || !data || data.length === 0) {
      throw new Error('Could not remove access. Please try again.');
    }
  }
}

export const shareService = new ShareService();
