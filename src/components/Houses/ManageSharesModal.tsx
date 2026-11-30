import React, { useState, useEffect, useMemo } from 'react';
import { X, Trash2, LogOut, ChevronDown, Home } from 'lucide-react';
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

interface PropertyShareGroup {
  houseId: string;
  houseName: string;
  shares: PropertyShare[];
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
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [expandInitialized, setExpandInitialized] = useState(false);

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
      setExpandInitialized(false);
      setExpandedIds(new Set());
      loadSharesData();
    }
  }, [isOpen]);

  const houseNameMap = useMemo(() => new Map(houses.map((h) => [h.id, h.name])), [houses]);

  const groups = useMemo<PropertyShareGroup[]>(() => {
    const byHouse = new Map<string, PropertyShare[]>();
    for (const share of shares) {
      const list = byHouse.get(share.houseId) ?? [];
      list.push(share);
      byHouse.set(share.houseId, list);
    }

    return Array.from(byHouse.entries())
      .map(([houseId, houseShares]) => ({
        houseId,
        houseName: houseNameMap.get(houseId) || 'Property',
        shares: houseShares.slice().sort((a, b) => a.sharedWithEmail.localeCompare(b.sharedWithEmail)),
      }))
      .sort((a, b) => a.houseName.localeCompare(b.houseName));
  }, [shares, houseNameMap]);

  useEffect(() => {
    if (!isOpen || expandInitialized || groups.length === 0) return;
    // Expand the first property by default so the list stays scannable.
    setExpandedIds(new Set([groups[0].houseId]));
    setExpandInitialized(true);
  }, [isOpen, expandInitialized, groups]);

  if (!isOpen) return null;

  const toggleGroup = (houseId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(houseId)) next.delete(houseId);
      else next.add(houseId);
      return next;
    });
  };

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
          <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
            <h2 className="font-outfit text-lg font-bold text-slate-900 dark:text-white">
              Shared Access
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-6 space-y-3 overflow-y-auto flex-1">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400 font-medium">
                Loading shared access...
              </div>
            ) : error ? (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center justify-between gap-3">
                <span>{error}</span>
                <button type="button" onClick={loadSharesData} className="underline cursor-pointer shrink-0">
                  Retry
                </button>
              </div>
            ) : groups.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/50 border border-slate-200/80 dark:border-zinc-800 text-xs text-slate-400 text-center font-medium">
                No shared properties yet. Invite someone from a property card to get started.
              </div>
            ) : (
              <div className="space-y-2">
                {groups.map((group) => {
                  const isExpanded = expandedIds.has(group.houseId);
                  const panelId = `share-group-${group.houseId}`;
                  const memberLabel = group.shares.length === 1 ? '1 person' : `${group.shares.length} people`;

                  return (
                    <div
                      key={group.houseId}
                      className="rounded-2xl border border-slate-200/80 dark:border-zinc-800 overflow-hidden bg-slate-50/80 dark:bg-zinc-900/40"
                    >
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.houseId)}
                        aria-expanded={isExpanded}
                        aria-controls={panelId}
                        className="w-full flex items-center gap-3 px-3.5 py-3 text-left hover:bg-slate-100/80 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shrink-0">
                          <Home className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-outfit text-sm font-bold text-slate-900 dark:text-white truncate">
                            {group.houseName}
                          </span>
                          <span className="block text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
                            {memberLabel}
                          </span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {isExpanded && (
                        <div id={panelId} className="border-t border-slate-200/80 dark:border-zinc-800 px-2 py-2 space-y-1.5">
                          {group.shares.map((s) => {
                            const isOwner = s.ownerUserId === currentUser.id;
                            return (
                              <div
                                key={s.id}
                                className="flex items-center justify-between gap-3 rounded-xl px-2.5 py-2.5 bg-white dark:bg-[#141414]"
                              >
                                <div className="min-w-0 truncate text-xs space-y-0.5">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="font-semibold text-slate-900 dark:text-white truncate">
                                      {isOwner
                                        ? s.sharedWithEmail
                                        : `Owner: ${s.ownerEmail || 'Property Owner'}`}
                                    </span>
                                    <span className="shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                                      {s.role === 'editor' ? 'Editor' : 'Viewer'}
                                    </span>
                                  </div>
                                  {!isOwner && (
                                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                                      Shared with you
                                    </p>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleRemoveShare(s, isOwner)}
                                  disabled={removingId === s.id}
                                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                                  title={isOwner ? 'Revoke access' : 'Leave shared property'}
                                  aria-label={
                                    isOwner
                                      ? `Revoke access for ${s.sharedWithEmail}`
                                      : 'Leave shared property'
                                  }
                                >
                                  {isOwner ? <Trash2 className="w-4 h-4" /> : <LogOut className="w-4 h-4" />}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </ModalOverlay>
    </ModalPortal>
  );
};
