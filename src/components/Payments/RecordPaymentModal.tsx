import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, Receipt } from 'lucide-react';
import confetti from 'canvas-confetti';
import { House, Payment, PaymentMode, PaymentStatus, CurrencySymbol, getHouseMonthlyRent } from '../../types';
import { currencyService } from '../../services/currencyService';

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  houses: House[];
  currency: CurrencySymbol;
  initialHouseId?: string;
  initialPayment?: Payment | null;
  onSavePayment: (paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  houses,
  currency,
  initialHouseId,
  initialPayment,
  onSavePayment,
}) => {
  const getTodayStr = () => new Date().toISOString().substring(0, 10);

  const [houseId, setHouseId] = useState<string>('');
  const [selectedRoom, setSelectedRoom] = useState<string>('');
  const [amount, setAmount] = useState<number | ''>('');
  const [paymentDate, setPaymentDate] = useState<string>(getTodayStr());
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [customPaymentMode, setCustomPaymentMode] = useState<string>('');
  const [status, setStatus] = useState<PaymentStatus>('Paid');
  const [notes, setNotes] = useState<string>('');

  // Dynamically compute rooms for selected house
  const selectedHouse = houses.find(h => h.id === houseId);
  const houseRooms = selectedHouse?.rooms?.length 
    ? selectedHouse.rooms 
    : ['Room 101', 'Room 102', 'Room 103', 'Room 104'];

  const getRoomRent = (house: House | undefined, roomName: string): number => {
    if (!house) return 3500;
    const roomDetail = house.roomsDetails?.find(r => r.name === roomName);
    if (roomDetail) return roomDetail.monthlyRent;
    return 3500;
  };

  useEffect(() => {
    if (initialPayment) {
      setHouseId(initialPayment.houseId);
      setSelectedRoom(initialPayment.room || houseRooms[0] || 'Room 101');
      setAmount(initialPayment.amount);
      setPaymentDate(initialPayment.paymentDate);
      
      const isStandardMode = ['UPI', 'Bank Transfer', 'Cash'].includes(initialPayment.paymentMode);
      if (isStandardMode) {
        setPaymentMode(initialPayment.paymentMode as PaymentMode);
        setCustomPaymentMode('');
      } else {
        setPaymentMode('Other');
        setCustomPaymentMode(initialPayment.paymentMode);
      }
      
      setStatus(initialPayment.status);
      setNotes(initialPayment.notes || '');
    } else {
      const selectedId: string = initialHouseId || (houses.length > 0 ? houses[0].id : '');
      setHouseId(selectedId);
      
      const house = houses.find(h => h.id === selectedId);
      const rooms = house?.rooms?.length ? house.rooms : ['Room 101', 'Room 102', 'Room 103', 'Room 104'];
      const defaultRoom = rooms[0];
      setSelectedRoom(defaultRoom);

      const defaultRent = getRoomRent(house, defaultRoom);
      setAmount(defaultRent);
      setPaymentDate(getTodayStr());
      setPaymentMode('UPI');
      setCustomPaymentMode('');
      setStatus('Paid');
      setNotes('');
    }
  }, [isOpen, initialHouseId, initialPayment, houses]);

  const handleHouseChange = (newHouseId: string) => {
    setHouseId(newHouseId);
    const house = houses.find(h => h.id === newHouseId);
    if (house) {
      const rooms = house.rooms?.length ? house.rooms : ['Room 101', 'Room 102', 'Room 103', 'Room 104'];
      const defaultRoom = rooms[0];
      setSelectedRoom(defaultRoom);
      if (!initialPayment) {
        setAmount(getRoomRent(house, defaultRoom));
      }
    }
  };

  const handleRoomChange = (newRoomName: string) => {
    setSelectedRoom(newRoomName);
    if (!initialPayment) {
      const house = houses.find(h => h.id === houseId);
      setAmount(getRoomRent(house, newRoomName));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!houseId || !amount) return;

    const finalMode = paymentMode === 'Other' && customPaymentMode.trim() 
      ? customPaymentMode.trim() 
      : paymentMode;

    onSavePayment({
      id: initialPayment?.id,
      houseId,
      room: selectedRoom,
      amount: Number(amount),
      paymentDate,
      paymentMode: finalMode,
      status,
      notes: notes.trim() || undefined,
    });

    // Trigger confetti effect for fast feedback
    try {
      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#10b981', '#6366f1', '#3b82f6'],
      });
    } catch {}

    onClose();
  };

  if (!isOpen) return null;

  const paymentModes: PaymentMode[] = ['UPI', 'Bank Transfer', 'Cash', 'Other'];
  const paymentStatuses: PaymentStatus[] = ['Paid', 'Partial', 'Advance'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-fadeIn">
      <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-scaleUp">
        
        {/* Modal Header (No Icon) */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800/80 pb-3">
          <div>
            <h2 className="font-outfit text-lg font-bold text-slate-900 dark:text-white">
              {initialPayment ? 'Edit Rent Record' : 'Record Rent Received'}
            </h2>
            <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium">Record monthly rent received into your personal ledger</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* House Select */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Select Property *
            </label>
            <select
              value={houseId}
              onChange={(e) => handleHouseChange(e.target.value)}
              required
              className="w-full form-select-plain focus:ring-slate-900 dark:focus:ring-zinc-400"
            >
              <option value="" disabled>Select property...</option>
              {houses.map(h => (
                <option key={h.id} value={h.id} className="dark:bg-[#141414]">
                  {h.name} {h.location ? `(${h.location})` : ''} — ({h.roomsDetails?.length || h.rooms?.length || 0} Rooms)
                </option>
              ))}
            </select>
          </div>

          {/* Room Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Select Room *
            </label>
            <select
              value={selectedRoom}
              onChange={(e) => handleRoomChange(e.target.value)}
              className="w-full form-select-plain focus:ring-slate-900 dark:focus:ring-zinc-400"
            >
              {selectedHouse?.roomsDetails && selectedHouse.roomsDetails.length > 0 ? (
                selectedHouse.roomsDetails.map(rm => (
                  <option key={rm.id} value={rm.name} className="dark:bg-[#141414]">
                    {rm.name} {rm.tenantName ? `— Tenant: ${rm.tenantName} (${currencyService.formatCurrency(rm.monthlyRent, currency)}/mo)` : '— (Vacant)'}
                  </option>
                ))
              ) : (
                houseRooms.map(rm => (
                  <option key={rm} value={rm} className="dark:bg-[#141414]">
                    {rm}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Amount Received ({currency}) *
              </label>
              <input
                type="number"
                required
                min="1"
                placeholder="25000"
                value={amount}
                onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : '')}
                className="w-full form-control-plain font-bold focus:ring-slate-900 dark:focus:ring-zinc-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Record Date *
              </label>
              <input
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full form-control-plain focus:ring-slate-900 dark:focus:ring-zinc-400"
              />
            </div>
          </div>

          {/* Payment Method Selector Pills */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              Payment Method
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {paymentModes.map(mode => (
                <button
                  type="button"
                  key={mode}
                  onClick={() => setPaymentMode(mode)}
                  className={`form-chip border text-center ${
                    paymentMode === mode
                      ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-slate-900 dark:border-zinc-100 shadow-sm font-bold'
                      : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {/* Custom Payment Method Text Input if Other */}
            {paymentMode === 'Other' && (
              <div className="mt-2 animate-fade-in">
                <input
                  type="text"
                  required
                  placeholder="Specify Custom Payment Method (e.g. Wallet, Wire, Crypto)"
                  value={customPaymentMode}
                  onChange={(e) => setCustomPaymentMode(e.target.value)}
                  className="w-full form-control-plain focus:ring-slate-900 dark:focus:ring-zinc-400 text-xs"
                />
              </div>
            )}
          </div>

          {/* Standardized Status Selector Pills */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
              Status
            </label>
            <div className="grid grid-cols-3 gap-2">
              {paymentStatuses.map(st => (
                <button
                  type="button"
                  key={st}
                  onClick={() => setStatus(st)}
                  className={`form-chip border text-center ${
                    status === st
                      ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-slate-900 dark:border-zinc-100 shadow-sm font-bold'
                      : 'border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Multiline Notes Textarea */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
              Notes
            </label>
            <textarea
              rows={3}
              placeholder="Add any record details or notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full form-control-plain h-auto py-2.5 resize-none font-sans focus:ring-slate-900 dark:focus:ring-zinc-400 text-sm"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="form-btn text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary text-sm font-semibold"
            >
              {initialPayment ? 'Update Record' : 'Record Rent'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
