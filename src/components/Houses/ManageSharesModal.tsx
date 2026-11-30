import React, { useState, useEffect } from 'react';
import { X, Trash2, LogOut } from 'lucide-react';
import { House, PropertyShare } from '../../types';
import { ModalPortal } from '../Common/ModalPortal';
import { ModalOverlay } from '../Common/ModalOverlay';
import { toast } from '../Common/Toast';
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadSharesData = async () => {
    setLoading(true);
    setError(null);
    try {
      setShares(await shareService.getShares());
    } catch (err: any) {
      setError(err.message || 'Could not load collaborators.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadSharesData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const houseNameMap = new Map(houses.map(h => [h.id, h.name]));

  const handleRemoveShare = async (share: PropertyShare, isOwner: boolean) => {
    const prompt = isOwner
      ? `Revoke access for ${share.sharedWithEmail}? They will immediately lose access.`
      : 'Leave this shared property? You will lose access until the owner shares it again.';
    if (!window.confirm(prompt)) return;

    setRemovingId(share.id);
    try {
      await shareService.removeShare(share.id);
      toast.show(isOwner ? 'Access revoked' : 'You left the shared property');
      await loadSharesData();
      onRefresh();
    } catch (err: any) {
      toast.show(err.message || 'Could not remove access.', 'error');
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <ModalPortal>
      <ModalOverlay onClose={onClose} className="animate-fadeIn">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-scaleUp">
          
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
            <h2 className="font-outfit text-lg font-bold text-slate-900 dark:text-white">
              Collaborators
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
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400 font-medium">
                Loading access records...
              </div>
            ) : error ? (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center justify-between gap-3">
                <span>{error}</span>
                <button type="button" onClick={loadSharesData} className="underline cursor-pointer shrink-0">
                  Retry
                </button>
              </div>
            ) : (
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
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-200/80 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300">
                                {s.role === 'editor' ? 'Editor' : 'Viewer'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                              Access to <strong>{houseName}</strong>
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemoveShare(s, isOwner)}
                            disabled={removingId === s.id}
                            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                            title={isOwner ? 'Revoke access' : 'Leave shared property'}
                            aria-label={isOwner ? `Revoke access for ${s.sharedWithEmail}` : 'Leave shared property'}
                          >
                            {isOwner ? <Trash2 className="w-4 h-4" /> : <LogOut className="w-4 h-4" />}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

        </div>
      </ModalOverlay>
    </ModalPortal>
  );
};
