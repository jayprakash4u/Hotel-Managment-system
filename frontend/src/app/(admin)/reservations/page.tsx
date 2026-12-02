'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CalendarCheck,
  Search,
  Plus,
  DoorOpen,
  Calendar,
  CheckCircle2,
  XCircle,
  AlertCircle,
  X,
  Eye,
  LayoutGrid,
  List,
  ArrowRight,
  Filter,
  UserCheck,
  UserX,
  LogOut,
  MoreVertical,
  Pencil,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  UserRound,
  Building2,
  Plane,
  Printer,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';
import {
  RoomBooking,
  loadBookingsFromStorage,
  saveBookingsToStorage,
  getBookingFinancials,
  getRelativeDate,
  markBookingAsNoShow,
} from './reservationsData';

type StatusFilter =
  | 'ALL'
  | 'RESERVED'
  | 'PARTIALLY_CHECKED_IN'
  | 'CHECKED_IN'
  | 'PARTIALLY_CHECKED_OUT'
  | 'CHECKED_OUT'
  | 'CANCELLED'
  | 'NO_SHOW';
type DateFilter = 'ALL' | 'TODAY' | 'TOMORROW' | 'THIS_WEEK' | 'THIS_MONTH' | 'CUSTOM';

function RoomBookingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();

  const [bookings, setBookings] = useState<RoomBooking[]>(() => loadBookingsFromStorage());

  // Filter & Search states
  const [activeTab, setActiveTab] = useState<StatusFilter>('ALL');
  const [dateFilter, setDateFilter] = useState<DateFilter>('ALL');
  const [isToday, setIsToday] = useState<boolean>(false);
  const [isYesterday, setIsYesterday] = useState<boolean>(false);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number } | null>(null);
  const [openRoomsPopoverId, setOpenRoomsPopoverId] = useState<string | null>(null);
  const [roomsPopoverPos, setRoomsPopoverPos] = useState<{ top: number; left: number } | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Close 3-dots menu and rooms popover on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest('[data-action-menu]')) {
        setOpenMenuId(null);
        setMenuPos(null);
      }
      if (!target?.closest('[data-rooms-popover]')) {
        setOpenRoomsPopoverId(null);
        setRoomsPopoverPos(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
        setOpenRoomsPopoverId(null);
        setRoomsPopoverPos(null);
      }
    };
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const normalizeRoomItem = (rawNumber?: string, rawType?: string) => {
    const trimmed = (rawNumber || '').trim();
    const lower = trimmed.toLowerCase();
    const isUnassigned =
      !trimmed ||
      lower === '—' ||
      lower === '-' ||
      lower === 'unassigned' ||
      lower === 'not assigned' ||
      lower === 'tba' ||
      lower === 'n/a' ||
      lower === 'none' ||
      lower === 'null' ||
      lower === 'undefined';
    const cleanNum = trimmed.replace(/^room\s+/i, '').trim();
    return {
      number: isUnassigned ? '' : cleanNum,
      isAssigned: !isUnassigned && Boolean(cleanNum),
      type: (rawType || '').trim(),
    };
  };

  const getBookingRooms = (booking: RoomBooking) => {
    if (Array.isArray(booking.rooms) && booking.rooms.length > 0) {
      return booking.rooms.map((r) =>
        normalizeRoomItem(r.number ?? r.roomNumber, r.type ?? r.roomType ?? booking.room?.type)
      );
    }

    const rawNumber = booking.room?.number || '';
    if (rawNumber.includes(',')) {
      return rawNumber
        .split(',')
        .map((part) => normalizeRoomItem(part, booking.room?.type));
    }

    return [normalizeRoomItem(rawNumber, booking.room?.type)];
  };

  const todayStr = useMemo(() => getRelativeDate(0), []);
  const yesterdayStr = useMemo(() => getRelativeDate(-1), []);

  const handleToggleToday = () => {
    if (isToday) {
      setIsToday(false);
      setDateFilter('ALL');
      setCustomStartDate('');
      setCustomEndDate('');
    } else {
      setIsToday(true);
      setIsYesterday(false);
      setDateFilter('TODAY');
      setCustomStartDate(todayStr);
      setCustomEndDate(todayStr);
    }
    setCurrentPage(1);
  };

  const handleToggleYesterday = () => {
    if (isYesterday) {
      setIsYesterday(false);
      setDateFilter('ALL');
      setCustomStartDate('');
      setCustomEndDate('');
    } else {
      setIsYesterday(true);
      setIsToday(false);
      setDateFilter('CUSTOM');
      setCustomStartDate(yesterdayStr);
      setCustomEndDate(yesterdayStr);
    }
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setActiveTab('ALL');
    setDateFilter('ALL');
    setIsToday(false);
    setIsYesterday(false);
    setCustomStartDate('');
    setCustomEndDate('');
    setSearchQuery('');
    setCurrentPage(1);
  };

  // Persist bookings to localStorage whenever they change
  useEffect(() => {
    saveBookingsToStorage(bookings);
  }, [bookings]);

  // Navigate directly to dedicated folio page if query parameter 'code' exists
  useEffect(() => {
    const codeParam = searchParams.get('code');
    if (codeParam) {
      const found = bookings.find((b) => b.bookingCode.toLowerCase() === codeParam.toLowerCase());
      if (found) {
        router.push(`/reservations/${found.id}`);
      }
    }
  }, [searchParams, bookings, router]);

  // Counts for each status tab
  const counts = useMemo(() => {
    return {
      all: bookings.length,
      reserved: bookings.filter((b) => b.status === 'RESERVED').length,
      checkedIn: bookings.filter((b) => b.status === 'CHECKED_IN').length,
      checkedOut: bookings.filter((b) => b.status === 'CHECKED_OUT').length,
      cancelled: bookings.filter((b) => b.status === 'CANCELLED').length,
      noShow: bookings.filter((b) => b.status === 'NO_SHOW').length,
    };
  }, [bookings]);

  // Status tab definitions (Box-type, no numbers)
  const statusTabs = useMemo(() => {
    return [
      { id: 'ALL' as const, label: 'All' },
      { id: 'RESERVED' as const, label: 'Reserved' },
      { id: 'PARTIALLY_CHECKED_IN' as const, label: 'Partially Checked In' },
      { id: 'CHECKED_IN' as const, label: 'Checked In' },
      { id: 'PARTIALLY_CHECKED_OUT' as const, label: 'Partially Checked Out' },
      { id: 'CHECKED_OUT' as const, label: 'Checked Out' },
      { id: 'CANCELLED' as const, label: 'Cancelled' },
      { id: 'NO_SHOW' as const, label: 'No-Show' },
    ];
  }, []);

  // Filtered Bookings List
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // 1. Status Filter
      if (activeTab !== 'ALL' && b.status !== activeTab) {
        return false;
      }

      // 2. Date Filter
      if (dateFilter !== 'ALL') {
        if (customStartDate && b.checkOut < customStartDate) return false;
        if (customEndDate && b.checkIn > customEndDate) return false;
      }

      // 3. Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const fullName = `${b.guest.firstName} ${b.guest.lastName}`.toLowerCase();
        const matchesCode = b.bookingCode.toLowerCase().includes(q);
        const matchesName = fullName.includes(q);
        const matchesRoom = b.room.number.toLowerCase().includes(q);
        const matchesPhone = b.guest.phone.toLowerCase().includes(q);
        const matchesEmail = b.guest.email.toLowerCase().includes(q);
        const matchesPartner = (b.partnerName || '').toLowerCase().includes(q);

        if (!matchesCode && !matchesName && !matchesRoom && !matchesPhone && !matchesEmail && !matchesPartner) {
          return false;
        }
      }

      return true;
    });
  }, [bookings, activeTab, dateFilter, customStartDate, customEndDate, searchQuery, todayStr]);

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedBookings = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return filteredBookings.slice(start, start + pageSize);
  }, [filteredBookings, safeCurrentPage, pageSize]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, dateFilter, customStartDate, customEndDate, searchQuery]);

  // Actions on Bookings
  const handleCheckInGuest = (bookingId: string) => {
    router.push(`/check-in?bookingId=${bookingId}`);
  };

  const handleCheckOutGuest = (bookingId: string) => {
    router.push(`/checkout?bookingId=${bookingId}`);
  };

  const handleMarkNoShow = (bookingId: string) => {
    const updated = markBookingAsNoShow(bookings, bookingId);
    setBookings(updated);
    toast.warning('Marked as No-Show', 'Guest did not arrive. Room released for new bookings.');
  };

  const handleCancelBooking = (bookingId: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'CANCELLED' as const } : b))
    );
    toast.info('Booking Cancelled', 'Reservation status updated to Cancelled.');
  };

  const renderStatusBadge = (status: RoomBooking['status']) => {
    switch (status) {
      case 'CHECKED_IN':
        return (
          <span className="inline-block px-2 py-0.5 rounded-[3px] text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
            Checked In
          </span>
        );
      case 'PARTIALLY_CHECKED_IN':
        return (
          <span className="inline-block px-2 py-0.5 rounded-[3px] text-[11px] font-medium bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800">
            Partially Checked In
          </span>
        );
      case 'PARTIALLY_CHECKED_OUT':
        return (
          <span className="inline-block px-2 py-0.5 rounded-[3px] text-[11px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800">
            Partially Checked Out
          </span>
        );
      case 'RESERVED':
        return (
          <span className="inline-block px-2 py-0.5 rounded-[3px] text-[11px] font-medium bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-800">
            Reserved
          </span>
        );
      case 'CHECKED_OUT':
        return (
          <span className="inline-block px-2 py-0.5 rounded-[3px] text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
            Checked Out
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-block px-2 py-0.5 rounded-[3px] text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800">
            Cancelled
          </span>
        );
      case 'NO_SHOW':
        return (
          <span className="inline-block px-2 py-0.5 rounded-[3px] text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
            No-Show
          </span>
        );
      default:
        return null;
    }
  };

  const isFromDesk = searchParams.get('from') === 'desk' || searchParams.get('from') === 'front-desk';

  return (
    <div className="space-y-3.5 w-full min-w-0 pb-12 select-none">
      {/* -----------------------------------------------------------------------
          TOP HEADER: Clean, Professional Page Title & Actions
          ----------------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-default dark:border-border-default">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-[3px] bg-[#0B3D32] text-white shadow-2xs dark:bg-emerald-600">
            <CalendarCheck className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
              Bookings & Reservations
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* View switcher: Cards vs Table */}
          <div className="flex items-center rounded-[3px] border border-slate-200 bg-slate-100/60 p-0.5 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="Table view"
              className={cn(
                'flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer',
                viewMode === 'table'
                  ? 'bg-white text-[#0B3D32] shadow-2xs dark:bg-slate-800 dark:text-emerald-400 font-bold'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              )}
            >
              <List className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              title="Card view"
              className={cn(
                'flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-[2px] transition-colors cursor-pointer',
                viewMode === 'cards'
                  ? 'bg-white text-[#0B3D32] shadow-2xs dark:bg-slate-800 dark:text-emerald-400 font-bold'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
          </div>

          {/* Book Now Button (Navigates directly to the Book Now form page) */}
          <Link
            href="/booking?from=reservations"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[3px] bg-[#0B3D32] text-white text-xs font-bold hover:bg-[#093027] transition-all shadow-2xs dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Book Now</span>
          </Link>
        </div>
      </div>

      {/* -----------------------------------------------------------------------
          MODERNIZED FILTER & SEARCH TOOLBAR
          ----------------------------------------------------------------------- */}
      {(() => {
        const hasActiveFilters =
          isToday ||
          isYesterday ||
          Boolean(customStartDate) ||
          Boolean(customEndDate) ||
          activeTab !== 'ALL' ||
          Boolean(searchQuery.trim());

        const isAllDates = !isToday && !isYesterday && !customStartDate && !customEndDate;

        return (
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600 shadow-2xs dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 select-none">
            {/* Left Controls: Page Size, Date Presets, Date Range, Status, Reset */}
            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Show entries */}
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Show</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  aria-label="Entries per page"
                  className="h-8 px-2 border border-slate-200 dark:border-slate-700 rounded-md bg-slate-50/70 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-slate-400 dark:focus:border-slate-500 cursor-pointer transition-colors"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <span className="text-slate-500 dark:text-slate-400 font-medium">entries</span>
              </div>

              <div className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-700/80" />

              {/* Quick Date Preset Segmented Control */}
              <div
                className="inline-flex items-center rounded-md bg-slate-100/90 dark:bg-slate-800/90 p-0.5 border border-slate-200/80 dark:border-slate-700"
                role="group"
                aria-label="Quick date filter"
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsToday(false);
                    setIsYesterday(false);
                    setDateFilter('ALL');
                    setCustomStartDate('');
                    setCustomEndDate('');
                    setCurrentPage(1);
                  }}
                  className={cn(
                    'h-7 px-2.5 rounded-[5px] text-xs font-medium transition-all cursor-pointer',
                    isAllDates
                      ? 'bg-white text-[#0B3D32] font-semibold shadow-2xs dark:bg-slate-700 dark:text-emerald-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  )}
                >
                  All Dates
                </button>
                <button
                  type="button"
                  onClick={handleToggleToday}
                  className={cn(
                    'h-7 px-2.5 rounded-[5px] text-xs font-medium transition-all cursor-pointer',
                    isToday
                      ? 'bg-[#0B3D32] text-white font-semibold shadow-2xs dark:bg-emerald-600'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  )}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={handleToggleYesterday}
                  className={cn(
                    'h-7 px-2.5 rounded-[5px] text-xs font-medium transition-all cursor-pointer',
                    isYesterday
                      ? 'bg-[#0B3D32] text-white font-semibold shadow-2xs dark:bg-emerald-600'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  )}
                >
                  Yesterday
                </button>
              </div>

              {/* Unified Date Range Picker */}
              <div className="inline-flex items-center h-8 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 gap-1.5 focus-within:border-slate-400 dark:focus-within:border-slate-500 transition-all">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">From</span>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => {
                    setCustomStartDate(e.target.value);
                    setDateFilter(e.target.value || customEndDate ? 'CUSTOM' : 'ALL');
                    setIsToday(false);
                    setIsYesterday(false);
                    setCurrentPage(1);
                  }}
                  aria-label="Start Date"
                  title="Start Date"
                  className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                />
                <span className="text-slate-300 dark:text-slate-600 px-0.5">→</span>
                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">To</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => {
                    setCustomEndDate(e.target.value);
                    setDateFilter(customStartDate || e.target.value ? 'CUSTOM' : 'ALL');
                    setIsToday(false);
                    setIsYesterday(false);
                    setCurrentPage(1);
                  }}
                  aria-label="End Date"
                  title="End Date"
                  className="bg-transparent text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
                />
              </div>

              {/* Status Filter Dropdown */}
              <div className="relative inline-flex items-center">
                <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                <select
                  value={activeTab}
                  onChange={(e) => {
                    setActiveTab(e.target.value as StatusFilter);
                    setCurrentPage(1);
                  }}
                  aria-label="Filter by stay status"
                  title="Filter by stay status"
                  className="h-8 pl-8 pr-7 border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-slate-400 dark:focus:border-slate-500 cursor-pointer transition-colors"
                >
                  {statusTabs.map((tab) => (
                    <option key={tab.id} value={tab.id}>
                      {tab.id === 'ALL' ? 'All Status' : tab.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Contextual Clear Filters Button */}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="h-8 px-2.5 rounded-md border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 dark:border-amber-800/60 dark:bg-amber-900/30 dark:text-amber-300 dark:hover:bg-amber-900/50 text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1"
                  title="Reset all filters"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {/* Right Controls: Clean Search Input (no placeholder) */}
            <div className="flex items-center gap-2 w-full xl:w-auto justify-end">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Search:</span>
              <div className="relative flex-1 sm:flex-initial">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Search reservations"
                  className="h-8 w-full sm:w-52 pl-8 pr-7 border border-slate-200 dark:border-slate-700 rounded-md bg-slate-50/60 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:border-slate-400 dark:focus:border-slate-500 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCurrentPage(1);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* -----------------------------------------------------------------------
         ROOM BOOKINGS: TABLE VIEW
         ----------------------------------------------------------------------- */}
      {viewMode === 'table' ? (
        <div className="rounded-[3px] border border-slate-200 bg-white overflow-hidden shadow-2xs dark:border-slate-800 dark:bg-slate-900/50">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/80 text-[10px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
                  <th className="py-3 px-4 w-14 text-center border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">S.N.</th>
                  <th className="py-3 px-4 w-28 border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">BOOKING ID</th>
                  <th className="py-3 px-4 w-28 border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">BOOKED ON</th>
                  <th className="py-3 px-4 w-56 max-w-[220px] border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">GUEST / COMPANY</th>
                  <th className="py-3 px-4 border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">ROOM TYPE</th>
                  <th className="py-3 px-4 w-24 border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">ROOM NO.</th>
                  <th className="py-3 px-4 border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">CHECK-IN – CHECK-OUT</th>
                  <th className="py-3 px-4 w-20 text-center border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">NIGHTS</th>
                  <th className="py-3 px-4 text-right border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">TOTAL AMOUNT</th>
                  <th className="py-3 px-4 text-right border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">AMOUNT DUE</th>
                  <th className="py-3 px-4 w-32 border-r border-slate-200/70 dark:border-slate-800 whitespace-nowrap">STAY STATUS</th>
                  <th className="py-3 px-4 w-44 text-center whitespace-nowrap">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {paginatedBookings.map((booking, idx) => {
                  const financials = getBookingFinancials(booking);

                  return (
                    <tr
                      key={booking.id}
                      className="bg-white even:bg-[#F9FAFB] dark:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-[#F1F5F9] dark:hover:bg-slate-800/70 transition-colors border-b border-slate-200 dark:border-slate-700/60"
                    >
                      <td className="py-3 px-4 text-center font-mono text-[11px] text-slate-400 border-r border-slate-100 dark:border-slate-800/60">
                        {(safeCurrentPage - 1) * pageSize + idx + 1}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap border-r border-slate-100 dark:border-slate-800/60">
                        <Link
                          href={`/reservations/${booking.id}`}
                          className="font-mono font-bold text-[#0B3D32] hover:underline dark:text-emerald-400"
                        >
                          {booking.bookingCode}
                        </Link>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60">
                        {new Date(booking.bookingDate || booking.checkIn).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-4 w-56 max-w-[220px] border-r border-slate-100 dark:border-slate-800/60">
                        {(() => {
                          const isCorporate =
                            booking.bookingSource === 'CORPORATE' || booking.partnerType === 'CORPORATE';
                          const isTravelAgent =
                            booking.bookingSource === 'TRAVEL_AGENT' || booking.partnerType === 'TRAVEL_AGENT';
                          const isCompanyOrAgent = Boolean(booking.partnerName) && (isCorporate || isTravelAgent);
                          const displayName = isCompanyOrAgent
                            ? booking.partnerName
                            : `${booking.guest.firstName} ${booking.guest.lastName}`.trim();

                          const bookingTypeMeta = isCorporate
                            ? {
                              label: 'Corporate Booking',
                              Icon: Building2,
                              colorClass: 'text-blue-600 dark:text-blue-400',
                            }
                            : isTravelAgent
                              ? {
                                label: 'Travel Agent Booking',
                                Icon: Plane,
                                colorClass: 'text-purple-600 dark:text-purple-400',
                              }
                              : {
                                label: 'Individual Booking',
                                Icon: UserRound,
                                colorClass: 'text-slate-400 dark:text-slate-500',
                              };

                          const BookingTypeIcon = bookingTypeMeta.Icon;

                          return (
                            <>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <Link
                                  href={`/reservations/${booking.id}`}
                                  className="font-bold text-slate-900 hover:text-[#0B3D32] hover:underline dark:text-white dark:hover:text-emerald-400 truncate"
                                >
                                  {displayName}
                                </Link>
                                <span
                                  title={bookingTypeMeta.label}
                                  aria-label={bookingTypeMeta.label}
                                  className="inline-flex items-center shrink-0"
                                >
                                  <BookingTypeIcon className={`w-3.5 h-3.5 ${bookingTypeMeta.colorClass}`} />
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal leading-tight mt-0.5 truncate">
                                {booking.guest.phone || '—'}
                              </div>
                            </>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap border-r border-slate-100 dark:border-slate-800/60">
                        <span className="text-slate-700 dark:text-slate-200 font-medium">{booking.room.type}</span>{' '}
                        <span className="text-[10px] text-slate-400 dark:text-slate-400">({booking.room.acType})</span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap border-r border-slate-100 dark:border-slate-800/60">
                        {(() => {
                          const roomsList = getBookingRooms(booking);
                          const visibleRooms = roomsList.slice(0, 1);
                          const remainingRooms = roomsList.slice(1);
                          const isPopoverOpen = openRoomsPopoverId === booking.id;

                          const formatRoomDisplay = (room: { number: string; isAssigned: boolean }, includePrefix = true) =>
                            room.isAssigned ? (includePrefix ? `Room ${room.number}` : room.number) : 'Not Assigned';

                          return (
                            <div className="flex flex-col items-start gap-0.5">
                              {roomsList.length === 1 ? (
                                roomsList[0].isAssigned ? (
                                  <span className="font-semibold text-slate-900 dark:text-white">
                                    {formatRoomDisplay(roomsList[0])}
                                  </span>
                                ) : (
                                  <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                                    Not Assigned
                                  </span>
                                )
                              ) : (
                                <>
                                  <span className="font-semibold text-slate-900 dark:text-white">
                                    {visibleRooms.map((r, i) => (
                                      <React.Fragment key={i}>
                                        {i > 0 && <span className="text-slate-400 font-normal">, </span>}
                                        <span
                                          className={
                                            r.isAssigned
                                              ? undefined
                                              : 'text-amber-700 dark:text-amber-400 font-medium'
                                          }
                                        >
                                          {formatRoomDisplay(r, i === 0 || !r.isAssigned)}
                                        </span>
                                      </React.Fragment>
                                    ))}
                                  </span>

                                  {remainingRooms.length > 0 && (
                                    <>
                                      <button
                                        type="button"
                                        data-rooms-popover="trigger"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setOpenMenuId(null);
                                          if (isPopoverOpen) {
                                            setOpenRoomsPopoverId(null);
                                            setRoomsPopoverPos(null);
                                          } else {
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            const popoverWidth = 240;
                                            const left = Math.min(
                                              window.innerWidth - popoverWidth - 12,
                                              Math.max(8, rect.left)
                                            );
                                            const spaceBelow = window.innerHeight - rect.bottom;
                                            const estimatedHeight = Math.min(240, 44 + remainingRooms.length * 32);
                                            const top =
                                              spaceBelow < estimatedHeight + 12
                                                ? Math.max(8, rect.top - estimatedHeight - 6)
                                                : rect.bottom + 6;
                                            setRoomsPopoverPos({ top, left });
                                            setOpenRoomsPopoverId(booking.id);
                                          }
                                        }}
                                        aria-expanded={isPopoverOpen}
                                        aria-label={`Show ${remainingRooms.length} more rooms`}
                                        className={cn(
                                          'inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold transition-colors cursor-pointer border',
                                          isPopoverOpen
                                            ? 'bg-[#0B3D32] text-white border-[#0B3D32] dark:bg-emerald-600 dark:border-emerald-600'
                                            : 'bg-slate-100 text-[#0B3D32] border-slate-200 hover:bg-slate-200/80 dark:bg-slate-800 dark:text-emerald-400 dark:border-slate-700 dark:hover:bg-slate-700'
                                        )}
                                      >
                                        +{remainingRooms.length} more
                                      </button>

                                      {isPopoverOpen &&
                                        roomsPopoverPos &&
                                        typeof document !== 'undefined' &&
                                        createPortal(
                                          <div
                                            data-rooms-popover="panel"
                                            style={{ top: `${roomsPopoverPos.top}px`, left: `${roomsPopoverPos.left}px` }}
                                            onClick={(e) => e.stopPropagation()}
                                            className="fixed z-[9999] w-60 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl overflow-hidden text-left"
                                          >
                                            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-700/80 bg-slate-50/80 dark:bg-slate-900/50">
                                              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                                                Rooms ({roomsList.length} Total)
                                              </span>
                                              <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
                                                +{remainingRooms.length} more
                                              </span>
                                            </div>
                                            <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/60">
                                              {remainingRooms.map((rem, idx) => (
                                                <div
                                                  key={idx}
                                                  className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs"
                                                >
                                                  <span
                                                    className={
                                                      rem.isAssigned
                                                        ? 'font-semibold text-slate-800 dark:text-slate-100'
                                                        : 'font-medium text-amber-700 dark:text-amber-400'
                                                    }
                                                  >
                                                    {rem.isAssigned ? `Room ${rem.number}` : 'Not Assigned'}
                                                  </span>
                                                  {rem.type && (
                                                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[120px]">
                                                      {rem.type}
                                                    </span>
                                                  )}
                                                </div>
                                              ))}
                                            </div>
                                          </div>,
                                          document.body
                                        )}
                                    </>
                                  )}
                                </>
                              )}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60">
                        {new Date(booking.checkIn).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} –{' '}
                        {new Date(booking.checkOut).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60">
                        {booking.nights}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-normal text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800/60">
                        Rs. {financials.totalCharges.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono border-r border-slate-100 dark:border-slate-800/60">
                        <span
                          className={
                            financials.balanceDue > 0
                              ? 'font-medium text-rose-600 dark:text-rose-400'
                              : 'font-normal text-emerald-600 dark:text-emerald-400'
                          }
                        >
                          Rs. {Math.max(0, financials.balanceDue).toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap border-r border-slate-100 dark:border-slate-800/60">
                        {renderStatusBadge(booking.status)}
                      </td>
                      <td className="py-2.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* 1. Fixed-width Primary Action Slot: Check In / Check Out */}
                          <div className="w-[86px] h-[25px] shrink-0 flex items-center justify-center">
                            {booking.status === 'RESERVED' ? (
                              <button
                                type="button"
                                onClick={() => handleCheckInGuest(booking.id)}
                                className="w-full h-[25px] px-2 inline-flex items-center justify-center gap-1 rounded-[2px] bg-[#f39c12] hover:bg-[#e08e0b] text-white text-[11px] font-semibold transition-colors cursor-pointer shadow-2xs"
                                title="Check in guest today"
                              >
                                <DoorOpen className="w-3 h-3 shrink-0" />
                                <span>Check In</span>
                              </button>
                            ) : booking.status === 'CHECKED_IN' ||
                              booking.status === 'PARTIALLY_CHECKED_IN' ||
                              booking.status === 'PARTIALLY_CHECKED_OUT' ? (
                              <button
                                type="button"
                                onClick={() => handleCheckOutGuest(booking.id)}
                                className="w-full h-[25px] px-2 inline-flex items-center justify-center gap-1 rounded-[2px] bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition-colors cursor-pointer shadow-2xs"
                                title="Check out & settle"
                              >
                                <LogOut className="w-3 h-3 shrink-0" />
                                <span>Check Out</span>
                              </button>
                            ) : (
                              <span className="w-full h-[25px]" aria-hidden="true" />
                            )}
                          </div>

                          {/* 2. View Icon-Only Button (25px x 25px compact) */}
                          <Link
                            href={`/reservations/${booking.id}`}
                            className="w-[25px] h-[25px] shrink-0 inline-flex items-center justify-center rounded-[2px] bg-[#00c0ef] hover:bg-[#00acd6] text-white transition-colors cursor-pointer shadow-2xs"
                            title="View Details & Folio"
                            aria-label="View Details & Folio"
                          >
                            <Eye className="w-3 h-3" />
                          </Link>

                          {/* 3. More Dropdown Button */}
                          <div className="relative shrink-0">
                            <button
                              type="button"
                              data-action-menu="trigger"
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenRoomsPopoverId(null);
                                setRoomsPopoverPos(null);
                                if (openMenuId === booking.id) {
                                  setOpenMenuId(null);
                                  setMenuPos(null);
                                } else {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const menuWidth = 176;
                                  const left = Math.min(
                                    window.innerWidth - menuWidth - 12,
                                    Math.max(8, rect.right - menuWidth)
                                  );
                                  const spaceBelow = window.innerHeight - rect.bottom;
                                  const estimatedHeight = booking.status === 'RESERVED' ? 168 : 88;
                                  const top =
                                    spaceBelow < estimatedHeight + 12
                                      ? Math.max(8, rect.top - estimatedHeight - 4)
                                      : rect.bottom + 4;
                                  setMenuPos({ top, left });
                                  setOpenMenuId(booking.id);
                                }
                              }}
                              aria-expanded={openMenuId === booking.id}
                              className="h-[25px] px-2 inline-flex items-center justify-center gap-1 rounded-[2px] bg-[#3c8dbc] hover:bg-[#367fa9] text-white text-[11px] font-semibold transition-colors cursor-pointer shadow-2xs"
                              title="More actions"
                            >
                              <span>More</span>
                              <ChevronDown className="w-3 h-3 shrink-0" />
                            </button>

                            {openMenuId === booking.id &&
                              menuPos &&
                              typeof document !== 'undefined' &&
                              createPortal(
                                <div
                                  data-action-menu="panel"
                                  style={{ top: `${menuPos.top}px`, left: `${menuPos.left}px` }}
                                  className="fixed z-[9999] w-44 rounded-md border border-slate-200/90 bg-white dark:border-slate-700 dark:bg-slate-900 shadow-lg py-1.5 text-left text-xs"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setMenuPos(null);
                                      router.push(`/booking?bookingId=${booking.id}`);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 font-normal transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                                    <span>Edit Reservation</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setMenuPos(null);
                                      router.push(`/reservations/${booking.id}`);
                                      setTimeout(() => {
                                        if (typeof window !== 'undefined') window.print();
                                      }, 400);
                                    }}
                                    className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 font-normal transition-colors cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                                    <span>Print Confirmation</span>
                                  </button>
                                  {booking.status === 'RESERVED' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setMenuPos(null);
                                          handleMarkNoShow(booking.id);
                                        }}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/80 font-normal transition-colors cursor-pointer"
                                      >
                                        <UserX className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                                        <span>Mark as No-Show</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setMenuPos(null);
                                          handleCancelBooking(booking.id);
                                        }}
                                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-left text-rose-500 dark:text-rose-400 hover:bg-slate-50 dark:hover:bg-slate-800/80 font-normal transition-colors cursor-pointer"
                                      >
                                        <XCircle className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0" />
                                        <span>Cancel Reservation</span>
                                      </button>
                                    </>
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

                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan={12} className="py-12 text-center text-xs text-slate-400">
                      No room bookings found matching your selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* -----------------------------------------------------------------------
           ROOM BOOKING LIST: CARDS VIEW
           ----------------------------------------------------------------------- */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {paginatedBookings.map((booking) => {
            const financials = getBookingFinancials(booking);
            const isCheckedIn = booking.status === 'CHECKED_IN';
            const isReserved = booking.status === 'RESERVED';

            return (
              <div
                key={booking.id}
                className="rounded-[4px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/50 p-5 shadow-2xs flex flex-col justify-between hover:border-[#0B3D32] dark:hover:border-emerald-500 transition-all group"
              >
                <div className="space-y-4">
                  {/* Top Row: Guest Name (large) & Status Badge (top right, softer) */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <Link
                        href={`/reservations/${booking.id}`}
                        className="text-lg font-black text-slate-900 dark:text-white truncate block hover:text-[#0B3D32] dark:hover:text-emerald-400 transition-colors"
                      >
                        {booking.guest.firstName} {booking.guest.lastName}
                      </Link>
                      {booking.guest.vipTier === 'GOLD' && (
                        <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.2 rounded-[2px] bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                          GOLD VIP
                        </span>
                      )}
                      {booking.guest.vipTier === 'PLATINUM' && (
                        <span className="inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.2 rounded-[2px] bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800">
                          PLATINUM
                        </span>
                      )}
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                        {booking.guest.phone || '—'}
                      </p>
                    </div>

                    {/* Status Badge: top right, smaller, softer */}
                    <div className="shrink-0 mt-0.5">
                      <span className="inline-block px-2 py-0.5 rounded-[3px] text-[10px] font-medium border">
                        {booking.status === 'CHECKED_IN' && (
                          <span className="bg-emerald-50 text-emerald-800 border-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-900/50">
                            Checked In
                          </span>
                        )}
                        {booking.status === 'RESERVED' && (
                          <span className="bg-amber-50 text-amber-800 border-amber-100 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900/50">
                            Reserved
                          </span>
                        )}
                        {booking.status === 'CHECKED_OUT' && (
                          <span className="bg-slate-50 text-slate-600 border-slate-100 dark:bg-slate-800/30 dark:text-slate-300 dark:border-slate-700/50">
                            Checked Out
                          </span>
                        )}
                        {booking.status === 'CANCELLED' && (
                          <span className="bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-800/50">
                            Cancelled
                          </span>
                        )}
                        {booking.status === 'NO_SHOW' && (
                          <span className="bg-purple-50 text-purple-700 border-purple-100 dark:bg-purple-950/30 dark:text-purple-300 dark:border-purple-800/50">
                            No-Show
                          </span>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Room Details Section */}
                  <div className="pt-2 border-t border-slate-50 dark:border-slate-800/40 space-y-3">
                    {/* Combined Room + Floor on one line */}
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-semibold">
                        <DoorOpen className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                        <span className="text-slate-900 dark:text-slate-100 font-medium">
                          Room {booking.room.number} - {booking.room.type} ({booking.room.acType})
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 ml-1">
                          · {booking.room.floorLevel}
                        </span>
                      </div>
                    </div>

                    {/* Compressed Stay Dates */}
                    <div className="flex items-center gap-1.5 text-xs text-muted dark:text-muted">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="text-slate-700 dark:text-slate-300">
                        {new Date(booking.checkIn).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                        })} →{' '}
                        {new Date(booking.checkOut).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                        })}
                      </span>
                      <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 ml-auto">
                        ({booking.nights} {booking.nights === 1 ? 'Night' : 'Nights'})
                      </span>
                    </div>

                    {/* Balance Due / Paid Status */}
                    <div className="flex items-center justify-end text-xs border-t border-slate-50 dark:border-slate-800/40 pt-2">
                      {financials.balanceDue > 0 ? (
                        <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                          Due: Rs. {financials.balanceDue.toLocaleString()}
                        </span>
                      ) : (
                        <span className="inline-block px-1.5 py-0.2 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300">
                          Paid
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer Action: Dedicated Page Link + Quick Actions */}
                <div className="pt-4 mt-4 border-t border-slate-50 dark:border-slate-800/40 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/reservations/${booking.id}`}
                      className="inline-flex items-center justify-center w-7 h-7 rounded-[3px] bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-slate-700 cursor-pointer"
                      title="View booking folio & details"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </Link>
                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                      {booking.bookingCode}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Reserved Actions: Check In, No-Show, Cancel */}
                    {isReserved && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleCheckInGuest(booking.id)}
                          className="px-3 py-1.5 rounded-[3px] bg-[#0B3D32] hover:bg-[#093027] text-white text-xs font-bold transition-colors dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer flex items-center gap-1.5 shadow-2xs"
                          title="Check in guest today"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Check In</span>
                        </button>

                        <div className="relative">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuId(openMenuId === `card-${booking.id}` ? null : `card-${booking.id}`);
                            }}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-[3px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors cursor-pointer"
                            title="More options"
                          >
                            <MoreVertical className="w-3.5 h-3.5" />
                          </button>

                          {openMenuId === `card-${booking.id}` && (
                            <div
                              className="absolute right-0 bottom-full mb-1 z-30 w-38 rounded-[3px] border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-lg py-1 text-left text-xs divide-y divide-slate-100 dark:divide-slate-800/80"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  handleMarkNoShow(booking.id);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 font-semibold transition-colors"
                              >
                                <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                                <span>Mark No-Show</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  handleCancelBooking(booking.id);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold transition-colors"
                              >
                                <XCircle className="w-3.5 h-3.5 text-rose-500" />
                                <span>Cancel Booking</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* Checked In Actions: Check Out */}
                    {isCheckedIn && (
                      <button
                        type="button"
                        onClick={() => handleCheckOutGuest(booking.id)}
                        className="px-3 py-1.5 rounded-[3px] bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors dark:bg-emerald-600 dark:hover:bg-emerald-500 cursor-pointer flex items-center gap-1.5 shadow-2xs"
                        title="Check out & settle"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Check Out</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {filteredBookings.length === 0 && (
            <div className="col-span-full py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-[3px] space-y-3">
              <p>No room bookings found matching your selected filters.</p>
              <div>
                <Link
                  href="/booking?from=reservations"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[3px] bg-[#0B3D32] text-white text-xs font-bold hover:bg-[#093027] dark:bg-emerald-600 dark:hover:bg-emerald-500 transition-all shadow-2xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Book Now</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* -----------------------------------------------------------------------
          DATATABLES PAGINATION FOOTER
          ----------------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 pt-1 select-none">
        {/* Left side: Entries summary */}
        <div className="flex items-center gap-3 flex-wrap">
          <div>
            Showing{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {filteredBookings.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1}
            </strong>{' '}
            to{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              {Math.min(safeCurrentPage * pageSize, filteredBookings.length)}
            </strong>{' '}
            of{' '}
            <strong className="text-slate-800 dark:text-slate-200">{filteredBookings.length}</strong>{' '}
            entries
          </div>
        </div>

        {/* DataTables Prev / Page Numbers / Next */}
        {totalPages > 1 && (
          <div className="flex items-center gap-1.5 text-xs font-medium">
            <button
              type="button"
              disabled={safeCurrentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[3px] border border-slate-300 dark:border-border-default bg-white dark:bg-surface-card text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs font-medium"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            {Array.from({ length: totalPages }).map((_, idx) => {
              const pageNum = idx + 1;
              if (
                pageNum === 1 ||
                pageNum === totalPages ||
                (pageNum >= safeCurrentPage - 1 && pageNum <= safeCurrentPage + 1)
              ) {
                const isCurrent = pageNum === safeCurrentPage;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={cn(
                      'min-w-[28px] h-7 px-2 font-mono text-xs font-bold rounded-[3px] transition-colors cursor-pointer flex items-center justify-center shadow-2xs',
                      isCurrent
                        ? 'bg-[#0B3D32] text-white border border-[#0B3D32] dark:bg-emerald-700 dark:border-emerald-700'
                        : 'bg-white dark:bg-surface-card border border-slate-300 dark:border-border-default text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    )}
                  >
                    {pageNum}
                  </button>
                );
              }
              if (pageNum === safeCurrentPage - 2 || pageNum === safeCurrentPage + 2) {
                return (
                  <span key={pageNum} className="px-1 text-slate-400 select-none font-bold">
                    …
                  </span>
                );
              }
              return null;
            })}

            <button
              type="button"
              disabled={safeCurrentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[3px] border border-slate-300 dark:border-border-default bg-white dark:bg-surface-card text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs font-medium"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

    </div>
  );
}

export default function RoomBookingsPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full min-w-0 p-12 text-center text-xs text-slate-400 dark:text-slate-500">
          Loading Room Bookings...
        </div>
      }
    >
      <RoomBookingsContent />
    </Suspense>
  );
}
