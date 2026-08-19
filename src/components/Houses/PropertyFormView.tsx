import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, 
  Building2, 
  Plus, 
  Trash2, 
  DoorOpen, 
  Upload, 
  FileText
} from 'lucide-react';
import { House, RoomDetails, AddressProofType, AddressProofFile } from '../../types';
import { currencyService } from '../../services/currencyService';
import { CustomSelect } from '../Common/CustomSelect';
import { PdfIconSVG, JpgIconSVG, PngIconSVG } from '../Common/FileTypeIcons';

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
      if (initialHouse.roomsDetails && initialHouse.roomsDetails.length > 0) {
        setRoomsDetails(JSON.parse(JSON.stringify(initialHouse.roomsDetails)));
      } else if (initialHouse.rooms && initialHouse.rooms.length > 0) {
        setRoomsDetails(
          initialHouse.rooms.map((rName, idx) => ({
            id: `room-${Date.now()}-${idx}`,
            name: rName,
            monthlyRent: 12000,
          }))
        );
      } else {
        setRoomsDetails([]);
      }
    } else {
      setPropertyName('');
      setPropertyAddress('');
      setAddressQuery('');
      setDueDay(5);
      setRoomsDetails([
        {
          id: `room-${Date.now()}-1`,
          name: '',
          monthlyRent: '' as any,
        },
      ]);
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

  const handleAddRoom = () => {
    const nextIndex = roomsDetails.length + 1;
    const newRoom: RoomDetails = {
      id: `room-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      name: '',
      monthlyRent: '' as any,
    };
    setRoomsDetails(prev => [newRoom, ...prev]);
  };

  const handleRemoveRoom = (roomId: string) => {
    setRoomsDetails(prev => prev.filter(r => r.id !== roomId));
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
    // Strip non-digits and enforce 10 digits max
    const digitsOnly = rawVal.replace(/\D/g, '').slice(0, 10);
    handleRoomChange(roomId, 'tenantPhone', digitsOnly);
  };

  const handleRoomFileUpload = (roomId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const proofFile: AddressProofFile = {
        fileName: file.name,
        fileData: reader.result as string,
        fileType: file.type,
        fileSize: file.size,
      };
      handleRoomChange(roomId, 'tenantAddressProofFile', proofFile);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyName.trim()) return;

    const finalAddress = propertyAddress.trim() || addressQuery.trim();

    const cleanedRooms = roomsDetails.map((r, idx) => ({
      ...r,
      name: r.name.trim() || `Room ${roomsDetails.length - idx}`,
      monthlyRent: Math.max(0, Number(r.monthlyRent) || 0),
      advanceAmount: r.advanceAmount !== undefined && r.advanceAmount !== null && String(r.advanceAmount) !== '' 
        ? Math.max(0, Number(r.advanceAmount) || 0) 
        : undefined,
      tenantName: r.tenantName?.trim() || undefined,
      tenantPhone: r.tenantPhone?.trim() || undefined,
    }));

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

  return (
    <div className="space-y-6 pb-16 animate-fadeIn max-w-4xl mx-auto">
      
      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Sticky Header Bar with Save & Cancel Buttons (Sticky Below Navbar) */}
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
                Manage property and room details
              </p>
            </div>
          </div>

          {/* Top Save & Cancel Actions */}
          <div className="flex items-center space-x-3 self-end sm:self-auto">
            <button
              type="button"
              onClick={onCancel}
              className="form-btn text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 text-sm font-semibold py-2 px-4"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary text-sm font-semibold cursor-pointer py-2 px-5"
            >
              {initialHouse ? 'Save Changes' : 'Create Property'}
            </button>
          </div>
        </div>

        {/* 1. Basic Property Details Card */}
        <div className="p-6 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex items-center space-x-2 border-b border-slate-100 dark:border-zinc-800/80 pb-3">
            <Building2 className="w-5 h-5 text-slate-700 dark:text-zinc-300" />
            <h2 className="font-outfit font-bold text-base text-slate-900 dark:text-white">
              Property Details
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Property Name *
              </label>
              <input
                type="text"
                required
                placeholder="Mazra Ville"
                value={propertyName}
                onChange={(e) => setPropertyName(e.target.value)}
                className="w-full form-control-plain"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Due Date *
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min="1"
                  max="29"
                  required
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
                  className="w-20 form-control-plain text-center font-bold text-sm"
                />
                <span className="text-xs text-slate-500 dark:text-zinc-400 font-semibold">
                  {getOrdinalSuffix(dueDay || 5)} of every month
                </span>
              </div>
            </div>
          </div>

          {/* Plain Address Input (No Icons, No Maps Link) */}
          <div className="relative">
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Address
            </label>
            <input
              type="text"
              placeholder="Search address..."
              value={addressQuery}
              onFocus={() => setShowSuggestions(true)}
              onChange={(e) => {
                setAddressQuery(e.target.value);
                setPropertyAddress(e.target.value);
                setShowSuggestions(true);
              }}
              className="w-full form-control-plain"
            />

            {/* Suggestions Dropdown */}
            {showSuggestions && addressQuery.trim().length > 0 && (
              <div className="absolute z-20 top-full left-0 right-0 mt-1.5 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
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

        {/* 2. Inline Rooms Section */}
        <div className="p-6 rounded-2xl bg-white dark:bg-[#141414] border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-3">
            <div>
              <h2 className="font-outfit font-bold text-base text-slate-900 dark:text-white">
                Rooms ({roomsDetails.length})
              </h2>
            </div>
            {/* Tertiary Add Room Button */}
            <button
              type="button"
              onClick={handleAddRoom}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors flex items-center space-x-1.5 cursor-pointer bg-transparent"
            >
              <Plus className="w-3.5 h-3.5 text-slate-500 dark:text-zinc-400" />
              <span>Add Room</span>
            </button>
          </div>

          {roomsDetails.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl text-xs text-slate-400 font-medium">
              No rooms added yet. Click "+ Add Room" to add rooms.
            </div>
          ) : (
            <div className="space-y-4">
              {roomsDetails.map((room, index) => {
                // Room is occupied if tenantName is defined (even if empty string "")
                const isOccupied = room.tenantName !== undefined;

                return (
                  <div key={room.id || index} className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800/80 space-y-3 relative">
                    
                    {/* Room Name & Rent Header */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                            Room Name *
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Room 1"
                            value={room.name}
                            onChange={(e) => handleRoomChange(room.id, 'name', e.target.value)}
                            className="w-full form-control-plain text-xs font-semibold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                            Rent ({currency}) *
                          </label>
                          <input
                            type="number"
                            required
                            min="0"
                            step="500"
                            placeholder="12000"
                            value={room.monthlyRent === 0 ? '' : room.monthlyRent}
                            onChange={(e) => {
                              const val = e.target.value;
                              handleRoomChange(room.id, 'monthlyRent', val === '' ? '' : Number(val));
                            }}
                            className="w-full form-control-plain text-xs font-semibold"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveRoom(room.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-slate-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer mt-4"
                        title="Delete Room"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Occupancy Toggle & Tenant Details */}
                    <div className="pt-2 border-t border-slate-200/60 dark:border-zinc-800/60 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                          Tenant Status
                        </span>
                        <div className="flex items-center space-x-1.5 bg-slate-200/60 dark:bg-zinc-800 p-1 rounded-xl">
                          <button
                            type="button"
                            onClick={() => {
                              handleRoomChange(room.id, 'tenantName', undefined);
                              handleRoomChange(room.id, 'tenantPhone', '');
                              handleRoomChange(room.id, 'advanceAmount', undefined);
                              handleRoomChange(room.id, 'tenantAddressProofFile', undefined);
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              !isOccupied
                                ? 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-500 dark:text-zinc-400'
                            }`}
                          >
                            Vacant
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (room.tenantName === undefined) {
                                handleRoomChange(room.id, 'tenantName', '');
                              }
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              isOccupied
                                ? 'bg-white dark:bg-zinc-950 text-slate-900 dark:text-white shadow-xs'
                                : 'text-slate-500 dark:text-zinc-400'
                            }`}
                          >
                            Occupied
                          </button>
                        </div>
                      </div>

                      {/* Tenant Info Form if Occupied (Plain Text Labels with Professional Placeholders) */}
                      {isOccupied && (
                        <div className="space-y-3 pt-1 animate-fadeIn">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                                Tenant Name *
                              </label>
                              <input
                                type="text"
                                required
                                placeholder="Ramesh Kumar"
                                value={room.tenantName || ''}
                                onChange={(e) => handleRoomChange(room.id, 'tenantName', e.target.value)}
                                className="w-full form-control-plain text-xs font-medium"
                              />
                            </div>

                            {/* Phone Field with Shared CustomSelect Country Code */}
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                                Phone Number
                              </label>
                              <div className="flex items-center space-x-2">
                                <div className="w-28 shrink-0">
                                  <CustomSelect
                                    value={room.tenantCountryCode || '+91'}
                                    onChange={(val) => handleRoomChange(room.id, 'tenantCountryCode', val)}
                                    options={COUNTRY_CODES}
                                  />
                                </div>
                                <input
                                  type="tel"
                                  maxLength={10}
                                  placeholder="9876543210"
                                  value={room.tenantPhone || ''}
                                  onChange={(e) => handlePhoneChange(room.id, e.target.value)}
                                  className="w-full form-control-plain text-xs font-medium tracking-wide"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                                Advance ({currency})
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="1000"
                                placeholder="50000"
                                value={room.advanceAmount ?? ''}
                                onChange={(e) => handleRoomChange(room.id, 'advanceAmount', e.target.value === '' ? '' : Number(e.target.value))}
                                className="w-full form-control-plain text-xs font-medium"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                                Address Proof
                              </label>
                              <CustomSelect
                                value={room.tenantAddressProofType || 'Aadhaar Card'}
                                onChange={(val) => handleRoomChange(room.id, 'tenantAddressProofType', val as AddressProofType)}
                                options={addressProofTypes.map(t => ({ value: t, label: t }))}
                              />
                            </div>
                          </div>

                          {/* Address Proof File Uploader & Display (File-type icons & spaced remove button) */}
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 dark:text-zinc-400 mb-1">
                              Address Proof Document
                            </label>
                            {room.tenantAddressProofFile ? (
                              <div className="p-3.5 pr-5 rounded-2xl bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex items-center justify-between gap-4 shadow-2xs">
                                <div className="flex items-center space-x-3 truncate">
                                  {(() => {
                                    const ext = room.tenantAddressProofFile.fileName.split('.').pop()?.toLowerCase();
                                    if (ext === 'pdf') return <PdfIconSVG className="w-8 h-8 shrink-0" />;
                                    if (ext === 'jpg' || ext === 'jpeg') return <JpgIconSVG className="w-8 h-8 shrink-0" />;
                                    if (ext === 'png') return <PngIconSVG className="w-8 h-8 shrink-0" />;
                                    return <FileText className="w-8 h-8 text-slate-500 shrink-0" />;
                                  })()}
                                  <div className="truncate text-xs">
                                    <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate block">
                                      {room.tenantAddressProofFile.fileName}
                                    </span>
                                    {room.tenantAddressProofFile.fileSize && (
                                      <span className="text-[10px] text-slate-400 font-mono block mt-0.5">
                                        {(room.tenantAddressProofFile.fileSize / 1024).toFixed(1)} KB
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleRoomChange(room.id, 'tenantAddressProofFile', undefined)}
                                  className="text-xs font-semibold text-rose-500 hover:text-rose-600 hover:underline shrink-0 mr-1 px-1 cursor-pointer transition-colors"
                                >
                                  Remove File
                                </button>
                              </div>
                            ) : (
                              <label className="flex items-center justify-center w-full py-4 px-6 rounded-2xl bg-white dark:bg-zinc-950 border border-dashed border-slate-300 dark:border-zinc-800 text-xs text-slate-500 dark:text-zinc-400 hover:border-slate-400 dark:hover:border-zinc-700 cursor-pointer font-medium transition-colors shadow-2xs">
                                <Upload className="w-4 h-4 mr-2 text-slate-400 shrink-0" />
                                <span>Upload Document (PDF/Image)</span>
                                <input
                                  type="file"
                                  accept="image/*,.pdf"
                                  onChange={(e) => handleRoomFileUpload(room.id, e)}
                                  className="hidden"
                                />
                              </label>
                            )}
                          </div>

                        </div>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>

      </form>

    </div>
  );
};
