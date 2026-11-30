import React, { useState } from 'react';
import { X, Eye, Edit3, AlertCircle } from 'lucide-react';
import { House, ShareRole } from '../../types';
import { ModalPortal } from '../Common/ModalPortal';
import { ModalOverlay } from '../Common/ModalOverlay';
import { toast } from '../Common/Toast';
import { shareService, EMAIL_PATTERN } from '../../services/shareService';
import { Button } from '../Common/Button';

interface InvitePropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetHouse: House;
  currentUser: { id: string; email: string };
  onSuccess: (msg: string) => void;
}

export const InvitePropertyModal: React.FC<InvitePropertyModalProps> = ({
  isOpen,
  onClose,
  targetHouse,
  currentUser,
  onSuccess,
}) => {
  const [inviteeEmail, setInviteeEmail] = useState('');
  const [role, setRole] = useState<ShareRole>('viewer');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !targetHouse) return null;

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = inviteeEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(email)) {
      setError('Enter a valid email address.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await shareService.addShare({
        ownerId: currentUser.id,
        ownerEmail: currentUser.email,
        inviteeEmail: email,
        houseId: targetHouse.id,
        role,
      });

      let message: string;
      if (result.emailSent) {
        message = result.created
          ? `Invite emailed to ${email}. Access is ready once they sign in.`
          : `${email} already has access — invite email sent again.`;
        toast.show(message);
      } else if (result.created) {
        message = `Access granted to ${email}, but the invite email failed${result.emailError ? `: ${result.emailError}` : '.'}`;
        toast.show(message, 'error', 8000);
      } else {
        message = result.emailError
          ? `${email} already has access, but the invite email failed: ${result.emailError}`
          : `${email} already has access. Role set to ${role}.`;
        toast.show(message, result.emailError ? 'error' : 'info', 8000);
      }
      onSuccess(message);
      onClose();
      setInviteeEmail('');
    } catch (err: any) {
      setError(err.message || 'Failed to send property invite.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalPortal>
      <ModalOverlay onClose={onClose} className="animate-fadeIn">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-scaleUp">
          
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
            <h2 className="font-outfit text-lg font-bold text-slate-900 dark:text-white">
              Property Collaboration
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Minimal Clean Form */}
            <form onSubmit={handleSendInvite} className="space-y-4">
              
              {/* Invitee Email Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Recipient Email *
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="colleague@example.com"
                  value={inviteeEmail}
                  onChange={(e) => setInviteeEmail(e.target.value)}
                  className="w-full form-control-plain text-xs font-medium"
                />
              </div>

              {/* Role Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-zinc-300 mb-2">
                  Permission Role *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {/* Viewer */}
                  <div
                    onClick={() => setRole('viewer')}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center space-x-3 ${
                      role === 'viewer'
                        ? 'border-slate-900 dark:border-white bg-slate-900/5 dark:bg-white/5 ring-1 ring-slate-900 dark:ring-white'
                        : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:bg-slate-50 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <Eye className="w-4 h-4 text-slate-700 dark:text-zinc-300 shrink-0" />
                    <div className="flex-1 min-w-0 text-left">
                      <span className="block text-xs font-bold text-slate-900 dark:text-white leading-snug">Viewer</span>
                      <span className="block text-[10px] text-slate-500 dark:text-zinc-400 leading-snug">Read-only access</span>
                    </div>
                  </div>

                  {/* Editor */}
                  <div
                    onClick={() => setRole('editor')}
                    className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-center space-x-3 ${
                      role === 'editor'
                        ? 'border-slate-900 dark:border-white bg-slate-900/5 dark:bg-white/5 ring-1 ring-slate-900 dark:ring-white'
                        : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:bg-slate-50 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    <Edit3 className="w-4 h-4 text-slate-700 dark:text-zinc-300 shrink-0" />
                    <div className="flex-1 min-w-0 text-left">
                      <span className="block text-xs font-bold text-slate-900 dark:text-white leading-snug">Editor</span>
                      <span className="block text-[10px] text-slate-500 dark:text-zinc-400 leading-snug">Read + Write access</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Invite Action Button */}
              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={loading || !inviteeEmail.trim()}
                  className="w-full"
                >
                  {loading ? 'Sending Invite...' : 'Send Invite'}
                </Button>
              </div>

            </form>
          </div>

        </div>
      </ModalOverlay>
    </ModalPortal>
  );
};
