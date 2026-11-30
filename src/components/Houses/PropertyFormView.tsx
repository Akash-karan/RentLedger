import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Building2, 
  Plus, 
  Trash2, 
  DoorOpen, 
  Upload, 
  FileText,
  Edit3,
  X
} from 'lucide-react';
import { House, RoomDetails, AddressProofType, AddressProofFile, PROOF_ALLOWED_TYPES, PROOF_MAX_BYTES } from '../../types';
import { toast } from '../Common/Toast';
import { currencyService } from '../../services/currencyService';
import { CustomSelect } from '../Common/CustomSelect';
import { PdfIconSVG, JpgIconSVG, PngIconSVG } from '../Common/FileTypeIcons';
import { ModalPortal } from '../Common/ModalPortal';
import { ModalOverlay } from '../Common/ModalOverlay';
import { Button } from '../Common/Button';
import { FigmaPropertiesIcon } from '../Common/FigmaIcons';
import { compressImage } from '../../utils/image';

const MAX_SOURCE_IMAGE_BYTES = 25 * 1024 * 1024;

interface PropertyFormViewProps {
  initialHouse?: House | null;
  currency: string;
  onSaveHouse: (houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
  onCancel: () => void;
}

export const COUNTRY_CODES = [
  { value: '+91', label: '🇮🇳 +91' },
  { value: '+1', label: '🇺🇸 +1' },
  { value: '+44', label: '🇬🇧 +44' },
  { value: '+971', label: '🇦🇪 +971' },
  { value: '+65', label: '🇸🇬 +65' },
  { value: '+61', label: '🇦🇺 +61' },
  { value: '+966', label: '🇸🇦 +966' },
  { value: '+60', label: '🇲🇾 +60' },
];

const SUGGESTED_LOCATIONS = [
  'Anna Nagar, Chennai, Tamil Nadu, India',
  'T. Nagar, Chennai, Tamil Nadu, India',
  'Velachery, Chennai, Tamil Nadu, India',
  'Guindy, Chennai, Tamil Nadu, India',
  'Adyar, Chennai, Tamil Nadu, India',
  'OMR, Perungudi, Chennai, Tamil Nadu, India',
  'Indiranagar, Bengaluru, Karnataka, India',
  'Koramangala, Bengaluru, Karnataka, India',
  'HSR Layout, Bengaluru, Karnataka, India',
  'Whitefield, Bengaluru, Karnataka, India',
  'Gachibowli, Hyderabad, Telangana, India',
  'Banjara Hills, Hyderabad, Telangana, India',
  'Bandra West, Mumbai, Maharashtra, India',
  'Andheri West, Mumbai, Maharashtra, India',
  'Connaught Place, New Delhi, India',
];

export const PropertyFormView: React.FC<PropertyFormViewProps> = ({
  initialHouse,
  currency,
  onSaveHouse,
  onCancel,
}) => {
  const [propertyName, setPropertyName] = useState('');
  const [propertyAddress, setPropertyAddress] = useState('');
  const [dueDay, setDueDay] = useState<number>(5);
  const [roomsDetails, setRoomsDetails] = useState<RoomDetails[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);

  // Property Details Modal State
  const [isPropertyModalOpen, setIsPropertyModalOpen] = useState<boolean>(!initialHouse);
  const [modalError, setModalError] = useState<string | null>(null);
  const [roomWarning, setRoomWarning] = useState<string | null>(null);

  // Autocomplete state
  const [addressQuery, setAddressQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const addressProofTypes: AddressProofType[] = [
    'Aadhaar Card',
    'PAN Card',
    'Driving License',
    'Passport',
    'Voter ID',
    'Other',
  ];

  useEffect(() => {
    if (initialHouse) {
      setPropertyName(initialHouse.name);
      const addr = initialHouse.address || initialHouse.location || '';
      setPropertyAddress(addr);
      setAddressQuery(addr);
      setDueDay(initialHouse.dueDay || 5);
      setIsPropertyModalOpen(false);

      if (initialHouse.roomsDetails && initialHouse.roomsDetails.length > 0) {
        const roomsCopy = JSON.parse(JSON.stringify(initialHouse.roomsDetails));
        setRoomsDetails(roomsCopy);
        setActiveRoomId(roomsCopy[0]?.id || null);
      } else if (initialHouse.rooms && initialHouse.rooms.length > 0) {
        const generated = initialHouse.rooms.map((rName) => ({
          id: crypto.randomUUID(),
          name: rName,
          monthlyRent: 12000,
        }));
        setRoomsDetails(generated);
        setActiveRoomId(generated[0]?.id || null);
      } else {
        setRoomsDetails([]);
        setActiveRoomId(null);
      }
    } else {
      setPropertyName('');
      setPropertyAddress('');
      setAddressQuery('');
      setDueDay(5);
      setIsPropertyModalOpen(true);

      const initialRoomId = crypto.randomUUID();
      setRoomsDetails([
        {
          id: initialRoomId,
          name: 'Room 1',
          monthlyRent: '' as any,
        },
      ]);
      setActiveRoomId(initialRoomId);
    }
  }, [initialHouse]);

  // Autocomplete filtered list
  const filteredSuggestions = SUGGESTED_LOCATIONS.filter(loc =>
    loc.toLowerCase().includes(addressQuery.toLowerCase())
  );

  const handleSelectLocation = (loc: string) => {
    setPropertyAddress(loc);
    setAddressQuery(loc);
    setShowSuggestions(false);
  };

  const handleConfirmPropertyDetails = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!propertyName.trim()) {
      setModalError('Please enter a property name.');
      return;
    }
    setModalError(null);
    setIsPropertyModalOpen(false);
  };

  const handleAddRoom = () => {
    setRoomWarning(null);
    const nextNum = roomsDetails.length + 1;
    const newRoomId = crypto.randomUUID();
    const newRoom: RoomDetails = {
      id: newRoomId,
      name: `Room ${nextNum}`,
      monthlyRent: '' as any,
    };
    setRoomsDetails(prev => [...prev, newRoom]);
    setActiveRoomId(newRoomId);
  };

  const handleRemoveRoom = (roomId: string) => {
    if (roomsDetails.length <= 1 || roomsDetails[0]?.id === roomId) {
      setRoomWarning('First room cannot be deleted.');
      setTimeout(() => setRoomWarning(null), 3500);
      return;
    }
    setRoomWarning(null);
    setRoomsDetails(prev => {
      const updated = prev.filter(r => r.id !== roomId);
      if (activeRoomId === roomId) {
        setActiveRoomId(updated[0]?.id || null);
      }
      return updated;
    });
  };

  const handleRoomChange = (roomId: string, field: keyof RoomDetails, value: any) => {
    setRoomsDetails(prev =>
      prev.map(r => {
        if (r.id !== roomId) return r;
        return { ...r, [field]: value };
      })
    );
  };

  const handlePhoneChange = (roomId: string, rawVal: string) => {
    const digitsOnly = rawVal.replace(/\D/g, '').slice(0, 10);
    handleRoomChange(roomId, 'tenantPhone', digitsOnly);
  };

  const handleRoomFileUpload = async (roomId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    let file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!PROOF_ALLOWED_TYPES.includes(file.type)) {
      toast.show('Upload a PDF, JPG, PNG or WebP file.', 'error');
      return;
    }
    if (file.type.startsWith('image/') && file.size <= MAX_SOURCE_IMAGE_BYTES) {
      file = await compressImage(file).catch(() => file as File);
    }
    if (file.size > PROOF_MAX_BYTES) {
      toast.show('File is too large. The maximum size is 5 MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => toast.show('Could not read the selected file.', 'error');
    reader.onloadend = () => {
      const proofFile: AddressProofFile = {
        fileName: file.name,
        fileData: reader.result as string,
        fileType: file.type,
        fileSize: file.size,
      };
      handleRoomChange(roomId, 'tenantAddressProofFile', proofFile);
      const targetRoom = roomsDetails.find(r => r.id === roomId);
      if (targetRoom && !targetRoom.tenantAddressProofType) {
        handleRoomChange(roomId, 'tenantAddressProofType', 'Aadhaar Card');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyName.trim()) {
      setIsPropertyModalOpen(true);
      setModalError('Property name is required.');
      return;
    }

    const finalAddress = propertyAddress.trim() || addressQuery.trim();

    const cleanedRooms = roomsDetails.map((r, idx) => ({
      ...r,
      name: r.name.trim() || `Room ${idx + 1}`,
      monthlyRent: Math.max(0, Number(r.monthlyRent) || 0),
      advanceAmount: r.advanceAmount !== undefined && r.advanceAmount !== null && String(r.advanceAmount) !== '' 
        ? Math.max(0, Number(r.advanceAmount) || 0) 
        : undefined,
      tenantName: r.tenantName?.trim() || undefined,
      tenantPhone: r.tenantPhone?.trim() || undefined,
    }));

    if (propertyName.trim().length > 120) {
      toast.show('Property name must be 120 characters or fewer.', 'error');
      return;
    }
    if (finalAddress.length > 500) {
      toast.show('Address must be 500 characters or fewer.', 'error');
      return;
    }
    const roomNames = new Set<string>();
    for (const r of cleanedRooms) {
      const key = r.name.toLowerCase();
      if (roomNames.has(key)) {
        toast.show(`Two rooms are named "${r.name}". Room names must be unique.`, 'error');
        return;
      }
      roomNames.add(key);
      if (r.name.length > 80 || (r.tenantName?.length ?? 0) > 120) {
        toast.show(`Room "${r.name.slice(0, 20)}" has a name that is too long.`, 'error');
        return;
      }
      if (r.monthlyRent > 99999999 || (r.advanceAmount ?? 0) > 99999999) {
        toast.show(`Room "${r.name}" has an amount that is too large.`, 'error');
        return;
      }
    }

    onSaveHouse({
      ...(initialHouse ? { id: initialHouse.id } : {}),
      name: propertyName.trim(),
      address: finalAddress || undefined,
      location: finalAddress || undefined,
      dueDay: Number(dueDay) || 5,
      rooms: cleanedRooms.map(r => r.name),
      roomsDetails: cleanedRooms,
    });
  };

  const getOrdinalSuffix = (day: number) => {
    if (day > 3 && day < 21) return 'th';
    switch (day % 10) {
      case 1:  return 'st';
      case 2:  return 'nd';
      case 3:  return 'rd';
      default: return 'th';
    }
  };

  const formatDueDateText = (day: number) => {
    const validDay = (day >= 1 && day <= 29) ? day : 5;
    return `${validDay}${getOrdinalSuffix(validDay)} of month`;
  };

  const selectedRoom = roomsDetails.find(r => r.id === activeRoomId) || roomsDetails[0];

  return (
    <div className="space-y-6 pb-16 animate-fadeIn max-w-6xl mx-auto">
      
      {/* Property Details Modal */}
      {isPropertyModalOpen && (
        <ModalPortal>
          <ModalOverlay onClose={() => { if (initialHouse) { setIsPropertyModalOpen(false); } else { onCancel(); } }} className="animate-fadeIn">
            <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-scaleUp">
              
              {/* FIXED HEADER */}
              <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
                <h2 className="font-outfit text-lg font-bold text-slate-900 dark:text-white">
                  {initialHouse ? 'Edit Detail' : 'Add Detail'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    if (initialHouse) {
                      setIsPropertyModalOpen(false);
                    } else {
                      onCancel();
                    }
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* FORM WRAPPER */}
              <form onSubmit={handleConfirmPropertyDetails} className="flex flex-col flex-1 overflow-hidden min-h-0">
                
                {/* SCROLLABLE BODY */}
                <div className="p-6 space-y-4 overflow-y-auto flex-1">
                  
                  {modalError && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold">
                      {modalError}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      Property Name *
                    </label>
                    <input
                      type="text"
                      required
                      autoFocus
                      autoComplete="off"
                      placeholder="e.g. Mazra Ville or Sunrise Apartments"
                      value={propertyName}
                      onChange={(e) => {
                        setPropertyName(e.target.value);
                        if (e.target.value.trim()) setModalError(null);
                      }}
                      className="w-full form-control-plain"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      Rent Due Date *
                    </label>
                    <div className="flex items-center space-x-3">
                      <input
                        type="number"
                        min="1"
                        max="29"
                        required
                        autoComplete="off"
                        value={dueDay === 0 ? '' : dueDay}
                        onChange={(e) => {
                          const val = e.target.value;
                          setDueDay(val === '' ? 0 : Number(val));
                        }}
                        onBlur={() => {
                          if (dueDay < 1 || dueDay > 29) {
                            setDueDay(Math.min(29, Math.max(1, dueDay || 5)));
                          }
                        }}
                        className="w-24 form-control-plain text-center font-bold text-sm"
                      />
                      <span className="text-xs text-slate-600 dark:text-zinc-300 font-semibold">
                        {getOrdinalSuffix(dueDay || 5)} day of every month
                      </span>
                    </div>
                  </div>

                  <div className="relative">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      autoComplete="street-address"
                      placeholder="Search address or area..."
                      value={addressQuery}
                      onFocus={() => setShowSuggestions(true)}
                      onChange={(e) => {
                        setAddressQuery(e.target.value);
                        setPropertyAddress(e.target.value);
                        setShowSuggestions(true);
                      }}
                      className="w-full form-control-plain"
                    />

                    {showSuggestions && addressQuery.trim().length > 0 && (
                      <div className="absolute z-30 top-full left-0 right-0 mt-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xl max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                        {filteredSuggestions.map((loc, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => handleSelectLocation(loc)}
                            className="w-full text-left px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer transition-colors"
                          >
                            <span>{loc}</span>
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setShowSuggestions(false)}
                          className="w-full text-left px-4 py-2 text-[11px] font-bold text-slate-400 dark:text-zinc-500 hover:bg-slate-50 dark:hover:bg-zinc-800 text-center cursor-pointer"
                        >
                          Use Custom Address
                        </button>
                      </div>
                    )}
                  </div>

                </div>

                {/* FIXED FOOTER */}
                <div className="px-6 py-4 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-end space-x-3 shrink-0 bg-white dark:bg-[#141414] rounded-b-2xl">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={onCancel}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                  >
                    {initialHouse ? 'Save Detail' : 'Add Detail'}
                  </Button>
                </div>

              </form>

            </div>
          </ModalOverlay>
        </ModalPortal>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Header Bar */}
        <div className="sticky top-16 z-30 bg-slate-50/95 dark:bg-[#0a0a0a]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-zinc-800/80 py-4 -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all shadow-2xs">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={onCancel}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-outfit text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {initialHouse ? 'Edit Property' : 'Add Property'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 font-medium mt-0.5">
                Manage property details and rooms.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 self-end sm:self-auto">
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
            >
              {initialHouse ? 'Save Changes' : 'Create Property'}
            </Button>
          </div>
        </div>

        {/* 2-Column Split Layout matching handwritten wireframe sketch */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* LEFT COLUMN: Property Details Box & List of Rooms with Add Option */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Box 1: Property Details Summary Card */}
            <div className="p-6 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-3">
                <div className="flex items-center space-x-2">
                  <img src="/property.png" alt="Property Details" width={32} height={32} className="w-[32px] h-[32px] object-contain shrink-0" />
                  <h2 className="font-outfit font-bold text-base text-slate-900 dark:text-white">
                    Property Details
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPropertyModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors flex items-center space-x-1.5 cursor-pointer bg-transparent"
                >
                  <Edit3 className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
                  <span>Edit</span>
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block">
                    Property name
                  </span>
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white font-outfit block mt-0.5 truncate">
                    {propertyName || 'Unnamed Property'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block">
                      Rent due date
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 block mt-0.5">
                      {formatDueDateText(dueDay)}
                    </span>
                  </div>
                  <div className="-ml-[25px]">
                    <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500 block">
                      Address
                    </span>
                    <span className="text-xs font-medium text-slate-700 dark:text-zinc-300 block mt-0.5 truncate">
                      {propertyAddress || addressQuery || 'Not specified'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Box 2: List of Rooms with Add Option */}
            <div className="p-6 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-3">
                <div className="flex items-center space-x-2">
                  <img src="/Room.png" alt="Rooms List" width={32} height={32} className="w-[32px] h-[32px] object-contain shrink-0" />
                  <h2 className="font-outfit font-bold text-base text-slate-900 dark:text-white">
                    Rooms List ({roomsDetails.length})
                  </h2>
                </div>
              </div>

              {/* Warning alert if attempting to delete first room */}
              {roomWarning && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-semibold animate-fadeIn">
                  {roomWarning}
                </div>
              )}

              {/* List of room tabs & [+] Add option */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {roomsDetails.map((room, idx) => {
                  const isSelected = room.id === selectedRoom?.id;
                  const isOccupied = room.tenantName !== undefined && room.tenantName.trim().length > 0;

                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => {
                        setRoomWarning(null);
                        setActiveRoomId(room.id);
                      }}
                      className={`h-11 px-4 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 cursor-pointer border ${
                        isSelected
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 border-slate-900 dark:border-white shadow-md scale-105'
                          : 'bg-slate-100 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-slate-200/70 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 transition-colors shadow-2xs ${
                        isOccupied
                          ? 'bg-emerald-500 text-white'
                          : 'bg-rose-500 text-white'
                      }`}>
                        {idx + 1}
                      </span>
                      <span className="max-w-[100px] truncate">{room.name || `Room ${idx + 1}`}</span>
                    </button>
                  );
                })}

                {/* Dashed Add Room button placed next to room pills (Matching 1:1 size of created room buttons) */}
                <button
                  type="button"
                  onClick={handleAddRoom}
                  className="h-11 px-4 rounded-xl text-xs font-bold border border-dashed border-slate-300/60 dark:border-zinc-700/60 text-slate-600 dark:text-zinc-300 hover:border-slate-400 dark:hover:border-zinc-500 hover:bg-slate-100/80 dark:hover:bg-zinc-900 transition-all flex items-center space-x-2 cursor-pointer"
                  title="Add Room"
                >
                  <span className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 bg-indigo-500/15 dark:bg-indigo-500/25 text-indigo-600 dark:text-indigo-400">
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                  <span>Add</span>
                </button>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Room Details for Selected Room */}
          <div className="lg:col-span-7">
            <div className="p-6 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-3">
                <div className="flex items-center space-x-2">
                  <img src="/Room.png" alt="Room Details" width={32} height={32} className="w-[32px] h-[32px] object-contain shrink-0" />
                  <h2 className="font-outfit font-bold text-base text-slate-900 dark:text-white">
                    Room Details {selectedRoom ? `- ${selectedRoom.name || 'Selected Room'}` : ''}
                  </h2>
                </div>
                {selectedRoom && roomsDetails.length > 1 && roomsDetails[0]?.id !== selectedRoom.id && (
                  <button
                    type="button"
                    onClick={() => handleRemoveRoom(selectedRoom.id)}
                    className="text-xs font-semibold text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/50 transition-colors flex items-center space-x-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Room</span>
                  </button>
                )}
              </div>

              {!selectedRoom ? (
                <div className="p-12 text-center border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl space-y-3">
                  <p className="text-xs text-slate-400 font-medium">
                    No room selected or added. Click "Add" on the left to add a room.
                  </p>
                  <button
                    type="button"
                    onClick={handleAddRoom}
                    className="btn-primary text-xs font-semibold py-2 px-4 inline-flex items-center space-x-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Room</span>
                  </button>
                </div>
              ) : (
                <div key={selectedRoom.id} className="space-y-4 animate-fadeIn">
                  
                  {/* Room Name & Rent */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                        Room Name *
                      </label>
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        placeholder="e.g. Room 1 or Master Bedroom"
                        value={selectedRoom.name}
                        onChange={(e) => handleRoomChange(selectedRoom.id, 'name', e.target.value)}
                        className="w-full form-control-plain text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                        Rent Amount ({currency}) *
                      </label>
                      <input
                        type="number"
                        required
                        min="0"
                        step="500"
                        autoComplete="off"
                        placeholder="12000"
                        value={selectedRoom.monthlyRent === 0 ? '' : selectedRoom.monthlyRent}
                        onChange={(e) => {
                          const val = e.target.value;
                          handleRoomChange(selectedRoom.id, 'monthlyRent', val === '' ? '' : Number(val));
                        }}
                        className="w-full form-control-plain text-xs font-semibold"
                      />
                    </div>
                  </div>

                  {/* Tenant Status (Vacant / Occupied) */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                        Tenant Status
                      </span>
                      <div className="flex items-center space-x-1 bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl">
                        <button
                          type="button"
                          onClick={() => {
                            handleRoomChange(selectedRoom.id, 'tenantName', undefined);
                            handleRoomChange(selectedRoom.id, 'tenantPhone', '');
                            handleRoomChange(selectedRoom.id, 'advanceAmount', undefined);
                            handleRoomChange(selectedRoom.id, 'tenantAddressProofFile', undefined);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            selectedRoom.tenantName === undefined
                              ? 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-zinc-400'
                          }`}
                        >
                          Vacant
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedRoom.tenantName === undefined) {
                              handleRoomChange(selectedRoom.id, 'tenantName', '');
                            }
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            selectedRoom.tenantName !== undefined
                              ? 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-zinc-400'
                          }`}
                        >
                          Occupied
                        </button>
                      </div>
                    </div>

                    {/* Tenant Details if Occupied */}
                    {selectedRoom.tenantName !== undefined && (
                      <div className="space-y-4 pt-1 animate-fadeIn">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                              Tenant Name *
                            </label>
                            <input
                              type="text"
                              required
                              autoComplete="name"
                              placeholder="e.g. Ramesh Kumar"
                              value={selectedRoom.tenantName || ''}
                              onChange={(e) => handleRoomChange(selectedRoom.id, 'tenantName', e.target.value)}
                              className="w-full form-control-plain text-xs font-medium"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                              Phone Number
                            </label>
                            <input
                              type="tel"
                              maxLength={10}
                              autoComplete="tel"
                              placeholder="9876543210"
                              value={selectedRoom.tenantPhone || ''}
                              onChange={(e) => handlePhoneChange(selectedRoom.id, e.target.value)}
                              className="w-full form-control-plain text-xs font-medium tracking-wide"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                              Advance Deposit ({currency})
                            </label>
                            <input
                              type="number"
                              min="0"
                              step="1000"
                              autoComplete="off"
                              placeholder="50000"
                              value={selectedRoom.advanceAmount ?? ''}
                              onChange={(e) => handleRoomChange(selectedRoom.id, 'advanceAmount', e.target.value === '' ? '' : Number(e.target.value))}
                              className="w-full form-control-plain text-xs font-medium"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                              Address Proof Type
                            </label>
                            <CustomSelect
                              value={selectedRoom.tenantAddressProofType || 'Aadhaar Card'}
                              onChange={(val) => handleRoomChange(selectedRoom.id, 'tenantAddressProofType', val as AddressProofType)}
                              options={addressProofTypes.map(t => ({ value: t, label: t }))}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                            Address Proof Document
                          </label>
                          {selectedRoom.tenantAddressProofFile ? (
                            <div className="p-3.5 pr-5 rounded-2xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-4 shadow-2xs">
                              <div className="flex items-center space-x-3 truncate">
                                {(() => {
                                  const ext = selectedRoom.tenantAddressProofFile.fileName.split('.').pop()?.toLowerCase();
                                  if (ext === 'pdf') return <PdfIconSVG className="w-10 h-10 shrink-0" />;
                                  if (ext === 'jpg' || ext === 'jpeg') return <JpgIconSVG className="w-10 h-10 shrink-0" />;
                                  if (ext === 'png') return <PngIconSVG className="w-10 h-10 shrink-0" />;
                                  return <FileText className="w-10 h-10 text-slate-500 shrink-0" />;
                                })()}
                                <div className="truncate text-xs">
                                  <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate block">
                                    {selectedRoom.tenantAddressProofFile.fileName}
                                  </span>
                                  {selectedRoom.tenantAddressProofFile.fileSize && (
                                    <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                                      {(selectedRoom.tenantAddressProofFile.fileSize / 1024).toFixed(1)} KB
                                    </span>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRoomChange(selectedRoom.id, 'tenantAddressProofFile', undefined)}
                                className="text-xs font-semibold text-rose-500 hover:text-rose-600 hover:underline shrink-0 mr-1 px-1 cursor-pointer transition-colors"
                              >
                                Remove File
                              </button>
                            </div>
                          ) : (
                            <label className="flex items-center justify-center w-full py-4 px-6 rounded-2xl bg-slate-50 dark:bg-zinc-950 border border-dashed border-slate-300 dark:border-zinc-800 text-xs text-slate-500 dark:text-zinc-400 hover:border-slate-400 dark:hover:border-zinc-700 cursor-pointer font-medium transition-colors shadow-2xs">
                              <Upload className="w-4 h-4 mr-2 text-slate-400 shrink-0" />
                              <span>Upload Document (PDF/Image)</span>
                              <input
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                                onChange={(e) => handleRoomFileUpload(selectedRoom.id, e)}
                                className="hidden"
                              />
                            </label>
                          )}
                        </div>

                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>
          </div>

        </div>

      </form>
    </div>
  );
};
