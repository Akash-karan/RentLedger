import React, { useState } from 'react';
import { X, Send, Eye, Edit3, UserPlus, AlertCircle } from 'lucide-react';
import { House, ShareRole } from '../../types';
import { ModalPortal } from '../Common/ModalPortal';
import { toast } from '../Common/Toast';
import { shareService } from '../../services/shareService';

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
    if (!inviteeEmail.trim()) {
      setError('Please enter the email ID of the person to share with.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await shareService.addDirectShare({
        ownerId: currentUser.id,
        ownerEmail: currentUser.email,
        inviteeEmail: inviteeEmail.trim(),
        houseId: targetHouse.id,
        houseName: targetHouse.name,
        role,
      });

      toast.show('Invite sent successfully');
      onSuccess('Invite sent successfully');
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
      <div className="modal-overlay animate-fadeIn">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-scaleUp">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center shadow-md">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-outfit text-base font-bold text-slate-900 dark:text-white">
                  Property Collaboration
                </h2>
                <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium">
                  Grant team access to manage {targetHouse.name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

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
                  className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                    role === 'viewer'
                      ? 'border-slate-900 dark:border-white bg-slate-900/5 dark:bg-white/5 ring-1 ring-slate-900 dark:ring-white'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:bg-slate-50 dark:hover:bg-zinc-800/40'
                  }`}
                >
                  <div className="flex items-center space-x-2 mb-1">
                    <Eye className="w-4 h-4 text-slate-700 dark:text-zinc-300" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Viewer</span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 leading-tight">
                    Read-only access
                  </p>
                </div>

                {/* Editor */}
                <div
                  onClick={() => setRole('editor')}
                  className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                    role === 'editor'
                      ? 'border-slate-900 dark:border-white bg-slate-900/5 dark:bg-white/5 ring-1 ring-slate-900 dark:ring-white'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:bg-slate-50 dark:hover:bg-zinc-800/40'
                  }`}
                >
                  <div className="flex items-center space-x-2 mb-1">
                    <Edit3 className="w-4 h-4 text-slate-700 dark:text-zinc-300" />
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Editor</span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 leading-tight">
                    Read + Write access
                  </p>
                </div>
              </div>
            </div>

            {/* Invite Action Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading || !inviteeEmail.trim()}
                className="btn-primary w-full py-3 text-xs font-bold shadow-md cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{loading ? 'Sending Invite...' : 'Send Invite'}</span>
              </button>
            </div>

          </form>

        </div>
      </div>
    </ModalPortal>
  );
};
