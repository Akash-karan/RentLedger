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
import { ModalOverlay } from '../Common/ModalOverlay';
import { FileTypeIconGroup, PdfIconSVG, JpgIconSVG, PngIconSVG } from '../Common/FileTypeIcons';
import { CustomSelect } from '../Common/CustomSelect';
import { DocumentViewerModal } from '../Common/DocumentViewerModal';
import { InvitePropertyModal } from './InvitePropertyModal';
import { ManageSharesModal } from './ManageSharesModal';
import { shareService } from '../../services/shareService';
import { Button } from '../Common/Button';
import { FigmaPropertiesIcon } from '../Common/FigmaIcons';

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
  const sharingAvailable = shareService.isAvailable();

  const [viewingRoomModal, setViewingRoomModal] = useState<{ house: House; room: RoomDetails } | null>(null);

  // Search & Layout View States
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'list'>(() => {
    return (localStorage.getItem('rentledger_properties_view_mode') as 'card' | 'list') || 'list';
  });
  const [isLayoutDropdownOpen, setIsLayoutDropdownOpen] = useState(false);
  const [activeMoreMenuId, setActiveMoreMenuId] = useState<string | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.more-menu-container')) {
        setActiveMoreMenuId(null);
      }
      if (!target.closest('.layout-dropdown-container')) {
        setIsLayoutDropdownOpen(false);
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

  const renderHouseCard = (house: House) => {
    const totalPropertyRent = getHouseMonthlyRent(house);
    const rooms = house.roomsDetails || [];
    const isViewer = house.userRole === 'viewer';
    const isEditor = house.userRole === 'editor';
    const isOwner = !house.userRole;

    return (
      <div
        key={house.id}
        className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-teal-500/30 transition-all duration-200 w-full self-start"
      >
        {/* Property Card Header */}
        <div className="flex items-start justify-between gap-4 pb-2">
          {/* Left Side: 3D Property Icon + Name, Address & Due Date */}
          <div className="flex items-start space-x-3.5 min-w-0 flex-1">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-800 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
              <img src="/property.png" alt="Property" width={44} height={44} className="w-[44px] h-[44px] object-contain shrink-0" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-outfit font-extrabold text-slate-900 dark:text-white text-lg leading-tight truncate">
                  {renderHighlightedText(house.name, searchQuery)}
                </h3>
                {isViewer && (
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">Viewer</span>
                )}
                {isEditor && (
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">Editor</span>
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

          {/* Right Side: Actions / Edit options */}
          <div className="flex items-center space-x-0.5 shrink-0">
            {currentUser && isOwner && sharingAvailable && (
              <button
                onClick={() => setCollaborateHouse(house)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                title="Collaborate / Share"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            )}
            {!isViewer && (
              <>
                <button
                  onClick={() => openEditHouseModal(house)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  title="Edit Property Details"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                {isOwner && (
                  <button
                    onClick={() => setDeleteConfirmId(house.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    title="Delete Property"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Separate Section for Potential Income (Green Themed) */}
        <div className="mt-3.5 p-3 rounded-xl bg-emerald-500/10 dark:bg-emerald-500/10 border border-emerald-500/20 dark:border-emerald-500/30 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-outfit">
            Potential Income
          </span>
          <span className="font-outfit font-extrabold text-emerald-800 dark:text-emerald-300 text-base tracking-tight">
            {currencyService.formatCurrency(totalPropertyRent, currency)}
          </span>
        </div>

        {/* Rooms Section Header */}
        <div className="mt-4 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            Rooms ({rooms.length})
          </span>
        </div>

        {/* Room Cards List */}
        <div className="mt-3 space-y-3">
          {rooms.length === 0 ? (
            <div className="p-4 text-center border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-400 font-medium">
              No rooms added yet.
            </div>
          ) : (
            rooms.map((rm) => {
              const isOccupied = isRoomOccupied(rm);

              return (
                <div
                  key={rm.id || rm.name}
                  onClick={() => setViewingRoomModal({ house, room: rm })}
                  className="p-4 rounded-xl bg-slate-50/80 dark:bg-zinc-900/60 hover:bg-slate-100 dark:hover:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800 space-y-3 transition-all cursor-pointer shadow-2xs"
                >
                  {/* Room Name Header Row + Status Badge */}
                  <div className="flex items-center justify-between pb-0.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-white font-outfit uppercase tracking-wider">
                      {rm.name}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                      isOccupied 
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30' 
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                    }`}>
                      {isOccupied ? 'Occupied' : 'Vacant'}
                    </span>
                  </div>

                  {/* Middle Section: Avatar Profile Aligned to Tenant Name & Phone Number */}
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700 flex items-center justify-center shrink-0 shadow-2xs">
                      <User className="w-5 h-5 text-slate-600 dark:text-zinc-300" />
                    </div>
                    <div className="min-w-0 space-y-0.5 flex-1">
                      <h4 className="font-outfit font-extrabold text-sm text-slate-900 dark:text-white truncate">
                        {isOccupied ? renderHighlightedText(rm.tenantName, searchQuery) : 'Vacant Room'}
                      </h4>
                      {rm.tenantPhone && (
                        <p className="text-xs font-medium text-slate-500 dark:text-zinc-400 leading-tight">
                          {rm.tenantPhone}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Inner 3-column Details Section (matching Room Detail Modal layout) */}
                  <div className="flex items-center justify-between w-full text-xs gap-4 pt-2.5 border-t border-slate-200/50 dark:border-zinc-800/60">
                    <div className="flex-1 text-left min-w-0">
                      <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block truncate">Monthly Rent</span>
                      <span className="font-extrabold text-slate-900 dark:text-white font-outfit block mt-0.5 truncate">
                        {currencyService.formatCurrency(rm.monthlyRent, currency)}
                      </span>
                    </div>
                    <div className="flex-1 text-center min-w-0">
                      <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block truncate">Advance Deposit</span>
                      <span className="font-extrabold text-slate-900 dark:text-white font-outfit block mt-0.5 truncate">
                        {rm.advanceAmount !== undefined && rm.advanceAmount > 0
                          ? currencyService.formatCurrency(rm.advanceAmount, currency)
                          : 'None'}
                      </span>
                    </div>
                    <div className="flex-1 text-right min-w-0">
                      <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block truncate">Address Proof</span>
                      <span className="font-semibold text-slate-800 dark:text-zinc-200 block mt-0.5 truncate">
                        {rm.tenantAddressProofType || (rm.tenantAddressProofFile ? 'Aadhaar Card' : 'Not Provided')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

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

          {/* 2. Layout Switch Dropdown using shared CustomSelect */}
          <CustomSelect
            options={[
              {
                value: 'card',
                label: 'Card View',
                icon: <LayoutGrid className="w-4 h-4 text-slate-700 dark:text-zinc-300" />,
              },
              {
                value: 'list',
                label: 'List View',
                icon: <List className="w-4 h-4 text-slate-700 dark:text-zinc-300" />,
              },
            ]}
            value={viewMode}
            onChange={(val) => {
              const nextMode = val as 'card' | 'list';
              setViewMode(nextMode);
              localStorage.setItem('rentledger_properties_view_mode', nextMode);
            }}
            className="w-36 shrink-0"
            align="left"
          />

          {/* 3. Shared Access Button */}
          {currentUser && sharingAvailable && (
            <Button
              variant="secondary"
              icon={Users}
              onClick={() => setIsManageSharesModalOpen(true)}
            >
              Shared Access
            </Button>
          )}

          {/* 4. Add Property CTA */}
          <Button
            variant="primary"
            icon={Plus}
            onClick={openAddHouseModal}
          >
            Add Property
          </Button>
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
        /* 2-COLUMN MASONRY PINBOARD CARD VIEW */
        <div className="w-full">
          {/* Mobile Single Column */}
          <div className="space-y-6 lg:hidden">
            {filteredHouses.map(renderHouseCard)}
          </div>

          {/* Desktop 2-Column Stacked Columns (No whitespace gap below short cards) */}
          <div className="hidden lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
            <div className="space-y-6">
              {filteredHouses.filter((_, idx) => idx % 2 === 0).map(renderHouseCard)}
            </div>
            <div className="space-y-6">
              {filteredHouses.filter((_, idx) => idx % 2 === 1).map(renderHouseCard)}
            </div>
          </div>
        </div>
      ) : (
        /* SKETCH-BASED LIST VIEW */
        <div className="space-y-3">
          {filteredHouses.map((house) => {
            const totalPropertyRent = getHouseMonthlyRent(house);
            const rooms = house.roomsDetails || [];
            const isViewer = house.userRole === 'viewer';
            const isEditor = house.userRole === 'editor';
            const isOwner = !house.userRole;

            return (
              <div
                key={house.id}
                className="p-4 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-2xs hover:shadow-md transition-all"
              >
                {/* Top Section: 3D Icon Box + Name/Address/Due Date (Left) | Potential Rent Aligned Horizontally (Right) */}
                <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-zinc-800/60">
                  {/* Left Side: Restored 3D Property Icon + Name, Address & Due Date */}
                  <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                    {/* Restored 3D Image Icon Container */}
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-zinc-800/80 border border-slate-200/60 dark:border-zinc-800 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
                      <img src="/property.png" alt="Property" width={30} height={30} className="w-[30px] h-[30px] object-contain shrink-0" />
                    </div>

                    {/* Property Name & Address */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-outfit font-extrabold text-slate-900 dark:text-white text-base leading-tight truncate">
                          {renderHighlightedText(house.name, searchQuery)}
                        </h3>
                        {isViewer && (
                          <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0">Viewer</span>
                        )}
                        {isEditor && (
                          <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shrink-0">Editor</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 font-medium leading-normal truncate">
                        {renderHighlightedText(house.address || house.location || 'Location not specified', searchQuery)}
                      </p>
                      <span className="text-xs text-slate-400 dark:text-zinc-500 font-semibold block mt-0.5">
                        {formatDueDate(house.dueDay)}
                      </span>
                    </div>
                  </div>

                  {/* Right Side: Potential Income Display */}
                  <div className="text-right shrink-0">
                    <span className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                      Potential Income
                    </span>
                    <span className="font-outfit font-black text-slate-900 dark:text-white text-base sm:text-lg tracking-tight">
                      {currencyService.formatCurrency(totalPropertyRent, currency)}
                    </span>
                  </div>
                </div>

                {/* Bottom Section: Left-aligned Room Items & Right Action Icons */}
                <div className="mt-3 pt-1 flex items-center justify-between gap-3">
                  {/* Left-aligned Square Room Boxes */}
                  <div className="flex items-center space-x-1.5 overflow-x-auto py-1 scrollbar-none min-w-0 flex-1">
                    {rooms.length === 0 ? (
                      <span className="text-xs text-slate-400 italic">No rooms added</span>
                    ) : (
                      rooms.map((rm) => {
                        const isOccupied = isRoomOccupied(rm);
                        return (
                          <button
                            key={rm.id || rm.name}
                            onClick={() => setViewingRoomModal({ house, room: rm })}
                            className={`h-8 px-2.5 min-w-[34px] rounded-lg border text-xs font-bold font-outfit flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-2xs ${
                              isOccupied
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
                            }`}
                            title={`${rm.name} - ${isOccupied ? `Occupied (${rm.tenantName})` : 'Vacant'} (${currencyService.formatCurrency(rm.monthlyRent, currency)})`}
                          >
                            {rm.name}
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Far Right: Action Buttons (Share, Edit, Delete) */}
                  <div className="shrink-0 pl-3 border-l border-slate-100 dark:border-zinc-800/80 flex items-center space-x-0.5">
                    {currentUser && isOwner && sharingAvailable && (
                      <button
                        onClick={() => setCollaborateHouse(house)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                        title="Collaborate / Share"
                      >
                        <UserPlus className="w-4 h-4" />
                      </button>
                    )}
                    {!isViewer && (
                      <>
                        <button
                          onClick={() => openEditHouseModal(house)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                          title="Edit Property Details"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {isOwner && (
                          <button
                            onClick={() => setDeleteConfirmId(house.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                            title="Delete Property"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </>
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
          <ModalOverlay onClose={() => setViewingRoomModal(null)} className="animate-fadeIn">
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-md w-full shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-scaleUp">
              
              {/* FIXED HEADER */}
              <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
                <h2 className="font-outfit text-lg font-bold text-slate-900 dark:text-white">
                  {viewingRoomModal.room.name} Details
                </h2>
                <button
                  type="button"
                  onClick={() => setViewingRoomModal(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* SCROLLABLE BODY */}
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                
                {/* Top Section: Large Circle Avatar & Tenant Info */}
                <div className={`flex space-x-4 ${isRoomOccupied(viewingRoomModal.room) ? 'items-start' : 'items-center'}`}>
                  <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700 flex items-center justify-center shrink-0 shadow-2xs">
                    <User className="w-7 h-7 text-slate-600 dark:text-zinc-300" />
                  </div>
                  <div className={`flex-1 min-w-0 flex items-center justify-between gap-3 ${isRoomOccupied(viewingRoomModal.room) ? 'pt-1' : ''}`}>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-outfit font-extrabold text-base text-slate-900 dark:text-white truncate">
                        {isRoomOccupied(viewingRoomModal.room) ? viewingRoomModal.room.tenantName : 'Vacant Room'}
                      </h3>
                      {viewingRoomModal.room.tenantPhone && (
                        <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                          <span>{viewingRoomModal.room.tenantPhone}</span>
                        </p>
                      )}
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0 ${
                      isRoomOccupied(viewingRoomModal.room)
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                    }`}>
                      {isRoomOccupied(viewingRoomModal.room) ? 'Occupied' : 'Vacant'}
                    </span>
                  </div>
                </div>

                {/* Bottom Card Section */}
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/60 dark:border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between w-full text-xs gap-4">
                    <div className="flex-1 text-left min-w-0">
                      <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block truncate">Monthly Rent</span>
                      <span className="font-extrabold text-slate-900 dark:text-white font-outfit block mt-0.5 truncate">
                        {currencyService.formatCurrency(viewingRoomModal.room.monthlyRent, currency)}
                      </span>
                    </div>
                    <div className="flex-1 text-center min-w-0">
                      <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block truncate">Advance Deposit</span>
                      <span className="font-extrabold text-slate-900 dark:text-white font-outfit block mt-0.5 truncate">
                        {viewingRoomModal.room.advanceAmount !== undefined && viewingRoomModal.room.advanceAmount > 0
                          ? currencyService.formatCurrency(viewingRoomModal.room.advanceAmount, currency)
                          : 'None'}
                      </span>
                    </div>
                    <div className="flex-1 text-right min-w-0">
                      <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block truncate">Address Proof</span>
                      <span className="font-semibold text-slate-800 dark:text-zinc-200 block mt-0.5 truncate">
                        {viewingRoomModal.room.tenantAddressProofType || (viewingRoomModal.room.tenantAddressProofFile ? 'Aadhaar Card' : 'Not Provided')}
                      </span>
                    </div>
                  </div>

                  {/* Document Preview Box if Document is Uploaded */}
                  {viewingRoomModal.room.tenantAddressProofFile && (
                    <div className="pt-1">
                      <div className="p-3 rounded-xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-3 shadow-2xs">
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

              </div>

            </div>
          </ModalOverlay>
        </ModalPortal>
      )}

      {/* Delete Property Confirmation Modal (TEXT-ONLY Buttons) */}
      {deleteConfirmId && (
        <ModalPortal>
          <ModalOverlay onClose={() => setDeleteConfirmId(null)}>
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
              <div>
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
          </ModalOverlay>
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
