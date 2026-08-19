import React, { useState, useEffect } from 'react';
import { CheckCircle2, Shield, Eye, Edit3, Building2, AlertCircle } from 'lucide-react';
import { PropertyInvite } from '../../types';
import { ModalPortal } from '../Common/ModalPortal';
import { shareService } from '../../services/shareService';

interface AcceptInviteModalProps {
  isOpen: boolean;
  token: string | null;
  currentUser: { id: string; email: string } | null;
  onOpenAuth: () => void;
  onAcceptSuccess: (msg: string) => void;
  onClose: () => void;
}

export const AcceptInviteModal: React.FC<AcceptInviteModalProps> = ({
  isOpen,
  token,
  currentUser,
  onOpenAuth,
  onAcceptSuccess,
  onClose,
}) => {
  const [invite, setInvite] = useState<PropertyInvite | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && token) {
      setLoading(true);
      setError(null);
      shareService.getInviteByToken(token).then(inv => {
        setInvite(inv);
        if (!inv) {
          setError('Invite token not found or invalid.');
        } else if (inv.status === 'revoked') {
          setError('This property invite link has been revoked by the owner.');
        } else if (new Date(inv.expiresAt) < new Date()) {
          setError('This property invite link has expired.');
        }
        setLoading(false);
      });
    }
  }, [isOpen, token]);

  if (!isOpen || !token) return null;

  const handleAccept = async () => {
    if (!currentUser) {
      onOpenAuth();
      return;
    }

    setAccepting(true);
    setError(null);

    const res = await shareService.acceptInvite({
      token,
      currentUser,
    });

    setAccepting(false);

    if (res.success) {
      onAcceptSuccess(res.message);
      onClose();
      // Remove invite_token from URL
      window.history.replaceState({}, document.title, window.location.pathname);
    } else {
      setError(res.message);
    }
  };

  return (
    <ModalPortal>
      <div className="modal-overlay animate-fadeIn">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-scaleUp">
          
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-zinc-950 mx-auto flex items-center justify-center shadow-md">
              <Building2 className="w-6 h-6" />
            </div>
            <h2 className="font-outfit text-xl font-extrabold text-slate-900 dark:text-white">
              Property Invitation
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
              You have been invited to collaborate on RentLedger properties
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="p-6 text-center text-xs text-slate-400 font-medium">
              Validating invite token...
            </div>
          ) : invite && !error ? (
            <div className="space-y-4 pt-1">
              
              {/* Invite Info Card */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800 space-y-2 text-xs">
                <div>
                  <span className="text-slate-400 font-medium">Property Owner:</span>
                  <p className="font-bold text-slate-900 dark:text-white">{invite.ownerEmail}</p>
                </div>

                <div>
                  <span className="text-slate-400 font-medium">Assigned Role:</span>
                  <div className="flex items-center space-x-1.5 mt-0.5">
                    {invite.role === 'editor' ? (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center space-x-1">
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Editor (Read + Write)</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-200/80 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 flex items-center space-x-1">
                        <Eye className="w-3.5 h-3.5" />
                        <span>Viewer (Read-Only)</span>
                      </span>
                    )}
                  </div>
                </div>

                {invite.houseNames && invite.houseNames.length > 0 && (
                  <div>
                    <span className="text-slate-400 font-medium">Included Properties:</span>
                    <p className="font-semibold text-slate-800 dark:text-zinc-200">
                      {invite.houseNames.join(', ')}
                    </p>
                  </div>
                )}
              </div>

              {!currentUser ? (
                <div className="space-y-2">
                  <p className="text-xs text-amber-600 dark:text-amber-400 text-center font-medium">
                    Please sign in or register to accept this invite.
                  </p>
                  <button
                    onClick={onOpenAuth}
                    className="btn-primary w-full py-3 text-xs font-bold"
                  >
                    Sign In / Register to Accept
                  </button>
                </div>
              ) : (
                <div className="space-y-2 pt-1">
                  <button
                    onClick={handleAccept}
                    disabled={accepting}
                    className="btn-primary w-full py-3 text-xs font-bold flex items-center justify-center space-x-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>{accepting ? 'Accepting Invite...' : 'Accept Property Access'}</span>
                  </button>
                  <button
                    onClick={onClose}
                    className="w-full text-center text-xs font-semibold text-slate-400 hover:text-slate-600 py-1"
                  >
                    Decline for now
                  </button>
                </div>
              )}

            </div>
          ) : null}

        </div>
      </div>
    </ModalPortal>
  );
};
