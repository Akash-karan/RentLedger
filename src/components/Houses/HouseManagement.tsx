import React, { useState } from 'react';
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
  Plus
} from 'lucide-react';
import { House, RoomDetails, AddressProofFile, AddressProofType, CurrencySymbol, getHouseMonthlyRent } from '../../types';
import { PropertyModal } from './PropertyModal';
import { formatDueDate } from '../../utils/dateUtils';
import { currencyService } from '../../services/currencyService';

interface HouseManagementProps {
  houses: House[];
  currency: CurrencySymbol;
  onAddHouse: (houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onEditHouse: (houseData: House) => void;
  onDeleteHouse: (houseId: string) => void;
  onRecordPayment: (houseId: string) => void;
}

export const HouseManagement: React.FC<HouseManagementProps> = ({
  houses,
  currency,
  onAddHouse,
  onEditHouse,
  onDeleteHouse,
}) => {
  // Property Modal states
  const [isHouseModalOpen, setIsHouseModalOpen] = useState(false);
  const [editingHouse, setEditingHouse] = useState<House | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Property Form states
  const [propertyName, setPropertyName] = useState('');
  const [propertyLocation, setPropertyLocation] = useState('');
  const [propertyAddress, setPropertyAddress] = useState('');
  const [dueDay, setDueDay] = useState<number>(5);

  // Room Modal & Delete Confirm states
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [targetHouseId, setTargetHouseId] = useState<string | null>(null);
  const [editingRoom, setEditingRoom] = useState<RoomDetails | null>(null);
  const [deleteRoomConfirm, setDeleteRoomConfirm] = useState<{ houseId: string; roomId: string; roomName: string } | null>(null);

  // Room Form states
  const [roomName, setRoomName] = useState('');
  const [roomRent, setRoomRent] = useState<number | ''>(12000);
  const [roomAdvance, setRoomAdvance] = useState<number | ''>('');
  const [roomTenantName, setRoomTenantName] = useState('');
  const [roomTenantPhone, setRoomTenantPhone] = useState('');
  const [roomProofType, setRoomProofType] = useState<AddressProofType | string>('Aadhaar Card');
  const [customProofType, setCustomProofType] = useState('');
  const [roomProofFile, setRoomProofFile] = useState<AddressProofFile | undefined>(undefined);

  const proofTypeOptions: AddressProofType[] = [
    'Aadhaar Card',
    'PAN Card',
    'Driving License',
    'Passport',
    'Voter ID',
    'Other',
  ];

  // Handlers for Property
  const openAddHouseModal = () => {
    setEditingHouse(null);
    setPropertyName('');
    setPropertyLocation('');
    setPropertyAddress('');
    setDueDay(5);
    setIsHouseModalOpen(true);
  };

  const openEditHouseModal = (house: House) => {
    setEditingHouse(house);
    setPropertyName(house.name);
    setPropertyLocation(house.location || '');
    setPropertyAddress(house.address || '');
    setDueDay(house.dueDay || 5);
    setIsHouseModalOpen(true);
  };

  const handleHouseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyName.trim()) return;

    if (editingHouse) {
      onEditHouse({
        ...editingHouse,
        name: propertyName.trim(),
        location: propertyLocation.trim() || undefined,
        address: propertyAddress.trim() || undefined,
        dueDay: Number(dueDay),
        updatedAt: new Date().toISOString(),
      });
    } else {
      const defaultRooms: RoomDetails[] = [
        { id: `rm-${Date.now()}-1`, name: 'Room 1', monthlyRent: 12000, isOccupied: false },
        { id: `rm-${Date.now()}-2`, name: 'Room 2', monthlyRent: 12000, isOccupied: false },
      ];
      onAddHouse({
        name: propertyName.trim(),
        location: propertyLocation.trim() || undefined,
        address: propertyAddress.trim() || undefined,
        dueDay: Number(dueDay),
        rooms: defaultRooms.map(r => r.name),
        roomsDetails: defaultRooms,
      });
    }

    setIsHouseModalOpen(false);
  };

  // Handlers for Rooms
  const openAddRoomModal = (houseId: string) => {
    setTargetHouseId(houseId);
    setEditingRoom(null);
    const house = houses.find(h => h.id === houseId);
    const currentRoomCount = (house?.roomsDetails?.length || house?.rooms?.length || 0) + 1;
    setRoomName(`Room ${currentRoomCount}`);
    setRoomRent(12000);
    setRoomAdvance('');
    setRoomTenantName('');
    setRoomTenantPhone('');
    setRoomProofType('Aadhaar Card');
    setRoomProofFile(undefined);
    setIsRoomModalOpen(true);
  };

  const openEditRoomModal = (houseId: string, room: RoomDetails) => {
    setTargetHouseId(houseId);
    setEditingRoom(room);
    setRoomName(room.name);
    setRoomRent(room.monthlyRent);
    setRoomAdvance(room.advanceAmount || '');
    setRoomTenantName(room.tenantName || '');
    setRoomTenantPhone(room.tenantPhone || '');
    setRoomProofType(room.tenantAddressProofType || 'Aadhaar Card');
    setRoomProofFile(room.tenantAddressProofFile);
    setIsRoomModalOpen(true);
  };

  const handleRoomFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setRoomProofFile({
        fileName: file.name,
        fileData: reader.result as string,
        fileType: file.type,
        fileSize: file.size,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetHouseId || !roomName.trim() || !roomRent) return;

    const house = houses.find(h => h.id === targetHouseId);
    if (!house) return;

    const updatedRoomsDetails = [...(house.roomsDetails || [])];

    if (editingRoom) {
      const idx = updatedRoomsDetails.findIndex(r => r.id === editingRoom.id);
      if (idx !== -1) {
        updatedRoomsDetails[idx] = {
          ...editingRoom,
          name: roomName.trim(),
          monthlyRent: Number(roomRent),
          advanceAmount: roomAdvance ? Number(roomAdvance) : undefined,
          tenantName: roomTenantName.trim() || undefined,
          tenantPhone: roomTenantPhone.trim() || undefined,
          tenantAddressProofType: roomTenantName.trim() ? roomProofType : undefined,
          tenantAddressProofFile: roomTenantName.trim() ? roomProofFile : undefined,
          isOccupied: Boolean(roomTenantName.trim()),
        };
      }
    } else {
      const newRoom: RoomDetails = {
        id: `rm-${Date.now()}`,
        name: roomName.trim(),
        monthlyRent: Number(roomRent),
        advanceAmount: roomAdvance ? Number(roomAdvance) : undefined,
        tenantName: roomTenantName.trim() || undefined,
        tenantPhone: roomTenantPhone.trim() || undefined,
        tenantAddressProofType: roomTenantName.trim() ? roomProofType : undefined,
        tenantAddressProofFile: roomTenantName.trim() ? roomProofFile : undefined,
        isOccupied: Boolean(roomTenantName.trim()),
      };
      updatedRoomsDetails.push(newRoom);
    }

    onEditHouse({
      ...house,
      roomsDetails: updatedRoomsDetails,
      rooms: updatedRoomsDetails.map(r => r.name),
      updatedAt: new Date().toISOString(),
    });

    setIsRoomModalOpen(false);
  };

  const handleConfirmDeleteRoom = () => {
    if (!deleteRoomConfirm) return;
    const { houseId, roomId } = deleteRoomConfirm;
    const house = houses.find(h => h.id === houseId);
    if (!house) return;

    const updatedRoomsDetails = (house.roomsDetails || []).filter(r => r.id !== roomId);

    onEditHouse({
      ...house,
      roomsDetails: updatedRoomsDetails,
      rooms: updatedRoomsDetails.map(r => r.name),
      updatedAt: new Date().toISOString(),
    });

    setDeleteRoomConfirm(null);
  };

  const openDocumentPreview = (file: AddressProofFile) => {
    const newWindow = window.open();
    if (newWindow) {
      if (file.fileType.startsWith('image/')) {
        newWindow.document.write(`<img src="${file.fileData}" style="max-width:100%; height:auto;" alt="${file.fileName}" />`);
      } else {
        newWindow.document.write(`<iframe src="${file.fileData}" style="width:100%; height:100vh; border:none;"></iframe>`);
      }
    }
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* Header (Clean Page Title with CTA) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Properties</h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400 mt-0.5 font-medium">Manage your rental properties and room records</p>
        </div>
        <button
          onClick={openAddHouseModal}
          className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 font-bold text-sm shadow-md transition-all duration-150 cursor-pointer"
        >
          <Plus className="w-5 h-5 stroke-[2.5]" />
          <span>Add Property</span>
        </button>
      </div>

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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {houses.map((house) => {
            const totalPropertyRent = getHouseMonthlyRent(house);
            const rooms = house.roomsDetails || [];

            return (
              <div
                key={house.id}
                className="bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-teal-500/30 transition-all duration-200 flex flex-col justify-between"
              >
                <div>
                  
                  {/* Property Header */}
                  <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-zinc-800/60">
                    <div className="flex items-start space-x-3">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-200 dark:border-zinc-700 flex items-center justify-center font-bold text-sm shrink-0 mt-0.5">
                        <Building2 className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-outfit font-bold text-slate-900 dark:text-white text-lg leading-tight">{house.name}</h3>
                          {house.location && (
                            <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700">
                              {house.location}
                            </span>
                          )}
                        </div>
                        {house.address && (
                          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 font-medium leading-normal">
                            {house.address}
                          </p>
                        )}
                        <span className="text-xs text-slate-400 dark:text-zinc-500 font-semibold block mt-1">Due Date: {formatDueDate(house.dueDay)}</span>
                      </div>
                    </div>
                    
                    {/* Actions */}
                    <div className="flex items-center space-x-1 shrink-0">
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
                    </div>
                  </div>

                  {/* Total Monthly Rental Income Summary */}
                  <div className="mt-4 p-3.5 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-between">
                    <div>
                      <span className="block text-[11px] font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-wider">
                        Total Monthly Rent Income
                      </span>
                      <span className="text-xs text-slate-500 dark:text-zinc-400 font-medium">Sum of {rooms.length} rooms</span>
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
                    <button
                      onClick={() => openAddRoomModal(house.id)}
                      className="text-xs font-bold text-slate-900 dark:text-zinc-200 hover:underline transition-colors cursor-pointer"
                    >
                      + Add Room
                    </button>
                  </div>

                  {/* Room Cards List */}
                  <div className="mt-3 space-y-2.5">
                    {rooms.length === 0 ? (
                      <div className="p-4 text-center border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl text-xs text-slate-400 font-medium">
                        No rooms added yet. Click "+ Add Room" to configure rooms.
                      </div>
                    ) : (
                      rooms.map((rm) => {
                        const isOccupied = Boolean(rm.tenantName && rm.tenantName.trim().length > 0);
                        const proofLabel = rm.tenantAddressProofType || rm.tenantAddressProof;

                        return (
                          <div
                            key={rm.id || rm.name}
                            className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-start justify-between gap-3 text-xs shadow-2xs transition-all"
                          >
                            <div className="space-y-1.5 flex-1">
                              {/* Room Header & Rent */}
                              <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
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
                                  {proofLabel && (
                                    <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-zinc-400 pt-0.5">
                                      <span className="flex items-center">
                                        <ShieldCheck className="w-3.5 h-3.5 mr-1.5 text-slate-700 dark:text-zinc-400 shrink-0" />
                                        <span>Address Proof: <strong className="font-bold text-slate-800 dark:text-zinc-200">{proofLabel}</strong></span>
                                      </span>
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

                            {/* Room Actions */}
                            <div className="flex items-center space-x-1">
                              <button
                                onClick={() => openEditRoomModal(house.id, rm)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-slate-200/50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                title="Edit Room"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteRoomConfirm({ houseId: house.id, roomId: rm.id, roomName: rm.name })}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-200/50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                                title="Delete Room"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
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
      )}

      {/* Property Modal */}
      <PropertyModal
        isOpen={isHouseModalOpen}
        onClose={() => setIsHouseModalOpen(false)}
        initialHouse={editingHouse}
        onSaveHouse={(data) => {
          if (editingHouse) {
            onEditHouse({
              ...editingHouse,
              name: data.name,
              location: data.location,
              address: data.address,
              dueDay: data.dueDay,
              updatedAt: new Date().toISOString(),
            });
          } else {
            onAddHouse(data);
          }
        }}
      />

      {/* Room Modal (With Advance Amount & TEXT-ONLY "Save Changes" Button) */}
      {isRoomModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingRoom ? `Edit ${editingRoom.name}` : 'Add Room to Property'}
              </h2>
              <button
                onClick={() => setIsRoomModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-900"
              >
                <X className="w-5 h-5 text-slate-400 dark:text-zinc-400" />
              </button>
            </div>

            <form onSubmit={handleRoomSubmit} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                    Room Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Room 101"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    className="w-full form-control-plain"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                    Monthly Rent ({currency}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="3500"
                    value={roomRent}
                    onChange={(e) => setRoomRent(e.target.value ? Number(e.target.value) : '')}
                    className="w-full form-control-plain font-bold"
                  />
                </div>
              </div>

              {/* Advance Amount (Security Deposit) Field */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Advance Amount / Security Deposit ({currency})
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 10000"
                  value={roomAdvance}
                  onChange={(e) => setRoomAdvance(e.target.value ? Number(e.target.value) : '')}
                  className="w-full form-control-plain font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Tenant Name (Leave empty if vacant)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Ramesh Kumar"
                  value={roomTenantName}
                  onChange={(e) => setRoomTenantName(e.target.value)}
                  className="w-full form-control-plain"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Tenant Phone Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. +91 98765 12345"
                  value={roomTenantPhone}
                  onChange={(e) => setRoomTenantPhone(e.target.value)}
                  className="w-full form-control-plain"
                />
              </div>

              {/* Address Proof Type Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Type of Address Proof
                </label>
                <select
                  value={roomProofType}
                  onChange={(e) => setRoomProofType(e.target.value)}
                  className="w-full form-select-plain"
                >
                  {proofTypeOptions.map(opt => (
                    <option key={opt} value={opt} className="dark:bg-[#141414]">
                      {opt}
                    </option>
                  ))}
                </select>

                {roomProofType === 'Other' && (
                  <div className="mt-2 animate-fade-in">
                    <input
                      type="text"
                      required
                      placeholder="Specify Custom Address Proof Type"
                      value={customProofType}
                      onChange={(e) => setCustomProofType(e.target.value)}
                      className="w-full form-control-plain text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Address Proof File Upload Component */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Upload Document File (PDF, JPG, PNG)
                </label>

                {roomProofFile ? (
                  <div className="p-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900 flex items-center justify-between">
                    <div className="flex items-center space-x-2 truncate">
                      <FileText className="w-4 h-4 text-slate-700 dark:text-zinc-300 shrink-0" />
                      <div className="truncate text-xs">
                        <span className="font-semibold text-slate-900 dark:text-white truncate block">
                          {roomProofFile.fileName}
                        </span>
                        {roomProofFile.fileSize && (
                          <span className="text-[10px] text-slate-400">
                            {(roomProofFile.fileSize / 1024).toFixed(1)} KB
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRoomProofFile(undefined)}
                      className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-zinc-800 text-xs font-bold"
                      title="Remove File"
                    >
                      <X className="w-4 h-4 text-rose-500" />
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center p-4 rounded-xl border-2 border-dashed border-slate-300 dark:border-zinc-700 hover:border-indigo-500 dark:hover:border-zinc-500 bg-slate-50/50 dark:bg-zinc-900/40 cursor-pointer transition-colors text-center">
                    <Upload className="w-6 h-6 text-slate-400 mb-1" />
                    <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      Click to upload document file
                    </span>
                    <span className="text-[10px] text-slate-400 mt-0.5">
                      PDF, JPG, JPEG, or PNG up to 10MB
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={handleRoomFileUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Text-Only Action Buttons: Simplified "Save Changes" */}
              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsRoomModalOpen(false)}
                  className="form-btn text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary text-sm font-semibold"
                >
                  {editingRoom ? 'Save Changes' : 'Add Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Room Confirmation Dialog Modal (TEXT-ONLY Buttons) */}
      {deleteRoomConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Room?</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Are you sure you want to delete <span className="font-bold text-slate-800 dark:text-zinc-200">{deleteRoomConfirm.roomName}</span>? This will permanently remove the room and its tenant records.
            </p>
            {/* Text-Only Buttons */}
            <div className="flex justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteRoomConfirm(null)}
                className="form-btn text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteRoom}
                className="form-btn text-white bg-rose-600 hover:bg-rose-500 text-sm font-semibold shadow-md"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Property Confirmation Modal (TEXT-ONLY Buttons) */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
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
      )}

    </div>
  );
};
