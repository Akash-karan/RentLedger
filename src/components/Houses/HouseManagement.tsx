import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  Building2, 
  User, 
  Phone, 
  Edit3, 
  Trash2, 
  ShieldCheck,
  DoorOpen,
  X, 
  AlertTriangle,
  Upload,
  FileText,
  ExternalLink,
  Plus,
  RefreshCw
} from 'lucide-react';
import { House, RoomDetails, AddressProofFile, AddressProofType, CurrencySymbol, getHouseMonthlyRent, isRoomOccupied } from '../../types';
import { PropertyFormView } from './PropertyFormView';
import { formatDueDate } from '../../utils/dateUtils';
import { currencyService } from '../../services/currencyService';
import { ModalPortal } from '../Common/ModalPortal';
import { FileTypeIconGroup, PdfIconSVG, JpgIconSVG, PngIconSVG } from '../Common/FileTypeIcons';
import { CustomSelect } from '../Common/CustomSelect';
import { DocumentViewerModal } from '../Common/DocumentViewerModal';
import { InvitePropertyModal } from './InvitePropertyModal';
import { ManageSharesModal } from './ManageSharesModal';
import { UserPlus, Users, Eye, Shield } from 'lucide-react';

const MasonryCardWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const updateSpan = useCallback(() => {
    if (!cardRef.current) return;
    const height = cardRef.current.getBoundingClientRect().height;
    const rowHeight = 8;
    const rowGap = 16; // 16px for gap-4
    const spans = Math.ceil((height + rowGap) / (rowHeight + rowGap));
    cardRef.current.style.gridRowEnd = `span ${spans}`;
  }, []);

  useEffect(() => {
    updateSpan();
    if (!cardRef.current) return;

    const observer = new ResizeObserver(() => {
      updateSpan();
    });
    observer.observe(cardRef.current);

    return () => observer.disconnect();
  }, [updateSpan]);

  return (
    <div
      ref={cardRef}
      className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-teal-500/30 transition-all duration-200 w-full self-start"
    >
      {children}
    </div>
  );
};

interface HouseManagementProps {
  houses: House[];
  currency: CurrencySymbol;
  currentUser?: { id: string; email: string } | null;
  onAddHouse: (houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onEditHouse: (houseData: House) => void;
  onDeleteHouse: (houseId: string) => void;
  onRecordPayment: (houseId: string) => void;
  onRefreshData?: () => void;
}

export const HouseManagement: React.FC<HouseManagementProps> = ({
  houses,
  currency,
  currentUser,
  onAddHouse,
  onEditHouse,
  onDeleteHouse,
  onRefreshData,
}) => {
  const [isAddingProperty, setIsAddingProperty] = useState(false);
  const [editingHouse, setEditingHouse] = useState<House | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [viewingDocument, setViewingDocument] = useState<AddressProofFile | null>(null);
  const [collaborateHouse, setCollaborateHouse] = useState<House | null>(null);
  const [isManageSharesModalOpen, setIsManageSharesModalOpen] = useState(false);
  const [shareSuccessToast, setShareSuccessToast] = useState<string | null>(null);

  const openAddHouseModal = () => {
    setEditingHouse(null);
    setIsAddingProperty(true);
  };

  const openEditHouseModal = (house: House) => {
    if (house.userRole === 'viewer') return;
    setEditingHouse(house);
    setIsAddingProperty(false);
  };

  if (isAddingProperty || editingHouse) {
    return (
      <PropertyFormView
        initialHouse={editingHouse}
        currency={currency}
        onSaveHouse={(houseData) => {
          if (editingHouse) {
            onEditHouse({
              ...editingHouse,
              ...houseData,
              updatedAt: new Date().toISOString(),
            });
          } else {
            onAddHouse(houseData);
          }
          setEditingHouse(null);
          setIsAddingProperty(false);
        }}
        onCancel={() => {
          setEditingHouse(null);
          setIsAddingProperty(false);
        }}
      />
    );
  }

  const openDocumentPreview = (file: AddressProofFile) => {
    setViewingDocument(file);
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Sticky Header Bar (Title, Subtitle, CTA Button & Share Controls) */}
      <div className="sticky top-16 z-30 bg-slate-50/95 dark:bg-[#0a0a0a]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-zinc-800/80 py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 mb-6 transition-all shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Properties</h1>
            <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5 font-medium">Manage your rental properties, rooms, and team access</p>
          </div>

          <div className="flex items-center space-x-2 shrink-0 self-start sm:self-auto">
            {currentUser && houses.length > 0 && (
              <>
                <button
                  onClick={() => setIsManageSharesModalOpen(true)}
                  className="btn-secondary text-xs py-2.5 px-3.5 flex items-center space-x-1.5 cursor-pointer font-bold"
                  title="Manage Active Shares & Team Access"
                >
                  <Users className="w-4 h-4 text-slate-600 dark:text-zinc-300" />
                  <span className="hidden sm:inline">Manage Shares</span>
                </button>

                <button
                  onClick={() => setCollaborateHouse(houses[0])}
                  className="btn-secondary text-xs py-2.5 px-3.5 flex items-center space-x-1.5 cursor-pointer font-bold"
                  title="Collaborate / Share Access"
                >
                  <UserPlus className="w-4 h-4 text-slate-600 dark:text-zinc-300" />
                  <span>Collaborate</span>
                </button>
              </>
            )}

            <button
              onClick={openAddHouseModal}
              className="btn-primary text-xs py-2.5 px-4 font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Property</span>
            </button>
          </div>
        </div>
      </div>

      {shareSuccessToast && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center justify-between animate-fadeIn">
          <span>{shareSuccessToast}</span>
          <button onClick={() => setShareSuccessToast(null)} className="text-xs hover:underline">Dismiss</button>
        </div>
      )}

      {/* Properties Grid */}
      {houses.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-[#141414] rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-sm">
          <Building2 className="w-12 h-12 mx-auto mb-3 opacity-40 text-slate-400 dark:text-zinc-500 stroke-[1.5]" />
          <h3 className="font-outfit text-lg font-bold text-slate-800 dark:text-zinc-200">No Properties Added Yet</h3>
          <p className="text-sm text-slate-400 dark:text-zinc-500 mt-1 max-w-sm mx-auto font-medium">
            No properties registered in your ledger yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start [grid-auto-rows:8px] [grid-auto-flow:dense]">
          {houses.map((house) => {
            const totalPropertyRent = getHouseMonthlyRent(house);
            const rooms = house.roomsDetails || [];
            const isViewer = house.userRole === 'viewer';
            const isEditor = house.userRole === 'editor';

            return (
              <MasonryCardWrapper key={house.id}>
                <div>
                  {/* Property Header */}
                  <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-zinc-800/60">
                    <div className="flex items-start space-x-3">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-outfit font-bold text-slate-900 dark:text-white text-lg leading-tight">{house.name}</h3>
                          
                          {/* Role Badge */}
                          {isViewer && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center space-x-1">
                              <Eye className="w-3 h-3" />
                              <span>Viewer</span>
                            </span>
                          )}
                          {isEditor && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center space-x-1">
                              <Edit3 className="w-3 h-3" />
                              <span>Editor</span>
                            </span>
                          )}

                          {house.location && house.location !== house.address && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700">
                              {house.location}
                            </span>
                          )}
                        </div>
                        {(house.address || house.location) && (
                          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 font-medium leading-normal">
                            {house.address || house.location}
                          </p>
                        )}
                        <span className="text-xs text-slate-400 dark:text-zinc-500 font-semibold block mt-1">{formatDueDate(house.dueDay)}</span>
                      </div>
                    </div>
                    
                    {/* Actions (Enforce Viewer Read-Only) */}
                    <div className="flex items-center space-x-1 shrink-0">
                      {currentUser && !isViewer && (
                        <button
                          onClick={() => setCollaborateHouse(house)}
                          className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                          title="Collaborate / Share Property Access"
                        >
                          <UserPlus className="w-4 h-4" />
                        </button>
                      )}

                      {!isViewer ? (
                        <>
                          <button
                            onClick={() => openEditHouseModal(house)}
                            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            title="Edit Property Details"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(house.id)}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            title="Delete Property"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <span className="px-2 py-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 rounded-lg" title="Read-Only Access">
                          🔒 Read-Only
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Total Monthly Rental Income Summary */}
                  <div className="mt-4 p-3.5 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
                        Total Monthly Rent Income
                      </span>
                      <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
                        {rooms.length === 0 ? 'No rooms configured' : `${rooms.length} ${rooms.length === 1 ? 'room' : 'rooms'}`}
                      </span>
                    </div>
                    <span className="font-outfit font-extrabold text-slate-900 dark:text-white text-xl">
                      {currencyService.formatCurrency(totalPropertyRent, currency)}
                    </span>
                  </div>

                  {/* Rooms Section Header */}
                  <div className="mt-5 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                      Rooms ({rooms.length})
                    </span>
                  </div>

                  {/* Room Cards List */}
                  <div className="mt-3 space-y-2.5">
                    {rooms.length === 0 ? (
                      <div className="p-4 text-center border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-400 font-medium">
                        No rooms configured. Edit property to add or manage rooms.
                      </div>
                    ) : (
                      rooms.map((rm) => {
                        const isOccupied = isRoomOccupied(rm);
                        const proofLabel = rm.tenantAddressProofType 
                          ? (rm.tenantAddressProofType === 'Other' && rm.tenantAddressProof ? rm.tenantAddressProof : rm.tenantAddressProofType) 
                          : undefined;

                        return (
                          <div key={rm.id} className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/60 dark:border-zinc-800/80 flex items-start justify-between gap-3 text-xs">
                            
                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white">
                                <div className="flex items-center space-x-2">
                                  <span className="text-sm font-outfit">{rm.name}</span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                    isOccupied 
                                      ? 'bg-slate-200 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-300 dark:border-zinc-700' 
                                      : 'bg-slate-100 dark:bg-zinc-900 text-slate-400 dark:text-zinc-500 border border-slate-200 dark:border-zinc-800'
                                  }`}>
                                    {isOccupied ? 'Occupied' : 'Vacant'}
                                  </span>
                                </div>
                                <span className="font-outfit text-slate-900 dark:text-zinc-100 font-extrabold text-sm">
                                  {currencyService.formatCurrency(rm.monthlyRent, currency)}/mo
                                </span>
                              </div>

                              {/* Tenant Details OR Vacant State */}
                              {isOccupied ? (
                                <div className="space-y-1 text-slate-600 dark:text-zinc-300 font-medium">
                                  <div className="flex items-center">
                                    <User className="w-3.5 h-3.5 mr-1.5 text-slate-700 dark:text-zinc-400" />
                                    <span className="font-semibold text-slate-800 dark:text-zinc-200">{rm.tenantName}</span>
                                  </div>
                                  {rm.tenantPhone && (
                                    <div className="flex items-center font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                                      <Phone className="w-3.5 h-3.5 mr-1.5 text-slate-400 dark:text-zinc-500" />
                                      <span>{rm.tenantPhone}</span>
                                    </div>
                                  )}

                                  {/* Advance Amount Badge */}
                                  {rm.advanceAmount !== undefined && rm.advanceAmount > 0 && (
                                    <div className="text-[11px] text-slate-500 dark:text-zinc-400 pt-0.5">
                                      <span>Advance Amount: <strong className="font-bold text-slate-800 dark:text-zinc-200">{currencyService.formatCurrency(rm.advanceAmount, currency)}</strong></span>
                                    </div>
                                  )}

                                  {/* Clean Address Proof Label & View Document Button */}
                                  {(proofLabel || rm.tenantAddressProofFile) && (
                                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-zinc-400 pt-0.5">
                                      {proofLabel ? (
                                        <span className="flex items-center">
                                          <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-slate-700 dark:text-zinc-400 shrink-0" />
                                          <span>Address Proof: <strong className="font-bold text-slate-800 dark:text-zinc-200">{proofLabel}</strong></span>
                                        </span>
                                      ) : (
                                        <span className="flex items-center">
                                          <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-slate-700 dark:text-zinc-400 shrink-0" />
                                          <span>Address Proof: <strong className="font-bold text-slate-800 dark:text-zinc-200">Document Attached</strong></span>
                                        </span>
                                      )}
                                      {rm.tenantAddressProofFile && (
                                        <button
                                          onClick={() => openDocumentPreview(rm.tenantAddressProofFile!)}
                                          className="hover:underline flex items-center text-[10px] text-slate-900 dark:text-zinc-100 font-bold shrink-0 ml-2 bg-slate-200 dark:bg-zinc-800 px-2 py-0.5 rounded-lg border border-slate-300 dark:border-zinc-700 cursor-pointer"
                                          title="View Uploaded Document"
                                        >
                                          <span>View Document</span>
                                          <ExternalLink className="w-2.5 h-2.5 ml-1" />
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="flex items-center space-x-1.5 text-slate-400 dark:text-zinc-500 font-medium py-0.5">
                                  <DoorOpen className="w-4 h-4 text-amber-500/80" />
                                  <span className="italic">Vacant (No tenant assigned)</span>
                                </div>
                              )}
                            </div>

                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </MasonryCardWrapper>
            );
          })}
        </div>
      )}

      {/* Delete Property Confirmation Modal (TEXT-ONLY Buttons) */}
      {deleteConfirmId && (
        <ModalPortal>
          <div className="modal-overlay">
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center space-x-3 text-rose-600">
                <AlertTriangle className="w-6 h-6 shrink-0" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Property?</h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                This will permanently delete the property container and all associated rooms and payment records. This action cannot be undone.
              </p>
              {/* Text-Only Buttons */}
              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmId(null)}
                  className="form-btn text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteHouse(deleteConfirmId);
                    setDeleteConfirmId(null);
                  }}
                  className="form-btn text-white bg-rose-600 hover:bg-rose-500 text-sm font-semibold shadow-md"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* In-App Document Viewer Modal */}
      <DocumentViewerModal
        isOpen={Boolean(viewingDocument)}
        onClose={() => setViewingDocument(null)}
        file={viewingDocument}
      />

      {/* Collaborate / Share Property Access Modal */}
      {currentUser && collaborateHouse && (
        <InvitePropertyModal
          isOpen={Boolean(collaborateHouse)}
          onClose={() => setCollaborateHouse(null)}
          targetHouse={collaborateHouse}
          currentUser={currentUser}
          onSuccess={(msg) => {
            setShareSuccessToast(msg);
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

      {/* Manage Shares Modal */}
      {currentUser && (
        <ManageSharesModal
          isOpen={isManageSharesModalOpen}
          onClose={() => setIsManageSharesModalOpen(false)}
          houses={houses}
          currentUser={currentUser}
          onRefresh={() => {
            if (onRefreshData) onRefreshData();
          }}
        />
      )}

    </div>
  );
};
