import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { House, RoomDetails } from '../../types';

interface PropertyModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialHouse?: House | null;
  onSaveHouse: (houseData: Omit<House, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
}

export const PropertyModal: React.FC<PropertyModalProps> = ({
  isOpen,
  onClose,
  initialHouse,
  onSaveHouse,
}) => {
  const [propertyName, setPropertyName] = useState('');
  const [propertyLocation, setPropertyLocation] = useState('');
  const [dueDay, setDueDay] = useState<number>(5);

  useEffect(() => {
    if (initialHouse) {
      setPropertyName(initialHouse.name);
      setPropertyLocation(initialHouse.location || initialHouse.address || '');
      setDueDay(initialHouse.dueDay || 5);
    } else {
      setPropertyName('');
      setPropertyLocation('');
      setDueDay(5);
    }
  }, [initialHouse, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!propertyName.trim()) return;

    if (initialHouse) {
      onSaveHouse({
        id: initialHouse.id,
        name: propertyName.trim(),
        location: propertyLocation.trim() || undefined,
        address: propertyLocation.trim() || undefined,
        dueDay: Number(dueDay),
      });
    } else {
      const defaultRooms: RoomDetails[] = [
        { id: `rm-${Date.now()}-1`, name: 'Room 1', monthlyRent: 12000, isOccupied: false },
        { id: `rm-${Date.now()}-2`, name: 'Room 2', monthlyRent: 12000, isOccupied: false },
      ];
      onSaveHouse({
        name: propertyName.trim(),
        location: propertyLocation.trim() || undefined,
        address: propertyLocation.trim() || undefined,
        dueDay: Number(dueDay),
        rooms: defaultRooms.map(r => r.name),
        roomsDetails: defaultRooms,
      });
    }
    onClose();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fadeIn">
      <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
        
        {/* Header (No Icon) */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
          <div>
            <h2 className="font-outfit text-lg font-bold text-slate-900 dark:text-white">
              {initialHouse ? 'Edit Property Details' : 'Add New Property'}
            </h2>
            <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium">Enter your property details to get started.</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Property Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Mazra Ville"
              value={propertyName}
              onChange={(e) => setPropertyName(e.target.value)}
              className="w-full form-control-plain"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Location
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Chennai (No. 12, Main Road, Anna Nagar - 600040)"
              value={propertyLocation}
              onChange={(e) => setPropertyLocation(e.target.value)}
              className="w-full form-control-plain h-auto py-2 resize-none font-sans"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Due Date
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                min="1"
                max="29"
                required
                value={dueDay}
                onChange={(e) => setDueDay(Math.min(29, Math.max(1, Number(e.target.value))))}
                className="w-16 form-control-plain text-center font-bold text-sm"
              />
              <span className="text-xs text-slate-500 dark:text-zinc-400 font-semibold">
                {getOrdinalSuffix(dueDay)} of every month
              </span>
            </div>
          </div>

          <div className="pt-2 flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="form-btn text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary text-sm font-semibold cursor-pointer"
            >
              {initialHouse ? 'Save Changes' : 'Create Property'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
