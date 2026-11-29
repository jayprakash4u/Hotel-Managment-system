'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { BackButton } from '@/components/common/BackButton';
import {
  DoorOpen,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Printer,
  Plus,
  X,
  ShieldCheck,
  User,
  Pencil,
  ChevronDown,
  ChevronRight,
  Building2,
  Plane,
  UserRound,
  UserX,
  Search,
  ArrowLeftRight,
  FileText,
  History,
  UserPlus,
  LogOut,
  Check,
  Eye,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';
import {
  RoomBooking,
  BookingRoomAllocation,
  FolioChargeEntry,
  FolioLineItemDetail,
  RoomOccupant,
  loadBookingsFromStorage,
  saveBookingsToStorage,
  getBookingFinancials,
  findBooking,
  getNormalizedBookingRooms,
  deriveReservationStatusFromRooms,
  appendReservationActivity,
  postChargeToGuestFolio,
  transferFolioChargeResponsibility,
  getRelativeDate,
  PaymentEntry,
} from '../reservationsData';

type DetailTab = 'overview' | 'rooms' | 'folio' | 'payments' | 'documents' | 'history';

export default function ReservationDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const rawId = (params?.id as string) || '';
  const tabParam = searchParams.get('tab') as DetailTab | null;
  const fromParam = searchParams.get('from');
  const router = useRouter();
  const toast = useToast();

  const [bookings, setBookings] = useState<RoomBooking[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState<DetailTab>(
    tabParam && ['overview', 'rooms', 'folio', 'payments', 'documents', 'history'].includes(tabParam)
      ? tabParam
      : 'overview'
  );
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  // Folio filters & expandable rows
  const [folioSearch, setFolioSearch] = useState('');
  const [folioDepartmentFilter, setFolioDepartmentFilter] = useState('ALL');
  const [folioRoomFilter, setFolioRoomFilter] = useState('ALL');
  const [folioDateFilter, setFolioDateFilter] = useState('');
  const [expandedFolioIds, setExpandedFolioIds] = useState<Record<string, boolean>>({});

  // Modals
  const [showAddChargeModal, setShowAddChargeModal] = useState(false);
  const [showAddPaymentModal, setShowAddPaymentModal] = useState(false);
  const [showAddOccupantModal, setShowAddOccupantModal] = useState<{ roomIdx: number; roomNumber: string } | null>(null);

  // Post Department Charge states (extensible to any department)
  const [chargeDeptInput, setChargeDeptInput] = useState('Restaurant');
  const [chargeCustomDept, setChargeCustomDept] = useState('');
  const [chargeDescInput, setChargeDescInput] = useState('');
  const [chargeRoomInput, setChargeRoomInput] = useState('');
  const [chargeQtyInput, setChargeQtyInput] = useState(1);
  const [chargeUnitPriceInput, setChargeUnitPriceInput] = useState('');
  const [chargeRefInput, setChargeRefInput] = useState('');
  const [chargeStatusInput, setChargeStatusInput] = useState<'POSTED' | 'PENDING'>('POSTED');
  const [chargeRespInput, setChargeRespInput] = useState<'GUEST' | 'COMPANY'>('GUEST');

  // Record Payment states
  const [paymentAmountInput, setPaymentAmountInput] = useState('');
  const [paymentMethodInput, setPaymentMethodInput] = useState<'CASH' | 'CARD' | 'UPI_QR' | 'ESEWA_KHALTI' | 'BANK_TRANSFER'>('CASH');
  const [paymentTypeInput, setPaymentTypeInput] = useState<'ADVANCE' | 'PARTIAL' | 'SETTLEMENT'>('PARTIAL');
  const [paymentAllocatedTo, setPaymentAllocatedTo] = useState<'GUEST_FOLIO' | 'COMPANY_ACCOUNT'>('GUEST_FOLIO');
  const [paymentRefInput, setPaymentRefInput] = useState('');
  const [paymentNotesInput, setPaymentNotesInput] = useState('');

  // Add Occupant states
  const [occName, setOccName] = useState('');
  const [occPhone, setOccPhone] = useState('');
  const [occNationality, setOccNationality] = useState('Nepali');
  const [occIdType, setOccIdType] = useState('Citizenship');
  const [occIdNumber, setOccIdNumber] = useState('');

  // Guest Document upload & preview states
  const [showDocModal, setShowDocModal] = useState(false);
  const [docRoomIdx, setDocRoomIdx] = useState(0);
  const [docGuestName, setDocGuestName] = useState('');
  const [docType, setDocType] = useState('Citizenship');
  const [docCustomType, setDocCustomType] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [docFileData, setDocFileData] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{ guestName: string; docType: string; docNumber: string; fileData: string } | null>(null);
  const [openDocMenuKey, setOpenDocMenuKey] = useState<string | null>(null);
  const [docMenuPos, setDocMenuPos] = useState<{ top: number; left: number } | null>(null);

  useEffect(() => {
    const data = loadBookingsFromStorage();
    setBookings(data);
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    const handleClose = (e: MouseEvent) => {
      setShowMoreMenu(false);
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-doc-menu]')) {
        setOpenDocMenuKey(null);
        setDocMenuPos(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowMoreMenu(false);
        setOpenDocMenuKey(null);
        setDocMenuPos(null);
      }
    };
    document.addEventListener('click', handleClose);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClose);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const updateBookings = (updater: (prev: RoomBooking[]) => RoomBooking[]) => {
    setBookings((prev) => {
      const next = updater(prev);
      saveBookingsToStorage(next);
      return next;
    });
  };

  const booking = useMemo(() => {
    if (!rawId) return undefined;
    return findBooking(bookings, rawId);
  }, [bookings, rawId]);

  const financials = useMemo(() => {
    if (!booking) return null;
    return getBookingFinancials(booking);
  }, [booking]);

  const normalizedRooms = useMemo(() => {
    if (!booking) return [];
    return getNormalizedBookingRooms(booking);
  }, [booking]);

  // Unified Folio Ledger combining Room Stay, Cafe Orders, Department Services, Discounts, and Payments
  const unifiedFolioRows = useMemo(() => {
    if (!booking) return [];
    type UnifiedRow = {
      id: string;
      timestamp: string;
      description: string;
      department: string;
      referenceNumber: string;
      roomNumber: string;
      quantity: number;
      charges: number;
      payments: number;
      balance: number;
      subtotal?: number;
      discount?: number;
      tax?: number;
      serviceCharge?: number;
      items?: FolioLineItemDetail[];
      status: 'PENDING' | 'POSTED' | 'VOIDED' | 'REFUNDED';
      responsibility: 'COMPANY' | 'GUEST';
      isTransferable: boolean;
    };

    const rawRows: Omit<UnifiedRow, 'balance'>[] = [];

    // 1. Room Charge
    const isCompanyRoom =
      booking.billingArrangement === 'COMPANY_ACCOUNT' ||
      booking.billingArrangement === 'SPLIT_BILLING' ||
      booking.paymentResponsibility === 'COMPANY_PAYS' ||
      booking.paymentResponsibility === 'SPLIT';

    rawRows.push({
      id: `room-stay-${booking.id}`,
      timestamp: booking.bookingDate || booking.checkIn,
      description:
        normalizedRooms.length > 1
          ? `Room Charge · ${normalizedRooms.length} Rooms (${booking.nights} ${booking.nights === 1 ? 'Night' : 'Nights'})`
          : `Room Charge · Room ${normalizedRooms[0]?.number || 'Not Assigned'}`,
      department: 'Room Charge',
      referenceNumber: booking.bookingCode,
      roomNumber: normalizedRooms.length > 1 ? 'All Rooms' : normalizedRooms[0]?.number || 'Unassigned',
      quantity: booking.nights,
      charges: booking.roomCharges || 0,
      payments: 0,
      subtotal: booking.roomCharges || 0,
      discount: (booking.membershipDiscountAmount || 0) + (booking.corporateDiscountAmount || 0),
      tax: booking.taxesAmount || 0,
      items:
        normalizedRooms.length > 1
          ? normalizedRooms.map((r) => ({
              name: `${r.number ? `Room ${r.number}` : 'Unassigned'} (${r.type})`,
              quantity: booking.nights,
              unitPrice: r.pricePerNight || booking.room.pricePerNight || 0,
              amount: (r.pricePerNight || booking.room.pricePerNight || 0) * booking.nights,
            }))
          : [
              {
                name: `${booking.room.type} (${booking.room.acType})`,
                quantity: booking.nights,
                unitPrice: booking.room.pricePerNight || 0,
                amount: booking.roomCharges || 0,
                meta: `${booking.checkIn} → ${booking.checkOut}`,
              },
            ],
      status: 'POSTED',
      responsibility: isCompanyRoom ? 'COMPANY' : 'GUEST',
      isTransferable: false,
    });

    // 2. Café / Restaurant Orders (one summarized row per order + expandable items)
    (booking.cafeOrders || []).forEach((order) => {
      const itemCount = order.items.reduce((s, i) => s + i.quantity, 0);
      rawRows.push({
        id: `cafe-${order.id}`,
        timestamp: order.timestamp,
        description: `Restaurant Order · ${itemCount} ${itemCount === 1 ? 'Item' : 'Items'}`,
        department: 'Restaurant',
        referenceNumber: order.orderNumber,
        roomNumber: booking.room?.number || 'Unassigned',
        quantity: itemCount,
        charges: order.subtotal,
        payments: 0,
        subtotal: order.subtotal,
        items: order.items.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          unitPrice: i.price,
          amount: i.total,
        })),
        status: 'POSTED',
        responsibility: 'GUEST',
        isTransferable: false,
      });
    });

    // 3. Extensible Department Folio Entries (Restaurant POS, Laundry, Spa, Minibar, etc.)
    (booking.folioEntries || []).forEach((entry) => {
      const fallbackItems: FolioLineItemDetail[] =
        entry.items && entry.items.length > 0
          ? entry.items
          : [
              {
                name: entry.description,
                quantity: entry.quantity,
                unitPrice: entry.unitPrice || Math.round(entry.amount / Math.max(1, entry.quantity)),
                amount: entry.amount,
              },
            ];

      rawRows.push({
        id: entry.id,
        timestamp: entry.timestamp,
        description: entry.description,
        department: entry.department,
        referenceNumber: entry.referenceNumber,
        roomNumber: entry.roomNumber || 'Unassigned',
        quantity: entry.quantity,
        charges: entry.status === 'VOIDED' ? 0 : entry.amount,
        payments: 0,
        subtotal: entry.subtotal ?? entry.amount,
        discount: entry.discount,
        tax: entry.tax,
        serviceCharge: entry.serviceCharge,
        items: fallbackItems,
        status: entry.status,
        responsibility: entry.responsibility || 'GUEST',
        isTransferable: entry.status === 'POSTED',
      });
    });

    // Compute running total across posted charges
    let runningBalance = 0;
    return rawRows.map((row) => {
      if (row.status === 'POSTED') {
        runningBalance += row.charges;
      }
      return {
        ...row,
        balance: runningBalance,
      };
    });
  }, [booking, normalizedRooms]);

  // Dynamic departments list from actual folio entries (no hardcoded list!)
  const dynamicDepartments = useMemo(() => {
    const set = new Set<string>();
    unifiedFolioRows.forEach((r) => {
      if (r.department) set.add(r.department);
    });
    return Array.from(set);
  }, [unifiedFolioRows]);

  const filteredFolioRows = useMemo(() => {
    return unifiedFolioRows.filter((row) => {
      if (folioDepartmentFilter !== 'ALL' && row.department !== folioDepartmentFilter) return false;
      if (folioRoomFilter === 'COMPANY' && row.responsibility !== 'COMPANY') return false;
      if (folioRoomFilter === 'GUEST' && row.responsibility !== 'GUEST') return false;
      if (
        folioRoomFilter !== 'ALL' &&
        folioRoomFilter !== 'COMPANY' &&
        folioRoomFilter !== 'GUEST' &&
        row.roomNumber !== folioRoomFilter
      ) {
        return false;
      }
      if (folioDateFilter && !row.timestamp.startsWith(folioDateFilter)) return false;
      if (folioSearch.trim()) {
        const q = folioSearch.toLowerCase().trim();
        const match =
          row.description.toLowerCase().includes(q) ||
          row.department.toLowerCase().includes(q) ||
          row.referenceNumber.toLowerCase().includes(q) ||
          row.roomNumber.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [unifiedFolioRows, folioDepartmentFilter, folioRoomFilter, folioDateFilter, folioSearch]);

  // Actions
  const handleCheckInAll = () => {
    if (!booking) return;
    const now = new Date();
    const stamp = `${getRelativeDate(0)} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    updateBookings((prev) =>
      prev.map((b) => {
        if (b.id !== booking.id) return b;
        const updatedRooms = getNormalizedBookingRooms(b).map((r) =>
          r.status === 'RESERVED' ? { ...r, status: 'CHECKED_IN' as const, actualCheckInAt: r.actualCheckInAt || stamp } : r
        );
        return {
          ...b,
          status: deriveReservationStatusFromRooms(updatedRooms, 'CHECKED_IN'),
          actualCheckInAt: b.actualCheckInAt || stamp,
          rooms: updatedRooms,
          activityHistory: appendReservationActivity(b, {
            actor: 'Front Desk',
            action: 'Guest Checked In',
            reference: b.bookingCode,
            description: `Checked in all pending rooms for ${b.bookingCode}.`,
          }),
        };
      })
    );
    toast.celebrate('Guest Checked In', `${booking.bookingCode} is now checked in.`);
  };

  const handleRoomCheckIn = (roomIdx: number) => {
    if (!booking) return;
    const now = new Date();
    const stamp = `${getRelativeDate(0)} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    let roomLabel = '';
    updateBookings((prev) =>
      prev.map((b) => {
        if (b.id !== booking.id) return b;
        const updatedRooms = getNormalizedBookingRooms(b).map((r, idx) => {
          if (idx !== roomIdx) return r;
          roomLabel = r.number ? `Room ${r.number}` : 'Unassigned Room';
          return { ...r, status: 'CHECKED_IN' as const, actualCheckInAt: stamp };
        });
        const nextStatus = deriveReservationStatusFromRooms(updatedRooms, b.status);
        return {
          ...b,
          status: nextStatus,
          actualCheckInAt: b.actualCheckInAt || stamp,
          rooms: updatedRooms,
          activityHistory: appendReservationActivity(b, {
            actor: 'Front Desk',
            action: 'Room Checked In',
            reference: roomLabel,
            description: `${roomLabel} checked in. Reservation status: ${nextStatus.replace(/_/g, ' ')}.`,
          }),
        };
      })
    );
    toast.celebrate('Room Checked In', `${roomLabel} is now Checked In.`);
  };

  const handleMarkNoShow = () => {
    if (!booking) return;
    updateBookings((prev) =>
      prev.map((b) =>
        b.id === booking.id
          ? {
              ...b,
              status: 'NO_SHOW' as const,
              activityHistory: appendReservationActivity(b, {
                actor: 'Front Desk',
                action: 'Marked as No-Show',
                reference: b.bookingCode,
                description: 'Guest did not arrive. Reservation marked as No-Show.',
              }),
            }
          : b
      )
    );
    toast.warning('Marked as No-Show', 'Reservation updated to No-Show.');
  };

  const handleCancelBooking = () => {
    if (!booking) return;
    updateBookings((prev) =>
      prev.map((b) =>
        b.id === booking.id
          ? {
              ...b,
              status: 'CANCELLED' as const,
              activityHistory: appendReservationActivity(b, {
                actor: 'Front Desk',
                action: 'Reservation Cancelled',
                reference: b.bookingCode,
                description: 'Reservation cancelled by Front Desk.',
              }),
            }
          : b
      )
    );
    toast.info('Reservation Cancelled', 'Reservation status updated to Cancelled.');
  };

  const handleExtendStay = () => {
    if (!booking) return;
    const currentOut = new Date(booking.checkOut);
    currentOut.setDate(currentOut.getDate() + 1);
    const nextOutStr = currentOut.toISOString().split('T')[0];
    const perNight = booking.room.pricePerNight || 0;

    updateBookings((prev) =>
      prev.map((b) =>
        b.id === booking.id
          ? {
              ...b,
              checkOut: nextOutStr,
              nights: b.nights + 1,
              roomCharges: b.roomCharges + perNight,
              activityHistory: appendReservationActivity(b, {
                actor: 'Front Desk',
                action: 'Stay Extended',
                reference: b.bookingCode,
                description: `Extended check-out by 1 night to ${nextOutStr} (+Rs. ${perNight.toLocaleString()}).`,
              }),
            }
          : b
      )
    );
    toast.success('Stay Extended', `Check-out updated to ${nextOutStr}.`);
  };

  const handlePostDepartmentCharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    const dept = chargeDeptInput === 'OTHER' ? chargeCustomDept.trim() || 'Other Service' : chargeDeptInput;
    const unitPrice = parseFloat(chargeUnitPriceInput);
    if (!chargeDescInput.trim() || isNaN(unitPrice) || unitPrice <= 0) {
      toast.error('Invalid Charge', 'Enter a valid description and unit price.');
      return;
    }

    const qty = Math.max(1, chargeQtyInput);
    const amount = qty * unitPrice;
    const refNo = chargeRefInput.trim() || `${dept.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const { updatedBookings, duplicatePrevented } = postChargeToGuestFolio(bookings, booking.id, {
      externalTransactionId: chargeRefInput.trim() ? `${dept.toUpperCase()}-${chargeRefInput.trim()}` : undefined,
      description: chargeDescInput.trim(),
      department: dept,
      referenceNumber: refNo,
      roomNumber: chargeRoomInput || normalizedRooms[0]?.number || 'Unassigned',
      quantity: qty,
      unitPrice,
      amount,
      status: chargeStatusInput,
      responsibility: chargeRespInput,
      billedBy: dept,
      sourceModule: dept.toUpperCase().replace(/\s+/g, '_'),
    });

    if (duplicatePrevented) {
      toast.warning('Duplicate Prevented', `Reference ${refNo} is already posted to this folio.`);
      return;
    }

    setBookings(updatedBookings);
    setShowAddChargeModal(false);
    setChargeDescInput('');
    setChargeUnitPriceInput('');
    setChargeRefInput('');
    setChargeQtyInput(1);
    toast.success('Charge Added', `Rs. ${amount.toLocaleString()} (${dept}) added to Guest Folio.`);
  };

  const handleVerifyPendingCharge = (chargeId: string) => {
    if (!booking) return;
    updateBookings((prev) =>
      prev.map((b) => {
        if (b.id !== booking.id) return b;
        let verifiedItem: FolioChargeEntry | undefined;
        const nextEntries = (b.folioEntries || []).map((entry) => {
          if (entry.id === chargeId && entry.status === 'PENDING') {
            verifiedItem = entry;
            return { ...entry, status: 'POSTED' as const };
          }
          return entry;
        });
        if (!verifiedItem) return b;
        return {
          ...b,
          folioEntries: nextEntries,
          activityHistory: appendReservationActivity(b, {
            actor: 'Front Desk',
            action: 'Pending Charge Posted',
            reference: verifiedItem.referenceNumber,
            description: `Verified and posted ${verifiedItem.department} charge (${verifiedItem.description}, Rs. ${verifiedItem.amount.toLocaleString()}).`,
          }),
        };
      })
    );
    toast.success('Charge Posted', 'Pending department charge verified and posted to folio.');
  };

  const handleTransferResponsibility = (chargeId: string, nextResp: 'COMPANY' | 'GUEST') => {
    if (!booking) return;
    const updated = transferFolioChargeResponsibility(bookings, booking.id, chargeId, nextResp, 'Front Desk');
    setBookings(updated);
    toast.info(
      'Folio Updated',
      `Charge transferred to ${nextResp === 'COMPANY' ? 'Master Company Folio' : 'Guest Room Folio'}.`
    );
  };

  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking) return;
    const amt = parseFloat(paymentAmountInput);
    if (isNaN(amt) || amt <= 0) {
      toast.error('Invalid Amount', 'Please enter a valid payment amount.');
      return;
    }

    const receiptNo = `RCP-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const dateStamp = `${getRelativeDate(0)} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const newPayment: PaymentEntry = {
      id: `pay-${Date.now()}`,
      receiptNo,
      date: dateStamp,
      amount: amt,
      method: paymentMethodInput,
      type: paymentTypeInput,
      allocatedTo: paymentAllocatedTo,
      receivedFrom: paymentAllocatedTo === 'COMPANY_ACCOUNT' ? 'COMPANY' : 'GUEST_EMPLOYEE',
      transactionReference: paymentRefInput.trim() || undefined,
      recordedBy: 'Front Desk',
      notes: paymentNotesInput.trim() || undefined,
    };

    updateBookings((prev) =>
      prev.map((b) =>
        b.id === booking.id
          ? {
              ...b,
              payments: [...(b.payments || []), newPayment],
              activityHistory: appendReservationActivity(b, {
                actor: 'Front Desk',
                action: 'Payment Recorded',
                reference: receiptNo,
                description: `Received Rs. ${amt.toLocaleString()} via ${paymentMethodInput} (${paymentTypeInput}).`,
              }),
            }
          : b
      )
    );

    setShowAddPaymentModal(false);
    setPaymentAmountInput('');
    setPaymentRefInput('');
    setPaymentNotesInput('');
    toast.celebrate('Payment Recorded', `Receipt ${receiptNo} for Rs. ${amt.toLocaleString()} saved.`);
  };

  const handleAddOccupantSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!booking || !showAddOccupantModal || !occName.trim()) return;

    const newOccupant: RoomOccupant = {
      id: `occ-${Date.now()}`,
      fullName: occName.trim(),
      phone: occPhone.trim() || undefined,
      nationality: occNationality.trim() || undefined,
      idType: occIdType,
      idNumber: occIdNumber.trim() || undefined,
    };

    updateBookings((prev) =>
      prev.map((b) => {
        if (b.id !== booking.id) return b;
        const updatedRooms = getNormalizedBookingRooms(b).map((r, idx) =>
          idx === showAddOccupantModal.roomIdx
            ? { ...r, occupants: [...(r.occupants || []), newOccupant] }
            : r
        );
        return {
          ...b,
          rooms: updatedRooms,
          activityHistory: appendReservationActivity(b, {
            actor: 'Front Desk',
            action: 'Guest Registered',
            reference: showAddOccupantModal.roomNumber ? `Room ${showAddOccupantModal.roomNumber}` : 'Unassigned',
            description: `Registered occupant ${newOccupant.fullName} (${occIdType}: ${occIdNumber || 'Pending'}).`,
          }),
        };
      })
    );

    setShowAddOccupantModal(null);
    setOccName('');
    setOccPhone('');
    setOccIdNumber('');
    toast.success('Occupant Registered', `${newOccupant.fullName} added to room.`);
  };

  const handlePrintFolio = () => {
    if (typeof window !== 'undefined') window.print();
  };

  if (!isLoaded) {
    return (
      <div className="flex items-center justify-center min-h-[350px]">
        <div className="w-6 h-6 border-2 border-[#0B3D32] border-t-transparent rounded-full animate-spin dark:border-emerald-400" />
      </div>
    );
  }

  if (!booking || !financials) {
    return (
      <div className="space-y-4 max-w-md mx-auto py-16 text-center">
        <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto dark:bg-rose-950/40 dark:text-rose-400">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white font-heading">
          Reservation &ldquo;{rawId}&rdquo; Not Found
        </h2>
        <div>
          <BackButton href="/reservations" label="Back" />
        </div>
      </div>
    );
  }

  const isReserved = booking.status === 'RESERVED';
  const isCheckedIn = booking.status === 'CHECKED_IN';
  const isPartiallyCheckedIn = booking.status === 'PARTIALLY_CHECKED_IN';
  const isPartiallyCheckedOut = booking.status === 'PARTIALLY_CHECKED_OUT';
  const isCheckedOut = booking.status === 'CHECKED_OUT';
  const isCancelled = booking.status === 'CANCELLED';
  const isNoShow = booking.status === 'NO_SHOW';
  const isReadOnly = isCheckedOut || isCancelled || isNoShow;

  const isCorporate = booking.bookingSource === 'CORPORATE' || booking.partnerType === 'CORPORATE';
  const isTravelAgent = booking.bookingSource === 'TRAVEL_AGENT' || booking.partnerType === 'TRAVEL_AGENT';
  const isCompanyOrAgent = Boolean(booking.partnerName) && (isCorporate || isTravelAgent);

  const primaryTitle = isCompanyOrAgent
    ? booking.partnerName!
    : `${booking.guest.firstName} ${booking.guest.lastName}`.trim();

  const bookingTypeLabel = isCorporate
    ? 'Corporate'
    : isTravelAgent
    ? 'Travel Agent'
    : 'Individual';

  const BookingTypeIcon = isCorporate ? Building2 : isTravelAgent ? Plane : UserRound;

  const statusMeta: Record<RoomBooking['status'], { label: string; cls: string }> = {
    RESERVED: {
      label: 'Reserved',
      cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    },
    PARTIALLY_CHECKED_IN: {
      label: 'Partially Checked In',
      cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800',
    },
    CHECKED_IN: {
      label: 'Checked In',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    },
    PARTIALLY_CHECKED_OUT: {
      label: 'Partially Checked Out',
      cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
    },
    CHECKED_OUT: {
      label: 'Checked Out',
      cls: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    },
    CANCELLED: {
      label: 'Cancelled',
      cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    },
    NO_SHOW: {
      label: 'No-Show',
      cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
    },
  };

  const totalGuestsCount = normalizedRooms.reduce((sum, r) => sum + (r.adults || 0) + (r.children || 0), 0);
  const pendingFolioCount = (booking.folioEntries || []).filter((e) => e.status === 'PENDING').length;

  const formatDateReadable = (dateStr?: string) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const isInHouse = isCheckedIn || isPartiallyCheckedIn || isPartiallyCheckedOut;

  return (
    <div className="space-y-4 w-full min-w-0 pb-12">
      {/* -----------------------------------------------------------------------
          HEADER SECTION (Status-Aware, Clean & Uncluttered)
          ----------------------------------------------------------------------- */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 flex-wrap">
          <BackButton href={fromParam === 'in-house' ? '/active-stays' : '/reservations'} label="Back" />
          <div className="h-5 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base font-bold text-slate-900 dark:text-white">
                Reservation Details
              </h1>
              <span className="font-mono text-xs font-bold text-[#0B3D32] dark:text-emerald-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded">
                {booking.bookingCode}
              </span>
              <span className={cn('px-2 py-0.5 rounded text-[11px] font-semibold border', statusMeta[booking.status].cls)}>
                {statusMeta[booking.status].label}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                <BookingTypeIcon className="w-3 h-3" />
                <span>{bookingTypeLabel}</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
              {primaryTitle}
            </p>
          </div>
        </div>

        {/* Dynamic Actions Based on Status */}
        <div className="flex items-center gap-2 flex-wrap">
          {(isReserved || isPartiallyCheckedIn) && (
            <button
              type="button"
              onClick={handleCheckInAll}
              className="h-8 px-3.5 inline-flex items-center gap-1.5 rounded-md bg-[#0B3D32] hover:bg-[#093027] text-white text-xs font-semibold transition-colors dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isPartiallyCheckedIn ? 'Check In Remaining' : 'Check In'}</span>
            </button>
          )}

          {isInHouse && (
            <button
              type="button"
              onClick={() => router.push(`/checkout?bookingId=${booking.id}`)}
              className="h-8 px-3.5 inline-flex items-center gap-1.5 rounded-md bg-[#f39c12] hover:bg-[#e08e0b] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Check Out</span>
            </button>
          )}

          {!isReadOnly && (
            <Link
              href={`/booking?bookingId=${booking.id}`}
              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 text-slate-500" />
              <span>Edit</span>
            </Link>
          )}

          {isCheckedOut && (
            <button
              type="button"
              onClick={handlePrintFolio}
              className="h-8 px-3.5 inline-flex items-center gap-1.5 rounded-md bg-[#0B3D32] hover:bg-[#093027] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Invoice</span>
            </button>
          )}

          {(isCancelled || isNoShow) && (
            <button
              type="button"
              onClick={handlePrintFolio}
              className="h-8 px-3 inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-500" />
              <span>Print Summary</span>
            </button>
          )}

          {/* Compact Secondary Menu (Only for active Reserved / In-House stays) */}
          {!isReadOnly && (
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setShowMoreMenu((prev) => !prev)}
                className="h-8 px-3 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
              >
                <span>More</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              </button>

              {showMoreMenu && (
                <div className="absolute right-0 top-full mt-1.5 z-50 w-48 rounded-md border border-slate-200/90 bg-white dark:border-slate-700 dark:bg-slate-900 shadow-lg py-1.5 text-xs">
                  {isInHouse && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          setChargeRoomInput(normalizedRooms[0]?.number || '');
                          setShowAddChargeModal(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 text-slate-500" />
                        <span>Post Service Charge</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          handleExtendStay();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer"
                      >
                        <DoorOpen className="w-3.5 h-3.5 text-slate-500" />
                        <span>Extend Stay (+1 Night)</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      if (financials.balanceDue > 0) {
                        setPaymentAmountInput(financials.balanceDue.toString());
                      }
                      setShowAddPaymentModal(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                    <span>Record Payment</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreMenu(false);
                      handlePrintFolio();
                    }}
                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Print Folio</span>
                  </button>
                  {isReserved && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          handleMarkNoShow();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer"
                      >
                        <UserX className="w-3.5 h-3.5 text-slate-500" />
                        <span>Mark as No-Show</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowMoreMenu(false);
                          handleCancelBooking();
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-rose-500 dark:text-rose-400 hover:bg-slate-50 dark:hover:bg-slate-800/80 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5 text-rose-500" />
                        <span>Cancel Reservation</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Status-Specific Contextual Bar (Checked-Out / Cancelled) */}

      {isCheckedOut && (
        <div className="rounded-md border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 px-3.5 py-2 text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Stay Completed</strong>
              {booking.actualCheckOutAt ? ` · Checked out on ${booking.actualCheckOutAt}` : ''} · Final folio and payment records are closed and read-only.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('folio')}
            className="text-xs font-semibold text-[#0B3D32] dark:text-emerald-400 hover:underline cursor-pointer"
          >
            View Final Folio
          </button>
        </div>
      )}

      {(isCancelled || isNoShow) && (
        <div className="rounded-md border border-rose-200/80 bg-rose-50/50 dark:border-rose-800/60 dark:bg-rose-950/20 px-3.5 py-2 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>
            This reservation is <strong>{statusMeta[booking.status].label}</strong>. No active stay or room hold is in progress.
          </span>
        </div>
      )}

      {!isReadOnly && pendingFolioCount > 0 && (
        <div className="rounded-md border border-amber-200 bg-amber-50/70 dark:border-amber-800/60 dark:bg-amber-950/30 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>{pendingFolioCount}</strong> pending department {pendingFolioCount === 1 ? 'charge awaits' : 'charges await'} verification before final checkout.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('folio')}
            className="text-xs font-semibold underline hover:no-underline cursor-pointer"
          >
            Review in Guest Folio
          </button>
        </div>
      )}

      {/* -----------------------------------------------------------------------
          NAVIGATION TABS (Overview, Rooms & Guests, Guest Folio, Payments, Documents, Activity History)
          ----------------------------------------------------------------------- */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2.5 overflow-x-auto">
        {[
          { id: 'overview' as const, label: 'Overview' },
          { id: 'rooms' as const, label: 'Rooms & Guests' },
          { id: 'folio' as const, label: 'Guest Folio' },
          { id: 'payments' as const, label: 'Payments' },
          { id: 'documents' as const, label: 'Documents' },
          { id: 'history' as const, label: 'Activity History' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'h-8 px-3.5 rounded-md text-xs transition-colors whitespace-nowrap cursor-pointer inline-flex items-center',
              activeTab === tab.id
                ? 'bg-[#0B3D32] text-white font-semibold dark:bg-emerald-600'
                : 'bg-white text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900 border border-slate-200/90 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* -----------------------------------------------------------------------
          TAB 1: OVERVIEW (Booking Information, Stay Information, Financial Summary)
          ----------------------------------------------------------------------- */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          {/* Card 1: Booking Information */}
          <div className="h-full flex flex-col rounded-md border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/50 p-3.5">
            <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white pb-2 mb-2.5 border-b border-slate-100 dark:border-slate-800">
              Booking Information
            </h2>
            <dl className="space-y-2 text-xs flex-1">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Booking Date</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {formatDateReadable(booking.bookingDate || booking.checkIn)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Source</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {(booking.bookingSource || 'DIRECT').replace(/_/g, ' ')}
                </dd>
              </div>
              {isCompanyOrAgent && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400">{isCorporate ? 'Company' : 'Agency'}</dt>
                  <dd className="font-semibold text-[#0B3D32] dark:text-emerald-400 truncate max-w-[180px]">
                    {booking.partnerName}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Primary Contact</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {booking.guest.firstName} {booking.guest.lastName}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Phone</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  {booking.guest.phone || '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Email</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[190px]">
                  {booking.guest.email || '—'}
                </dd>
              </div>
              {(booking.notes || booking.specialRequests) && (
                <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800">
                  <dt className="text-slate-500 dark:text-slate-400 mb-0.5">Notes / Special Requests</dt>
                  <dd className="text-slate-700 dark:text-slate-300 leading-relaxed">
                    {booking.notes || booking.specialRequests}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Card 2: Stay Information */}
          <div className="h-full flex flex-col rounded-md border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/50 p-3.5">
            <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white pb-2 mb-2.5 border-b border-slate-100 dark:border-slate-800">
              Stay Information
            </h2>
            <dl className="space-y-2 text-xs flex-1">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Expected Check-In</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {formatDateReadable(booking.checkIn)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Expected Check-Out</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {formatDateReadable(booking.checkOut)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Nights</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">{booking.nights}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Total Rooms</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">{normalizedRooms.length}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Total Guests</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">{totalGuestsCount}</dd>
              </div>
              {booking.actualCheckInAt && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400">Actual Check-In</dt>
                  <dd className="font-mono font-medium text-emerald-700 dark:text-emerald-400">
                    {booking.actualCheckInAt}
                  </dd>
                </div>
              )}
              {booking.actualCheckOutAt && (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400">Actual Check-Out</dt>
                  <dd className="font-mono font-medium text-slate-700 dark:text-slate-300">
                    {booking.actualCheckOutAt}
                  </dd>
                </div>
              )}
              <div className="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Payment Responsibility</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {(financials.arrangement || 'GUEST_DIRECT').replace(/_/g, ' ')}
                </dd>
              </div>
            </dl>
          </div>

          {/* Card 3: Financial Summary */}
          <div className="h-full flex flex-col rounded-md border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/50 p-3.5">
            <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white pb-2 mb-2.5 border-b border-slate-100 dark:border-slate-800">
              Financial Summary
            </h2>
            <dl className="space-y-2 text-xs flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Room Charges</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  Rs. {financials.roomCharges.toLocaleString()}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Additional Charges</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  Rs. {financials.additionalChargesTotal.toLocaleString()}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Discounts</dt>
                <dd className="font-mono font-medium text-slate-700 dark:text-slate-300">
                  - Rs. {financials.discountsTotal.toLocaleString()}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Taxes</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  Rs. {financials.taxesTotal.toLocaleString()}
                </dd>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <dt className="font-medium text-slate-700 dark:text-slate-200">Grand Total</dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-white">
                  Rs. {financials.totalCharges.toLocaleString()}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500 dark:text-slate-400">Amount Paid</dt>
                <dd className="font-mono font-medium text-slate-900 dark:text-slate-100">
                  Rs. {financials.totalPaid.toLocaleString()}
                </dd>
              </div>
              <div
                className={cn(
                  'mt-auto pt-2.5 border-t border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-3 rounded-md px-2.5 py-2',
                  financials.balanceDue > 0
                    ? 'bg-amber-50/70 dark:bg-amber-950/30'
                    : 'bg-emerald-50/70 dark:bg-emerald-950/30'
                )}
              >
                <dt
                  className={cn(
                    'text-xs font-semibold',
                    financials.balanceDue > 0
                      ? 'text-amber-800 dark:text-amber-300'
                      : 'text-emerald-800 dark:text-emerald-300'
                  )}
                >
                  Amount Due
                </dt>
                <dd
                  className={cn(
                    'font-mono text-sm font-bold',
                    financials.balanceDue > 0
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-emerald-700 dark:text-emerald-300'
                  )}
                >
                  Rs. {financials.balanceDue.toLocaleString()}
                </dd>
              </div>
              {isCorporate && (financials.arrangement === 'SPLIT_BILLING' || financials.arrangement === 'SPLIT') && (
                <div className="pt-1.5 space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <div className="flex justify-between">
                    <span>Company Balance Due</span>
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                      Rs. {financials.companyBalanceDue.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Guest Balance Due</span>
                    <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                      Rs. {financials.guestBalanceDue.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------------------------
          TAB 2: ROOMS & GUESTS (Room-Wise Allocation & Partial Check-In / Out)
          ----------------------------------------------------------------------- */}
      {activeTab === 'rooms' && (
        <div className="rounded-md border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/80 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                  <th className="py-2.5 px-3 w-12 text-center border-r border-slate-200/70 dark:border-slate-800">S.N.</th>
                  <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Room No.</th>
                  <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Room Type</th>
                  <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Occupant Name</th>
                  <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Mobile No.</th>
                  <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Guests</th>
                  <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Expected Dates</th>
                  <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Actual Check-In / Out</th>
                  <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Stay Status</th>
                  <th className="py-2.5 px-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {normalizedRooms.map((room, idx) => {
                  const roomStatus = room.status || 'RESERVED';
                  const roomStatusLabel =
                    roomStatus === 'CHECKED_IN'
                      ? 'Checked In'
                      : roomStatus === 'CHECKED_OUT'
                      ? 'Checked Out'
                      : roomStatus === 'CANCELLED'
                      ? 'Cancelled'
                      : 'Reserved';
                  const adults = room.adults || 1;
                  const children = room.children || 0;
                  const guestsLabel = `${adults} ${adults === 1 ? 'Adult' : 'Adults'}${
                    children > 0 ? `, ${children} ${children === 1 ? 'Child' : 'Children'}` : ''
                  }`;
                  const checkInDisplay =
                    room.actualCheckInAt ||
                    (roomStatus === 'CHECKED_IN' || roomStatus === 'CHECKED_OUT'
                      ? booking.actualCheckInAt || booking.checkInTime || formatDateReadable(booking.checkIn)
                      : '');
                  const checkOutDisplay =
                    room.actualCheckOutAt || (roomStatus === 'CHECKED_OUT' ? booking.actualCheckOutAt || '' : '');

                  return (
                    <tr
                      key={idx}
                      className="bg-white even:bg-[#F9FAFB] dark:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-[#F1F5F9] dark:hover:bg-slate-800/70 transition-colors"
                    >
                      <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-400 border-r border-slate-100 dark:border-slate-800/60">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {room.number ? `Room ${room.number}` : <span className="text-amber-700 font-medium">Not Assigned</span>}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {room.type} <span className="text-[11px] text-slate-400">({room.acType})</span>
                      </td>
                      <td className="py-2.5 px-3.5 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {room.occupants && room.occupants.length > 0 ? (
                          <div className="space-y-0.5">
                            {room.occupants.map((occ) => (
                              <div key={occ.id} className="font-medium text-slate-900 dark:text-slate-200">
                                {occ.fullName}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">Not Registered</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {room.occupants && room.occupants.length > 0 ? (
                          <div className="space-y-0.5">
                            {room.occupants.map((occ) => (
                              <div key={occ.id}>{occ.phone || '—'}</div>
                            ))}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {guestsLabel}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {formatDateReadable(room.expectedCheckIn)} – {formatDateReadable(room.expectedCheckOut)}
                      </td>
                      <td className="py-2.5 px-3.5 text-xs text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {checkInDisplay ? `In: ${checkInDisplay}` : '—'}
                        {checkOutDisplay ? ` · Out: ${checkOutDisplay}` : ''}
                      </td>
                      <td className="py-2.5 px-3.5 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        <span
                          className={cn(
                            'px-2 py-0.5 rounded text-[11px] font-medium border',
                            roomStatus === 'CHECKED_IN'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                              : roomStatus === 'CHECKED_OUT'
                              ? 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300'
                              : roomStatus === 'CANCELLED'
                              ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300'
                              : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300'
                          )}
                        >
                          {roomStatusLabel}
                        </span>
                      </td>
                      <td className="py-2 px-3.5 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {!isReadOnly && roomStatus === 'RESERVED' && (
                            <button
                              type="button"
                              onClick={() => handleRoomCheckIn(idx)}
                              className="h-[25px] px-2 rounded-[2px] bg-[#0B3D32] hover:bg-[#093027] text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Check In
                            </button>
                          )}
                          {!isReadOnly && roomStatus === 'CHECKED_IN' && (
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/checkout?bookingId=${booking.id}${room.number ? `&room=${encodeURIComponent(room.number)}` : ''}`
                                )
                              }
                              className="h-[25px] px-2 rounded-[2px] bg-[#f39c12] hover:bg-[#e08e0b] text-white text-[11px] font-semibold cursor-pointer"
                            >
                              Check Out
                            </button>
                          )}
                          {!isReadOnly && (
                            <button
                              type="button"
                              onClick={() =>
                                setShowAddOccupantModal({ roomIdx: idx, roomNumber: room.number || 'Unassigned' })
                              }
                              className="h-[25px] px-2 rounded-[2px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-medium cursor-pointer inline-flex items-center gap-1"
                              title="Add Room Occupant"
                            >
                              <UserPlus className="w-3 h-3" />
                              <span>Add Guest</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------------------------
          TAB 3: GUEST FOLIO (Clean Charges Ledger + Expandable Item Details)
          ----------------------------------------------------------------------- */}
      {activeTab === 'folio' && (() => {
        const formatFolioDateParts = (raw: string): { date: string; time?: string } => {
          const lower = (raw || '').toLowerCase();
          if (lower.startsWith('today')) {
            const timePart = raw.includes(',') ? raw.split(',')[1]?.trim() : '';
            return {
              date: formatDateReadable(getRelativeDate(0)),
              time: timePart || undefined,
            };
          }
          if (lower.startsWith('yesterday')) {
            const timePart = raw.includes(',') ? raw.split(',')[1]?.trim() : '';
            return {
              date: formatDateReadable(getRelativeDate(-1)),
              time: timePart || undefined,
            };
          }
          const [datePart, ...rest] = raw.split(' ');
          const timePart = rest.join(' ').trim();
          const parsed = new Date(datePart);
          if (isNaN(parsed.getTime())) {
            if (raw.includes(',')) {
              const [dPart, tPart] = raw.split(',');
              return { date: dPart.trim(), time: tPart?.trim() || undefined };
            }
            return { date: raw };
          }
          const dateFormatted = parsed.toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          });
          return {
            date: dateFormatted,
            time: timePart || undefined,
          };
        };

        const formatFolioDate = (raw: string) => {
          const { date, time } = formatFolioDateParts(raw);
          return time ? `${date}, ${time}` : date;
        };

        const renderFolioDateStack = (raw: string) => {
          const { date, time } = formatFolioDateParts(raw);
          return (
            <div className="leading-tight">
              <div className="font-medium text-slate-700 dark:text-slate-200">{date}</div>
              {time && (
                <div className="text-[11px] text-slate-400 dark:text-slate-400 mt-0.5">{time}</div>
              )}
            </div>
          );
        };

        const toggleExpandRow = (id: string) => {
          setExpandedFolioIds((prev) => ({ ...prev, [id]: !prev[id] }));
        };

        const statusLabelMap: Record<string, { label: string; cls: string }> = {
          POSTED: {
            label: 'Posted',
            cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
          },
          PENDING: {
            label: 'Pending',
            cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
          },
          VOIDED: {
            label: 'Voided',
            cls: 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400',
          },
          REFUNDED: {
            label: 'Refunded',
            cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300',
          },
        };

        const totalColCount = isCompanyOrAgent ? 8 : 7;

        return (
          <div className="space-y-3">
            {/* Clean Filter Toolbar: Dynamic Department Pills + Search + Post Charge */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 rounded-md border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/60 px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setFolioDepartmentFilter('ALL')}
                  className={cn(
                    'h-7 px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer',
                    folioDepartmentFilter === 'ALL'
                      ? 'bg-[#0B3D32] text-white dark:bg-emerald-600'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300'
                  )}
                >
                  All
                </button>
                {dynamicDepartments.map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setFolioDepartmentFilter(dept)}
                    className={cn(
                      'h-7 px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer',
                      folioDepartmentFilter === dept
                        ? 'bg-[#0B3D32] text-white dark:bg-emerald-600'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300'
                    )}
                  >
                    {dept}
                  </button>
                ))}

                {(normalizedRooms.length > 1 || isCompanyOrAgent) && (
                  <select
                    value={folioRoomFilter}
                    onChange={(e) => setFolioRoomFilter(e.target.value)}
                    className="h-7 px-2 ml-1 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-slate-400 cursor-pointer"
                  >
                    <option value="ALL">All Rooms</option>
                    {isCompanyOrAgent && <option value="COMPANY">Company Folio</option>}
                    {isCompanyOrAgent && <option value="GUEST">Guest Folio</option>}
                    {normalizedRooms.map((r, i) =>
                      r.number ? (
                        <option key={i} value={r.number}>
                          Room {r.number}
                        </option>
                      ) : null
                    )}
                  </select>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Search:</span>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={folioSearch}
                    onChange={(e) => setFolioSearch(e.target.value)}
                    aria-label="Search folio"
                    className="h-8 w-44 pl-8 pr-7 border border-slate-200 dark:border-slate-700 rounded-md bg-slate-50/60 dark:bg-slate-800 text-xs focus:bg-white focus:outline-none focus:border-slate-400"
                  />
                  {folioSearch && (
                    <button
                      type="button"
                      onClick={() => setFolioSearch('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      setChargeRoomInput(normalizedRooms[0]?.number || '');
                      setShowAddChargeModal(true);
                    }}
                    className="h-8 px-3 rounded-md bg-[#0B3D32] hover:bg-[#093027] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Post Charge</span>
                  </button>
                )}
              </div>
            </div>

            {/* Room Charge Breakdown vs Service Department Itemized Table vs Unified Expandable Table */}
            {folioDepartmentFilter === 'Room Charge' ? (
              (() => {
                const rawRoomRows = normalizedRooms.map((r, idx) => {
                  const rate = r.pricePerNight || booking.room.pricePerNight || 0;
                  const roomTotal =
                    normalizedRooms.length === 1
                      ? booking.roomCharges || rate * booking.nights
                      : rate * booking.nights;
                  return {
                    key: `${r.number || 'unassigned'}-${idx}`,
                    roomNumber: r.number ? `Room ${r.number}` : 'Not Assigned',
                    roomType: `${r.type} (${r.acType})`,
                    rate,
                    nights: booking.nights,
                    roomTotal,
                  };
                });

                let remainingPaidPool = financials.totalPaid;
                const roomRows = rawRoomRows.map((row) => {
                  const paidForRoom = Math.min(row.roomTotal, Math.max(0, remainingPaidPool));
                  remainingPaidPool -= paidForRoom;
                  const remainingAmount = Math.max(0, row.roomTotal - paidForRoom);
                  const isPreCheckIn = booking.status === 'RESERVED';
                  const paymentStatus =
                    remainingAmount <= 0
                      ? {
                          label: 'Settled',
                          cls: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
                        }
                      : paidForRoom > 0
                        ? isPreCheckIn
                          ? {
                              label: 'Advance',
                              cls: 'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
                            }
                          : {
                              label: 'Partial',
                              cls: 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
                            }
                        : {
                            label: 'Unpaid',
                            cls: 'bg-slate-100 text-slate-600 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
                          };
                  return {
                    ...row,
                    paidForRoom,
                    remainingAmount,
                    paymentStatus,
                  };
                });

                const totalRoomPrice = roomRows.reduce((s, r) => s + r.roomTotal, 0);
                const totalRoomPaid = roomRows.reduce((s, r) => s + r.paidForRoom, 0);
                const totalRoomRemaining = roomRows.reduce((s, r) => s + r.remainingAmount, 0);

                return (
                  <div className="rounded-md border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/80 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                            <th className="py-2.5 px-3 w-12 text-center border-r border-slate-200/70 dark:border-slate-800">SN</th>
                            <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Room No.</th>
                            <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Room Type</th>
                            <th className="py-2.5 px-3.5 text-right border-r border-slate-200/70 dark:border-slate-800">Rate / Night</th>
                            <th className="py-2.5 px-3.5 text-center border-r border-slate-200/70 dark:border-slate-800">Nights</th>
                            <th className="py-2.5 px-3.5 text-right border-r border-slate-200/70 dark:border-slate-800">Room Price</th>
                            <th className="py-2.5 px-3.5 text-right border-r border-slate-200/70 dark:border-slate-800">Advance / Paid</th>
                            <th className="py-2.5 px-3.5 text-right border-r border-slate-200/70 dark:border-slate-800">Remaining Amount</th>
                            <th className="py-2.5 px-3.5 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {roomRows.map((row, idx) => (
                            <tr
                              key={row.key}
                              className="bg-white even:bg-[#F9FAFB] dark:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-[#F1F5F9] dark:hover:bg-slate-800/70 transition-colors"
                            >
                              <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-400 border-r border-slate-100 dark:border-slate-800/60">
                                {idx + 1}
                              </td>
                              <td className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                                {row.roomNumber}
                              </td>
                              <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                                {row.roomType}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                                Rs. {row.rate.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-3.5 text-center font-mono text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60">
                                {row.nights}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                                Rs. {row.roomTotal.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono font-medium text-emerald-600 dark:text-emerald-400 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                                Rs. {row.paidForRoom.toLocaleString()}
                              </td>
                              <td
                                className={cn(
                                  'py-2.5 px-3.5 text-right font-mono font-semibold border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap',
                                  row.remainingAmount > 0
                                    ? 'text-amber-700 dark:text-amber-300'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                )}
                              >
                                Rs. {row.remainingAmount.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                                <span
                                  className={cn(
                                    'px-2 py-0.5 rounded text-[11px] font-medium border',
                                    row.paymentStatus.cls
                                  )}
                                >
                                  {row.paymentStatus.label}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()
            ) : folioDepartmentFilter !== 'ALL' ? (
              (() => {
                const itemizedRows = filteredFolioRows.flatMap((row) => {
                  const list =
                    row.items && row.items.length > 0
                      ? row.items
                      : [
                          {
                            name: row.description,
                            quantity: row.quantity,
                            unitPrice: Math.round(row.charges / Math.max(1, row.quantity)),
                            amount: row.charges,
                          },
                        ];
                  return list.map((item, idx) => ({
                    key: `${row.id}-${idx}`,
                    particular: item.name,
                    unit: item.meta || 'Std',
                    rate: item.unitPrice,
                    qty: item.quantity,
                    amount: item.amount,
                    ref: row.referenceNumber,
                    status: row.status,
                    timestamp: row.timestamp,
                    parentId: row.id,
                  }));
                });

                const deptTotal = filteredFolioRows
                  .filter((r) => r.status !== 'VOIDED')
                  .reduce((sum, r) => sum + r.charges, 0);

                return (
                  <div className="rounded-md border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/80 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                            <th className="py-2.5 px-3 w-12 text-center border-r border-slate-200/70 dark:border-slate-800">SN</th>
                            <th className="py-2.5 px-3.5 w-36 border-r border-slate-200/70 dark:border-slate-800">Date & Time</th>
                            <th className="py-2.5 px-3.5 w-28 border-r border-slate-200/70 dark:border-slate-800">Ref #</th>
                            <th className="py-2.5 px-3.5 min-w-[200px] border-r border-slate-200/70 dark:border-slate-800">Particular</th>
                            <th className="py-2.5 px-3.5 w-24 text-center border-r border-slate-200/70 dark:border-slate-800">Unit</th>
                            <th className="py-2.5 px-3.5 w-28 text-right border-r border-slate-200/70 dark:border-slate-800">Rate</th>
                            <th className="py-2.5 px-3.5 w-20 text-center border-r border-slate-200/70 dark:border-slate-800">Qty</th>
                            <th className="py-2.5 px-3.5 w-32 text-right border-r border-slate-200/70 dark:border-slate-800">Amount</th>
                            <th className="py-2.5 px-3.5 w-28 text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {itemizedRows.length > 0 ? (
                            itemizedRows.map((item, idx) => {
                              const st = statusLabelMap[item.status] || statusLabelMap.POSTED;
                              return (
                                <tr
                                  key={item.key}
                                  className="bg-white even:bg-[#F9FAFB] dark:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-[#F1F5F9] dark:hover:bg-slate-800/70 transition-colors"
                                >
                                  <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-400 border-r border-slate-100 dark:border-slate-800/60">
                                    {idx + 1}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                                    {renderFolioDateStack(item.timestamp)}
                                  </td>
                                  <td className="py-2.5 px-3.5 font-mono text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                                    {item.ref}
                                  </td>
                                  <td className="py-2.5 px-3.5 font-medium text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800/60">
                                    {item.particular}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-center border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200/80 text-[11px] font-medium dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                                      {item.unit}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3.5 text-right font-mono text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                                    {item.rate.toFixed(2)}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-center font-mono font-medium text-slate-800 dark:text-slate-200 border-r border-slate-100 dark:border-slate-800/60">
                                    {item.qty}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                                    {item.amount.toFixed(2)}
                                  </td>
                                  <td className="py-2.5 px-3.5 text-center whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1.5">
                                      <span className={cn('px-2 py-0.5 rounded text-[11px] font-medium border', st.cls)}>
                                        {st.label}
                                      </span>
                                      {!isReadOnly && item.status === 'PENDING' && (
                                        <button
                                          type="button"
                                          onClick={() => handleVerifyPendingCharge(item.parentId)}
                                          className="h-5 px-1.5 rounded bg-[#0B3D32] text-white text-[10px] font-medium hover:bg-[#093027] cursor-pointer"
                                        >
                                          Post
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={9} className="py-10 text-center text-xs text-slate-400">
                                No items found in {folioDepartmentFilter}.
                              </td>
                            </tr>
                          )}
                        </tbody>
                        {itemizedRows.length > 0 && (
                          <tfoot>
                            <tr className="border-t border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/70">
                              <td
                                colSpan={7}
                                className="py-2.5 px-3.5 text-right text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-r border-slate-200/70 dark:border-slate-800"
                              >
                                Total
                              </td>
                              <td className="py-2.5 px-3.5 text-right font-mono font-bold text-slate-900 dark:text-white border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">
                                Rs. {deptTotal.toFixed(2)}
                              </td>
                              <td className="py-2.5 px-3.5" />
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </div>
                );
              })()
            ) : (
              /* Clean Expandable Charges Table (All / Room Charge) */
              <div className="rounded-md border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/80 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                      <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Date & Time</th>
                      <th className="py-2.5 px-3.5 min-w-[210px] border-r border-slate-200/70 dark:border-slate-800">Service / Order</th>
                      <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Department</th>
                      <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Ref #</th>
                      <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Room</th>
                      <th className="py-2.5 px-3.5 text-right border-r border-slate-200/70 dark:border-slate-800">Amount</th>
                      <th className={cn('py-2.5 px-3.5', isCompanyOrAgent && 'border-r border-slate-200/70 dark:border-slate-800')}>Status</th>
                      {isCompanyOrAgent && <th className="py-2.5 px-3.5">Folio</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredFolioRows.length > 0 ? (
                      filteredFolioRows.map((row) => {
                        const st = statusLabelMap[row.status] || statusLabelMap.POSTED;

                        return (
                          <tr
                            key={row.id}
                            className="bg-white even:bg-[#F9FAFB] dark:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-[#F1F5F9] dark:hover:bg-slate-800/70 transition-colors"
                          >
                            <td className="py-2.5 px-3.5 text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                              {renderFolioDateStack(row.timestamp)}
                            </td>
                            <td className="py-2.5 px-3.5 font-medium text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800/60">
                              {row.description}
                            </td>
                            <td className="py-2.5 px-3.5 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/80 text-[11px] font-medium dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                                {row.department}
                              </span>
                            </td>
                            <td className="py-2.5 px-3.5 font-mono text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                              {row.referenceNumber}
                            </td>
                            <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                              {row.roomNumber}
                            </td>
                            <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                              Rs. {row.charges.toLocaleString()}
                            </td>
                            <td className={cn('py-2.5 px-3.5 whitespace-nowrap', isCompanyOrAgent && 'border-r border-slate-100 dark:border-slate-800/60')}>
                              <div className="inline-flex items-center gap-1.5">
                                <span className={cn('px-2 py-0.5 rounded text-[11px] font-medium border', st.cls)}>
                                  {st.label}
                                </span>
                                {!isReadOnly && row.status === 'PENDING' && (
                                  <button
                                    type="button"
                                    onClick={() => handleVerifyPendingCharge(row.id)}
                                    className="h-5 px-1.5 rounded bg-[#0B3D32] text-white text-[10px] font-medium hover:bg-[#093027] cursor-pointer"
                                  >
                                    Post
                                  </button>
                                )}
                              </div>
                            </td>
                            {isCompanyOrAgent && (
                              <td className="py-2.5 px-3.5 whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                                    {row.responsibility === 'COMPANY' ? 'Company' : 'Guest'}
                                  </span>
                                  {!isReadOnly && row.isTransferable && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleTransferResponsibility(
                                          row.id,
                                          row.responsibility === 'COMPANY' ? 'GUEST' : 'COMPANY'
                                        )
                                      }
                                      title="Transfer charge between Company Folio and Guest Folio"
                                      className="text-slate-400 hover:text-[#0B3D32] cursor-pointer"
                                    >
                                      <ArrowLeftRight className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={totalColCount}
                          className="py-10 text-center text-xs text-slate-400"
                        >
                          No charges found for the selected filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Clean 1-Line Folio Summary Footer */}
              <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/70 flex flex-wrap items-center justify-end gap-x-6 gap-y-1 text-xs">
                <span className="text-slate-600 dark:text-slate-300">
                  Total Charges:{' '}
                  <strong className="font-mono text-slate-900 dark:text-white">
                    Rs. {financials.totalCharges.toLocaleString()}
                  </strong>
                </span>
                <span className="text-slate-600 dark:text-slate-300">
                  Payments Received:{' '}
                  <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                    Rs. {financials.totalPaid.toLocaleString()}
                  </strong>
                </span>
                <span className="text-slate-700 dark:text-slate-200 font-semibold">
                  Balance Due:{' '}
                  <strong
                    className={cn(
                      'font-mono text-sm',
                      financials.balanceDue > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-emerald-700 dark:text-emerald-300'
                    )}
                  >
                    Rs. {financials.balanceDue.toLocaleString()}
                  </strong>
                </span>
              </div>
            </div>
            )}
          </div>
        );
      })()}

      {/* -----------------------------------------------------------------------
          TAB 4: PAYMENTS (Separated from Charges)
          ----------------------------------------------------------------------- */}
      {activeTab === 'payments' && (() => {
        const formatPaymentDate = (raw: string) => {
          const lower = (raw || '').toLowerCase();
          if (lower.startsWith('today')) return formatDateReadable(getRelativeDate(0));
          if (lower.startsWith('yesterday')) return formatDateReadable(getRelativeDate(-1));
          const [datePart, timePart] = raw.split(' ');
          const parsed = new Date(datePart);
          if (!isNaN(parsed.getTime())) {
            const d = parsed.toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });
            return timePart ? `${d}, ${timePart}` : d;
          }
          return raw || '—';
        };

        const methodLabelMap: Record<string, string> = {
          CASH: 'Cash',
          CARD: 'Card / POS',
          UPI_QR: 'QR Code',
          ESEWA_KHALTI: 'eSewa / Khalti',
          BANK_TRANSFER: 'Bank Transfer',
          CHEQUE: 'Cheque',
          OTHER: 'Other',
        };

        const typeLabelMap: Record<string, string> = {
          ADVANCE: 'Advance',
          PARTIAL: 'Partial',
          SETTLEMENT: 'Settlement',
        };

        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white">
                Payment Receipts
              </h2>
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => {
                    if (financials.balanceDue > 0) {
                      setPaymentAmountInput(financials.balanceDue.toString());
                    }
                    setShowAddPaymentModal(true);
                  }}
                  className="h-8 px-3 rounded-md bg-[#0B3D32] hover:bg-[#093027] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Record Payment</span>
                </button>
              )}
            </div>

            {booking.payments.length > 0 ? (
              <div className="rounded-md border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/80 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                        <th className="py-2.5 px-3 w-12 text-center border-r border-slate-200/70 dark:border-slate-800">S.N.</th>
                        <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Receipt #</th>
                        <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Payment Date</th>
                        <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Payment Type</th>
                        <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Payment Method</th>
                        <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Received By</th>
                        <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Reference</th>
                        <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Notes</th>
                        <th className="py-2.5 px-3.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {booking.payments.map((p, idx) => (
                        <tr
                          key={p.id}
                          className="bg-white even:bg-[#F9FAFB] dark:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-[#F1F5F9] dark:hover:bg-slate-800/70 transition-colors"
                        >
                          <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-400 border-r border-slate-100 dark:border-slate-800/60">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono font-semibold text-[#0B3D32] dark:text-emerald-400 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                            {p.receiptNo}
                          </td>
                          <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                            {formatPaymentDate(p.date)}
                          </td>
                          <td className="py-2.5 px-3.5 font-medium text-slate-800 dark:text-slate-200 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                            {typeLabelMap[p.type] || p.type}
                          </td>
                          <td className="py-2.5 px-3.5 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/80 text-[11px] font-medium dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                              {methodLabelMap[p.method] || p.method}
                            </span>
                          </td>
                          <td className="py-2.5 px-3.5 text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                            {p.recordedBy || 'Front Desk'}
                          </td>
                          <td className="py-2.5 px-3.5 font-mono text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                            {p.transactionReference || '—'}
                          </td>
                          <td className="py-2.5 px-3.5 text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60">
                            {p.notes || '—'}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                            Rs. {p.amount.toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-md bg-white dark:bg-slate-900/50">
                No payments recorded yet.
              </div>
            )}
          </div>
        );
      })()}

      {/* -----------------------------------------------------------------------
          TAB 5: DOCUMENTS (Guest Identity Documents: Citizenship, License, Passport, PAN, Voter ID, etc.)
          ----------------------------------------------------------------------- */}
      {activeTab === 'documents' && (() => {
        const docRows = normalizedRooms.flatMap((r, rIdx) => {
          const occupants = r.occupants && r.occupants.length > 0 ? r.occupants : [];
          if (occupants.length === 0) {
            return [
              {
                key: `empty-${rIdx}`,
                roomIdx: rIdx,
                roomNumber: r.number || '',
                occupantId: '',
                guestName: `${booking.guest.firstName} ${booking.guest.lastName}`.trim(),
                idType: rIdx === 0 ? booking.guest.idType || '' : '',
                idNumber: rIdx === 0 ? booking.guest.idNumber || '' : '',
                idDocumentImage: rIdx === 0 ? booking.guest.idDocumentImage || '' : '',
              },
            ];
          }
          return occupants.map((occ, oIdx) => ({
            key: `${rIdx}-${occ.id || oIdx}`,
            roomIdx: rIdx,
            roomNumber: r.number || '',
            occupantId: occ.id,
            guestName: occ.fullName,
            idType: occ.idType || '',
            idNumber: occ.idNumber || '',
            idDocumentImage: occ.idDocumentImage || (rIdx === 0 && oIdx === 0 ? booking.guest.idDocumentImage || '' : ''),
          }));
        });

        return (
          <div className="rounded-md border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-slate-900 dark:text-white">
                Guest Identity Documents
              </h2>
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setDocRoomIdx(0);
                    setDocGuestName(`${booking.guest.firstName} ${booking.guest.lastName}`.trim());
                    setDocType(booking.guest.idType || 'Citizenship');
                    setDocCustomType('');
                    setDocNumber(booking.guest.idNumber || '');
                    setDocFileData('');
                    setShowDocModal(true);
                  }}
                  className="h-8 px-3 rounded-md bg-[#0B3D32] hover:bg-[#093027] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Document</span>
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/80 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    <th className="py-2.5 px-3 w-12 text-center border-r border-slate-200/70 dark:border-slate-800">S.N.</th>
                    <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Room</th>
                    <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Guest Name</th>
                    <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Document Type</th>
                    <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Document Number</th>
                    <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Attachment</th>
                    <th className="py-2.5 px-3.5 border-r border-slate-200/70 dark:border-slate-800">Status</th>
                    <th className="py-2.5 px-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {docRows.map((row, idx) => {
                    const hasDoc = Boolean(row.idNumber.trim() || row.idDocumentImage);
                    return (
                      <tr
                        key={row.key}
                        className="bg-white even:bg-[#F9FAFB] dark:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-[#F1F5F9] dark:hover:bg-slate-800/70 transition-colors"
                      >
                        <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-400 border-r border-slate-100 dark:border-slate-800/60">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3.5 font-semibold text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                          {row.roomNumber ? `Room ${row.roomNumber}` : 'Not Assigned'}
                        </td>
                        <td className="py-2.5 px-3.5 font-medium text-slate-800 dark:text-slate-200 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                          {row.guestName}
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                          {row.idType || '—'}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                          {row.idNumber || '—'}
                        </td>
                        <td className="py-2.5 px-3.5 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                          {row.idDocumentImage ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  guestName: row.guestName,
                                  docType: row.idType || 'Identity Document',
                                  docNumber: row.idNumber || '—',
                                  fileData: row.idDocumentImage,
                                })
                              }
                              className="text-xs font-medium text-[#0B3D32] dark:text-emerald-400 hover:underline cursor-pointer"
                            >
                              View File
                            </button>
                          ) : (
                            <span className="text-slate-400">No file</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                          <span
                            className={cn(
                              'px-2 py-0.5 rounded text-[11px] font-medium border',
                              hasDoc
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                            )}
                          >
                            {hasDoc ? 'Submitted' : 'Pending'}
                          </span>
                        </td>
                        <td className="py-2 px-3.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center justify-center gap-1.5">
                            {/* 1. View Button */}
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  guestName: row.guestName,
                                  docType: row.idType || 'Identity Document',
                                  docNumber: row.idNumber || '—',
                                  fileData: row.idDocumentImage,
                                })
                              }
                              title="View Document"
                              className="h-[25px] w-[25px] inline-flex items-center justify-center rounded-[2px] bg-[#00c0ef] hover:bg-[#00acd6] text-white transition-colors cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                            </button>

                            {/* 2. More Dropdown (Update, Print, Delete) */}
                            <div className="relative">
                              <button
                                type="button"
                                data-doc-menu="trigger"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (openDocMenuKey === row.key) {
                                    setOpenDocMenuKey(null);
                                    setDocMenuPos(null);
                                  } else {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const menuWidth = 152;
                                    const left = Math.min(
                                      window.innerWidth - menuWidth - 12,
                                      Math.max(8, rect.right - menuWidth)
                                    );
                                    const spaceBelow = window.innerHeight - rect.bottom;
                                    const estimatedHeight = 132;
                                    const top =
                                      spaceBelow < estimatedHeight + 12
                                        ? Math.max(8, rect.top - estimatedHeight - 4)
                                        : rect.bottom + 4;
                                    setDocMenuPos({ top, left });
                                    setOpenDocMenuKey(row.key);
                                  }
                                }}
                                className="h-[25px] px-2 inline-flex items-center gap-1 rounded-[2px] bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                                title="More document actions"
                              >
                                <span>More</span>
                                <ChevronDown className="w-3 h-3" />
                              </button>

                              {openDocMenuKey === row.key &&
                                docMenuPos &&
                                typeof document !== 'undefined' &&
                                createPortal(
                                  <div
                                    data-doc-menu="panel"
                                    style={{ top: `${docMenuPos.top}px`, left: `${docMenuPos.left}px` }}
                                    onClick={(e) => e.stopPropagation()}
                                    className="fixed z-[9999] w-40 rounded-md border border-slate-200/90 bg-white dark:border-slate-700 dark:bg-slate-900 shadow-lg py-1.5 text-left text-xs"
                                  >
                                    {!isReadOnly && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenDocMenuKey(null);
                                          setDocMenuPos(null);
                                          setDocRoomIdx(row.roomIdx);
                                          setDocGuestName(row.guestName);
                                          setDocType(row.idType || 'Citizenship');
                                          setDocCustomType('');
                                          setDocNumber(row.idNumber || '');
                                          setDocFileData(row.idDocumentImage || '');
                                          setShowDocModal(true);
                                        }}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                        <span>Update</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenDocMenuKey(null);
                                        setDocMenuPos(null);
                                        if (typeof window !== 'undefined') window.print();
                                      }}
                                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                                    >
                                      <Printer className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                      <span>Print</span>
                                    </button>
                                    {!isReadOnly && hasDoc && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenDocMenuKey(null);
                                          setDocMenuPos(null);
                                          updateBookings((prev) =>
                                            prev.map((b) => {
                                              if (b.id !== booking.id) return b;
                                              const updatedRooms = getNormalizedBookingRooms(b).map((r, rIdx) => {
                                                if (rIdx !== row.roomIdx) return r;
                                                return {
                                                  ...r,
                                                  occupants: (r.occupants || []).map((occ) =>
                                                    occ.id === row.occupantId ||
                                                    occ.fullName.toLowerCase() === row.guestName.toLowerCase()
                                                      ? {
                                                          ...occ,
                                                          idType: undefined,
                                                          idNumber: undefined,
                                                          idDocumentImage: undefined,
                                                        }
                                                      : occ
                                                  ),
                                                };
                                              });
                                              return {
                                                ...b,
                                                guest:
                                                  row.roomIdx === 0
                                                    ? {
                                                        ...b.guest,
                                                        idType: '',
                                                        idNumber: '',
                                                        idDocumentImage: undefined,
                                                      }
                                                    : b.guest,
                                                rooms: updatedRooms,
                                                activityHistory: appendReservationActivity(b, {
                                                  actor: 'Front Desk',
                                                  action: 'Identity Document Deleted',
                                                  reference: row.idNumber || row.idType || 'Document',
                                                  description: `Removed identity document (${row.idType || 'ID'}) for ${row.guestName}.`,
                                                }),
                                              };
                                            })
                                          );
                                          toast.info('Document Deleted', `Removed document record for ${row.guestName}.`);
                                        }}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-rose-500 dark:text-rose-400 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                        <span>Delete</span>
                                      </button>
                                    )}
                                  </div>,
                                  document.body
                                )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* -----------------------------------------------------------------------
          TAB 6: ACTIVITY HISTORY (Audit Trail)
          ----------------------------------------------------------------------- */}
      {activeTab === 'history' && (
        <div className="rounded-md border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden">
          {(booking.activityHistory || []).length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/80 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                    <th className="py-3 px-3 border-r border-slate-200/70 dark:border-slate-800">Date & Time</th>
                    <th className="py-3 px-3 border-r border-slate-200/70 dark:border-slate-800">Staff / Source</th>
                    <th className="py-3 px-3 border-r border-slate-200/70 dark:border-slate-800">Action</th>
                    <th className="py-3 px-3 border-r border-slate-200/70 dark:border-slate-800">Reference</th>
                    <th className="py-3 px-3">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {(booking.activityHistory || []).map((act) => (
                    <tr
                      key={act.id}
                      className="bg-white even:bg-[#F9FAFB] dark:bg-slate-900 dark:even:bg-slate-800/35"
                    >
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {act.timestamp}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {act.actor}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {act.action}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[#0B3D32] dark:text-emerald-400 border-r border-slate-100 dark:border-slate-800/60 whitespace-nowrap">
                        {act.reference || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">{act.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400">
              No activity records logged yet.
            </div>
          )}
        </div>
      )}

      {/* -----------------------------------------------------------------------
          MODAL: POST DEPARTMENT CHARGE (Extensible)
          ----------------------------------------------------------------------- */}
      {showAddChargeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Post Charge to Guest Folio · {booking.bookingCode}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddChargeModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePostDepartmentCharge} className="p-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Department</label>
                  <select
                    value={chargeDeptInput}
                    onChange={(e) => setChargeDeptInput(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    <option value="Restaurant">Restaurant</option>
                    <option value="Room Service">Room Service</option>
                    <option value="Laundry">Laundry</option>
                    <option value="Spa & Massage">Spa & Massage</option>
                    <option value="Minibar">Minibar</option>
                    <option value="OTHER">Other / Future Service</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Room</label>
                  <select
                    value={chargeRoomInput}
                    onChange={(e) => setChargeRoomInput(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    {normalizedRooms.map((r, idx) => (
                      <option key={idx} value={r.number || 'Unassigned'}>
                        {r.number ? `Room ${r.number}` : 'Not Assigned'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {chargeDeptInput === 'OTHER' && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Department Name *</label>
                  <input
                    type="text"
                    required
                    value={chargeCustomDept}
                    onChange={(e) => setChargeCustomDept(e.target.value)}
                    placeholder="e.g. Airport Transfer, Gym, Banquet"
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Description *</label>
                <input
                  type="text"
                  required
                  value={chargeDescInput}
                  onChange={(e) => setChargeDescInput(e.target.value)}
                  placeholder="Service or item description"
                  className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={chargeQtyInput}
                    onChange={(e) => setChargeQtyInput(parseInt(e.target.value, 10) || 1)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Unit Price (Rs.) *</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={chargeUnitPriceInput}
                    onChange={(e) => setChargeUnitPriceInput(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Reference #</label>
                  <input
                    type="text"
                    value={chargeRefInput}
                    onChange={(e) => setChargeRefInput(e.target.value)}
                    placeholder="Auto"
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Status</label>
                  <select
                    value={chargeStatusInput}
                    onChange={(e) => setChargeStatusInput(e.target.value as 'POSTED' | 'PENDING')}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    <option value="POSTED">Posted</option>
                    <option value="PENDING">Pending Verification</option>
                  </select>
                </div>
                {isCompanyOrAgent && (
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Folio Responsibility</label>
                    <select
                      value={chargeRespInput}
                      onChange={(e) => setChargeRespInput(e.target.value as 'GUEST' | 'COMPANY')}
                      className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                    >
                      <option value="GUEST">Guest Personal Folio</option>
                      <option value="COMPANY">Master Company Folio</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddChargeModal(false)}
                  className="px-3 py-1.5 rounded border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#0B3D32] hover:bg-[#093027] text-white text-xs font-semibold cursor-pointer"
                >
                  Post Charge
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------------------------
          MODAL: RECORD PAYMENT
          ----------------------------------------------------------------------- */}
      {showAddPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
          <div className="w-full max-w-sm rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Record Payment · {booking.bookingCode}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddPaymentModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Payment Amount (Rs.) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  autoFocus
                  value={paymentAmountInput}
                  onChange={(e) => setPaymentAmountInput(e.target.value)}
                  className="w-full rounded border border-slate-200 bg-white px-3 py-2 text-xs font-mono font-bold dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Method</label>
                  <select
                    value={paymentMethodInput}
                    onChange={(e) => setPaymentMethodInput(e.target.value as any)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    <option value="CASH">Cash</option>
                    <option value="CARD">Card / POS</option>
                    <option value="UPI_QR">QR Code</option>
                    <option value="ESEWA_KHALTI">eSewa / Khalti</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Payment Type</label>
                  <select
                    value={paymentTypeInput}
                    onChange={(e) => setPaymentTypeInput(e.target.value as any)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    <option value="ADVANCE">Advance</option>
                    <option value="PARTIAL">Partial</option>
                    <option value="SETTLEMENT">Full Settlement</option>
                  </select>
                </div>
              </div>

              {isCompanyOrAgent && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Apply To</label>
                  <select
                    value={paymentAllocatedTo}
                    onChange={(e) => setPaymentAllocatedTo(e.target.value as any)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    <option value="GUEST_FOLIO">Guest Folio</option>
                    <option value="COMPANY_ACCOUNT">Master Company Account</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Reference / Notes</label>
                <input
                  type="text"
                  placeholder="Transaction reference or note"
                  value={paymentRefInput}
                  onChange={(e) => setPaymentRefInput(e.target.value)}
                  className="w-full rounded border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddPaymentModal(false)}
                  className="px-3 py-1.5 rounded border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#0B3D32] hover:bg-[#093027] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------------------------
          MODAL: REGISTER ROOM OCCUPANT & ID DOCUMENT
          ----------------------------------------------------------------------- */}
      {showAddOccupantModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
          <div className="w-full max-w-sm rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Register Occupant · {showAddOccupantModal.roomNumber !== 'Unassigned' ? `Room ${showAddOccupantModal.roomNumber}` : 'Unassigned'}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddOccupantModal(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddOccupantSubmit} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={occName}
                  onChange={(e) => setOccName(e.target.value)}
                  className="w-full rounded border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                  <input
                    type="text"
                    value={occPhone}
                    onChange={(e) => setOccPhone(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Nationality</label>
                  <input
                    type="text"
                    value={occNationality}
                    onChange={(e) => setOccNationality(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">ID Type</label>
                  <select
                    value={occIdType}
                    onChange={(e) => setOccIdType(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    <option value="Citizenship">Citizenship</option>
                    <option value="National ID">National ID</option>
                    <option value="Driving License">Driving License</option>
                    <option value="Passport">Passport</option>
                    <option value="PAN Card">PAN Card</option>
                    <option value="Voter ID">Voter ID</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">ID Number</label>
                  <input
                    type="text"
                    value={occIdNumber}
                    onChange={(e) => setOccIdNumber(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddOccupantModal(null)}
                  className="px-3 py-1.5 rounded border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#0B3D32] hover:bg-[#093027] text-white text-xs font-semibold cursor-pointer"
                >
                  Register Guest
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* -----------------------------------------------------------------------
          MODAL: UPLOAD / UPDATE GUEST IDENTITY DOCUMENT
          ----------------------------------------------------------------------- */}
      {showDocModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Guest Identity Document · {booking.bookingCode}
              </h3>
              <button
                type="button"
                onClick={() => setShowDocModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const finalType = docType === 'Other' ? docCustomType.trim() || 'Other ID' : docType;
                const finalName = docGuestName.trim() || `${booking.guest.firstName} ${booking.guest.lastName}`.trim();
                updateBookings((prev) =>
                  prev.map((b) => {
                    if (b.id !== booking.id) return b;
                    const updatedRooms = getNormalizedBookingRooms(b).map((r, idx) => {
                      if (idx !== docRoomIdx) return r;
                      const existingOccs = r.occupants || [];
                      const matchIdx = existingOccs.findIndex(
                        (o) => o.fullName.toLowerCase() === finalName.toLowerCase()
                      );
                      if (matchIdx >= 0) {
                        return {
                          ...r,
                          occupants: existingOccs.map((o, i) =>
                            i === matchIdx
                              ? {
                                  ...o,
                                  idType: finalType,
                                  idNumber: docNumber.trim(),
                                  idDocumentImage: docFileData || o.idDocumentImage,
                                }
                              : o
                          ),
                        };
                      }
                      return {
                        ...r,
                        occupants: [
                          ...existingOccs,
                          {
                            id: `occ-${Date.now()}`,
                            fullName: finalName,
                            idType: finalType,
                            idNumber: docNumber.trim(),
                            idDocumentImage: docFileData || undefined,
                          },
                        ],
                      };
                    });

                    return {
                      ...b,
                      guest:
                        docRoomIdx === 0
                          ? {
                              ...b.guest,
                              idType: finalType,
                              idNumber: docNumber.trim(),
                              idDocumentImage: docFileData || b.guest.idDocumentImage,
                            }
                          : b.guest,
                      rooms: updatedRooms,
                      activityHistory: appendReservationActivity(b, {
                        actor: 'Front Desk',
                        action: 'Identity Document Saved',
                        reference: docNumber.trim() || finalType,
                        description: `Saved ${finalType} (${docNumber.trim() || 'file attached'}) for ${finalName}.`,
                      }),
                    };
                  })
                );
                setShowDocModal(false);
                toast.success('Document Saved', `${finalType} saved for ${finalName}.`);
              }}
              className="p-4 space-y-3 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Room</label>
                  <select
                    value={docRoomIdx}
                    onChange={(e) => setDocRoomIdx(Number(e.target.value))}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    {normalizedRooms.map((r, idx) => (
                      <option key={idx} value={idx}>
                        {r.number ? `Room ${r.number}` : 'Not Assigned'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Guest Name *</label>
                  <input
                    type="text"
                    required
                    value={docGuestName}
                    onChange={(e) => setDocGuestName(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Document Type</label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  >
                    <option value="Citizenship">Citizenship</option>
                    <option value="National ID">National ID</option>
                    <option value="Driving License">Driving License</option>
                    <option value="Passport">Passport</option>
                    <option value="PAN Card">PAN Card</option>
                    <option value="Voter ID">Voter ID</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Document Number *</label>
                  <input
                    type="text"
                    required
                    value={docNumber}
                    onChange={(e) => setDocNumber(e.target.value)}
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              {docType === 'Other' && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Specify Document Type *</label>
                  <input
                    type="text"
                    required
                    value={docCustomType}
                    onChange={(e) => setDocCustomType(e.target.value)}
                    placeholder="e.g. Visa, Company ID"
                    className="w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 focus:outline-none focus:border-slate-400"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Document Image / Scan (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setDocFileData(reader.result);
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDocModal(false)}
                  className="px-3 py-1.5 rounded border border-slate-200 bg-white text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#0B3D32] hover:bg-[#093027] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -----------------------------------------------------------------------
          MODAL: PREVIEW ATTACHED IDENTITY DOCUMENT
          ----------------------------------------------------------------------- */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-2xs"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="w-full max-w-lg rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  {previewDoc.guestName} · {previewDoc.docType}
                </h3>
                <p className="text-[11px] font-mono text-slate-500">{previewDoc.docNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-950 flex items-center justify-center max-h-[70vh] overflow-auto">
              {!previewDoc.fileData ? (
                <div className="py-8 text-center text-xs text-slate-500 space-y-1">
                  <p className="font-semibold text-slate-700 dark:text-slate-200">
                    {previewDoc.docType}: {previewDoc.docNumber}
                  </p>
                  <p>No image or PDF scan attached to this document record.</p>
                </div>
              ) : previewDoc.fileData.startsWith('data:application/pdf') ? (
                <iframe src={previewDoc.fileData} className="w-full h-[60vh] border-0" title="Document Preview" />
              ) : (
                <img
                  src={previewDoc.fileData}
                  alt={previewDoc.docType}
                  className="max-w-full max-h-[62vh] rounded border border-slate-200 object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
