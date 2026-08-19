import React, { useState, useEffect } from 'react';
import { X, Users, Trash2, Eye, Edit3, ShieldAlert, Clock, Check } from 'lucide-react';
import { House, PropertyInvite, PropertyShare } from '../../types';
import { ModalPortal } from '../Common/ModalPortal';
import { shareService } from '../../services/shareService';

interface ManageSharesModalProps {
  isOpen: boolean;
  onClose: () => void;
  houses: House[];
  currentUser: { id: string; email: string };
  onRefresh: () => void;
}

export const ManageSharesModal: React.FC<ManageSharesModalProps> = ({
  isOpen,
  onClose,
  houses,
  currentUser,
  onRefresh,
}) => {
  const [shares, setShares] = useState<PropertyShare[]>([]);
  const [invites, setInvites] = useState<PropertyInvite[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSharesData = async () => {
    setLoading(true);
    const fetchedShares = await shareService.getSharesForUser(currentUser.id);
    const fetchedInvites = await shareService.getPendingInvites(currentUser.id);
    setShares(fetchedShares);
    setInvites(fetchedInvites);
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      loadSharesData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const houseNameMap = new Map(houses.map(h => [h.id, h.name]));

  const handleRevokeShare = async (shareId: string) => {
    if (window.confirm('Revoke access for this shared member? They will immediately lose access.')) {
      await shareService.revokeShare(shareId);
      loadSharesData();
      onRefresh();
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    if (window.confirm('Cancel this pending invite?')) {
      await shareService.revokeInvite(inviteId);
      loadSharesData();
      onRefresh();
    }
  };

  return (
    <ModalPortal>
      <div className="modal-overlay animate-fadeIn">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-5 animate-scaleUp">
          
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center shadow-md">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-outfit text-lg font-bold text-slate-900 dark:text-white">
                  Manage Property Access & Shares
                </h2>
                <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium">
                  View active team members, pending invites, and permissions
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

          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400 font-medium">
              Loading access records...
            </div>
          ) : (
            <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-1">
              
              {/* Active Shares Section */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
                  Active Member Shares ({shares.length})
                </h3>

                {shares.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/50 border border-slate-200/80 dark:border-zinc-800 text-xs text-slate-400 text-center font-medium">
                    No active property shares yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {shares.map(s => {
                      const isOwner = s.ownerUserId === currentUser.id;
                      const houseName = houseNameMap.get(s.houseId) || 'Property';

                      return (
                        <div
                          key={s.id}
                          className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800 flex items-center justify-between gap-3"
                        >
                          <div className="truncate text-xs space-y-0.5">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-slate-900 dark:text-white truncate">
                                {isOwner ? s.sharedWithEmail : `Owner: ${s.ownerEmail || 'Property Owner'}`}
                              </span>
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                s.role === 'editor'
                                  ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20'
                                  : 'bg-slate-200/80 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300'
                              }`}>
                                {s.role === 'editor' ? 'Editor' : 'Viewer'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                              Access to <strong>{houseName}</strong>
                            </p>
                          </div>

                          {isOwner && (
                            <button
                              onClick={() => handleRevokeShare(s.id)}
                              className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                              title="Revoke Share"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Pending Invites Section */}
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
                  Pending Invites ({invites.length})
                </h3>

                {invites.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/50 border border-slate-200/80 dark:border-zinc-800 text-xs text-slate-400 text-center font-medium">
                    No pending invitations.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {invites.map(inv => (
                      <div
                        key={inv.id}
                        className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex items-center justify-between gap-3"
                      >
                        <div className="truncate text-xs space-y-0.5">
                          <div className="flex items-center space-x-2">
                            <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span className="font-bold text-slate-900 dark:text-white truncate">
                              {inv.inviteeEmail}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                              {inv.role}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                            Invited for {inv.houseIds.length} property(ies)
                          </p>
                        </div>

                        <button
                          onClick={() => handleRevokeInvite(inv.id)}
                          className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                          title="Cancel Invite"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          )}

        </div>
      </div>
    </ModalPortal>
  );
};
