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
  RefreshCw,
  UserPlus,
  Users,
  Eye,
  Shield,
  Search,
  LayoutGrid,
  List,
  MoreVertical,
  ChevronDown,
  Check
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

  const [viewingRoomModal, setViewingRoomModal] = useState<{ house: House; room: RoomDetails } | null>(null);

  // Search & Layout View States
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'list'>(() => {
    return (localStorage.getItem('rentledger_properties_view_mode') as 'card' | 'list') || 'list';
  });
  const [activeMoreMenuId, setActiveMoreMenuId] = useState<string | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.more-menu-container')) {
        setActiveMoreMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const openAddHouseModal = () => {
    setEditingHouse(null);
    setIsAddingProperty(true);
  };

  const openEditHouseModal = (house: House) => {
    if (house.userRole === 'viewer') return;
    setEditingHouse(house);
    setIsAddingProperty(false);
  };

  // Highlighting Helper Function
  const renderHighlightedText = (text: string | undefined | null, query: string): React.ReactNode => {
    if (!text) return '';
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return text;

    const escapedQuery = trimmedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escapedQuery})`, 'gi'));

    return parts.map((part, i) =>
      part.toLowerCase() === trimmedQuery.toLowerCase() ? (
        <mark
          key={i}
          className="bg-yellow-400/90 text-amber-950 dark:bg-amber-400 dark:text-amber-950 font-bold rounded px-0.5"
        >
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  // Filtered Houses Logic
  const filteredHouses = houses.filter((house) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();

    const nameMatch = house.name.toLowerCase().includes(q);
    const locationMatch = (house.location || '').toLowerCase().includes(q) || (house.address || '').toLowerCase().includes(q);
    const tenantMatch = (house.roomsDetails || []).some(
      (room) => room.tenantName && room.tenantName.toLowerCase().includes(q)
    );

    return nameMatch || locationMatch || tenantMatch;
  });

  if (isAddingProperty || editingHouse) {
    return (
      <PropertyFormView
        initialHouse={editingHouse}
        currency={currency}
        onSaveHouse={(houseData) => {
          if (editingHouse) {
            onEditHouse({ ...houseData, id: editingHouse.id } as House);
          } else {
            onAddHouse(houseData);
          }
          setIsAddingProperty(false);
          setEditingHouse(null);
        }}
        onCancel={() => {
          setIsAddingProperty(false);
          setEditingHouse(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Properties & Rooms
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
            Manage property details, rent due dates, and individual rooms.
          </p>
        </div>

        {/* Top Control Bar: Search Bar, Layout Switch, Shared Access, Add Property */}
        <div className="flex items-center space-x-2 shrink-0 self-start md:self-auto flex-wrap sm:flex-nowrap gap-y-2">
          {/* 1. Search Input */}
          <div className="relative w-48 sm:w-60 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="form-control w-full pl-8 pr-7 text-xs font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 transition-colors cursor-pointer"
                title="Clear search"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* 2. Layout Toggle Switch (Right side of Search Bar) */}
          <button
            onClick={() => {
              const nextMode = viewMode === 'list' ? 'card' : 'list';
              setViewMode(nextMode);
              localStorage.setItem('rentledger_properties_view_mode', nextMode);
            }}
            className="h-10 px-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors flex items-center justify-center space-x-1 cursor-pointer bg-white dark:bg-[#141414] shadow-2xs shrink-0"
            title={viewMode === 'list' ? 'Switch to Card View' : 'Switch to List View'}
          >
            {viewMode === 'card' ? (
              <LayoutGrid className="w-4 h-4 text-slate-700 dark:text-zinc-300" />
            ) : (
              <List className="w-4 h-4 text-slate-700 dark:text-zinc-300" />
            )}
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          {/* 3. Shared Access Button */}
          <button
            onClick={() => setIsManageSharesModalOpen(true)}
            className="h-10 px-3.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors flex items-center space-x-2 cursor-pointer bg-white dark:bg-[#141414] shadow-2xs shrink-0"
          >
            <Users className="w-4 h-4 text-slate-600 dark:text-zinc-400" />
            <span>Shared Access</span>
          </button>

          {/* 4. Add Property CTA */}
          <button
            onClick={openAddHouseModal}
            className="btn-primary text-xs sm:text-sm font-semibold py-2.5 px-4 rounded-xl flex items-center space-x-2 shadow-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Add Property</span>
          </button>
        </div>
      </div>

      {/* Property Display: Card View or List View */}
      {filteredHouses.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-[#141414] rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-sm flex flex-col items-center justify-center">
          <img 
            src="/Light 1.png" 
            alt="No properties" 
            className="w-[120px] h-[120px] object-contain mx-auto mb-1 opacity-80"
          />
          <h3 className="font-outfit text-lg font-bold text-slate-800 dark:text-zinc-200">
            {searchQuery ? 'No Matching Properties Found' : 'No Properties Added Yet'}
          </h3>
          <p className="text-sm text-slate-400 dark:text-zinc-500 mt-1 max-w-sm mx-auto font-medium">
            {searchQuery ? `No property or tenant matching "${searchQuery}" was found.` : 'No properties registered in your ledger yet.'}
          </p>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="mt-4 px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : viewMode === 'card' ? (
        /* RESTORED CARD VIEW */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredHouses.map((house) => {
            const totalPropertyRent = getHouseMonthlyRent(house);
            const rooms = house.roomsDetails || [];
            const isViewer = house.userRole === 'viewer';
            const isEditor = house.userRole === 'editor';

            return (
              <div
                key={house.id}
                className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-teal-500/30 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  {/* Property Card Header */}
                  <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-zinc-800/60">
                    <div className="flex items-start space-x-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
                        <Building2 className="w-6 h-6 text-slate-700 dark:text-zinc-300" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-outfit font-extrabold text-slate-900 dark:text-white text-lg leading-tight truncate">
                            {renderHighlightedText(house.name, searchQuery)}
                          </h3>
                          {isViewer && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">Viewer</span>
                          )}
                          {isEditor && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">Editor</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 font-medium leading-normal truncate">
                          {renderHighlightedText(house.address || house.location || 'Location not specified', searchQuery)}
                        </p>
                        <span className="text-xs text-slate-400 dark:text-zinc-500 font-semibold block mt-1">
                          {formatDueDate(house.dueDay)}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-1 shrink-0">
                      {currentUser && !isViewer && (
                        <button
                          onClick={() => setCollaborateHouse(house)}
                          className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                          title="Collaborate / Share"
                        >
                          <UserPlus className="w-4 h-4" />
                        </button>
                      )}
                      {!isViewer && (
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
                      )}
                    </div>
                  </div>

                  {/* Potential Income Summary Banner */}
                  <div className="mt-4 p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="block text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                        Potential Income
                      </span>
                      <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Sum of {rooms.length} rooms</span>
                    </div>
                    <span className="font-outfit font-extrabold text-slate-900 dark:text-white text-lg">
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
                        No rooms added yet.
                      </div>
                    ) : (
                      rooms.map((rm) => {
                        const isOccupied = isRoomOccupied(rm);
                        const proofLabel = rm.tenantAddressProofType;

                        return (
                          <div
                            key={rm.id || rm.name}
                            onClick={() => setViewingRoomModal({ house, room: rm })}
                            className="p-3.5 rounded-xl bg-slate-50/70 dark:bg-zinc-900/70 hover:bg-slate-100 dark:hover:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800 flex items-start justify-between gap-3 text-xs transition-all cursor-pointer shadow-2xs"
                          >
                            <div className="space-y-1.5 flex-1 min-w-0">
                              {/* Room Header & Rent */}
                              <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                                <div className="flex items-center space-x-2 min-w-0">
                                  <span className="text-sm font-outfit truncate">{rm.name}</span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                                    isOccupied 
                                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30' 
                                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                                  }`}>
                                    {isOccupied ? 'Occupied' : 'Vacant'}
                                  </span>
                                </div>
                                <span className="font-outfit text-slate-900 dark:text-zinc-100 font-extrabold text-sm shrink-0">
                                  {currencyService.formatCurrency(rm.monthlyRent, currency)}/mo
                                </span>
                              </div>

                              {/* Tenant Details OR Vacant State */}
                              {isOccupied ? (
                                <div className="space-y-1 text-slate-600 dark:text-zinc-300 font-medium">
                                  <div className="flex items-center truncate">
                                    <User className="w-3.5 h-3.5 mr-1.5 text-slate-700 dark:text-zinc-400 shrink-0" />
                                    <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate">
                                      {renderHighlightedText(rm.tenantName, searchQuery)}
                                    </span>
                                  </div>
                                  {rm.tenantPhone && (
                                    <div className="flex items-center font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                                      <Phone className="w-3.5 h-3.5 mr-1.5 text-slate-400 dark:text-zinc-500 shrink-0" />
                                      <span>{rm.tenantPhone}</span>
                                    </div>
                                  )}
                                  {rm.advanceAmount !== undefined && rm.advanceAmount > 0 && (
                                    <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                                      Advance: <strong className="font-bold text-slate-800 dark:text-zinc-200">{currencyService.formatCurrency(rm.advanceAmount, currency)}</strong>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="flex items-center space-x-1.5 text-slate-400 dark:text-zinc-500 font-medium py-0.5">
                                  <DoorOpen className="w-4 h-4 text-amber-500/80 shrink-0" />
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
              </div>
            );
          })}
        </div>
      ) : (
        /* FIXED LIST VIEW */
        <div className="space-y-3">
          {filteredHouses.map((house) => {
            const totalPropertyRent = getHouseMonthlyRent(house);
            const rooms = house.roomsDetails || [];
            const isViewer = house.userRole === 'viewer';
            const isEditor = house.userRole === 'editor';
            const isMenuOpen = activeMoreMenuId === house.id;

            return (
              <div key={house.id} className="p-4 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-2xs hover:shadow-md transition-all">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  
                  {/* Section 1: Fixed Container for Property Details */}
                  <div className="flex items-center space-x-3.5 w-full lg:w-64 shrink-0 min-w-0">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-800 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                      <img src="/property.png" alt="Property" width={32} height={32} className="w-[32px] h-[32px] object-contain shrink-0" />
                    </div>
                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-outfit font-extrabold text-slate-900 dark:text-white text-base truncate">
                          {renderHighlightedText(house.name, searchQuery)}
                        </h3>
                        {isViewer && (
                          <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">Viewer</span>
                        )}
                        {isEditor && (
                          <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">Editor</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium truncate">
                        {renderHighlightedText(house.address || house.location || 'Location not specified', searchQuery)}
                      </p>
                      <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300 block">
                        {formatDueDate(house.dueDay)}
                      </span>
                    </div>
                  </div>

                  {/* Divider 1: Hug Content Height Divider */}
                  <div className="hidden lg:block w-[1px] self-stretch my-1 bg-slate-200/80 dark:bg-zinc-800 shrink-0" />

                  {/* Section 2: Fixed Container for Potential Income */}
                  <div className="w-full lg:w-44 shrink-0 space-y-0.5 border-t lg:border-t-0 pt-2 lg:pt-0">
                    <span className="block text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                      Potential Income
                    </span>
                    <span className="font-outfit font-extrabold text-slate-900 dark:text-white text-base block">
                      {currencyService.formatCurrency(totalPropertyRent, currency)}
                    </span>
                  </div>

                  {/* Divider 2: Hug Content Height Divider */}
                  <div className="hidden lg:block w-[1px] self-stretch my-1 bg-slate-200/80 dark:bg-zinc-800 shrink-0" />

                  {/* Section 3: Room List Pills */}
                  <div className="flex-1 min-w-0 border-t lg:border-t-0 pt-2 lg:pt-0">
                    <span className="block text-[11px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider mb-1.5">
                      Room list ({rooms.length})
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {rooms.length === 0 ? (
                        <span className="text-xs text-slate-400 font-medium italic">No rooms</span>
                      ) : (
                        rooms.map((rm, idx) => {
                          const isOccupied = isRoomOccupied(rm);
                          return (
                            <button
                              key={rm.id}
                              type="button"
                              onClick={() => setViewingRoomModal({ house, room: rm })}
                              className="h-8 px-2.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer border bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 hover:border-slate-400 dark:hover:border-zinc-600 hover:shadow-2xs"
                              title={`${rm.name}${rm.tenantName ? ` (${rm.tenantName})` : ''} - Click to view room details`}
                            >
                              <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[9px] font-black shrink-0 ${
                                isOccupied ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                              }`}>
                                {idx + 1}
                              </span>
                              <span className="max-w-[100px] truncate">
                                {rm.name}
                                {isOccupied && rm.tenantName && (
                                  <span className="text-[10px] text-slate-500 dark:text-zinc-400 ml-1 font-normal">
                                    ({renderHighlightedText(rm.tenantName, searchQuery)})
                                  </span>
                                )}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Divider 3: Hug Content Height Divider */}
                  <div className="hidden lg:block w-[1px] self-stretch my-1 bg-slate-200/80 dark:bg-zinc-800 shrink-0" />

                  {/* Section 4: Action Buttons (Only Share + "..." Dropdown) */}
                  <div className="w-full lg:w-20 shrink-0 border-t lg:border-t-0 pt-2 lg:pt-0 flex items-center justify-end space-x-1 relative more-menu-container">
                    {currentUser && !isViewer && (
                      <button
                        onClick={() => setCollaborateHouse(house)}
                        className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                        title="Collaborate / Share"
                      >
                        <UserPlus className="w-4 h-4" />
                      </button>
                    )}

                    {!isViewer ? (
                      <div className="relative">
                        <button
                          onClick={() => setActiveMoreMenuId(isMenuOpen ? null : house.id)}
                          className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                          title="More Options"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 mt-1 w-36 rounded-xl bg-white dark:bg-[#18181b] border border-slate-200 dark:border-zinc-800 shadow-xl py-1 z-30 animate-fadeIn">
                            <button
                              onClick={() => {
                                setActiveMoreMenuId(null);
                                openEditHouseModal(house);
                              }}
                              className="w-full px-3 py-2 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center space-x-2 cursor-pointer transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit Property</span>
                            </button>
                            <button
                              onClick={() => {
                                setActiveMoreMenuId(null);
                                setDeleteConfirmId(house.id);
                              }}
                              className="w-full px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center space-x-2 cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="px-2 py-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 rounded-lg">
                        🔒 Read-Only
                      </span>
                    )}
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}


      {/* Wireframe 2 Room Showcase Modal */}
      {viewingRoomModal && (
        <ModalPortal>
          <div className="modal-overlay">
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-fadeIn relative">
              
              {/* Header: Room Name & Close */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-3">
                <div className="flex items-center space-x-2">
                  <img src="/Room.png" alt="Room" width={24} height={24} className="w-[24px] h-[24px] object-contain shrink-0" />
                  <h2 className="font-outfit font-extrabold text-lg text-slate-900 dark:text-white">
                    {viewingRoomModal.room.name} Details
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingRoomModal(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Wireframe 2 Top Section: Large Circle Avatar & Tenant Info */}
              <div className="flex items-start space-x-4 pt-1">
                <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-2 border-slate-200 dark:border-zinc-700 flex items-center justify-center shrink-0 shadow-2xs">
                  <User className="w-8 h-8 text-slate-600 dark:text-zinc-300" />
                </div>
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-outfit font-extrabold text-base text-slate-900 dark:text-white truncate">
                      {isRoomOccupied(viewingRoomModal.room) ? viewingRoomModal.room.tenantName : 'Vacant Room'}
                    </h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                      isRoomOccupied(viewingRoomModal.room)
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                    }`}>
                      {isRoomOccupied(viewingRoomModal.room) ? 'Occupied' : 'Vacant'}
                    </span>
                  </div>
                  
                  {viewingRoomModal.room.tenantPhone && (
                    <p className="text-xs font-mono text-slate-500 dark:text-zinc-400 flex items-center">
                      <Phone className="w-3.5 h-3.5 mr-1 text-slate-400 shrink-0" />
                      <span>{viewingRoomModal.room.tenantPhone}</span>
                    </p>
                  )}

                  <p className="text-xs font-bold text-slate-900 dark:text-white font-outfit">
                    Monthly Rent: {currencyService.formatCurrency(viewingRoomModal.room.monthlyRent, currency)}/mo
                  </p>
                </div>
              </div>

              {/* Wireframe 2 Middle Divider Line */}
              <div className="border-t border-slate-100 dark:border-zinc-800/80 my-3" />

              {/* Wireframe 2 Bottom Card Section */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/60 dark:border-zinc-800 space-y-3">
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block">Advance Deposit</span>
                    <span className="font-extrabold text-slate-900 dark:text-white font-outfit block mt-0.5">
                      {viewingRoomModal.room.advanceAmount !== undefined && viewingRoomModal.room.advanceAmount > 0
                        ? currencyService.formatCurrency(viewingRoomModal.room.advanceAmount, currency)
                        : 'None'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block">Address Proof</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-200 block mt-0.5 truncate">
                      {viewingRoomModal.room.tenantAddressProofType || 'Not Provided'}
                    </span>
                  </div>
                </div>

                {/* Document Preview Box if Document is Uploaded */}
                {viewingRoomModal.room.tenantAddressProofFile && (
                  <div className="pt-2 border-t border-slate-200/60 dark:border-zinc-800">
                    <div className="p-3 rounded-xl, bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-3">
                      <div className="flex items-center space-x-2.5 truncate">
                        <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                        <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200 truncate">
                          {viewingRoomModal.room.tenantAddressProofFile.fileName}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setViewingDocument(viewingRoomModal.room.tenantAddressProofFile!)}
                        className="px-2.5 py-1 text-[11px] font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-zinc-800 rounded-lg hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer shrink-0"
                      >
                        View
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setViewingRoomModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-bold hover:bg-slate-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>

            </div>
          </div>
        </ModalPortal>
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
          onSuccess={() => {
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
