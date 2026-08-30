import React, { useState, useEffect, useMemo } from 'react';
import { X, CheckCircle2, Receipt, AlertTriangle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { House, Payment, PaymentMode, PaymentStatus, CurrencySymbol, getHouseMonthlyRent } from '../../types';
import { currencyService } from '../../services/currencyService';
import { formatReadableDate } from '../../utils/dateUtils';
import { ModalPortal } from '../Common/ModalPortal';
import { CustomSelect } from '../Common/CustomSelect';

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  houses: House[];
  payments?: Payment[];
  currency: CurrencySymbol;
  initialHouseId?: string;
  initialPayment?: Payment | null;
  onSavePayment: (paymentData: Omit<Payment, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  houses,
  payments = [],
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

  // Calculate duplicate payment for same house + room + month & year
  const isDuplicatePayment = useMemo(() => {
    if (!houseId || !selectedRoom || !paymentDate) return false;
    const targetDate = new Date(paymentDate);
    if (isNaN(targetDate.getTime())) return false;
    const targetMonth = targetDate.getMonth();
    const targetYear = targetDate.getFullYear();

    return payments.some((p) => {
      if (initialPayment && p.id === initialPayment.id) return false;
      if (p.houseId !== houseId) return false;
      const pRoom = (p.room || '').trim().toLowerCase();
      const sRoom = selectedRoom.trim().toLowerCase();
      if (pRoom !== sRoom) return false;

      const pDate = new Date(p.paymentDate);
      return pDate.getMonth() === targetMonth && pDate.getFullYear() === targetYear;
    });
  }, [houseId, selectedRoom, paymentDate, payments, initialPayment]);

  // Dynamically compute rooms for selected house
  const selectedHouse = houses.find(h => h.id === houseId);
  const houseRooms = selectedHouse?.rooms?.length 
    ? selectedHouse.rooms 
    : ['Room 101', 'Room 102', 'Room 103', 'Room 104'];

  const selectedRoomDetail = selectedHouse?.roomsDetails?.find(r => r.name === selectedRoom);
  const isSelectedRoomVacant = selectedRoomDetail 
    ? !Boolean(selectedRoomDetail.tenantName && selectedRoomDetail.tenantName.trim().length > 0)
    : false;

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

      const rd = house?.roomsDetails?.find(r => r.name === defaultRoom);
      const isVacant = rd ? !Boolean(rd.tenantName && rd.tenantName.trim().length > 0) : false;
      const defaultRent = isVacant ? '' : getRoomRent(house, defaultRoom);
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
        const rd = house.roomsDetails?.find(r => r.name === defaultRoom);
        const isVacant = rd ? !Boolean(rd.tenantName && rd.tenantName.trim().length > 0) : false;
        setAmount(isVacant ? '' : getRoomRent(house, defaultRoom));
      }
    }
  };

  const handleRoomChange = (newRoomName: string) => {
    setSelectedRoom(newRoomName);
    if (!initialPayment) {
      const house = houses.find(h => h.id === houseId);
      const rd = house?.roomsDetails?.find(r => r.name === newRoomName);
      const isVacant = rd ? !Boolean(rd.tenantName && rd.tenantName.trim().length > 0) : false;
      setAmount(isVacant ? '' : getRoomRent(house, newRoomName));
    }
  };

  const playCoinSound = () => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const now = ctx.currentTime;

      // 1. High Metallic Coin Clink 1 (B5 -> E6)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(987.77, now);
      osc1.frequency.exponentialRampToValueAtTime(1318.51, now + 0.08);
      gain1.gain.setValueAtTime(0.4, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      // 2. High Metallic Coin Clink 2 (E6 -> B6 - Super Coin "Cha-Ching")
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1318.51, now + 0.08);
      osc2.frequency.exponentialRampToValueAtTime(1975.53, now + 0.22);
      gain2.gain.setValueAtTime(0.45, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.45);

      // 3. Metallic Coin Resonance Overtone (F#7 Shimmer)
      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(2959.96, now + 0.08);
      gain3.gain.setValueAtTime(0.15, now + 0.08);
      gain3.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

      osc3.connect(gain3);
      gain3.connect(ctx.destination);
      osc3.start(now + 0.08);
      osc3.stop(now + 0.5);

      // 4. Subtle Cash Drawer Latch Click (Filtered White Noise)
      const bufferSize = ctx.sampleRate * 0.04;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 3500;
      filter.Q.value = 3;

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.1, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.04);
    } catch (err) {
      console.warn('AudioContext coin sound error:', err);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSelectedRoomVacant || !houseId || amount === '' || Number(amount) <= 0) return;
    if (isDuplicatePayment && notes.trim().length === 0) return;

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

    // Play synthesized coin chime sound & pop-out confetti effect
    playCoinSound();
    try {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#10b981', '#fbbf24', '#3b82f6'],
      });
    } catch {}

    onClose();
  };

  if (!isOpen) return null;

  const paymentModes: PaymentMode[] = ['UPI', 'Bank Transfer', 'Cash', 'Other'];
  const paymentStatuses: PaymentStatus[] = ['Paid', 'Partial', 'Advance'];

  const propertyOptions = houses.map((h) => ({
    value: h.id,
    label: `${h.name} (${h.location || h.address || 'No location'})`,
  }));

  const roomOptions = houseRooms.map((rName) => {
    const rd = selectedHouse?.roomsDetails?.find(r => r.name === rName);
    const isVacant = rd ? !Boolean(rd.tenantName && rd.tenantName.trim().length > 0) : false;
    return {
      value: rName,
      label: `${rName}${isVacant ? ' (Vacant)' : ''}`,
    };
  });

  return (
    <ModalPortal>
      <div className="modal-overlay animate-fadeIn">
        <div className="bg-white dark:bg-[#141414] border border-slate-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-scaleUp">
          
          {/* FIXED HEADER */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800/80 flex items-center justify-between shrink-0">
            <div>
              <h2 className="font-outfit text-lg font-bold text-slate-900 dark:text-white">
                {initialPayment ? 'Edit Payment' : 'Record Payment'}
              </h2>
              <p className="text-xs text-slate-400 dark:text-zinc-500 font-medium">Log transactions and auto-generate tenant PDF receipts.</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* FORM WRAPPER */}
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden min-h-0">
            
            {/* SCROLLABLE BODY */}
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              
              {/* Property Dropdown */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Property *
                </label>
                <CustomSelect
                  options={propertyOptions.map(opt => {
                    const h = houses.find(house => house.id === opt.value);
                    const isViewer = h?.userRole === 'viewer';
                    return {
                      ...opt,
                      label: isViewer ? `${opt.label} (🔒 Viewer - Read Only)` : opt.label,
                    };
                  })}
                  value={houseId}
                  onChange={handleHouseChange}
                />
              </div>

              {/* Viewer Read-Only Notice */}
              {selectedHouse?.userRole === 'viewer' && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-semibold">
                  🔒 Read-Only Access: You have Viewer permission on <strong>{selectedHouse.name}</strong> and cannot record or edit payment records.
                </div>
              )}

              {/* Room Selection */}
              <div className={selectedHouse?.userRole === 'viewer' ? 'opacity-50 pointer-events-none' : ''}>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Select Room *
                </label>
                <CustomSelect
                  options={roomOptions}
                  value={selectedRoom}
                  onChange={handleRoomChange}
                />
              </div>

              {/* Rent Amount & Payment Date Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                    Rent Amount ({currency}) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-slate-400 dark:text-zinc-500 text-sm">
                      {currency}
                    </span>
                    <input
                      type="number"
                      disabled
                      readOnly
                      autoComplete="off"
                      placeholder={isSelectedRoomVacant ? "N/A" : "0.00"}
                      value={isSelectedRoomVacant ? '' : amount}
                      className="w-full form-control-plain pl-8 font-extrabold text-slate-900 dark:text-white opacity-80 bg-slate-100 dark:bg-zinc-900/60 cursor-not-allowed select-none"
                    />
                  </div>
                  {!isSelectedRoomVacant && (
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium block mt-1">
                      🔒 Set in Property Details
                    </span>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                    Payment Date *
                  </label>
                  <input
                    type="date"
                    required={!isSelectedRoomVacant}
                    disabled={isSelectedRoomVacant}
                    autoComplete="off"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className={`w-full form-control-plain font-semibold text-slate-900 dark:text-white text-xs ${
                      isSelectedRoomVacant ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-zinc-900/50 pointer-events-none' : 'cursor-pointer'
                    }`}
                  />
                </div>
              </div>

              {/* Full Width Vacant Room Caution Banner */}
              {isSelectedRoomVacant && (
                <div className="w-full p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex items-center space-x-2 font-semibold leading-normal animate-fadeIn">
                  <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
                  <span className="flex-1 break-words">Vacant room — cannot record rent without an active tenant.</span>
                </div>
              )}

              {/* Payment Method Pills */}
              <div className={isSelectedRoomVacant ? 'opacity-50 pointer-events-none' : ''}>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Payment Method *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {paymentModes.map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      disabled={isSelectedRoomVacant}
                      onClick={() => setPaymentMode(mode)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center ${
                        isSelectedRoomVacant
                          ? 'opacity-50 cursor-not-allowed bg-slate-50 dark:bg-zinc-900 text-slate-400 border-slate-200 dark:border-zinc-800'
                          : paymentMode === mode
                          ? 'bg-slate-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-slate-900 dark:border-zinc-100 shadow-sm cursor-pointer'
                          : 'bg-slate-50 dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>

                {/* Custom Payment Mode Field */}
                {paymentMode === 'Other' && (
                  <div className="mt-2.5">
                    <input
                      type="text"
                      required
                      disabled={isSelectedRoomVacant}
                      autoComplete="off"
                      placeholder="Enter custom payment method (e.g., Crypto, Direct Deposit)..."
                      value={customPaymentMode}
                      onChange={(e) => setCustomPaymentMode(e.target.value)}
                      className={`w-full form-control-plain text-xs ${
                        isSelectedRoomVacant ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-zinc-900/50' : ''
                      }`}
                    />
                  </div>
                )}
              </div>

              {/* Payment Status Segmented Control */}
              <div className={isSelectedRoomVacant ? 'opacity-50 pointer-events-none' : ''}>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1.5">
                  Payment Status
                </label>
                <div className="grid grid-cols-3 gap-2 bg-slate-100 dark:bg-zinc-900 p-1.5 rounded-xl border border-slate-200/80 dark:border-zinc-800">
                  {paymentStatuses.map((st) => (
                    <button
                      key={st}
                      type="button"
                      disabled={isSelectedRoomVacant}
                      onClick={() => setStatus(st)}
                      className={`py-1.5 rounded-lg text-xs font-bold transition-all text-center ${
                        isSelectedRoomVacant
                          ? 'opacity-50 cursor-not-allowed text-slate-400'
                          : status === st
                          ? 'bg-white dark:bg-zinc-100 text-slate-900 dark:text-zinc-950 shadow-sm cursor-pointer'
                          : 'text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 cursor-pointer'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duplicate Payment Caution Warning */}
              {isDuplicatePayment && (
                <div className="w-full p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300 flex items-start space-x-2 font-semibold leading-normal animate-fadeIn">
                  <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span className="flex-1 break-words">Rent already recorded for this room this month.</span>
                </div>
              )}

              {/* Multiline Notes Textarea */}
              <div className={isSelectedRoomVacant ? 'opacity-50 pointer-events-none' : ''}>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Notes {isDuplicatePayment ? <span className="text-amber-600 dark:text-amber-400 font-bold">* (Required for duplicate entry)</span> : '(Optional)'}
                </label>
                <textarea
                  rows={3}
                  required={isDuplicatePayment}
                  disabled={isSelectedRoomVacant}
                  placeholder={isSelectedRoomVacant ? "N/A — Vacant Room" : isDuplicatePayment ? "Enter a note explaining this duplicate entry (required)..." : "Add any record details or notes..."}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={`w-full form-control-plain h-auto py-2.5 resize-none font-sans focus:ring-slate-900 dark:focus:ring-zinc-400 text-sm ${
                    isSelectedRoomVacant ? 'opacity-50 cursor-not-allowed bg-slate-100 dark:bg-zinc-900/50' : ''
                  } ${
                    isDuplicatePayment && notes.trim().length === 0 ? 'border-amber-400 focus:border-amber-500' : ''
                  }`}
                />
                {isDuplicatePayment && notes.trim().length === 0 && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-1">
                    Please enter a note explaining why this duplicate entry is recorded.
                  </p>
                )}
              </div>

            </div>

            {/* FIXED FOOTER */}
            <div className="px-6 py-4 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-end space-x-3 shrink-0 bg-white dark:bg-[#141414] rounded-b-2xl">
              <button
                type="button"
                onClick={onClose}
                className="form-btn text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={selectedHouse?.userRole === 'viewer' || isSelectedRoomVacant || !houseId || amount === '' || Number(amount) <= 0 || (isDuplicatePayment && notes.trim().length === 0)}
                className={`btn-primary text-sm font-semibold ${
                  selectedHouse?.userRole === 'viewer' || isSelectedRoomVacant || !houseId || amount === '' || Number(amount) <= 0 || (isDuplicatePayment && notes.trim().length === 0)
                    ? 'opacity-50 cursor-not-allowed pointer-events-none'
                    : ''
                }`}
              >
                <span>{initialPayment ? 'Save Changes' : 'Save Payment'}</span>
              </button>
            </div>

          </form>

        </div>
      </div>
    </ModalPortal>
  );
};
