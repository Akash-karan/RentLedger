import { isSupabaseConfigured, supabase } from './supabaseClient';

export interface InviteEmailResult {
  sent: boolean;
  error?: string;
}

class EmailService {
  /**
   * Asks the `send-invite-email` edge function to notify the invitee of a share.
   * The function re-checks ownership server-side; the browser never holds an email API key.
   */
  public async sendShareInviteEmail(shareId: string): Promise<InviteEmailResult> {
    if (!isSupabaseConfigured()) {
      return { sent: false, error: 'Email delivery is not configured.' };
    }

    try {
      const { data, error } = await supabase.functions.invoke('send-invite-email', {
        body: { shareId },
      });

      if (error) {
        let message = 'The invite email could not be sent.';
        const context = (error as { context?: Response }).context;
        if (context && typeof context.json === 'function') {
          const body = await context.json().catch(() => null);
          if (body && typeof body.error === 'string') message = body.error;
        }
        return { sent: false, error: message };
      }

      return { sent: Boolean(data?.sent) };
    } catch {
      return { sent: false, error: 'The invite email could not be sent.' };
    }
  }
}

export const emailService = new EmailService();
