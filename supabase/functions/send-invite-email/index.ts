// Supabase Edge Function: sends the "a property was shared with you" email.
//
// Sends through Gmail SMTP (free). Uses Deno-native SMTP (denomailer) for Edge reliability.
//
// Required secrets:
//   SMTP_USER, SMTP_PASS, APP_URL
// Optional:
//   SMTP_HOST (default smtp.gmail.com), SMTP_FROM_NAME, ALLOWED_ORIGINS

import { createClient } from 'npm:@supabase/supabase-js@2';
import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts';

const MAX_INVITES_PER_HOUR = 30;

const allowedOrigins = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function corsHeaders(origin: string | null): Record<string, string> {
  // Reflect a known allowed origin; if the list is empty, allow the caller origin (or *).
  let allowOrigin = '*';
  if (origin) {
    if (allowedOrigins.length === 0 || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
      allowOrigin = origin;
    } else {
      allowOrigin = allowedOrigins[0];
    }
  } else if (allowedOrigins.length > 0) {
    allowOrigin = allowedOrigins[0];
  }
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildEmail(
  ownerName: string,
  ownerEmail: string,
  houseName: string,
  role: string,
  toEmail: string,
  appUrl: string,
) {
  const roleLabel = role === 'editor' ? 'Editor (can view and edit)' : 'Viewer (read-only)';
  const who = ownerName.trim() || ownerEmail;
  const o = escapeHtml(who);
  const h = escapeHtml(houseName);
  const t = escapeHtml(toEmail);
  const u = escapeHtml(appUrl);

  const html = `
  <div style="font-family: Arial, Helvetica, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e4e4e7; border-radius: 16px; background-color: #ffffff;">
    <h2 style="color: #09090b; margin-top: 0; font-size: 20px; font-weight: 700;">You're invited to a shared property</h2>
    <p style="color: #52525b; font-size: 14px; line-height: 1.5;"><strong>${o}</strong> has invited you to access a shared property on Rento.</p>
    <div style="background-color: #fafafa; padding: 16px; border-radius: 12px; margin: 20px 0; border: 1px solid #e4e4e7;">
      <p style="margin: 0; font-size: 13px; color: #3f3f46;"><strong>Property:</strong> ${h}</p>
      <p style="margin: 6px 0 0 0; font-size: 13px; color: #3f3f46;"><strong>Access:</strong> ${roleLabel}</p>
      <p style="margin: 6px 0 0 0; font-size: 13px; color: #3f3f46;"><strong>Sign in with:</strong> ${t}</p>
    </div>
    <p style="color: #52525b; font-size: 14px; line-height: 1.5;">Open Rento, sign in or create an account with the email above, and verify it. The shared property will appear on your dashboard.</p>
    <div style="margin-top: 24px;">
      <a href="${u}" style="background-color: #09090b; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 700; font-size: 14px; display: inline-block;">Open Rento</a>
    </div>
    <hr style="border: none; border-top: 1px solid #e4e4e7; margin-top: 30px;" />
    <p style="color: #a1a1aa; font-size: 12px; margin: 0;">If you were not expecting this, you can ignore this email.</p>
  </div>`;

  const text = `${who} has invited you to access a shared property on Rento.\n\nProperty: ${houseName}\nAccess: ${roleLabel}\nSign in with: ${toEmail}\n\nOpen ${appUrl}, sign in or create an account with this email, and verify it. The property will appear on your dashboard.`;

  return { html, text, subject: `${who} invited you to a shared property on Rento` };
}

Deno.serve(async (req) => {
  const headers = { ...corsHeaders(req.headers.get('Origin')), 'Content-Type': 'application/json' };
  const reply = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers });

  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return reply(405, { error: 'Method not allowed' });

  // Gmail App Passwords are often copied with spaces; strip them.
  const smtpUser = (Deno.env.get('SMTP_USER') ?? '').trim();
  const smtpPass = (Deno.env.get('SMTP_PASS') ?? '').replace(/\s+/g, '');
  const appUrl = (Deno.env.get('APP_URL') ?? '').trim().replace(/\/$/, '');
  if (!smtpUser || !smtpPass || !appUrl) {
    console.error('send-invite-email: missing SMTP_USER, SMTP_PASS or APP_URL secret');
    return reply(503, { error: 'Email delivery is not configured. Set SMTP_USER, SMTP_PASS and APP_URL.' });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return reply(401, { error: 'Not signed in.' });

  let shareId: unknown;
  let force = false;
  try {
    const body = await req.json();
    shareId = body?.shareId;
    force = Boolean(body?.force);
  } catch {
    return reply(400, { error: 'Invalid request body.' });
  }
  if (typeof shareId !== 'string' || !/^[0-9a-f-]{36}$/i.test(shareId)) {
    return reply(400, { error: 'Invalid share id.' });
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser(authHeader.slice(7));
  const user = userData?.user;
  if (userError || !user) return reply(401, { error: 'Session expired. Please sign in again.' });
  if (!user.email_confirmed_at) return reply(403, { error: 'Verify your email before sharing properties.' });

  const { data: share, error: shareError } = await supabase
    .from('property_shares')
    .select('id, owner_user_id, owner_email, shared_with_email, role, created_at, houses(name)')
    .eq('id', shareId)
    .maybeSingle();

  if (shareError) {
    console.error('send-invite-email: share lookup failed', shareError);
    return reply(500, { error: 'Could not load the share.' });
  }
  if (!share || share.owner_user_id !== user.id) return reply(404, { error: 'Share not found.' });

  const { count, error: countError } = await supabase
    .from('property_shares')
    .select('id', { count: 'exact', head: true })
    .eq('owner_user_id', user.id)
    .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString());
  if (!countError && (count ?? 0) > MAX_INVITES_PER_HOUR && !force) {
    return reply(429, { error: 'Too many invites sent. Please try again later.' });
  }

  const house = Array.isArray(share.houses) ? share.houses[0] : share.houses;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const ownerName =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    '';

  const { html, text, subject } = buildEmail(
    ownerName,
    share.owner_email ?? user.email ?? 'A Rento user',
    house?.name ?? 'a property',
    share.role,
    share.shared_with_email,
    appUrl,
  );

  const fromName = (Deno.env.get('SMTP_FROM_NAME') ?? 'Rento').replace(/["<>\r\n]/g, '');
  const client = new SMTPClient({
    connection: {
      hostname: Deno.env.get('SMTP_HOST') ?? 'smtp.gmail.com',
      port: 465,
      tls: true,
      auth: {
        username: smtpUser,
        password: smtpPass,
      },
    },
  });

  try {
    await client.send({
      from: `${fromName} <${smtpUser}>`,
      to: share.shared_with_email,
      replyTo: share.owner_email ?? user.email ?? undefined,
      subject,
      content: text,
      html,
    });
  } catch (err) {
    console.error('send-invite-email: SMTP error', err);
    const detail = err instanceof Error ? err.message : String(err);
    return reply(502, {
      error: 'The email could not be sent. Check Gmail App Password / SMTP settings.',
      detail,
    });
  } finally {
    try {
      await client.close();
    } catch {
      /* ignore */
    }
  }

  return reply(200, { sent: true, to: share.shared_with_email });
});
