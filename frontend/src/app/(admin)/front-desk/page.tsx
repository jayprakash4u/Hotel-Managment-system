'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  LogIn,
  LogOut,
  User,
  Users,
  Search,
  CheckCircle2,
  Receipt,
  RefreshCw,
  CreditCard,
  Wallet,
  Smartphone,
  Landmark,
  Plus,
  BedDouble,
  Sparkles,
  Calendar,
  CalendarPlus,
  Clock,
  Utensils,
  UserPlus,
  Printer,
  X,
  ArrowRight,
  ShieldCheck,
  Check,
  Eye,
  AlertCircle,
  Building2,
  Layers,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  MoreVertical,
  Wrench,
} from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { RoomTapeChart } from '@/components/business/RoomTapeChart';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Drawer } from '@/components/ui/Drawer';
import { ReservationStatusBadge, VipBadge } from '@/components/ui/Badge';
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/Table';
import { useToast } from '@/components/ui/Toast';
import {
  RoomBooking,
  loadBookingsFromStorage,
  saveBookingsToStorage,
  getBookingFinancials,
  AVAILABLE_ROOMS_CATALOG,
  AvailableRoomOption,
  CAFE_MENU_ITEMS,
  performCheckIn,
  performCheckOut,
  addCafeOrderToBooking,
  getRelativeDate,
  getAvailableRoomsForDates,
} from '@/app/(admin)/reservations/reservationsData';
import { GuidedBookingModal } from '@/components/business/GuidedBookingModal';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import { getSettedMenuItems, MenuItemCatalogEntry } from '@/lib/menuData';
import { RoomActionsDropdown } from '@/components/hotel/RoomActionsModal';

interface FrontDeskRoom {
  id: string;
  number: string;
  floor: number;
  type: string;
  bedType: string;
  acType?: 'AC' | 'Non-AC';
  pricePerNight: number;
  capacity: number;
  operationalStatus: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE';
  cleaningStatus: 'CLEAN' | 'DIRTY' | 'IN_CLEANING';
  maintenanceReason?: string;
}

const DEFAULT_FRONT_DESK_ROOMS: FrontDeskRoom[] = [
  { id: '748e33547b6b42178a3a4d991591fd25', number: '101', floor: 1, type: 'Deluxe Garden Suite', bedType: 'King Bed', acType: 'AC', pricePerNight: 3500, capacity: 2, operationalStatus: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: '0b7a5291976f467092670071dcf3a6e5', number: '102', floor: 1, type: 'Deluxe Garden Suite', bedType: 'King Bed', acType: 'AC', pricePerNight: 3500, capacity: 2, operationalStatus: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: 'fcb2247532e248aa9d7544fca47856e8', number: '103', floor: 1, type: 'Standard Twin Room', bedType: '2 Queen Beds', acType: 'Non-AC', pricePerNight: 2400, capacity: 4, operationalStatus: 'AVAILABLE', cleaningStatus: 'DIRTY' },
  { id: '6835a95a55a94faab412da5f0afcf43f', number: '104', floor: 1, type: 'Standard Twin Room', bedType: '2 Queen Beds', acType: 'Non-AC', pricePerNight: 2400, capacity: 4, operationalStatus: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: '639d7e4058aa42b8b162e2a61a2f8b54', number: '105', floor: 1, type: 'Deluxe Garden Suite', bedType: 'King Bed', acType: 'AC', pricePerNight: 3500, capacity: 2, operationalStatus: 'MAINTENANCE', cleaningStatus: 'DIRTY', maintenanceReason: 'AC Servicing & Plumbing' },
  { id: 'e7f73a6dcffc4309bf743d331fa0fa87', number: '201', floor: 2, type: 'Executive Ocean Suite', bedType: 'Super King Bed', acType: 'AC', pricePerNight: 4900, capacity: 2, operationalStatus: 'OCCUPIED', cleaningStatus: 'CLEAN' },
  { id: '18a4eeb348c44a5f81ad82facda7be34', number: '202', floor: 2, type: 'Executive Ocean Suite', bedType: 'Super King Bed', acType: 'AC', pricePerNight: 4900, capacity: 2, operationalStatus: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: 'ddeeb358d00d4433b6f0870e0da8bf80', number: '203', floor: 2, type: 'Executive Ocean Suite', bedType: 'King Bed', acType: 'AC', pricePerNight: 4900, capacity: 2, operationalStatus: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: '600ee80d872e4f8e87ff34f6a11fde47', number: '204', floor: 2, type: 'Executive Ocean Suite', bedType: 'King Bed', acType: 'AC', pricePerNight: 4900, capacity: 2, operationalStatus: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: '6ac773799a3747ff8f99363d3c813462', number: '205', floor: 2, type: 'Executive Ocean Suite', bedType: 'King Bed', acType: 'AC', pricePerNight: 4900, capacity: 3, operationalStatus: 'MAINTENANCE', cleaningStatus: 'DIRTY', maintenanceReason: 'Smart Climate Control Calibration' },
];

function getDateWindow(centerDateStr: string, totalDays = 10) {
  const [y, m, d] = (centerDateStr || getRelativeDate(0)).split('-').map(Number);
  const result: { dateStr: string; dayName: string; dayNum: number; monthName: string; isToday: boolean }[] = [];
  const todayStr = getRelativeDate(0);

  let daysBefore = 0;
  if (totalDays === 1) {
    daysBefore = 0;
  } else if (totalDays === 2) {
    daysBefore = 0;
  } else if (totalDays === 7) {
    daysBefore = 1;
  } else if (totalDays === 10) {
    daysBefore = 2;
  } else if (totalDays === 14) {
    daysBefore = 2;
  } else if (totalDays === 30) {
    daysBefore = 3;
  } else {
    daysBefore = Math.floor(totalDays / 5);
  }

  const daysAfter = totalDays - 1 - daysBefore;

  for (let i = -daysBefore; i <= daysAfter; i++) {
    const target = new Date(y, m - 1, d + i);
    const yr = target.getFullYear();
    const mo = String(target.getMonth() + 1).padStart(2, '0');
    const da = String(target.getDate()).padStart(2, '0');
    const dateStr = `${yr}-${mo}-${da}`;
    const dayName = target.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = target.getDate();
    const monthName = target.toLocaleDateString('en-US', { month: 'short' });
    result.push({
      dateStr,
      dayName,
      dayNum,
      monthName,
      isToday: dateStr === todayStr,
    });
  }
  return result;
}

type RoomDeskStatus = 'AVAILABLE' | 'ARRIVING' | 'OCCUPIED' | 'DEPARTING' | 'MAINTENANCE';

function getRoomStatusForDate(
  room: FrontDeskRoom,
  bookings: RoomBooking[],
  targetDate: string,
  todayStr: string = getRelativeDate(0)
): { status: RoomDeskStatus; booking: RoomBooking | null; isDeparting: boolean } {
  if (room.operationalStatus === 'MAINTENANCE') {
    return { status: 'MAINTENANCE', booking: null, isDeparting: false };
  }

  // 1. Arriving / Checking in on targetDate (Reservation starts on targetDate)
  const arriving = bookings.find(
    (b) =>
      b.room.number === room.number &&
      b.checkIn === targetDate &&
      (b.status === 'RESERVED' || b.status === 'CHECKED_IN')
  );
  if (arriving && arriving.status === 'CHECKED_IN') {
    return { status: 'OCCUPIED', booking: arriving, isDeparting: false };
  }
  if (arriving && arriving.status === 'RESERVED') {
    return { status: 'ARRIVING', booking: arriving, isDeparting: false };
  }

  // 2. In-House staying the NIGHT of targetDate (checkIn <= targetDate AND targetDate < checkOut)
  const inHouse = bookings.find(
    (b) =>
      b.room.number === room.number &&
      b.status === 'CHECKED_IN' &&
      b.checkIn <= targetDate &&
      targetDate < b.checkOut
  );
  if (inHouse) {
    return { status: 'OCCUPIED', booking: inHouse, isDeparting: false };
  }

  // 3. Reserved stay covering the NIGHT of targetDate
  const reservedCovering = bookings.find(
    (b) =>
      b.room.number === room.number &&
      b.status === 'RESERVED' &&
      b.checkIn <= targetDate &&
      targetDate < b.checkOut
  );
  if (reservedCovering) {
    return { status: 'ARRIVING', booking: reservedCovering, isDeparting: false };
  }

  // 4. Departing on targetDate (checkout date): If targetDate === todayStr, flag as departing
  if (targetDate === todayStr) {
    const departing = bookings.find(
      (b) =>
        b.room.number === room.number &&
        b.status === 'CHECKED_IN' &&
        b.checkOut === targetDate
    );
    if (departing) {
      return { status: 'DEPARTING', booking: departing, isDeparting: true };
    }
  }

  // 5. Fallback operationalStatus ONLY if targetDate === todayStr
  if (targetDate === todayStr && room.operationalStatus === 'OCCUPIED') {
    return { status: 'OCCUPIED', booking: inHouse || null, isDeparting: false };
  }

  return { status: 'AVAILABLE', booking: null, isDeparting: false };
}

const cardClass = 'rounded-xl bg-surface-card border border-border-default dark:bg-surface-card dark:border-border-default shadow-xs';

function FrontDeskContent() {
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Primary State: Bookings loaded from local storage
  const [bookings, setBookings] = useState<RoomBooking[]>(() => loadBookingsFromStorage());

  // Today's Date String: YYYY-MM-DD
  const todayDateStr = useMemo(() => getRelativeDate(0), []);
  const tomorrowDateStr = useMemo(() => getRelativeDate(1), []);

  // Selected date for the Box-Type Room Desk view
  const [selectedDate, setSelectedDate] = useState<string>(todayDateStr);
  const [dateWindowDays, setDateWindowDays] = useState<number>(10);

  // Active Main Tab: Arrivals, Currently Staying, Departures
  const [activeTab, setActiveTab] = useState<'arrivals' | 'staying' | 'departures'>('arrivals');
  const [viewMode, setViewMode] = useState<'boxes' | 'chart'>('boxes');
  const [searchQuery, setSearchQuery] = useState('');
  const [arrivalFilter, setArrivalFilter] = useState<'TODAY' | 'ALL'>('TODAY');

  // Box View Filters
  const [boxStatusFilter, setBoxStatusFilter] = useState<'ALL' | 'AVAILABLE' | 'OCCUPIED' | 'ARRIVING' | 'MAINTENANCE'>('ALL');
  const [boxFloorFilter, setBoxFloorFilter] = useState<string>('ALL');
  const [boxTypeFilter, setBoxTypeFilter] = useState<string>('ALL');
  const [boxSearchQuery, setBoxSearchQuery] = useState('');

  // URL Query handling
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'staying') setActiveTab('staying');
    else if (tabParam === 'departures') setActiveTab('departures');
    else if (tabParam === 'arrivals') setActiveTab('arrivals');

    const actionParam = searchParams.get('action');
    if (actionParam === 'checkin') {
      // Find today's arrival for Ram Sharma or first pending arrival
      const ram = bookings.find((b) => b.id === 'bk-1001' && b.status === 'RESERVED');
      if (ram) {
        handleOpenCheckInModal(ram);
      } else {
        const firstPending = bookings.find((b) => b.status === 'RESERVED');
        if (firstPending) handleOpenCheckInModal(firstPending);
      }
    }
  }, [searchParams]);

  // Synchronize storage whenever bookings change
  useEffect(() => {
    saveBookingsToStorage(bookings);
  }, [bookings]);

  // Room State & Dynamic Date Calculation for Room Box Desk
  const [rooms, setRooms] = useState<FrontDeskRoom[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('hotel_rooms_setup_v2');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (
            Array.isArray(parsed) &&
            parsed.length === 10 &&
            !parsed.some((r: any) => ['301', '302', '303', '401', '501'].includes(String(r.number)))
          ) {
            return parsed as FrontDeskRoom[];
          }
        }
      } catch (e) { }
    }
    return DEFAULT_FRONT_DESK_ROOMS;
  });

  const [isLoadingRooms, setIsLoadingRooms] = useState(false);

  // Dynamic Room Fetching from Backend Database
  const fetchRoomsFromDb = async () => {
    setIsLoadingRooms(true);
    try {
      const res = await fetch('/api/rooms');
      const json = await res.json();
      const list = json?.data || (Array.isArray(json) ? json : null);
      if (Array.isArray(list) && list.length > 0) {
        const mapped: FrontDeskRoom[] = list.map((r: any) => {
          const numStr = String(r.number || r.Number);
          const floorNum = Number(r.floor || r.Floor || (numStr.startsWith('2') ? 2 : 1));
          const roomStatus = String(r.status || r.Status || 'AVAILABLE').toUpperCase();
          const setupStatus = String(r.setupStatus || r.SetupStatus || 'OPERATIONAL').toUpperCase();

          let opStatus: 'AVAILABLE' | 'OCCUPIED' | 'MAINTENANCE' = 'AVAILABLE';
          if (roomStatus === 'MAINTENANCE' || setupStatus === 'UNDER_CONSTRUCTION' || setupStatus === 'OUT_OF_SERVICE') {
            opStatus = 'MAINTENANCE';
          } else if (roomStatus === 'OCCUPIED') {
            opStatus = 'OCCUPIED';
          }

          let clStatus: 'CLEAN' | 'DIRTY' | 'IN_CLEANING' = 'CLEAN';
          if (roomStatus === 'DIRTY') {
            clStatus = 'DIRTY';
          } else if (roomStatus === 'CLEANING') {
            clStatus = 'IN_CLEANING';
          }

          return {
            id: r.id || r.Id || `rm-${numStr}`,
            number: numStr,
            floor: floorNum,
            type: r.type || r.Type || r.roomType?.name || 'Deluxe Room',
            bedType: r.bedType || r.BedType || 'King Bed',
            acType: (r.hasAC ?? r.HasAC ?? true) ? 'AC' : 'Non-AC',
            pricePerNight: Number(r.pricePerNight || r.PricePerNight || 3500),
            capacity: Number(r.capacity || r.Capacity || 2),
            operationalStatus: opStatus,
            cleaningStatus: clStatus,
            maintenanceReason: opStatus === 'MAINTENANCE' ? (r.description || 'Under Maintenance') : undefined,
          };
        });

        mapped.sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));

        setRooms(mapped);
        if (typeof window !== 'undefined') {
          localStorage.setItem('hotel_rooms_setup_v2', JSON.stringify(mapped));
        }
      }
    } catch (err) {
      console.error('Failed to fetch rooms from backend database:', err);
    } finally {
      setIsLoadingRooms(false);
    }
  };

  useEffect(() => {
    fetchRoomsFromDb();
  }, []);

  // Sync rooms to localStorage whenever modified
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('hotel_rooms_setup_v2', JSON.stringify(rooms));
    }
  }, [rooms]);

  // Option Menu state: which room's option box is open
  const [openOptionMenuId, setOpenOptionMenuId] = useState<string | null>(null);

  const handleSetCleaningStatus = async (roomId: string, cleaningStatus: 'CLEAN' | 'DIRTY') => {
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId && String(r.number) !== String(roomId) && r.id !== `rm-${roomId}`) return r;
        return { ...r, cleaningStatus };
      })
    );
    toast.celebrate(
      'Housekeeping Updated',
      `Room marked as ${cleaningStatus === 'CLEAN' ? 'Clean' : 'Dirty'}.`
    );

    // Persist to backend database
    try {
      const target = rooms.find((r) => r.id === roomId || String(r.number) === String(roomId));
      const targetId = target?.id || roomId;
      await fetch(`/api/rooms/${targetId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: cleaningStatus === 'DIRTY' ? 'DIRTY' : 'AVAILABLE',
          setupStatus: 'OPERATIONAL',
        }),
      });
    } catch (err) {
      console.warn('Backend room status update error:', err);
    }
  };

  const handleToggleMaintenance = async (roomId: string) => {
    const targetRoom = rooms.find((r) => r.id === roomId || String(r.number) === String(roomId));
    if (!targetRoom) return;

    const isMaint = targetRoom.operationalStatus === 'MAINTENANCE';
    const nextStatus = isMaint ? 'AVAILABLE' : 'MAINTENANCE';

    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId && String(r.number) !== String(roomId)) return r;
        return {
          ...r,
          operationalStatus: nextStatus,
          maintenanceReason: isMaint ? undefined : 'AC & General Servicing',
        };
      })
    );

    toast.info(
      'Room Maintenance',
      isMaint
        ? `Room ${targetRoom.number} is now Available.`
        : `Room ${targetRoom.number} is placed under Maintenance.`
    );

    // Persist to backend database
    try {
      await fetch(`/api/rooms/${targetRoom.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          setupStatus: isMaint ? 'OPERATIONAL' : 'OUT_OF_SERVICE',
        }),
      });
    } catch (err) {
      console.warn('Backend room maintenance status update error:', err);
    }
  };

  const distinctFloors = useMemo(() => {
    const s = new Set<number>();
    rooms.forEach((r) => s.add(r.floor));
    return Array.from(s).sort((a, b) => a - b);
  }, [rooms]);

  const distinctTypes = useMemo(() => {
    const s = new Set<string>();
    rooms.forEach((r) => s.add(r.type));
    return Array.from(s).sort();
  }, [rooms]);

  const dateTiles = useMemo(() => {
    return getDateWindow(selectedDate, dateWindowDays);
  }, [selectedDate, dateWindowDays]);

  const countsOnDate = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let arriving = 0;
    let maintenance = 0;

    rooms.forEach((r) => {
      const st = getRoomStatusForDate(r, bookings, selectedDate, todayDateStr);
      if (st.status === 'AVAILABLE') available++;
      else if (st.status === 'ARRIVING') arriving++;
      else if (st.status === 'OCCUPIED' || st.status === 'DEPARTING') occupied++;
      else if (st.status === 'MAINTENANCE') maintenance++;
    });

    return {
      all: rooms.length,
      available,
      occupied,
      arriving,
      maintenance,
    };
  }, [rooms, bookings, selectedDate, todayDateStr]);

  const filteredBoxRooms = useMemo(() => {
    return rooms.filter((room) => {
      const roomStatus = getRoomStatusForDate(room, bookings, selectedDate, todayDateStr);

      // 1. Status Filter
      if (boxStatusFilter !== 'ALL') {
        if (boxStatusFilter === 'AVAILABLE' && roomStatus.status !== 'AVAILABLE') return false;
        if (boxStatusFilter === 'ARRIVING' && roomStatus.status !== 'ARRIVING') return false;
        if (boxStatusFilter === 'OCCUPIED' && (roomStatus.status !== 'OCCUPIED' && roomStatus.status !== 'DEPARTING')) return false;
        if (boxStatusFilter === 'MAINTENANCE' && roomStatus.status !== 'MAINTENANCE') return false;
      }

      // 2. Floor Filter
      if (boxFloorFilter !== 'ALL' && room.floor.toString() !== boxFloorFilter) return false;

      // 3. Type Filter
      if (boxTypeFilter !== 'ALL' && room.type !== boxTypeFilter) return false;

      // 4. Search Query
      if (boxSearchQuery.trim()) {
        const q = boxSearchQuery.toLowerCase().trim();
        const matchesNum = room.number.toLowerCase().includes(q);
        const matchesType = room.type.toLowerCase().includes(q);
        let matchesGuest = false;
        if (roomStatus.booking) {
          const fullName = `${roomStatus.booking.guest.firstName} ${roomStatus.booking.guest.lastName}`.toLowerCase();
          const matchesCode = roomStatus.booking.bookingCode.toLowerCase().includes(q);
          const matchesPhone = roomStatus.booking.guest.phone.includes(q);
          matchesGuest = fullName.includes(q) || matchesCode || matchesPhone;
        }
        if (!matchesNum && !matchesType && !matchesGuest) return false;
      }

      return true;
    });
  }, [rooms, bookings, selectedDate, boxStatusFilter, boxFloorFilter, boxTypeFilter, boxSearchQuery]);

  const handleQuickBookRoom = (room: FrontDeskRoom) => {
    router.push(`/booking?roomId=${room.id}&checkIn=${selectedDate}&mode=reserve&from=desk`);
  };

  const handleShiftDate = (days: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d + days);
    const yr = dt.getFullYear();
    const mo = String(dt.getMonth() + 1).padStart(2, '0');
    const da = String(dt.getDate()).padStart(2, '0');
    setSelectedDate(`${yr}-${mo}-${da}`);
  };

  // Guided Booking Flow (Walk-in / Guided New Reservation)
  const [isGuidedBookingOpen, setIsGuidedBookingOpen] = useState(false);
  const [guidedBookingWalkIn, setGuidedBookingWalkIn] = useState(false);
  const [guidedBookingInitialRoom, setGuidedBookingInitialRoom] = useState<string | undefined>(undefined);
  const [guidedBookingCheckIn, setGuidedBookingCheckIn] = useState<string | undefined>(undefined);
  const [guidedBookingCheckOut, setGuidedBookingCheckOut] = useState<string | undefined>(undefined);

  // Live Room Availability Search Widget State
  const [searchCheckIn, setSearchCheckIn] = useState(todayDateStr);
  const [searchCheckOut, setSearchCheckOut] = useState(tomorrowDateStr);
  const [showAvailabilityWidget, setShowAvailabilityWidget] = useState(true);

  const searchedRooms = useMemo(() => {
    return getAvailableRoomsForDates(searchCheckIn, searchCheckOut, bookings);
  }, [searchCheckIn, searchCheckOut, bookings]);

  // ---------------------------------------------------------------------------
  // 1. FILTERED LISTS
  // ---------------------------------------------------------------------------

  // Today's Arrivals (status === 'RESERVED')
  const arrivals = useMemo(() => {
    return bookings.filter((b) => {
      if (b.status !== 'RESERVED') return false;
      if (arrivalFilter === 'TODAY') {
        return b.checkIn <= todayDateStr;
      }
      return true;
    });
  }, [bookings, arrivalFilter, todayDateStr]);

  // Currently Staying (status === 'CHECKED_IN')
  const currentlyStaying = useMemo(() => {
    return bookings.filter((b) => b.status === 'CHECKED_IN');
  }, [bookings]);

  // Departures (status === 'CHECKED_IN' & checkOut <= todayDateStr or departing soon)
  const departures = useMemo(() => {
    return bookings.filter((b) => b.status === 'CHECKED_IN' && b.checkOut <= todayDateStr);
  }, [bookings, todayDateStr]);

  // Clean rooms ready for key assignment
  const cleanRooms = useMemo(() => {
    return AVAILABLE_ROOMS_CATALOG.filter((r) => r.status === 'AVAILABLE' && r.cleaningStatus === 'CLEAN');
  }, []);

  // Filtered arrivals by search
  const filteredArrivals = useMemo(() => {
    if (!searchQuery.trim()) return arrivals;
    const q = searchQuery.toLowerCase().trim();
    return arrivals.filter(
      (b) =>
        b.bookingCode.toLowerCase().includes(q) ||
        b.guest.firstName.toLowerCase().includes(q) ||
        b.guest.lastName.toLowerCase().includes(q) ||
        b.room.number.toLowerCase().includes(q) ||
        b.guest.phone.includes(q)
    );
  }, [arrivals, searchQuery]);

  // Filtered staying guests by search
  const filteredStaying = useMemo(() => {
    if (!searchQuery.trim()) return currentlyStaying;
    const q = searchQuery.toLowerCase().trim();
    return currentlyStaying.filter(
      (b) =>
        b.bookingCode.toLowerCase().includes(q) ||
        b.guest.firstName.toLowerCase().includes(q) ||
        b.guest.lastName.toLowerCase().includes(q) ||
        b.room.number.toLowerCase().includes(q) ||
        b.guest.phone.includes(q)
    );
  }, [currentlyStaying, searchQuery]);

  // ---------------------------------------------------------------------------
  // 2. CHECK IN GUEST MODAL WORKFLOW
  // ---------------------------------------------------------------------------
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [selectedBookingForCheckIn, setSelectedBookingForCheckIn] = useState<RoomBooking | null>(null);

  // Check In Form Fields
  const [checkInGuestName, setCheckInGuestName] = useState('');
  const [checkInPhone, setCheckInPhone] = useState('');
  const [checkInEmail, setCheckInEmail] = useState('');
  const [checkInIdType, setCheckInIdType] = useState('Citizenship');
  const [checkInIdNumber, setCheckInIdNumber] = useState('');
  const [checkInAddress, setCheckInAddress] = useState('');
  const [checkInRoomId, setCheckInRoomId] = useState('rm-101');
  const [checkInDepositAmount, setCheckInDepositAmount] = useState<number>(2000);
  const [checkInPaymentMethod, setCheckInPaymentMethod] = useState<'CASH' | 'CARD' | 'UPI_QR' | 'ESEWA_KHALTI' | 'BANK_TRANSFER'>('CASH');

  const handleOpenCheckInModal = (booking: RoomBooking) => {
    router.push(`/check-in?bookingId=${booking.id}`);
  };

  const handleConfirmCheckIn = () => {
    if (!selectedBookingForCheckIn) return;

    const [first, ...rest] = checkInGuestName.split(' ');
    const lastName = rest.join(' ') || 'Guest';

    const { updatedBookings, checkedInBooking } = performCheckIn(bookings, selectedBookingForCheckIn.id, {
      assignedRoomId: checkInRoomId,
      depositAmount: Number(checkInDepositAmount) || 0,
      paymentMethod: checkInPaymentMethod,
      verifiedGuest: {
        firstName: first || 'Guest',
        lastName,
        phone: checkInPhone,
        email: checkInEmail,
        idType: checkInIdType,
        idNumber: checkInIdNumber,
        address: checkInAddress,
      },
    });

    setBookings(updatedBookings);
    setIsCheckInModalOpen(false);

    toast.celebrate(
      'Guest Checked In Successfully!',
      `${checkedInBooking?.guest.firstName} ${checkedInBooking?.guest.lastName} is now in Room ${checkedInBooking?.room.number}. Key issued.`
    );

    // Switch view to Currently Staying so receptionist immediately sees guest in-house
    setActiveTab('staying');
  };

  // ---------------------------------------------------------------------------
  // 3. CHECK OUT GUEST MODAL WORKFLOW
  // ---------------------------------------------------------------------------
  const [isCheckOutModalOpen, setIsCheckOutModalOpen] = useState(false);
  const [selectedBookingForCheckOut, setSelectedBookingForCheckOut] = useState<RoomBooking | null>(null);
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState<'CASH' | 'CARD' | 'UPI_QR' | 'ESEWA_KHALTI' | 'BANK_TRANSFER'>('CASH');
  const [checkoutSettlementAmount, setCheckoutSettlementAmount] = useState<number>(0);
  const [checkoutHousekeepingNote, setCheckoutHousekeepingNote] = useState('Checkout completed. Room sent for sanitization.');

  const handleOpenCheckOutModal = (booking: RoomBooking) => {
    setSelectedBookingForCheckOut(booking);
    const fin = getBookingFinancials(booking);
    setCheckoutSettlementAmount(fin.balanceDue);
    setCheckoutPaymentMethod('CASH');
    setCheckoutHousekeepingNote(`Checkout completed for ${booking.guest.firstName} ${booking.guest.lastName}. Room ${booking.room.number} sent to cleaning.`);
    setIsCheckOutModalOpen(true);
  };

  const handleConfirmCheckOut = () => {
    if (!selectedBookingForCheckOut) return;

    const { updatedBookings, checkedOutBooking } = performCheckOut(bookings, selectedBookingForCheckOut.id, {
      settlementAmount: Number(checkoutSettlementAmount) || 0,
      paymentMethod: checkoutPaymentMethod,
      housekeepingNotes: checkoutHousekeepingNote,
    });

    setBookings(updatedBookings);
    setIsCheckOutModalOpen(false);

    toast.celebrate(
      'Checkout Confirmed & Folio Settled!',
      `${checkedOutBooking?.guest.firstName} ${checkedOutBooking?.guest.lastName} checked out. Room ${checkedOutBooking?.room.number} marked as DIRTY for Housekeeping.`
    );
  };

  // ---------------------------------------------------------------------------
  // 4. ADD FOOD & CAFE ORDER TO ROOM WORKFLOW
  // ---------------------------------------------------------------------------
  const [isAddFoodModalOpen, setIsAddFoodModalOpen] = useState(false);
  const [selectedBookingForFood, setSelectedBookingForFood] = useState<RoomBooking | null>(null);
  const [selectedFoodItems, setSelectedFoodItems] = useState<Record<string, number>>({});
  const [foodMenuSearch, setFoodMenuSearch] = useState('');
  const [foodCatalog, setFoodCatalog] = useState<MenuItemCatalogEntry[]>([]);

  useEffect(() => {
    const setted = getSettedMenuItems();
    if (setted && setted.length > 0) {
      setFoodCatalog(setted);
    }
  }, []);

  const handleOpenAddFoodModal = (booking: RoomBooking) => {
    setSelectedBookingForFood(booking);
    setSelectedFoodItems({});
    setFoodMenuSearch('');
    setFoodCatalog(getSettedMenuItems());
    setIsAddFoodModalOpen(true);
  };

  const filteredFoodCatalog = useMemo(() => {
    const list =
      foodCatalog.length > 0
        ? foodCatalog
        : CAFE_MENU_ITEMS.map((m) => ({
          id: m.id,
          name: m.name,
          price: m.price,
          category: 'Cafe',
          code: m.id,
        }));
    const q = foodMenuSearch.toLowerCase().trim();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        (item.category && item.category.toLowerCase().includes(q)) ||
        (item.code && item.code.toLowerCase().includes(q))
    );
  }, [foodCatalog, foodMenuSearch]);

  const handleConfirmAddFood = () => {
    if (!selectedBookingForFood) return;

    const orderItems: { name: string; quantity: number; price: number }[] = [];
    Object.entries(selectedFoodItems).forEach(([itemId, qty]) => {
      if (qty > 0) {
        const item =
          foodCatalog.find((m) => m.id === itemId) ||
          CAFE_MENU_ITEMS.find((m) => m.id === itemId);
        if (item) {
          orderItems.push({ name: item.name, quantity: qty, price: item.price });
        }
      }
    });

    if (orderItems.length === 0) {
      toast.error('No items selected', 'Please choose at least one dish or drink.');
      return;
    }

    const updated = addCafeOrderToBooking(bookings, selectedBookingForFood.id, orderItems);
    setBookings(updated);
    setIsAddFoodModalOpen(false);

    toast.celebrate(
      'Order Charged to Room!',
      `Added ${orderItems.length} items to Room ${selectedBookingForFood.room.number}'s bill.`
    );
  };

  // ---------------------------------------------------------------------------
  // 5. VIEW FOLIO DRAWER
  // ---------------------------------------------------------------------------
  const [isFolioDrawerOpen, setIsFolioDrawerOpen] = useState(false);
  const [selectedBookingForFolio, setSelectedBookingForFolio] = useState<RoomBooking | null>(null);

  const handleOpenFolioDrawer = (booking: RoomBooking) => {
    setSelectedBookingForFolio(booking);
    setIsFolioDrawerOpen(true);
  };


  // ---------------------------------------------------------------------------
  // 7. ROOM TAPE CHART HANDLERS
  // ---------------------------------------------------------------------------
  const handleTapeChartNewBooking = (roomNumber: string, checkInDate: string) => {
    const matchedRoom = AVAILABLE_ROOMS_CATALOG.find(
      (r) => r.number === roomNumber || r.id === roomNumber
    );
    router.push(`/booking?roomId=${matchedRoom ? matchedRoom.id : roomNumber}&checkIn=${checkInDate}&mode=reserve&from=desk`);
  };

  return (
    <div className="space-y-3">
      {/* Clean, Compact Room Board Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold text-slate-900 dark:text-white font-heading tracking-tight">
            Room Board
          </h1>
          <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-100/70 dark:bg-slate-800/70 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('boxes')}
              className={cn(
                'h-7 px-2.5 text-xs font-medium rounded transition-all inline-flex items-center gap-1.5 cursor-pointer',
                viewMode === 'boxes'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#0B3D32] dark:text-emerald-400" />
              <span>Room Boxes</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className={cn(
                'h-7 px-2.5 text-xs font-medium rounded transition-all inline-flex items-center gap-1.5 cursor-pointer',
                viewMode === 'chart'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              )}
            >
              <Layers className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" />
              <span>Timeline</span>
            </button>
            <button
              type="button"
              onClick={() => fetchRoomsFromDb()}
              disabled={isLoadingRooms}
              className="h-7 px-2 text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white transition-colors inline-flex items-center cursor-pointer border-l border-slate-200/80 dark:border-slate-700 ml-0.5"
              title="Refresh rooms"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', isLoadingRooms && 'animate-spin text-[#0B3D32] dark:text-emerald-400')} />
            </button>
          </div>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={() => router.push('/check-in?mode=walk-in')}
          leftIcon={<Plus className="w-3.5 h-3.5" />}
          className="h-8 px-3 text-xs font-semibold bg-[#0B3D32] hover:bg-[#093027] text-white cursor-pointer"
        >
          Walk-in Check-In
        </Button>
      </div>

      {/* Room Boxes vs Timeline Matrix */}
      {viewMode === 'boxes' ? (
        <div className="space-y-3">
          {/* Compact 2-Row Filter & Date Bar */}
          <div className="bg-white dark:bg-slate-900/60 px-3 py-2.5 rounded-md border border-slate-200/90 dark:border-slate-800 space-y-2">
            {/* Row 1: Status Pills + Compact Date Stepper */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 flex-wrap">
                {[
                  { id: 'ALL', label: 'All', count: countsOnDate.all, dot: null },
                  { id: 'AVAILABLE', label: 'Available', count: countsOnDate.available, dot: 'bg-emerald-500' },
                  { id: 'OCCUPIED', label: 'Occupied', count: countsOnDate.occupied, dot: 'bg-[#0B3D32]' },
                  { id: 'ARRIVING', label: 'Reserved', count: countsOnDate.arriving, dot: 'bg-sky-500' },
                  { id: 'MAINTENANCE', label: 'Maintenance', count: countsOnDate.maintenance, dot: 'bg-slate-400' },
                ].map((pill) => {
                  const isSelected = boxStatusFilter === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setBoxStatusFilter(pill.id as any)}
                      className={cn(
                        'h-7 inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-[#0B3D32] text-white dark:bg-emerald-600'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300'
                      )}
                    >
                      {pill.dot && (
                        <span className={cn('w-1.5 h-1.5 rounded-full', isSelected ? 'bg-white' : pill.dot)} />
                      )}
                      <span>{pill.label}</span>
                      <span
                        className={cn(
                          'rounded px-1 text-[10px] font-mono',
                          isSelected ? 'bg-white/20 text-white' : 'bg-white/80 dark:bg-slate-700 text-slate-600 dark:text-slate-200'
                        )}
                      >
                        {pill.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 p-0.5">
                  <button
                    type="button"
                    onClick={() => handleShiftDate(-1)}
                    className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-white dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 cursor-pointer"
                    title="Previous Day"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDate(todayDateStr)}
                    className={cn(
                      'h-6 px-2.5 text-[11px] font-semibold rounded transition-colors cursor-pointer',
                      selectedDate === todayDateStr
                        ? 'bg-white text-[#0B3D32] shadow-2xs dark:bg-slate-900 dark:text-emerald-400'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    )}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShiftDate(1)}
                    className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-white dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 cursor-pointer"
                    title="Next Day"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  aria-label="Board date"
                  className="h-7 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 text-xs font-mono text-slate-700 dark:text-slate-200 focus:outline-none focus:border-slate-400 cursor-pointer"
                />
              </div>
            </div>

            {/* Row 2: Floor, Type & Search */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={boxFloorFilter}
                  onChange={(e) => setBoxFloorFilter(e.target.value)}
                  aria-label="Filter by floor"
                  className="h-7 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-2 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-slate-400 cursor-pointer"
                >
                  <option value="ALL">All Floors</option>
                  {distinctFloors.map((f) => (
                    <option key={f} value={f.toString()}>
                      Floor {f}
                    </option>
                  ))}
                </select>

                <select
                  value={boxTypeFilter}
                  onChange={(e) => setBoxTypeFilter(e.target.value)}
                  aria-label="Filter by room type"
                  className="h-7 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-2 text-xs text-slate-700 dark:text-slate-200 max-w-[160px] truncate focus:outline-none focus:border-slate-400 cursor-pointer"
                >
                  <option value="ALL">All Room Types</option>
                  {distinctTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                {(boxStatusFilter !== 'ALL' || boxFloorFilter !== 'ALL' || boxTypeFilter !== 'ALL' || boxSearchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setBoxStatusFilter('ALL');
                      setBoxFloorFilter('ALL');
                      setBoxTypeFilter('ALL');
                      setBoxSearchQuery('');
                    }}
                    className="text-[11px] text-[#0B3D32] dark:text-emerald-400 hover:underline font-medium cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={boxSearchQuery}
                  onChange={(e) => setBoxSearchQuery(e.target.value)}
                  aria-label="Search rooms"
                  className="w-full h-7 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-8 pr-7 text-xs text-slate-800 dark:text-white focus:bg-white focus:outline-none focus:border-slate-400"
                />
                {boxSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setBoxSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Clean Room Grid */}
          {filteredBoxRooms.length === 0 ? (
            <div className="p-10 text-center bg-white dark:bg-slate-900/50 rounded-lg border border-slate-200/90 dark:border-slate-800 text-slate-400 text-xs">
              No rooms match the selected filters for this date.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {filteredBoxRooms.map((room) => {
                const roomStatus = getRoomStatusForDate(room, bookings, selectedDate, todayDateStr);
                const status = roomStatus.status;
                const activeBooking = roomStatus.booking;

                const isBooked = status === 'ARRIVING';
                const isOccupied = status === 'OCCUPIED';
                const isDeparting = status === 'DEPARTING';
                const isMaintenance = status === 'MAINTENANCE';
                const isAvailable = status === 'AVAILABLE';

                const isViewingToday = selectedDate === todayDateStr;
                const isDirty = isViewingToday && room.cleaningStatus === 'DIRTY';
                const balanceDue = activeBooking ? getBookingFinancials(activeBooking).balanceDue : 0;

                const fmtShort = (d: string) => {
                  if (!d) return '—';
                  const parts = d.split('-').map(Number);
                  if (parts.length < 3 || parts.some(isNaN)) return d;
                  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                  });
                };

                return (
                  <div
                    key={room.id}
                    onClick={() => {
                      setOpenOptionMenuId(openOptionMenuId === room.id ? null : room.id);
                    }}
                    className={cn(
                      'group relative flex flex-col justify-between p-3.5 rounded-lg border transition-all duration-150 cursor-pointer select-none min-h-[168px] shadow-2xs hover:shadow-sm',
                      openOptionMenuId === room.id
                        ? isOccupied
                          ? 'z-50 border-white/70 ring-1 ring-white/50 shadow-md'
                          : 'z-50 border-[#0B3D32] ring-1 ring-[#0B3D32]/30 shadow-md'
                        : 'z-10',
                      isOccupied
                        ? 'bg-[#0B3D32] border-[#0B3D32] text-white hover:bg-[#093229]'
                        : isMaintenance
                          ? 'bg-slate-50/70 dark:bg-slate-900/40 border-slate-200/90 dark:border-slate-800 hover:border-slate-300'
                          : 'bg-white dark:bg-slate-900/70 border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    )}
                  >
                    {/* Top Row: Icon + Room # + Status Pill + 3-Dots */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={cn(
                            'w-7 h-7 rounded-md flex items-center justify-center shrink-0',
                            isOccupied
                              ? 'bg-white/15 text-emerald-200'
                              : isBooked
                                ? 'bg-sky-50 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300'
                                : isDeparting
                                  ? 'bg-rose-50 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300'
                                  : isDirty
                                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                                    : isMaintenance
                                      ? 'bg-slate-200/80 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                                      : 'bg-[#0B3D32]/10 text-[#0B3D32] dark:bg-emerald-900/30 dark:text-emerald-400'
                          )}
                        >
                          <BedDouble className="w-3.5 h-3.5" />
                        </div>

                        <span
                          className={cn(
                            'text-[15px] font-bold font-mono tracking-tight leading-none',
                            isOccupied ? 'text-white' : 'text-slate-900 dark:text-white'
                          )}
                        >
                          {room.number}
                        </span>

                        {isOccupied && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/15 text-emerald-200">
                            Occupied
                          </span>
                        )}
                        {isBooked && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-50 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                            Reserved
                          </span>
                        )}
                        {isDeparting && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
                            Departing
                          </span>
                        )}
                        {isDirty && !isOccupied && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                            Dirty
                          </span>
                        )}
                        {isMaintenance && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            Service
                          </span>
                        )}
                        {isAvailable && !isDirty && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                            Available
                          </span>
                        )}
                      </div>

                      <div className="relative shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenOptionMenuId(openOptionMenuId === room.id ? null : room.id);
                          }}
                          className={cn(
                            'w-7 h-7 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer',
                            isOccupied
                              ? 'text-white/75 hover:text-white hover:bg-white/15'
                              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800'
                          )}
                          title={`Room ${room.number} Options`}
                          aria-label={`Room ${room.number} Options`}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {openOptionMenuId === room.id && (
                          <RoomActionsDropdown
                            room={room}
                            status={status}
                            activeBooking={activeBooking}
                            selectedDate={selectedDate}
                            onClose={() => setOpenOptionMenuId(null)}
                            onBookNow={(r) => handleQuickBookRoom(r as FrontDeskRoom)}
                            onWalkInCheckIn={(r) => router.push(`/check-in?roomId=${r.id}&mode=walk-in`)}
                            onCheckInGuest={(b) => router.push(`/check-in?bookingId=${b.id}`)}
                            onCheckOutGuest={(b) => handleOpenCheckOutModal(b)}
                            onAddRoomService={(b) => handleOpenAddFoodModal(b)}
                            onViewFolio={(b) => handleOpenFolioDrawer(b)}
                            onExtendStay={(b) => handleOpenFolioDrawer(b)}
                            onUpdateCleaningStatus={(roomId, cStatus) =>
                              handleSetCleaningStatus(roomId, cStatus === 'CLEAN' ? 'CLEAN' : 'DIRTY')
                            }
                            onToggleMaintenance={(roomId) => handleToggleMaintenance(roomId)}
                          />
                        )}
                      </div>
                    </div>

                    {/* Middle: Guest + Check-in / Check-out Dates OR Room Status */}
                    <div className="py-2.5 space-y-1 flex-1 flex flex-col justify-center">
                      {(isOccupied || isBooked || isDeparting) && activeBooking ? (
                        <>
                          <div
                            className={cn(
                              'flex items-center gap-1.5 text-xs font-semibold',
                              isOccupied ? 'text-white' : 'text-slate-900 dark:text-white'
                            )}
                          >
                            <User className={cn('w-3.5 h-3.5 shrink-0', isOccupied ? 'text-emerald-200/80' : 'text-slate-400')} />
                            <span className="truncate">
                              {activeBooking.guest.firstName} {activeBooking.guest.lastName}
                            </span>
                          </div>
                          <div
                            className={cn(
                              'flex items-center gap-1.5 text-[11px]',
                              isOccupied ? 'text-emerald-100/85' : 'text-slate-500 dark:text-slate-400'
                            )}
                          >
                            <Calendar className={cn('w-3 h-3 shrink-0', isOccupied ? 'text-emerald-200/75' : 'text-slate-400')} />
                            <span>Check-in: {fmtShort(activeBooking.checkIn)}</span>
                          </div>
                          <div
                            className={cn(
                              'flex items-center gap-1.5 text-[11px]',
                              isOccupied ? 'text-emerald-100/85' : 'text-slate-500 dark:text-slate-400'
                            )}
                          >
                            <Calendar className={cn('w-3 h-3 shrink-0', isOccupied ? 'text-emerald-200/75' : 'text-slate-400')} />
                            <span>Check-out: {fmtShort(activeBooking.checkOut)}</span>
                          </div>
                        </>
                      ) : isMaintenance ? (
                        <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 py-2">
                          <Wrench className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{room.maintenanceReason || 'Under Maintenance'}</span>
                        </div>
                      ) : isDirty ? (
                        <div className="flex items-center justify-center gap-1.5 text-xs text-amber-700 dark:text-amber-400 font-medium py-2">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Needs Cleaning</span>
                        </div>
                      ) : (
                        <div className="text-center space-y-0.5 py-1.5">
                          <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            Ready for Check-in
                          </div>
                          <div className="text-[11px] text-slate-400 dark:text-slate-400 truncate">
                            {room.type} ·{' '}
                            <span className="font-mono font-semibold text-[#0B3D32] dark:text-emerald-400">
                              Rs. {room.pricePerNight.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Footer: Clean, Crisp Action / Balance Bar */}
                    <div>
                      {isMaintenance ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleMaintenance(room.id);
                          }}
                          className="w-full h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-md bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200/80 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 font-medium text-xs transition-colors cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5 shrink-0" />
                          <span>End Service</span>
                        </button>
                      ) : isDirty && !isOccupied ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetCleaningStatus(room.id, 'CLEAN');
                          }}
                          className="w-full h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/80 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800 font-medium text-xs transition-colors cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Mark Clean</span>
                        </button>
                      ) : isOccupied && activeBooking ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenFolioDrawer(activeBooking);
                          }}
                          className={cn(
                            'w-full h-8 inline-flex items-center justify-between px-2.5 rounded-md text-xs font-semibold transition-colors cursor-pointer',
                            balanceDue > 0
                              ? 'bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-300/25'
                              : 'bg-white/15 hover:bg-white/25 text-emerald-200 border border-white/15'
                          )}
                          title="Click to view folio"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Wallet className="w-3.5 h-3.5 shrink-0" />
                            <span>Balance: Rs. {balanceDue.toLocaleString()}</span>
                          </span>
                          <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                        </button>
                      ) : isDeparting && activeBooking ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenCheckOutModal(activeBooking);
                          }}
                          className="w-full h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs transition-colors cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5 shrink-0" />
                          <span>Check-Out</span>
                        </button>
                      ) : isBooked && activeBooking ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/check-in?bookingId=${activeBooking.id}`);
                          }}
                          className="w-full h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-md bg-[#0B3D32] hover:bg-[#093027] text-white font-medium text-xs transition-colors cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5 shrink-0" />
                          <span>Check-In</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/check-in?roomId=${room.id}&mode=walk-in`);
                          }}
                          className="w-full h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-md bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-[#0B3D32] hover:bg-[#0B3D32] hover:text-white text-slate-700 dark:text-slate-200 font-medium text-xs transition-colors cursor-pointer"
                        >
                          <LogIn className="w-3.5 h-3.5 shrink-0" />
                          <span>Check-In</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : viewMode === 'chart' ? (
        <RoomTapeChart
          bookings={bookings}
          rooms={rooms}
          onSelectBooking={(booking) => handleOpenFolioDrawer(booking)}
          onOpenCheckInModal={(booking) => handleOpenCheckInModal(booking)}
          onOpenCheckOutModal={(booking) => handleOpenCheckOutModal(booking)}
          onSetCleaningStatus={handleSetCleaningStatus}
          onBookingCreated={(newBooking) => {
            const nextBookings = [newBooking, ...bookings.filter((b) => b.id !== newBooking.id)];
            saveBookingsToStorage(nextBookings);
            setBookings(nextBookings);
            toast.celebrate(
              newBooking.status === 'CHECKED_IN' ? 'Guest Checked In!' : 'Room Reserved!',
              `Room ${newBooking.room.number} is ${newBooking.status === 'CHECKED_IN' ? 'now Occupied by' : 'booked for'
              } ${newBooking.guest.firstName} ${newBooking.guest.lastName} (${newBooking.nights} nights).`
            );
          }}
          onUpdateBookings={(updated) => {
            saveBookingsToStorage(updated);
            setBookings(updated);
          }}
          onClose={() => setViewMode('boxes')}
        />
      ) : (
        <div className="space-y-4">
          {/* Clean Guest List Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border-default dark:border-border-default pb-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('arrivals')}
                className={cn(
                  'flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                  activeTab === 'arrivals'
                    ? 'bg-brand text-white shadow-xs'
                    : 'text-muted hover:text-body dark:text-muted dark:hover:text-white'
                )}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Arrivals</span>
                <span className={cn(
                  'px-1.5 py-0.2 rounded-full text-[11px] font-bold',
                  activeTab === 'arrivals' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-muted dark:text-slate-300'
                )}>
                  {arrivals.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('staying')}
                className={cn(
                  'flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                  activeTab === 'staying'
                    ? 'bg-brand text-white shadow-xs'
                    : 'text-muted hover:text-body dark:text-muted dark:hover:text-white'
                )}
              >
                <Users className="w-3.5 h-3.5" />
                <span>In-House</span>
                <span className={cn(
                  'px-1.5 py-0.2 rounded-full text-[11px] font-bold',
                  activeTab === 'staying' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-muted dark:text-slate-300'
                )}>
                  {currentlyStaying.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('departures')}
                className={cn(
                  'flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                  activeTab === 'departures'
                    ? 'bg-brand text-white shadow-xs'
                    : 'text-muted hover:text-body dark:text-muted dark:hover:text-white'
                )}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Departures</span>
                <span className={cn(
                  'px-1.5 py-0.2 rounded-full text-[11px] font-bold',
                  activeTab === 'departures' ? 'bg-white/20 text-white' : 'bg-slate-200 dark:bg-slate-800 text-muted dark:text-slate-300'
                )}>
                  {departures.length}
                </span>
              </button>
            </div>

            <div className="w-64">
              <Input
                placeholder="Search guest or room..."
                leftIcon={<Search className="w-3.5 h-3.5 text-muted" />}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>

          {/* TAB 1: TODAY'S ARRIVALS */}
          {activeTab === 'arrivals' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-body dark:text-white">
                  Expected Arrivals
                </span>

                <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium">
                  <button
                    onClick={() => setArrivalFilter('TODAY')}
                    className={cn(
                      'px-3 py-1 rounded-md transition-all',
                      arrivalFilter === 'TODAY' ? 'bg-white dark:bg-slate-700 text-body dark:text-white shadow-2xs font-bold' : 'text-muted hover:text-slate-800 dark:text-muted'
                    )}
                  >
                    Today's Arrivals ({arrivals.length})
                  </button>
                  <button
                    onClick={() => setArrivalFilter('ALL')}
                    className={cn(
                      'px-3 py-1 rounded-md transition-all',
                      arrivalFilter === 'ALL' ? 'bg-white dark:bg-slate-700 text-body dark:text-white shadow-2xs font-bold' : 'text-muted hover:text-slate-800 dark:text-muted'
                    )}
                  >
                    All Upcoming Arrivals
                  </button>
                </div>
              </div>

              {filteredArrivals.length === 0 ? (
                <div className={`p-12 text-center ${cardClass} space-y-3`}>
                  <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/60 mx-auto flex items-center justify-center text-emerald-600">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-bold text-body dark:text-white">All Arrivals Checked In!</h4>
                  <p className="text-xs text-muted max-w-md mx-auto">
                    No pending arrivals remaining for today.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredArrivals.map((res) => {
                    const fin = getBookingFinancials(res);
                    const isRam = res.guest.firstName.toLowerCase() === 'ram';

                    return (
                      <div
                        key={res.id}
                        className={cn(
                          `p-5 ${cardClass} flex flex-col justify-between transition-all hover:shadow-md`,
                          isRam && 'border-[#0B3D32] ring-1 ring-[#0B3D32] dark:border-emerald-600 dark:ring-emerald-600'
                        )}
                      >
                        <div className="space-y-3">
                          {/* Top Row: Name & Tag */}
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-base text-body dark:text-white font-heading">
                                  {res.guest.firstName} {res.guest.lastName}
                                </h4>
                                <VipBadge tier={res.guest.vipTier} />
                              </div>
                              <p className="text-xs text-muted dark:text-muted mt-0.5">
                                {res.bookingCode} • {res.guest.phone}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300">
                              Check-in today
                            </span>
                          </div>

                          {/* Room & Stay Details */}
                          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-border-default space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-muted dark:text-muted">Assigned Room</span>
                              <span className="font-bold text-body dark:text-white flex items-center gap-1.5">
                                <BedDouble className="w-3.5 h-3.5 text-[#0B3D32] dark:text-emerald-400" />
                                Room {res.room.number} ({res.room.type})
                              </span>
                            </div>

                            <div className="flex items-center justify-between">
                              <span className="text-muted dark:text-muted">Stay Duration</span>
                              <span className="font-medium text-slate-800 dark:text-slate-200">
                                {res.nights} {res.nights === 1 ? 'Night' : 'Nights'} ({formatDate(res.checkIn)} – {formatDate(res.checkOut)})
                              </span>
                            </div>

                            <div className="flex items-center justify-between pt-1 border-t border-border-default/60 dark:border-border-default">
                              <span className="text-muted dark:text-muted">Advance Deposit</span>
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                {fin.totalPaid > 0 ? formatCurrency(fin.totalPaid) : 'Pending at desk'}
                              </span>
                            </div>
                          </div>

                          {res.notes && (
                            <p className="text-[11px] text-muted dark:text-muted bg-amber-50/60 dark:bg-amber-950/30 p-2 rounded border border-amber-200/50 dark:border-amber-900/30 line-clamp-2">
                              <strong className="text-amber-800 dark:text-amber-300">Note:</strong> {res.notes}
                            </p>
                          )}
                        </div>

                        {/* Action Button: Check In Guest */}
                        <div className="pt-4 mt-3 border-t border-slate-100 dark:border-border-default">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleOpenCheckInModal(res)}
                            leftIcon={<LogIn className="w-4 h-4" />}
                            className="w-full font-bold shadow-xs py-2 h-9"
                          >
                            Check In Guest
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* TAB 2: CURRENTLY STAYING */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === 'staying' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-body dark:text-white">
                  In-House Guests
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300">
                  {currentlyStaying.length} Rooms Occupied
                </span>
              </div>

              {filteredStaying.length === 0 ? (
                <div className={`p-12 text-center ${cardClass} space-y-3`}>
                  <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-blue-950/60 mx-auto flex items-center justify-center text-blue-600">
                    <Users className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-bold text-body dark:text-white">No In-House Guests Right Now</h4>
                  <p className="text-xs text-muted max-w-md mx-auto">
                    Check in an arriving guest from Today's Arrivals to view their active stay, room orders, and live folio.
                  </p>
                  <Button variant="primary" size="sm" onClick={() => setActiveTab('arrivals')} leftIcon={<LogIn className="w-3.5 h-3.5" />}>
                    Go to Today's Arrivals
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredStaying.map((res) => {
                    const fin = getBookingFinancials(res);
                    const isRam = res.guest.firstName.toLowerCase() === 'ram';

                    // Friendly stay text (e.g., "Staying until tomorrow")
                    let stayText = `Staying until ${formatDate(res.checkOut)}`;
                    if (res.checkOut === tomorrowDateStr) {
                      stayText = 'Staying until tomorrow';
                    } else if (res.checkOut === todayDateStr) {
                      stayText = 'Departing today';
                    }

                    return (
                      <div
                        key={res.id}
                        className={cn(
                          `p-5 ${cardClass} flex flex-col justify-between transition-all hover:shadow-md`,
                          isRam && 'border-blue-300 dark:border-blue-700'
                        )}
                      >
                        <div className="space-y-3">
                          {/* Header: Room & Status */}
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-[#0B3D32] dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/80 px-2 py-0.5 rounded">
                                  Room {res.room.number}
                                </span>
                                <VipBadge tier={res.guest.vipTier} />
                              </div>
                              <h4 className="font-bold text-base text-body dark:text-white font-heading mt-1">
                                {res.guest.firstName} {res.guest.lastName}
                              </h4>
                              <p className="text-xs text-muted dark:text-muted">
                                {res.room.type} • {res.room.bedType}
                              </p>
                            </div>

                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                              {stayText}
                            </span>
                          </div>

                          {/* Live Folio Summary Card */}
                          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-border-default space-y-2 text-xs">
                            <div className="flex justify-between items-center text-muted dark:text-slate-300">
                              <span>Room Charges ({res.nights} Nights)</span>
                              <span className="font-medium text-body dark:text-white">
                                {formatCurrency(fin.roomCharges)}
                              </span>
                            </div>

                            <div className="flex justify-between items-center text-muted dark:text-slate-300">
                              <span>Food & Cafe Orders ({(res.cafeOrders || []).length})</span>
                              <span className="font-medium text-body dark:text-white">
                                {formatCurrency(fin.cafeTotal)}
                              </span>
                            </div>

                            <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400">
                              <span>Payments & Deposit Paid</span>
                              <span className="font-semibold">
                                -{formatCurrency(fin.totalPaid)}
                              </span>
                            </div>

                            <div className="flex justify-between items-center pt-2 border-t border-border-default dark:border-border-default font-bold text-sm">
                              <span className="text-body dark:text-white">Balance Due</span>
                              <span className={fin.balanceDue > 0 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-600'}>
                                {formatCurrency(fin.balanceDue)}
                              </span>
                            </div>
                          </div>

                          {/* Food Orders mini-pill summary */}
                          {(res.cafeOrders || []).length > 0 && (
                            <div className="text-[11px] text-muted dark:text-muted space-y-1">
                              <p className="font-semibold text-muted dark:text-slate-300">Recent Food Orders:</p>
                              <div className="flex flex-wrap gap-1">
                                {res.cafeOrders.flatMap((o) => o.items).slice(0, 3).map((item, idx) => (
                                  <span key={idx} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px]">
                                    {item.quantity}x {item.name}
                                  </span>
                                ))}
                                {res.cafeOrders.flatMap((o) => o.items).length > 3 && (
                                  <span className="px-1.5 py-0.5 text-[10px] text-muted">
                                    +{res.cafeOrders.flatMap((o) => o.items).length - 3} more
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Action Buttons: Add Food, View Folio, Check Out */}
                        <div className="pt-4 mt-3 border-t border-slate-100 dark:border-border-default space-y-2">
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenAddFoodModal(res)}
                              leftIcon={<Utensils className="w-3.5 h-3.5 text-amber-600" />}
                              className="text-xs h-8"
                            >
                              Order Food
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenFolioDrawer(res)}
                              leftIcon={<Eye className="w-3.5 h-3.5 text-blue-600" />}
                              className="text-xs h-8"
                            >
                              View Bill
                            </Button>
                          </div>

                          <Button
                            variant="gold"
                            size="sm"
                            onClick={() => handleOpenCheckOutModal(res)}
                            leftIcon={<LogOut className="w-3.5 h-3.5" />}
                            className="w-full text-xs font-bold h-9"
                          >
                            Check Out Guest
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* --------------------------------------------------------------------- */}
          {/* TAB 3: CHECK OUT TODAY */}
          {/* --------------------------------------------------------------------- */}
          {activeTab === 'departures' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-body dark:text-white">
                  Departing Guests & Folios
                </span>
              </div>

              {currentlyStaying.length === 0 ? (
                <div className={`p-12 text-center ${cardClass} space-y-3`}>
                  <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-muted">
                    <Receipt className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">No guests currently staying</p>
                </div>
              ) : (
                <div className={cardClass}>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Room</TableHead>
                        <TableHead>Guest Name</TableHead>
                        <TableHead>Stay Duration</TableHead>
                        <TableHead className="text-right">Room Rent</TableHead>
                        <TableHead className="text-right">Food Orders</TableHead>
                        <TableHead className="text-right">Paid Advance</TableHead>
                        <TableHead className="text-right">Balance Due</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentlyStaying.map((res) => {
                        const fin = getBookingFinancials(res);
                        return (
                          <TableRow key={res.id}>
                            <TableCell className="font-bold text-body dark:text-white">
                              Room {res.room.number}
                            </TableCell>
                            <TableCell>
                              <div className="font-semibold text-body dark:text-white">
                                {res.guest.firstName} {res.guest.lastName}
                              </div>
                              <div className="text-[11px] text-muted">{res.bookingCode}</div>
                            </TableCell>
                            <TableCell className="text-xs">
                              {formatDate(res.checkIn)} – {formatDate(res.checkOut)} ({res.nights}n)
                            </TableCell>
                            <TableCell className="text-right text-xs font-medium text-slate-800 dark:text-slate-200">
                              {formatCurrency(fin.roomCharges)}
                            </TableCell>
                            <TableCell className="text-right text-xs font-medium text-slate-800 dark:text-slate-200">
                              {formatCurrency(fin.cafeTotal)}
                            </TableCell>
                            <TableCell className="text-right text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              {formatCurrency(fin.totalPaid)}
                            </TableCell>
                            <TableCell className="text-right text-sm font-bold text-amber-700 dark:text-amber-400">
                              {formatCurrency(fin.balanceDue)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="gold"
                                size="sm"
                                onClick={() => handleOpenCheckOutModal(res)}
                                leftIcon={<Receipt className="w-3.5 h-3.5" />}
                                className="text-xs py-1 h-8"
                              >
                                Check Out Guest
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: CHECK IN GUEST                                               */}
      {/* ===================================================================== */}
      <Modal
        isOpen={isCheckInModalOpen}
        onClose={() => setIsCheckInModalOpen(false)}
        title="Check In Guest"
        description="Assign room key and record check-in deposit"
        size="lg"
      >
        {selectedBookingForCheckIn && (
          <div className="space-y-5">
            {/* Guest Details */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-[#0B3D32] dark:text-emerald-400 uppercase tracking-wider">
                Guest Information
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted dark:text-slate-300 mb-1">
                    Guest Full Name *
                  </label>
                  <Input
                    value={checkInGuestName}
                    onChange={(e) => setCheckInGuestName(e.target.value)}
                    placeholder="e.g. Ram Sharma"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted dark:text-slate-300 mb-1">
                    Phone Number *
                  </label>
                  <Input
                    value={checkInPhone}
                    onChange={(e) => setCheckInPhone(e.target.value)}
                    placeholder="+977 9841234567"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted dark:text-slate-300 mb-1">
                    ID Document Type
                  </label>
                  <select
                    value={checkInIdType}
                    onChange={(e) => setCheckInIdType(e.target.value)}
                    className="w-full text-xs rounded-md border border-slate-300 bg-white px-3 py-2 text-body dark:border-border-default dark:bg-slate-900 dark:text-white"
                  >
                    <option value="Citizenship">Citizenship</option>
                    <option value="Passport">Passport</option>
                    <option value="Driving License">Driving License</option>
                    <option value="National ID">National ID</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted dark:text-slate-300 mb-1">
                    ID Number
                  </label>
                  <Input
                    value={checkInIdNumber}
                    onChange={(e) => setCheckInIdNumber(e.target.value)}
                    placeholder="CT-27-01-72-0451"
                  />
                </div>
              </div>
            </div>

            {/* Room Assignment */}
            <div className="space-y-3 pt-3 border-t border-border-default dark:border-border-default">
              <div className="text-xs font-bold text-[#0B3D32] dark:text-emerald-400 uppercase tracking-wider">
                Room Assignment
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted dark:text-slate-300 mb-1.5">
                  Select Room (Inspected & Clean)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {AVAILABLE_ROOMS_CATALOG.filter((r) => r.status === 'AVAILABLE' || r.id === checkInRoomId).map((rm) => {
                    const isSelected = checkInRoomId === rm.id;
                    return (
                      <div
                        key={rm.id}
                        onClick={() => setCheckInRoomId(rm.id)}
                        className={cn(
                          'p-3 rounded-lg border text-xs cursor-pointer transition-all flex items-center justify-between',
                          isSelected
                            ? 'border-[#0B3D32] bg-emerald-50/60 dark:border-emerald-600 dark:bg-emerald-950/40 ring-1 ring-[#0B3D32]'
                            : 'border-border-default dark:border-border-default bg-white dark:bg-slate-900 hover:border-slate-300'
                        )}
                      >
                        <div>
                          <div className="flex items-center gap-1.5 font-bold text-body dark:text-white">
                            <span>Room {rm.number}</span>
                            <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              Clean & Ready
                            </span>
                          </div>
                          <p className="text-[11px] text-muted mt-0.5">
                            {rm.type} • {rm.acType}
                          </p>
                        </div>
                        <span className="font-bold text-body dark:text-white">
                          {formatCurrency(rm.pricePerNight)}/n
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Check-in Deposit */}
            <div className="space-y-3 pt-3 border-t border-border-default dark:border-border-default">
              <div className="text-xs font-bold text-[#0B3D32] dark:text-emerald-400 uppercase tracking-wider">
                Check-in Deposit
              </div>

              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-border-default dark:border-border-default space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-muted dark:text-slate-300 mb-1">
                      Deposit Amount Collected (Rs.)
                    </label>
                    <Input
                      type="number"
                      value={checkInDepositAmount}
                      onChange={(e) => setCheckInDepositAmount(Number(e.target.value))}
                      placeholder="2000"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-muted dark:text-slate-300 mb-1">
                      Deposit Payment Mode
                    </label>
                    <select
                      value={checkInPaymentMethod}
                      onChange={(e) => setCheckInPaymentMethod(e.target.value as any)}
                      className="w-full text-xs rounded-md border border-slate-300 bg-white px-3 py-2 text-body dark:border-border-default dark:bg-slate-900 dark:text-white font-medium"
                    >
                      <option value="CASH">💵 Cash at Desk</option>
                      <option value="CARD">💳 POS / Credit / Debit Card</option>
                      <option value="UPI_QR">📱 UPI / QR Code Pay</option>
                      <option value="ESEWA_KHALTI">📲 eSewa / Khalti</option>
                      <option value="BANK_TRANSFER">🏦 Bank Transfer</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Confirm Check-in Button */}
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-border-default dark:border-border-default">
              <Button variant="outline" size="sm" onClick={() => setIsCheckInModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmCheckIn}
                leftIcon={<LogIn className="w-4 h-4" />}
                className="font-bold px-6 shadow-sm"
              >
                Check In
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ===================================================================== */}
      {/* MODAL 2: CHECK OUT GUEST (CHECK ROOM CHARGES, FOOD ORDERS, PAYMENTS)  */}
      {/* ===================================================================== */}
      <Modal
        isOpen={isCheckOutModalOpen}
        onClose={() => setIsCheckOutModalOpen(false)}
        title="Check Out Guest"
        description="Folio settlement and key return"
        size="lg"
      >
        {selectedBookingForCheckOut && (
          <div className="space-y-4">
            {/* Guest & Room Summary */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-border-default dark:border-border-default flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Guest Checkout</span>
                <h4 className="text-lg font-bold text-body dark:text-white font-heading">
                  {selectedBookingForCheckOut.guest.firstName} {selectedBookingForCheckOut.guest.lastName}
                </h4>
                <p className="text-xs text-muted mt-0.5">
                  Room {selectedBookingForCheckOut.room.number} • {selectedBookingForCheckOut.room.type}
                </p>
              </div>

              <div className="text-right">
                <span className="text-xs text-muted">Stay Duration</span>
                <p className="text-sm font-bold text-body dark:text-white">
                  {selectedBookingForCheckOut.nights} {selectedBookingForCheckOut.nights === 1 ? 'Night' : 'Nights'}
                </p>
                <p className="text-[11px] text-muted">
                  {formatDate(selectedBookingForCheckOut.checkIn)} – {formatDate(selectedBookingForCheckOut.checkOut)}
                </p>
              </div>
            </div>

            {/* Clear Folio Breakdown: Room charges, Food orders, Payments */}
            <div className="rounded-xl border border-border-default dark:border-border-default overflow-hidden text-xs">
              <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2 font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                Folio Statement & Charge Summary
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 p-4 space-y-3">
                {/* Room Charges */}
                <div className="flex justify-between items-center">
                  <div>
                    <span className="font-bold text-body dark:text-white">Room Charges</span>
                    <p className="text-[11px] text-muted">
                      Room {selectedBookingForCheckOut.room.number} ({selectedBookingForCheckOut.nights} nights @ {formatCurrency(selectedBookingForCheckOut.room.pricePerNight)}/night)
                    </p>
                  </div>
                  <span className="font-bold text-body dark:text-white">
                    {formatCurrency(selectedBookingForCheckOut.roomCharges)}
                  </span>
                </div>

                {/* Food Orders */}
                <div className="pt-2 space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-body dark:text-white">
                      Food & Cafe Orders ({(selectedBookingForCheckOut.cafeOrders || []).length})
                    </span>
                    <span className="font-bold text-body dark:text-white">
                      {formatCurrency(
                        (selectedBookingForCheckOut.cafeOrders || []).reduce((s, o) => s + (o.subtotal || 0), 0)
                      )}
                    </span>
                  </div>

                  {(selectedBookingForCheckOut.cafeOrders || []).length === 0 ? (
                    <p className="text-[11px] text-muted italic">No food orders charged to this room.</p>
                  ) : (
                    <div className="space-y-1 pl-3 pt-1 border-l-2 border-amber-300 dark:border-amber-700">
                      {selectedBookingForCheckOut.cafeOrders.map((ord) => (
                        <div key={ord.id} className="flex justify-between text-[11px] text-muted dark:text-muted">
                          <span>
                            {ord.orderNumber}: {ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                          </span>
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {formatCurrency(ord.subtotal)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Payments & Deposits */}
                <div className="pt-2 space-y-1">
                  <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400">
                    <span className="font-bold">Advance Deposits Paid</span>
                    <span className="font-bold">
                      -{formatCurrency(
                        (selectedBookingForCheckOut.payments || []).reduce((s, p) => s + (p.amount || 0), 0)
                      )}
                    </span>
                  </div>

                  {(selectedBookingForCheckOut.payments || []).map((pay) => (
                    <div key={pay.id} className="flex justify-between text-[11px] text-muted pl-3">
                      <span>{pay.receiptNo} ({pay.method} • {pay.type})</span>
                      <span>{formatCurrency(pay.amount)}</span>
                    </div>
                  ))}
                </div>

                {/* 4. Net Balance Due */}
                <div className="pt-3 flex justify-between items-center text-sm font-bold bg-amber-50 dark:bg-amber-950/40 p-3 rounded-lg border border-amber-200 dark:border-amber-900/40">
                  <span className="text-body dark:text-white">Outstanding Balance Due to Settle:</span>
                  <span className="text-base text-amber-800 dark:text-amber-300">
                    {formatCurrency(
                      getBookingFinancials(selectedBookingForCheckOut).balanceDue
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Settlement Input */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-border-default dark:border-border-default space-y-3">
              <h5 className="text-xs font-bold text-body dark:text-white uppercase tracking-wider">
                Collect Payment & Settle Folio
              </h5>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-muted dark:text-slate-300 mb-1">
                    Settlement Amount Collected (Rs.)
                  </label>
                  <Input
                    type="number"
                    value={checkoutSettlementAmount}
                    onChange={(e) => setCheckoutSettlementAmount(Number(e.target.value))}
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-muted dark:text-slate-300 mb-1">
                    Settlement Payment Method
                  </label>
                  <select
                    value={checkoutPaymentMethod}
                    onChange={(e) => setCheckoutPaymentMethod(e.target.value as any)}
                    className="w-full text-xs rounded-md border border-slate-300 bg-white px-3 py-2 text-body dark:border-border-default dark:bg-slate-900 dark:text-white font-medium"
                  >
                    <option value="CASH">💵 Cash</option>
                    <option value="CARD">💳 POS / Credit / Debit Card</option>
                    <option value="UPI_QR">📱 UPI / QR Code</option>
                    <option value="ESEWA_KHALTI">📲 eSewa / Khalti</option>
                    <option value="BANK_TRANSFER">🏦 Bank Transfer</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 text-[11px] text-emerald-800 dark:text-emerald-300">
                <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>
                  Room <strong>{selectedBookingForCheckOut.room.number}</strong> will automatically be set to <strong>DIRTY</strong> and sent to Room Management for cleaning.
                </span>
              </div>
            </div>

            {/* Confirm Check-out Action Button */}
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-border-default dark:border-border-default">
              <Button variant="outline" size="sm" onClick={() => setIsCheckOutModalOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="gold"
                size="sm"
                onClick={handleConfirmCheckOut}
                leftIcon={<Check className="w-4 h-4" />}
                className="font-bold px-6 shadow-sm"
              >
                Confirm Check-out
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ===================================================================== */}
      {/* MODAL 3: ORDER FOOD / CHARGE ROOM SERVICE                             */}
      {/* ===================================================================== */}
      <Modal
        isOpen={isAddFoodModalOpen}
        onClose={() => setIsAddFoodModalOpen(false)}
        title="Add Order (Room Service)"
        description={
          selectedBookingForFood
            ? `Order food & beverages for Room ${selectedBookingForFood.room.number} (${selectedBookingForFood.guest.firstName} ${selectedBookingForFood.guest.lastName})`
            : ''
        }
        size="md"
      >
        <div className="space-y-3">
          {/* Quick Menu Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted" />
            <input
              type="text"
              placeholder="Search dishes or drinks (e.g. Momo, Biryani, Coffee)..."
              value={foodMenuSearch}
              onChange={(e) => setFoodMenuSearch(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-[3px] border border-slate-300 dark:border-border-default bg-white dark:bg-slate-900 text-body dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0B3D32]"
            />
            {foodMenuSearch && (
              <button
                type="button"
                onClick={() => setFoodMenuSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-muted dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto pr-1">
            {filteredFoodCatalog.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted">
                No items match &quot;{foodMenuSearch}&quot;.
              </div>
            ) : (
              filteredFoodCatalog.map((item) => {
                const qty = selectedFoodItems[item.id] || 0;
                return (
                  <div
                    key={item.id}
                    className="py-2.5 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-slate-800/40 px-1 rounded transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-body dark:text-white">
                          {item.name}
                        </span>
                        {item.category && (
                          <span className="text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-muted dark:text-muted">
                            {item.category}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-bold mt-0.5">
                        Rs. {item.price.toFixed(0)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedFoodItems((prev) => ({
                            ...prev,
                            [item.id]: Math.max(0, (prev[item.id] || 0) - 1),
                          }))
                        }
                        className="w-7 h-7 rounded border border-slate-300 dark:border-border-default flex items-center justify-center font-bold text-muted hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-bold text-body dark:text-white font-mono">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedFoodItems((prev) => ({
                            ...prev,
                            [item.id]: (prev[item.id] || 0) + 1,
                          }))
                        }
                        className="w-7 h-7 rounded border border-slate-300 dark:border-border-default flex items-center justify-center font-bold text-muted hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="pt-3 border-t border-border-default dark:border-border-default flex justify-between items-center text-xs">
            <span className="text-muted font-medium">Order Subtotal:</span>
            <span className="font-bold text-sm text-[#0B3D32] dark:text-emerald-400 font-mono">
              Rs.{' '}
              {Object.entries(selectedFoodItems)
                .reduce((sum, [id, q]) => {
                  const m =
                    foodCatalog.find((item) => item.id === id) ||
                    CAFE_MENU_ITEMS.find((item) => item.id === id);
                  return sum + (m ? m.price * q : 0);
                }, 0)
                .toLocaleString()}
            </span>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsAddFoodModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleConfirmAddFood}
              leftIcon={<Utensils className="w-3.5 h-3.5" />}
              className="font-bold"
            >
              Charge to Room Folio
            </Button>
          </div>
        </div>
      </Modal>

      {/* ===================================================================== */}
      {/* DRAWER: DETAILED FOLIO STATEMENT                                      */}
      {/* ===================================================================== */}
      <Drawer
        isOpen={isFolioDrawerOpen}
        onClose={() => setIsFolioDrawerOpen(false)}
        title={selectedBookingForFolio ? `Room ${selectedBookingForFolio.room.number} Folio` : ''}
        description={selectedBookingForFolio ? `${selectedBookingForFolio.guest.firstName} ${selectedBookingForFolio.guest.lastName} • ${selectedBookingForFolio.bookingCode}` : ''}
        width="md"
      >
        {selectedBookingForFolio && (
          <div className="space-y-5 text-xs">
            {/* Stay info */}
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-border-default dark:border-border-default space-y-1">
              <p className="font-bold text-body dark:text-white">
                {selectedBookingForFolio.room.type} ({selectedBookingForFolio.room.bedType})
              </p>
              <p className="text-muted">
                Check-in: {formatDate(selectedBookingForFolio.checkIn)} • Check-out: {formatDate(selectedBookingForFolio.checkOut)} ({selectedBookingForFolio.nights} nights)
              </p>
              <p className="text-muted">
                Contact: {selectedBookingForFolio.guest.phone} • {selectedBookingForFolio.guest.email}
              </p>
            </div>

            {/* Charges */}
            <div className="space-y-2">
              <h5 className="font-bold text-body dark:text-white uppercase tracking-wider text-[11px]">
                Itemized Charges
              </h5>
              <div className="space-y-1.5 p-3 rounded-lg border border-border-default dark:border-border-default">
                <div className="flex justify-between font-semibold">
                  <span>Room Tariff ({selectedBookingForFolio.nights} nights)</span>
                  <span>{formatCurrency(selectedBookingForFolio.roomCharges)}</span>
                </div>
                {(selectedBookingForFolio.cafeOrders || []).map((o) => (
                  <div key={o.id} className="flex justify-between text-muted dark:text-muted">
                    <span>{o.orderNumber} ({o.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')})</span>
                    <span>{formatCurrency(o.subtotal)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Payments */}
            <div className="space-y-2">
              <h5 className="font-bold text-body dark:text-white uppercase tracking-wider text-[11px]">
                Payments & Receipts
              </h5>
              <div className="space-y-1.5 p-3 rounded-lg border border-border-default dark:border-border-default">
                {(selectedBookingForFolio.payments || []).length === 0 ? (
                  <p className="text-muted italic">No payments recorded yet.</p>
                ) : (
                  selectedBookingForFolio.payments.map((p) => (
                    <div key={p.id} className="flex justify-between font-medium text-emerald-700 dark:text-emerald-400">
                      <span>{p.receiptNo} ({p.method})</span>
                      <span>{formatCurrency(p.amount)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Balance Due */}
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 flex justify-between items-center text-sm font-bold">
              <span>Current Balance Due</span>
              <span className="text-amber-800 dark:text-amber-300">
                {formatCurrency(getBookingFinancials(selectedBookingForFolio).balanceDue)}
              </span>
            </div>

            <Button
              variant="gold"
              size="sm"
              onClick={() => {
                setIsFolioDrawerOpen(false);
                handleOpenCheckOutModal(selectedBookingForFolio);
              }}
              leftIcon={<LogOut className="w-3.5 h-3.5" />}
              className="w-full font-bold"
            >
              Proceed to Check-Out
            </Button>
          </div>
        )}
      </Drawer>

      {/* Guided Multi-Step Booking / Walk-in Modal */}
      <GuidedBookingModal
        isOpen={isGuidedBookingOpen}
        onClose={() => setIsGuidedBookingOpen(false)}
        isWalkIn={guidedBookingWalkIn}
        initialRoomId={guidedBookingInitialRoom}
        initialCheckIn={guidedBookingCheckIn}
        initialCheckOut={guidedBookingCheckOut}
        onSuccess={(newBooking, isCheckedIn) => {
          setBookings(loadBookingsFromStorage());
          if (isCheckedIn) {
            setActiveTab('staying');
          } else {
            setActiveTab('arrivals');
          }
        }}
      />
    </div>
  );
}

export default function FrontDeskPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-muted">Loading Check-in Desk...</div>}>
      <FrontDeskContent />
    </Suspense>
  );
}
