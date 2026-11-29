'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Users,
  Search,
  Phone,
  Mail,
  Calendar,
  LogOut,
  Receipt,
  BedDouble,
  ChevronLeft,
  ChevronRight,
  X,
  Award,
  Plus,
  Eye,
  CreditCard,
  Utensils,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import {
  RoomBooking,
  loadBookingsFromStorage,
  getBookingFinancials,
  getRelativeDate,
} from '../reservations/reservationsData';
import { cn } from '@/lib/utils';

type InHouseTab = 'ALL' | 'DEPARTING_TODAY' | 'STAYOVER' | 'BALANCE_DUE' | 'VIP';

type SortField = 'sn' | 'room' | 'guest' | 'mobile' | 'dates' | 'roomFare' | 'diningFare' | 'due';
type SortOrder = 'asc' | 'desc';

export default function InHouseGuestsPage() {
  const [bookings, setBookings] = useState<RoomBooking[]>(() => loadBookingsFromStorage());
  const [activeTab, setActiveTab] = useState<InHouseTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedFolioBooking, setSelectedFolioBooking] = useState<RoomBooking | null>(null);
  const [sortField, setSortField] = useState<SortField>('sn');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  const todayStr = useMemo(() => getRelativeDate(0), []);

  useEffect(() => {
    const handleSync = () => {
      setBookings(loadBookingsFromStorage());
    };
    window.addEventListener('storage', handleSync);
    window.addEventListener('focus', handleSync);
    return () => {
      window.removeEventListener('storage', handleSync);
      window.removeEventListener('focus', handleSync);
    };
  }, []);

  const inHouseList = useMemo(() => {
    return bookings.filter((b) => b.status === 'CHECKED_IN');
  }, [bookings]);

  // Tab definitions (Box-type, no numbers)
  const tabs: { id: InHouseTab; label: string }[] = [
    { id: 'ALL', label: 'All' },
    { id: 'DEPARTING_TODAY', label: 'Departing Today' },
    { id: 'STAYOVER', label: 'Stayover' },
    { id: 'BALANCE_DUE', label: 'Balance Due' },
    { id: 'VIP', label: 'VIP Guests' },
  ];

  const filteredGuests = useMemo(() => {
    return inHouseList.filter((b) => {
      const fin = getBookingFinancials(b);
      const isDepartingToday = b.checkOut === todayStr;
      const isStayover = b.checkOut > todayStr;
      const hasBalance = fin.balanceDue > 0;
      const isVip = b.guest.vipTier && b.guest.vipTier !== 'STANDARD';

      // 1. Tab filter
      if (activeTab === 'DEPARTING_TODAY' && !isDepartingToday) return false;
      if (activeTab === 'STAYOVER' && !isStayover) return false;
      if (activeTab === 'BALANCE_DUE' && !hasBalance) return false;
      if (activeTab === 'VIP' && !isVip) return false;

      // 2. Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = `${b.guest.firstName} ${b.guest.lastName}`.toLowerCase().includes(q);
        const matchRoom = b.room.number.toLowerCase().includes(q);
        const matchPhone = b.guest.phone ? b.guest.phone.includes(q) : false;
        const matchEmail = b.guest.email ? b.guest.email.toLowerCase().includes(q) : false;
        const matchCode = b.bookingCode ? b.bookingCode.toLowerCase().includes(q) : false;
        const matchId = b.id.toLowerCase().includes(q);
        return matchName || matchRoom || matchPhone || matchEmail || matchCode || matchId;
      }
      return true;
    });
  }, [inHouseList, activeTab, todayStr, searchQuery]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const sortedGuests = useMemo(() => {
    const list = [...filteredGuests];
    list.sort((a, b) => {
      let valA: string | number = '';
      let valB: string | number = '';

      if (sortField === 'room') {
        valA = a.room.number;
        valB = b.room.number;
      } else if (sortField === 'guest') {
        valA = `${a.guest.firstName} ${a.guest.lastName}`.toLowerCase();
        valB = `${b.guest.firstName} ${b.guest.lastName}`.toLowerCase();
      } else if (sortField === 'mobile') {
        valA = a.guest.phone || '';
        valB = b.guest.phone || '';
      } else if (sortField === 'dates') {
        valA = a.checkIn;
        valB = b.checkIn;
      } else if (sortField === 'roomFare') {
        valA = getBookingFinancials(a).roomCharges;
        valB = getBookingFinancials(b).roomCharges;
      } else if (sortField === 'diningFare') {
        valA = getBookingFinancials(a).cafeTotal;
        valB = getBookingFinancials(b).cafeTotal;
      } else if (sortField === 'due') {
        valA = getBookingFinancials(a).balanceDue;
        valB = getBookingFinancials(b).balanceDue;
      } else {
        // sn: by index/id
        return 0;
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [filteredGuests, sortField, sortOrder]);

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(sortedGuests.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedGuests = useMemo(() => {
    const start = (safeCurrentPage - 1) * pageSize;
    return sortedGuests.slice(start, start + pageSize);
  }, [sortedGuests, safeCurrentPage, pageSize]);

  // Reset page when tab or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery]);

  return (
    <div className="space-y-3.5 w-full min-w-0 pb-12 select-none">
      {/* -----------------------------------------------------------------------
          TOP HEADER: Clean Title & Quick Actions (No filler description)
          ----------------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
            In-House Guests
          </h1>
        </div>
      </div>

      {/* -----------------------------------------------------------------------
          TABLE CARD: Controls Bar (Show Entries + Filter Tabs + Search) & Table
          Matching reference DataTables pattern
          ----------------------------------------------------------------------- */}
      <div className="rounded-[3px] border border-slate-300 dark:border-border-default bg-white dark:bg-surface-card overflow-hidden shadow-2xs">
        {/* Top Controls Bar */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-700 bg-[#FAFBFB] dark:bg-slate-900/60 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          {/* Left Controls: Show entries & Status Filter Tabs */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Show Entries */}
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <span className="font-medium text-xs">Show</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="h-[27px] px-2 border border-slate-300 dark:border-slate-700 rounded-[2px] bg-white dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#0B3D32] cursor-pointer shadow-2xs"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <span className="font-medium text-xs">entries</span>
            </div>

            <span className="text-slate-300 dark:text-slate-600 hidden sm:inline">|</span>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 flex-wrap">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      'px-2.5 py-1 text-xs font-semibold rounded-[2px] border transition-all cursor-pointer select-none whitespace-nowrap',
                      isActive
                        ? 'bg-[#0B3D32] text-white border-[#0B3D32] shadow-2xs font-bold dark:bg-emerald-700 dark:border-emerald-700'
                        : 'bg-white dark:bg-surface-card text-slate-700 dark:text-slate-300 border-slate-300 dark:border-border-default hover:bg-slate-50 dark:hover:bg-slate-800'
                    )}
                  >
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Side: Search Box */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <span className="text-slate-600 dark:text-slate-400 font-medium text-xs shrink-0">Search:</span>
            <div className="relative w-full md:w-56 shrink-0">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder=""
                className="w-full h-[27px] rounded-[2px] border border-slate-300 dark:border-border-default bg-white dark:bg-surface-card px-2.5 pr-7 text-xs font-medium text-slate-800 shadow-2xs focus:border-[#0B3D32] focus:outline-none focus:ring-1 focus:ring-[#0B3D32] dark:text-white dark:focus:border-emerald-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Main Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse whitespace-nowrap">
            <thead className="bg-[#F8F9FA] dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs select-none">
              <tr>
                <th
                  onClick={() => handleSort('sn')}
                  className="py-2.5 px-3 w-14 text-center border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>SN</span>
                    <span className="text-slate-400 text-[10px]">{sortField === 'sn' ? (sortOrder === 'asc' ? '▼' : '▲') : '⇅'}</span>
                  </div>
                </th>
                <th
                  onClick={() => handleSort('room')}
                  className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span>Room No</span>
                    <span className="text-slate-400 text-[10px]">{sortField === 'room' ? (sortOrder === 'asc' ? '▼' : '▲') : '⇅'}</span>
                  </div>
                </th>
                <th
                  onClick={() => handleSort('guest')}
                  className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span>Customer Name</span>
                    <span className="text-slate-400 text-[10px]">{sortField === 'guest' ? (sortOrder === 'asc' ? '▼' : '▲') : '⇅'}</span>
                  </div>
                </th>
                <th
                  onClick={() => handleSort('mobile')}
                  className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span>Mobile No</span>
                    <span className="text-slate-400 text-[10px]">{sortField === 'mobile' ? (sortOrder === 'asc' ? '▼' : '▲') : '⇅'}</span>
                  </div>
                </th>
                <th
                  onClick={() => handleSort('dates')}
                  className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span>Dates &amp; Stay</span>
                    <span className="text-slate-400 text-[10px]">{sortField === 'dates' ? (sortOrder === 'asc' ? '▼' : '▲') : '⇅'}</span>
                  </div>
                </th>
                <th
                  onClick={() => handleSort('roomFare')}
                  className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors text-right"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Room Fare</span>
                    <span className="text-slate-400 text-[10px]">{sortField === 'roomFare' ? (sortOrder === 'asc' ? '▼' : '▲') : '⇅'}</span>
                  </div>
                </th>
                <th
                  onClick={() => handleSort('diningFare')}
                  className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors text-right"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Dining Fare</span>
                    <span className="text-slate-400 text-[10px]">{sortField === 'diningFare' ? (sortOrder === 'asc' ? '▼' : '▲') : '⇅'}</span>
                  </div>
                </th>
                <th
                  onClick={() => handleSort('due')}
                  className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span>Due / Balance</span>
                    <span className="text-slate-400 text-[10px]">{sortField === 'due' ? (sortOrder === 'asc' ? '▼' : '▲') : '⇅'}</span>
                  </div>
                </th>
                <th className="py-2.5 px-3 text-right w-44">Action</th>
              </tr>
            </thead>
            <tbody className="text-slate-700 dark:text-slate-200">
              {sortedGuests.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400 dark:text-slate-500 font-medium">
                    No in-house guests found matching your search or filters.
                  </td>
                </tr>
              ) : (
                paginatedGuests.map((b, idx) => {
                  const fin = getBookingFinancials(b);

                  return (
                    <tr
                      key={b.id}
                      className="bg-white even:bg-[#F9FAFB] dark:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-[#F1F5F9] dark:hover:bg-slate-800/70 transition-colors border-b border-slate-200 dark:border-slate-700/60"
                    >
                      {/* SN */}
                      <td className="py-2.5 px-3 text-center font-mono text-xs text-slate-600 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700/60">
                        {(safeCurrentPage - 1) * pageSize + idx + 1}
                      </td>

                      {/* Room No (Clean text - no box badges) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700/60 font-medium text-slate-900 dark:text-white text-xs">
                        Room {b.room.number}
                      </td>

                      {/* Customer Name (Clean text - no VIP box) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700/60 font-medium text-slate-900 dark:text-white text-xs">
                        {b.guest.firstName} {b.guest.lastName}
                      </td>

                      {/* Mobile No (Clean plain text) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700/60 font-mono text-slate-700 dark:text-slate-300 text-xs">
                        {b.guest.phone || '—'}
                      </td>

                      {/* Dates & Stay (Clean plain text) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 text-xs font-mono">
                        {b.checkIn} to {b.checkOut}
                      </td>

                      {/* Room Fare */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700/60 font-mono text-slate-800 dark:text-slate-200 text-xs text-right whitespace-nowrap">
                        {fin.roomCharges.toFixed(2)}
                      </td>

                      {/* Dining Fare */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700/60 font-mono text-slate-800 dark:text-slate-200 text-xs text-right whitespace-nowrap">
                        {fin.cafeTotal.toFixed(2)}
                      </td>

                      {/* Due / Balance matching screenshot (e.g. 0.00 / 240.00) */}
                      <td className="py-2.5 px-3.5 border-r border-slate-200 dark:border-slate-700/60 font-mono text-xs whitespace-nowrap">
                        <span className={cn('font-bold', fin.balanceDue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-[#0F5132] dark:text-emerald-400')}>
                          {fin.balanceDue.toFixed(2)}
                        </span>
                        <span className="text-slate-400 mx-1.5 font-normal">/</span>
                        <span className="font-bold text-[#0F5132] dark:text-emerald-400">
                          {fin.totalCharges.toFixed(2)}
                        </span>
                      </td>

                      {/* Action */}
                      <td className="py-2.5 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/reservations/${b.id}?tab=folio&from=in-house`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#0284c7] hover:bg-[#0369a1] text-white font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
                          >
                            <Receipt className="w-3 h-3" />
                            <span>Folio</span>
                          </Link>

                          <Link
                            href={`/checkout?bookingId=${b.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#f59e0b] hover:bg-[#d97706] text-white font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
                          >
                            <LogOut className="w-3 h-3" />
                            <span>Check-Out</span>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* -----------------------------------------------------------------------
          DATATABLES PAGINATION FOOTER
          Left: Showing X to Y of Z entries
          Right: [< Previous] [1] [2] [Next >]
          ----------------------------------------------------------------------- */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400 pt-1 select-none">
        {/* Left side: Entries summary */}
        <div>
          Showing{' '}
          <strong className="text-slate-800 dark:text-slate-200">
            {sortedGuests.length === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1}
          </strong>{' '}
          to{' '}
          <strong className="text-slate-800 dark:text-slate-200">
            {Math.min(safeCurrentPage * pageSize, sortedGuests.length)}
          </strong>{' '}
          of{' '}
          <strong className="text-slate-800 dark:text-slate-200">{sortedGuests.length}</strong>{' '}
          entries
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
