// Shared types, mock data, and storage helpers for Room Reservations

export function getRelativeDate(offsetDays: number = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface CafeOrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  total: number;
}

export interface CafeOrder {
  id: string;
  orderNumber: string;
  timestamp: string;
  status: 'DELIVERED' | 'PREPARING' | 'BILLED';
  items: CafeOrderItem[];
  subtotal: number;
}

export interface PaymentEntry {
  id: string;
  receiptNo: string;
  date: string;
  amount: number;
  method: 'CASH' | 'CARD' | 'UPI_QR' | 'ESEWA_KHALTI' | 'BANK_TRANSFER' | 'CHEQUE' | 'OTHER';
  type: 'ADVANCE' | 'PARTIAL' | 'SETTLEMENT';
  notes?: string;
  // Separation of Bill Responsibility vs Actual Payer
  receivedFrom?: 'COMPANY' | 'GUEST_EMPLOYEE' | 'OTHER';
  payerName?: string;
  allocatedTo?: 'COMPANY_ACCOUNT' | 'GUEST_FOLIO';
  transactionReference?: string;
  recordedBy?: string;
}

export interface PastBookingRecord {
  bookingCode: string;
  roomNumber: string;
  roomType: string;
  dates: string;
  amount: number;
  status: string;
}

export interface AccompanyingGuest {
  id?: string;
  name: string;
  age?: number | string;
  gender?: string;
  relation?: string;
  idNumber?: string;
}

// Registered Guest Interface for search/autocomplete across Front Desk and Booking
export interface RegisteredGuest {
  id: string;
  code?: string;
  title?: string;
  firstName?: string;
  lastName?: string;
  name: string;
  phone: string;
  email?: string;
  country?: string;
  countryId?: string;
  nationality?: string;
  address?: string;
  city?: string;
  idType?: string;
  idNumber?: string;
  vipTier?: string;
  gender?: string;
}

export const DEFAULT_GUESTS: RegisteredGuest[] = [
  { id: 'gst-944', code: 'P944', title: 'Dr.', firstName: 'Abhishek', lastName: 'G', name: 'Dr. Abhishek G', phone: '9898777777', email: 'r@mai.com', country: 'India', gender: 'M', vipTier: 'VIP' },
  { id: 'gst-1108', code: 'P1108', title: 'Miss', firstName: 'Kate', lastName: 'T', name: 'Miss Kate T', phone: '54566486', email: 'kate.t@gmail.com', country: 'United Kingdom', gender: 'F', vipTier: 'PLATINUM' },
  { id: 'gst-1388', code: 'P1388', title: 'Mr.', firstName: 'Adarsh', lastName: 'Nair', name: 'Mr. Adarsh Nair', phone: '+94456789088', email: 'rahul@gmail.com', country: 'Australia', gender: 'M', vipTier: 'GOLD' },
  { id: 'gst-1395', code: 'P1395', title: 'Mr.', firstName: 'Rahul', lastName: 'Pratap', name: 'Mr. Rahul Pratap', phone: '+94456789088', email: 'AmalunaResorts@gm', country: 'Sri Lanka', gender: 'M', vipTier: 'SILVER' },
  { id: 'gst-1399', code: 'P1399', title: 'Mr.', firstName: 'Mohamed', lastName: 'Ali', name: 'Mr. Mohamed Ali', phone: '+94456789088', email: 'rahul@gmail.com', country: 'India', gender: 'M', vipTier: 'MEMBER' },
  { id: 'gst-101', code: 'P101', title: 'Mr.', firstName: 'Ram', lastName: 'Sharma', name: 'Ram Sharma', phone: '+977 9841234567', email: 'ram.sharma@gmail.com', country: 'Nepal', address: 'New Baneshwor, Ward 10', city: 'Kathmandu', idType: 'Citizenship', idNumber: '27-01-72-0451', gender: 'M', vipTier: 'GOLD' },
  { id: 'gst-102', code: 'P102', title: 'Ms.', firstName: 'Priya', lastName: 'Sharma', name: 'Priya Sharma', phone: '+977 9801987654', email: 'priya.sharma@nepalcorp.com', country: 'Nepal', address: 'Jhamsikhel, Lalitpur', city: 'Lalitpur', idType: 'National ID', idNumber: '102-4589-99', gender: 'F', vipTier: 'PLATINUM' },
  { id: 'gst-103', code: 'P103', title: 'Mr.', firstName: 'Bikash', lastName: 'Gurung', name: 'Bikash Gurung', phone: '+977 9856012345', email: 'bikash.gurung@outlook.com', country: 'Nepal', address: 'Lakeside 6, Pokhara', city: 'Pokhara', idType: 'Driving License', idNumber: 'DL-06-88741', gender: 'M', vipTier: 'SILVER' },
  { id: 'gst-104', code: 'P104', title: 'Mr.', firstName: 'Siddharth', lastName: 'Shrestha', name: 'Siddharth Shrestha', phone: '+977 9813245678', email: 'siddharth@shresthait.com', country: 'Nepal', address: 'New Road, Kathmandu', city: 'Kathmandu', idType: 'Citizenship', idNumber: '27-02-74-8841', gender: 'M', vipTier: 'MEMBER' },
  { id: 'gst-105', code: 'P105', title: 'Mr.', firstName: 'Aarav', lastName: 'Karki', name: 'Aarav Karki', phone: '+977 9841214567', email: 'aarav.karki@gmail.com', country: 'Nepal', address: 'Maharajgunj, Ward 3', city: 'Kathmandu', idType: 'Passport', idNumber: 'PP-9901452', gender: 'M', vipTier: 'VIP' },
];

export interface RoomOccupant {
  id: string;
  fullName: string;
  phone?: string;
  nationality?: string;
  idType?: string;
  idNumber?: string;
  idDocumentImage?: string;
  notes?: string;
}

export interface BookingRoomAllocation {
  id?: string;
  number?: string;
  roomNumber?: string;
  type?: string;
  roomType?: string;
  acType?: 'AC' | 'Non-AC' | string;
  bedType?: string;
  floorLevel?: string;
  pricePerNight?: number;
  status?: 'RESERVED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
  expectedCheckIn?: string;
  expectedCheckOut?: string;
  actualCheckInAt?: string;
  actualCheckOutAt?: string;
  adults?: number;
  children?: number;
  occupants?: RoomOccupant[];
  folioResponsibility?: 'COMPANY' | 'GUEST';
}

export interface FolioLineItemDetail {
  name: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  meta?: string;
}

export interface FolioChargeEntry {
  id: string;
  externalTransactionId?: string; // Idempotency key for POS / Laundry / Spa / future depts
  timestamp: string;
  description: string;
  department: string; // Dynamic: e.g. 'Room', 'Restaurant', 'Room Service', 'Laundry', 'Spa & Massage', etc.
  referenceNumber: string;
  roomNumber: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  subtotal?: number;
  discount?: number;
  tax?: number;
  serviceCharge?: number;
  items?: FolioLineItemDetail[];
  status: 'PENDING' | 'POSTED' | 'VOIDED' | 'REFUNDED';
  responsibility?: 'COMPANY' | 'GUEST';
  billedBy?: string;
  sourceModule?: string;
  voidReason?: string;
}

export interface ReservationActivityEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  reference?: string;
  description: string;
}

export interface RoomBooking {
  id: string;
  bookingCode: string; // e.g. BK-1001
  status:
    | 'CHECKED_IN'
    | 'PARTIALLY_CHECKED_IN'
    | 'RESERVED'
    | 'PARTIALLY_CHECKED_OUT'
    | 'CHECKED_OUT'
    | 'CANCELLED'
    | 'NO_SHOW';
  guest: {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    address: string;
    idType: string;
    idNumber: string;
    country: string;
    countryId?: string;
    nationality?: string;
    vipTier: 'STANDARD' | 'SILVER' | 'GOLD' | 'PLATINUM';
    // Extended KYC & verification fields
    idIssueDate?: string;
    idExpiryDate?: string;
    idIssuePlace?: string;
    idDocumentImage?: string;
    idDocumentImages?: string[];
    city?: string;
    state?: string;
    postalCode?: string;
    purposeOfVisit?: string;
    arrivedFrom?: string;
    proceedingTo?: string;
    vehicleNumber?: string;
    accompanyingGuests?: AccompanyingGuest[];
  };
  room: {
    id: string;
    number: string;
    type: string;
    acType: 'AC' | 'Non-AC';
    bedType: string;
    floorLevel: string;
    pricePerNight: number;
  };
  rooms?: BookingRoomAllocation[];
  folioEntries?: FolioChargeEntry[];
  activityHistory?: ReservationActivityEntry[];
  actualCheckInAt?: string;
  actualCheckOutAt?: string;
  taxesAmount?: number;
  discountsAmount?: number;
  bookingDate?: string; // YYYY-MM-DD
  checkIn: string; // YYYY-MM-DD
  checkOut: string; // YYYY-MM-DD
  nights: number;
  roomCharges: number;
  cafeOrders: CafeOrder[];
  payments: PaymentEntry[];
  bookingHistory: PastBookingRecord[];
  notes?: string;
  specialRequests?: string;
  // Extended Check-in physical allocation fields
  keyCardNumber?: string;
  keyCardsIssued?: number;
  luggageCount?: number;
  luggageTag?: string;
  checkInTime?: string;
  securityDeposit?: number;
  bookingAgent?: string;
  bookingSource?: 'DIRECT_WALKIN' | 'DIRECT' | 'WALK_IN' | 'CORPORATE' | 'TRAVEL_AGENT' | 'GROUP' | 'INDIVIDUAL_REFERRAL' | 'OTA' | 'OTHER';
  partnerId?: string;
  partnerCode?: string;
  partnerName?: string;
  partnerType?: 'CORPORATE' | 'TRAVEL_AGENT' | 'GROUP' | 'INDIVIDUAL_REFERRAL';
  paymentResponsibility?: 'COMPANY_PAYS' | 'GUEST_PAYS' | 'SPLIT' | 'COMPANY_ACCOUNT' | 'GUEST_DIRECT' | 'SPLIT_BILLING';
  billingArrangement?: 'COMPANY_ACCOUNT' | 'GUEST_DIRECT' | 'SPLIT_BILLING' | 'COMPANY_PAYS' | 'GUEST_PAYS' | 'SPLIT';
  splitCompanyAmount?: number;
  splitGuestAmount?: number;
  negotiatedRate?: number;
  calculatedCommission?: number;
  // Membership & Stacking Audit Fields
  guestMembershipTier?: string;
  isMembershipDiscountApplied?: boolean;
  membershipDiscountPercent?: number;
  membershipDiscountAmount?: number;
  corporateDiscountPercent?: number;
  corporateDiscountAmount?: number;
  discountStackingPolicy?: string;
  discountAppliedBy?: string;
  discountAppliedAt?: string;
}

export interface AvailableRoomOption {
  id: string;
  number: string;
  type: string;
  acType: 'AC' | 'Non-AC';
  bedType: string;
  floorLevel: string;
  pricePerNight: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'DIRTY' | 'MAINTENANCE';
  cleaningStatus: 'CLEAN' | 'DIRTY' | 'IN_CLEANING';
  capacity?: number;
  maxAdults?: number;
  maxChildren?: number;
}

export interface CancellationRecord {
  id: string;
  bookingCode: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  roomNumber: string;
  roomType: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  cancelledAt: string;
  reason: string;
  originalAmount: number;
  depositPaid: number;
  refundStatus: 'FULL_REFUND' | 'PARTIAL_REFUND' | 'NO_REFUND' | 'NO_DEPOSIT';
  refundAmount: number;
  notes?: string;
}


export const AVAILABLE_ROOMS_CATALOG: AvailableRoomOption[] = [
  { id: '748e33547b6b42178a3a4d991591fd25', number: '101', type: 'Deluxe Garden Suite', acType: 'AC', bedType: 'King Bed', floorLevel: '1st Floor', pricePerNight: 3500, capacity: 2, maxAdults: 2, maxChildren: 1, status: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: '0b7a5291976f467092670071dcf3a6e5', number: '102', type: 'Deluxe Garden Suite', acType: 'AC', bedType: 'King Bed', floorLevel: '1st Floor', pricePerNight: 3500, capacity: 2, maxAdults: 2, maxChildren: 1, status: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: 'fcb2247532e248aa9d7544fca47856e8', number: '103', type: 'Standard Twin Room', acType: 'Non-AC', bedType: '2 Queen Beds', floorLevel: '1st Floor', pricePerNight: 2400, capacity: 4, maxAdults: 4, maxChildren: 2, status: 'AVAILABLE', cleaningStatus: 'DIRTY' },
  { id: '6835a95a55a94faab412da5f0afcf43f', number: '104', type: 'Standard Twin Room', acType: 'Non-AC', bedType: '2 Queen Beds', floorLevel: '1st Floor', pricePerNight: 2400, capacity: 4, maxAdults: 4, maxChildren: 2, status: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: '639d7e4058aa42b8b162e2a61a2f8b54', number: '105', type: 'Deluxe Garden Suite', acType: 'AC', bedType: 'King Bed', floorLevel: '1st Floor', pricePerNight: 3500, capacity: 2, maxAdults: 2, maxChildren: 1, status: 'MAINTENANCE', cleaningStatus: 'DIRTY' },
  { id: 'e7f73a6dcffc4309bf743d331fa0fa87', number: '201', type: 'Executive Ocean Suite', acType: 'AC', bedType: 'Super King Bed', floorLevel: '2nd Floor', pricePerNight: 4900, capacity: 2, maxAdults: 2, maxChildren: 1, status: 'OCCUPIED', cleaningStatus: 'CLEAN' },
  { id: '18a4eeb348c44a5f81ad82facda7be34', number: '202', type: 'Executive Ocean Suite', acType: 'AC', bedType: 'Super King Bed', floorLevel: '2nd Floor', pricePerNight: 4900, capacity: 2, maxAdults: 2, maxChildren: 1, status: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: 'ddeeb358d00d4433b6f0870e0da8bf80', number: '203', type: 'Executive Ocean Suite', acType: 'AC', bedType: 'King Bed', floorLevel: '2nd Floor', pricePerNight: 4900, capacity: 2, maxAdults: 2, maxChildren: 1, status: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: '600ee80d872e4f8e87ff34f6a11fde47', number: '204', type: 'Executive Ocean Suite', acType: 'AC', bedType: 'King Bed', floorLevel: '2nd Floor', pricePerNight: 4900, capacity: 2, maxAdults: 2, maxChildren: 1, status: 'AVAILABLE', cleaningStatus: 'CLEAN' },
  { id: '6ac773799a3747ff8f99363d3c813462', number: '205', type: 'Executive Ocean Suite', acType: 'AC', bedType: 'King Bed', floorLevel: '2nd Floor', pricePerNight: 4900, capacity: 2, maxAdults: 2, maxChildren: 1, status: 'MAINTENANCE', cleaningStatus: 'DIRTY' },
];

export const CAFE_MENU_ITEMS = [
  { id: 'm-1', name: 'Chicken Steam Momo', price: 250 },
  { id: 'm-2', name: 'Veg Fried Momo', price: 200 },
  { id: 'm-3', name: 'Fresh Masala Tea', price: 80 },
  { id: 'm-4', name: 'Americano Coffee', price: 120 },
  { id: 'm-5', name: 'Club Chicken Sandwich', price: 300 },
  { id: 'm-6', name: 'Crispy French Fries', price: 190 },
  { id: 'm-7', name: 'Chicken Pizza 9"', price: 450 },
  { id: 'm-8', name: 'Fresh Lime Soda', price: 110 },
];

export const RESERVATIONS_STORAGE_KEY = 'hotel_room_bookings_list';
export const CANCELLATIONS_STORAGE_KEY = 'hotel_cancellations_list';

export function resetBookingsToInitial(): RoomBooking[] {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(RESERVATIONS_STORAGE_KEY);
    localStorage.removeItem(CANCELLATIONS_STORAGE_KEY);
    localStorage.removeItem('hotel_pms_bookings_v2');
  }
  return [];
}

export function clearAllBookings(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(RESERVATIONS_STORAGE_KEY);
  localStorage.removeItem(CANCELLATIONS_STORAGE_KEY);
  localStorage.removeItem('hotel_pms_bookings_v2');
  localStorage.removeItem('hotel_rooms_setup_v2');
}

const MULTI_ROOM_SAMPLE_SEED_KEY = 'hotel_multi_room_sample_seeded_v1';

function createMultiRoomSampleBooking(): RoomBooking {
  const today = getRelativeDate(0);
  return {
    id: 'bk-multi-rooms-sample',
    bookingCode: 'BK-2045',
    status: 'PARTIALLY_CHECKED_IN',
    guest: {
      id: 'gst-102',
      firstName: 'Priya',
      lastName: 'Sharma',
      phone: '+977 9801987654',
      email: 'priya.sharma@nepalcorp.com',
      address: 'Jhamsikhel, Lalitpur',
      idType: 'National ID',
      idNumber: '102-4589-99',
      country: 'Nepal',
      nationality: 'Nepali',
      vipTier: 'PLATINUM',
    },
    room: {
      id: '748e33547b6b42178a3a4d991591fd25',
      number: '101',
      type: 'Deluxe Garden Suite',
      acType: 'AC',
      bedType: 'King Bed',
      floorLevel: '1st Floor',
      pricePerNight: 3500,
    },
    rooms: [
      {
        id: '748e33547b6b42178a3a4d991591fd25',
        number: '101',
        type: 'Deluxe Garden Suite',
        acType: 'AC',
        bedType: 'King Bed',
        floorLevel: '1st Floor',
        pricePerNight: 3500,
        status: 'CHECKED_IN',
        actualCheckInAt: `${today} 11:30`,
        adults: 2,
        children: 0,
        folioResponsibility: 'COMPANY',
        occupants: [
          {
            id: 'occ-101-1',
            fullName: 'Rohan Adhikari',
            phone: '+977 9841001122',
            nationality: 'Nepali',
            idType: 'Citizenship',
            idNumber: '27-01-75-1102',
          },
        ],
      },
      {
        id: '0b7a5291976f467092670071dcf3a6e5',
        number: '102',
        type: 'Deluxe Garden Suite',
        acType: 'AC',
        bedType: 'King Bed',
        floorLevel: '1st Floor',
        pricePerNight: 3500,
        status: 'CHECKED_IN',
        actualCheckInAt: `${today} 11:45`,
        adults: 1,
        children: 0,
        folioResponsibility: 'COMPANY',
        occupants: [
          {
            id: 'occ-102-1',
            fullName: 'Sita Poudel',
            phone: '+977 9802233445',
            nationality: 'Nepali',
            idType: 'Passport',
            idNumber: 'PP-554210',
          },
        ],
      },
      {
        id: 'e7f73a6dcffc4309bf743d331fa0fa87',
        number: '201',
        type: 'Executive Ocean Suite',
        acType: 'AC',
        bedType: 'Super King Bed',
        floorLevel: '2nd Floor',
        pricePerNight: 4900,
        status: 'RESERVED',
        adults: 2,
        children: 1,
        folioResponsibility: 'COMPANY',
        occupants: [
          {
            id: 'occ-201-1',
            fullName: 'Kiran Thapa',
            phone: '+977 9851122334',
            nationality: 'Nepali',
            idType: 'National ID',
            idNumber: 'NID-88412',
          },
        ],
      },
      {
        number: '202',
        type: 'Executive Ocean Suite',
        acType: 'AC',
        bedType: 'Super King Bed',
        floorLevel: '2nd Floor',
        pricePerNight: 4900,
        status: 'RESERVED',
        adults: 1,
        children: 0,
        folioResponsibility: 'COMPANY',
        occupants: [],
      },
      {
        number: '301',
        type: 'Presidential Pool Villa',
        acType: 'AC',
        bedType: 'King Bed',
        floorLevel: '3rd Floor',
        pricePerNight: 7500,
        status: 'RESERVED',
        adults: 2,
        children: 0,
        folioResponsibility: 'COMPANY',
        occupants: [],
      },
    ],
    folioEntries: [
      {
        id: 'folio-pos-2045-1',
        externalTransactionId: 'POS-ORD-401',
        timestamp: `${today} 13:15`,
        description: 'Restaurant Order · 3 Items',
        department: 'Restaurant',
        referenceNumber: 'ORD-401',
        roomNumber: '101',
        quantity: 3,
        unitPrice: 0,
        subtotal: 2250,
        tax: 250,
        amount: 2500,
        items: [
          { name: 'Executive Thali Set', quantity: 2, unitPrice: 850, amount: 1700 },
          { name: 'Double Espresso', quantity: 2, unitPrice: 275, amount: 550 },
        ],
        status: 'POSTED',
        responsibility: 'GUEST',
        billedBy: 'Restaurant POS',
        sourceModule: 'RESTAURANT_POS',
      },
      {
        id: 'folio-lnd-2045-1',
        externalTransactionId: 'LND-108',
        timestamp: `${today} 15:00`,
        description: 'Laundry Service · 2 Items',
        department: 'Laundry',
        referenceNumber: 'LND-108',
        roomNumber: '102',
        quantity: 2,
        unitPrice: 350,
        subtotal: 700,
        amount: 700,
        items: [
          { name: 'Shirt Washing & Ironing', quantity: 1, unitPrice: 250, amount: 250 },
          { name: 'Suit Express Pressing', quantity: 1, unitPrice: 450, amount: 450 },
        ],
        status: 'PENDING',
        responsibility: 'GUEST',
        billedBy: 'Laundry Desk',
        sourceModule: 'LAUNDRY',
      },
      {
        id: 'folio-spa-2045-1',
        externalTransactionId: 'SPA-209',
        timestamp: `${today} 16:30`,
        description: 'Spa Service · Himalayan Deep Tissue Massage',
        department: 'Spa & Massage',
        referenceNumber: 'SPA-209',
        roomNumber: '101',
        quantity: 1,
        unitPrice: 2200,
        subtotal: 2200,
        amount: 2200,
        items: [
          { name: 'Himalayan Deep Tissue Massage', quantity: 1, unitPrice: 2200, amount: 2200, meta: '60 mins' },
        ],
        status: 'POSTED',
        responsibility: 'GUEST',
        billedBy: 'Zenith Spa',
        sourceModule: 'SPA',
      },
    ],
    activityHistory: [
      {
        id: 'act-2045-1',
        timestamp: `${today} 09:10`,
        actor: 'Front Desk',
        action: 'Reservation Created',
        reference: 'BK-2045',
        description: 'Corporate group booking created for Nepal Corp Group (5 rooms).',
      },
      {
        id: 'act-2045-2',
        timestamp: `${today} 11:30`,
        actor: 'Front Desk',
        action: 'Room Checked In',
        reference: 'Room 101',
        description: 'Rohan Adhikari checked into Room 101.',
      },
      {
        id: 'act-2045-3',
        timestamp: `${today} 11:45`,
        actor: 'Front Desk',
        action: 'Room Checked In',
        reference: 'Room 102',
        description: 'Sita Poudel checked into Room 102.',
      },
      {
        id: 'act-2045-4',
        timestamp: `${today} 13:15`,
        actor: 'Restaurant POS',
        action: 'Charge Posted',
        reference: 'ORD-401',
        description: 'Posted Rs. 2,500 Restaurant charge to Room 101.',
      },
    ],
    bookingDate: today,
    checkIn: getRelativeDate(1),
    checkOut: getRelativeDate(3),
    actualCheckInAt: `${today} 11:30`,
    nights: 2,
    roomCharges: 35000,
    cafeOrders: [],
    payments: [
      {
        id: 'pay-multi-1',
        receiptNo: 'RCP-2045',
        date: today,
        amount: 15000,
        method: 'BANK_TRANSFER',
        type: 'ADVANCE',
        receivedFrom: 'COMPANY',
        payerName: 'Nepal Corp Group',
        allocatedTo: 'COMPANY_ACCOUNT',
        recordedBy: 'Front Desk',
        notes: 'Group advance deposit',
      },
    ],
    bookingHistory: [],
    bookingSource: 'CORPORATE',
    partnerName: 'Nepal Corp Group',
    partnerType: 'CORPORATE',
    billingArrangement: 'SPLIT_BILLING',
    paymentResponsibility: 'SPLIT',
    notes: 'Corporate group stay — 5 rooms (Company pays accommodation; guests settle personal F&B/Spa).',
  };
}

export function loadBookingsFromStorage(): RoomBooking[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RESERVATIONS_STORAGE_KEY);
    const alreadySeeded = localStorage.getItem(MULTI_ROOM_SAMPLE_SEED_KEY) === '1';

    if (raw) {
      const parsed: RoomBooking[] = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        if (!alreadySeeded && !parsed.some((b) => b.id === 'bk-multi-rooms-sample')) {
          const withSample = [createMultiRoomSampleBooking(), ...parsed];
          localStorage.setItem(RESERVATIONS_STORAGE_KEY, JSON.stringify(withSample));
          localStorage.setItem(MULTI_ROOM_SAMPLE_SEED_KEY, '1');
          return withSample;
        }
        return parsed;
      }
    }

    if (!alreadySeeded) {
      const initial = [createMultiRoomSampleBooking()];
      localStorage.setItem(RESERVATIONS_STORAGE_KEY, JSON.stringify(initial));
      localStorage.setItem(MULTI_ROOM_SAMPLE_SEED_KEY, '1');
      return initial;
    }
  } catch (err) {
    console.warn('Failed to parse bookings from localStorage', err);
  }
  return [];
}

export function saveBookingsToStorage(bookings: RoomBooking[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(RESERVATIONS_STORAGE_KEY, JSON.stringify(bookings));
  } catch (err) {
    console.warn('Failed to save bookings to localStorage', err);
  }
}

export function performCheckIn(
  bookings: RoomBooking[],
  bookingId: string,
  params?: {
    assignedRoomId?: string;
    depositAmount?: number;
    paymentMethod?: 'CASH' | 'CARD' | 'UPI_QR' | 'ESEWA_KHALTI' | 'BANK_TRANSFER';
    verifiedGuest?: Partial<RoomBooking['guest']>;
    keyCardNumber?: string;
    keyCardsIssued?: number;
    luggageCount?: number;
    luggageTag?: string;
    checkInTime?: string;
    securityDeposit?: number;
    notes?: string;
  }
): { updatedBookings: RoomBooking[]; checkedInBooking: RoomBooking | undefined } {
  let checkedIn: RoomBooking | undefined;

  const next = bookings.map((b) => {
    if (b.id !== bookingId) return b;

    let targetRoom = b.room;
    if (params?.assignedRoomId) {
      const foundCatalog = AVAILABLE_ROOMS_CATALOG.find((r) => r.id === params.assignedRoomId);
      if (foundCatalog) {
        targetRoom = {
          id: foundCatalog.id,
          number: foundCatalog.number,
          type: foundCatalog.type,
          acType: foundCatalog.acType,
          bedType: foundCatalog.bedType,
          floorLevel: foundCatalog.floorLevel,
          pricePerNight: foundCatalog.pricePerNight,
        };
      }
    }

    const newPayments = [...(b.payments || [])];
    if (params?.depositAmount && params.depositAmount > 0) {
      newPayments.push({
        id: `pay-${Date.now()}`,
        receiptNo: `REC-${b.bookingCode}-CHK`,
        date: 'Today, Check-in Payment',
        amount: params.depositAmount,
        method: params.paymentMethod || 'CASH',
        type: 'ADVANCE',
        notes: params.securityDeposit && params.securityDeposit > 0
          ? `Check-in deposit & security collected: Rs. ${params.depositAmount}`
          : 'Payment received during Front Desk check-in',
      });
    }

    const updated: RoomBooking = {
      ...b,
      status: 'CHECKED_IN',
      room: targetRoom,
      guest: {
        ...b.guest,
        ...(params?.verifiedGuest || {}),
      },
      payments: newPayments,
      keyCardNumber: params?.keyCardNumber || b.keyCardNumber,
      keyCardsIssued: params?.keyCardsIssued ?? b.keyCardsIssued,
      luggageCount: params?.luggageCount ?? b.luggageCount,
      luggageTag: params?.luggageTag || b.luggageTag,
      checkInTime: params?.checkInTime || b.checkInTime || 'Today, Front Desk',
      securityDeposit: params?.securityDeposit ?? b.securityDeposit,
      notes: params?.notes !== undefined ? params.notes : b.notes,
    };
    checkedIn = updated;
    return updated;
  });

  saveBookingsToStorage(next);
  syncRoomStatuses(next);
  return { updatedBookings: next, checkedInBooking: checkedIn };
}

export function performDirectCheckIn(
  bookings: RoomBooking[],
  payload: {
    guest: RoomBooking['guest'];
    room: RoomBooking['room'];
    checkIn: string;
    checkOut: string;
    nights: number;
    roomCharges: number;
    payments?: PaymentEntry[];
    depositAmount?: number;
    paymentMethod?: 'CASH' | 'CARD' | 'UPI_QR' | 'ESEWA_KHALTI' | 'BANK_TRANSFER';
    keyCardNumber?: string;
    keyCardsIssued?: number;
    luggageCount?: number;
    luggageTag?: string;
    checkInTime?: string;
    securityDeposit?: number;
    notes?: string;
  }
): { updatedBookings: RoomBooking[]; checkedInBooking: RoomBooking } {
  const newBookingId = `bk-${Date.now().toString().slice(-4)}`;
  const newBookingCode = `BK-${Math.floor(1000 + Math.random() * 9000)}`;

  const payments: PaymentEntry[] = [...(payload.payments || [])];
  if (payload.depositAmount && payload.depositAmount > 0) {
    payments.push({
      id: `pay-${Date.now()}`,
      receiptNo: `REC-${newBookingCode}-CHK`,
      date: 'Today, Check-in Payment',
      amount: payload.depositAmount,
      method: payload.paymentMethod || 'CASH',
      type: payload.depositAmount >= payload.roomCharges ? 'SETTLEMENT' : 'ADVANCE',
      notes: 'Direct Walk-In check-in payment collected at front desk',
    });
  }

  const newBooking: RoomBooking = {
    id: newBookingId,
    bookingCode: newBookingCode,
    status: 'CHECKED_IN',
    guest: payload.guest,
    room: payload.room,
    bookingDate: getRelativeDate(0),
    checkIn: payload.checkIn,
    checkOut: payload.checkOut,
    nights: payload.nights,
    roomCharges: payload.roomCharges,
    cafeOrders: [],
    payments,
    bookingHistory: [],
    notes: payload.notes,
    keyCardNumber: payload.keyCardNumber,
    keyCardsIssued: payload.keyCardsIssued,
    luggageCount: payload.luggageCount,
    luggageTag: payload.luggageTag,
    checkInTime: payload.checkInTime || 'Today, Front Desk',
    securityDeposit: payload.securityDeposit,
  };

  const next = [newBooking, ...bookings];
  saveBookingsToStorage(next);
  syncRoomStatuses(next);
  return { updatedBookings: next, checkedInBooking: newBooking };
}

export function performCheckOut(
  bookings: RoomBooking[],
  bookingId: string,
  params?: {
    settlementAmount?: number;
    paymentMethod?: 'CASH' | 'CARD' | 'UPI_QR' | 'ESEWA_KHALTI' | 'BANK_TRANSFER' | 'CHEQUE' | 'OTHER';
    housekeepingNotes?: string;
    receivedFrom?: 'COMPANY' | 'GUEST_EMPLOYEE' | 'OTHER';
    payerName?: string;
    allocatedTo?: 'COMPANY_ACCOUNT' | 'GUEST_FOLIO';
    transactionReference?: string;
    notes?: string;
  }
): { updatedBookings: RoomBooking[]; checkedOutBooking: RoomBooking | undefined } {
  let checkedOut: RoomBooking | undefined;

  const next = bookings.map((b) => {
    if (b.id !== bookingId) return b;

    const newPayments = [...(b.payments || [])];
    if (params?.settlementAmount && params.settlementAmount > 0) {
      newPayments.push({
        id: `pay-${Date.now()}`,
        receiptNo: `REC-${b.bookingCode}-SETTLE`,
        date: 'Today, Checkout Settle',
        amount: params.settlementAmount,
        method: params.paymentMethod || 'CASH',
        type: 'SETTLEMENT',
        receivedFrom: params.receivedFrom || (b.bookingSource === 'CORPORATE' ? 'GUEST_EMPLOYEE' : undefined),
        payerName: params.payerName || `${b.guest.firstName} ${b.guest.lastName}`,
        allocatedTo: params.allocatedTo || (b.bookingSource === 'CORPORATE' && (b.billingArrangement === 'COMPANY_ACCOUNT' || b.paymentResponsibility === 'COMPANY_PAYS') ? 'COMPANY_ACCOUNT' : 'GUEST_FOLIO'),
        transactionReference: params.transactionReference,
        notes: params.notes || (params.payerName && params.allocatedTo === 'COMPANY_ACCOUNT'
          ? `Settlement received from ${params.payerName} credited to ${b.partnerName || 'Company Account'}`
          : 'Final settlement payment collected at Check-out Desk'),
      });
    }

    const updated: RoomBooking = {
      ...b,
      status: 'CHECKED_OUT',
      payments: newPayments,
      notes: params?.housekeepingNotes
        ? `${b.notes ? b.notes + ' | ' : ''}${params.housekeepingNotes}`
        : b.notes,
    };
    checkedOut = updated;
    return updated;
  });

  saveBookingsToStorage(next);
  syncRoomStatuses(next);
  return { updatedBookings: next, checkedOutBooking: checkedOut };
}

export function addCafeOrderToBooking(
  bookings: RoomBooking[],
  bookingId: string,
  items: { name: string; quantity: number; price: number }[]
): RoomBooking[] {
  const next = bookings.map((b) => {
    if (b.id !== bookingId) return b;
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0);
    const newOrder: CafeOrder = {
      id: `ord-${Date.now()}`,
      orderNumber: `CO-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: 'Today, Dining Order',
      status: 'DELIVERED',
      items: items.map((item, idx) => ({
        id: `item-${Date.now()}-${idx}`,
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        total: item.quantity * item.price,
      })),
      subtotal,
    };

    return {
      ...b,
      cafeOrders: [...(b.cafeOrders || []), newOrder],
    };
  });

  saveBookingsToStorage(next);
  return next;
}

export function syncRoomStatuses(bookings: RoomBooking[]): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem('hotel_rooms_setup');
    let roomsList: any[] = raw ? JSON.parse(raw) : [];

    const activeRoomsMap = new Map<string, string>();
    const checkoutRooms = new Set<string>();

    bookings.forEach((b) => {
      if (b.status === 'CHECKED_IN') {
        activeRoomsMap.set(b.room.number, `${b.guest.firstName} ${b.guest.lastName}`);
      } else if (b.status === 'CHECKED_OUT') {
        checkoutRooms.add(b.room.number);
      }
    });

    if (roomsList.length > 0) {
      roomsList = roomsList.map((r: any) => {
        const roomNum = r.roomNumber || r.number;
        if (activeRoomsMap.has(roomNum)) {
          return { ...r, status: 'OCCUPIED', guestName: activeRoomsMap.get(roomNum) };
        }
        if (checkoutRooms.has(roomNum) && r.status !== 'OCCUPIED') {
          return { ...r, status: 'DIRTY', guestName: undefined };
        }
        return r;
      });
      localStorage.setItem('hotel_rooms_setup', JSON.stringify(roomsList));
    }
  } catch (err) {
    console.warn('Failed to sync room statuses with hotel_rooms_setup', err);
  }
}

// -----------------------------------------------------------------------------
// Date-Based Room Availability & Occupancy Functions (Overlap Calculation)
// -----------------------------------------------------------------------------

export function doDatesOverlap(start1: string, end1: string, start2: string, end2: string): boolean {
  return start1 < end2 && end1 > start2;
}

export function isRoomAvailableForDates(
  roomNumber: string,
  checkIn: string,
  checkOut: string,
  bookings: RoomBooking[],
  excludeBookingId?: string
): boolean {
  if (!checkIn || !checkOut || checkIn >= checkOut) return false;

  const hasConflict = bookings.some((b) => {
    if (excludeBookingId && b.id === excludeBookingId) return false;
    if (b.status === 'CHECKED_OUT' || b.status === 'CANCELLED' || b.status === 'NO_SHOW') return false;
    if (b.room.number !== roomNumber) return false;

    return doDatesOverlap(b.checkIn, b.checkOut, checkIn, checkOut);
  });

  return !hasConflict;
}

export interface RoomAvailabilityResult extends AvailableRoomOption {
  isAvailableForDates: boolean;
  conflictBooking?: RoomBooking;
}

export function getAvailableRoomsForDates(
  checkIn: string,
  checkOut: string,
  bookings: RoomBooking[],
  catalog: AvailableRoomOption[] = AVAILABLE_ROOMS_CATALOG
): RoomAvailabilityResult[] {
  return catalog.map((room) => {
    const conflictBooking = bookings.find((b) => {
      if (b.status === 'CHECKED_OUT' || b.status === 'CANCELLED' || b.status === 'NO_SHOW') return false;
      if (b.room.number !== room.number) return false;
      return doDatesOverlap(b.checkIn, b.checkOut, checkIn, checkOut);
    });

    const isAvailableForDates = !conflictBooking && room.status !== 'MAINTENANCE';

    return {
      ...room,
      isAvailableForDates,
      conflictBooking,
    };
  });
}

export function getRoomOccupancyInfo(
  roomNumber: string,
  bookings: RoomBooking[],
  todayStr: string = getRelativeDate(0)
) {
  // Currently staying (in-house right now)
  const currentOccupant = bookings.find(
    (b) => b.room.number === roomNumber && b.status === 'CHECKED_IN'
  );

  // Future reservations (arriving on or after today)
  const futureBookings = bookings
    .filter(
      (b) =>
        b.room.number === roomNumber &&
        b.status === 'RESERVED' &&
        b.checkIn >= todayStr
    )
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));

  const nextBooking = futureBookings[0];

  return {
    currentOccupant,
    nextBooking,
    futureBookings,
  };
}

export function markBookingAsNoShow(bookings: RoomBooking[], bookingId: string): RoomBooking[] {
  const next = bookings.map((b) => {
    if (b.id !== bookingId) return b;
    return {
      ...b,
      status: 'NO_SHOW' as const,
      notes: `${b.notes ? b.notes + ' | ' : ''}Guest marked as No-Show on ${getRelativeDate(0)}`,
    };
  });
  saveBookingsToStorage(next);
  syncRoomStatuses(next);
  return next;
}

export function loadCancellationsFromStorage(): CancellationRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CANCELLATIONS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Failed to parse cancellations from localStorage', err);
  }
  return [];
}

export function saveCancellationsToStorage(cancellations: CancellationRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CANCELLATIONS_STORAGE_KEY, JSON.stringify(cancellations));
  } catch (err) {
    console.warn('Failed to save cancellations to localStorage', err);
  }
}

export function getNormalizedBookingRooms(booking: RoomBooking): BookingRoomAllocation[] {
  const defaultStatus: BookingRoomAllocation['status'] =
    booking.status === 'CHECKED_IN'
      ? 'CHECKED_IN'
      : booking.status === 'CHECKED_OUT'
      ? 'CHECKED_OUT'
      : booking.status === 'CANCELLED'
      ? 'CANCELLED'
      : 'RESERVED';

  if (Array.isArray(booking.rooms) && booking.rooms.length > 0) {
    return booking.rooms.map((r, idx) => ({
      ...r,
      number: (r.number ?? r.roomNumber ?? '').trim(),
      type: (r.type ?? r.roomType ?? booking.room?.type ?? 'Standard Room').trim(),
      acType: r.acType || booking.room?.acType || 'AC',
      bedType: r.bedType || booking.room?.bedType || 'Standard',
      floorLevel: r.floorLevel || booking.room?.floorLevel || '1st Floor',
      pricePerNight: r.pricePerNight ?? booking.room?.pricePerNight ?? 0,
      status: r.status || defaultStatus,
      expectedCheckIn: r.expectedCheckIn || booking.checkIn,
      expectedCheckOut: r.expectedCheckOut || booking.checkOut,
      adults: r.adults ?? (idx === 0 ? 1 : 1),
      children: r.children ?? 0,
      occupants: r.occupants || [],
      folioResponsibility:
        r.folioResponsibility ||
        (booking.billingArrangement === 'COMPANY_ACCOUNT' || booking.paymentResponsibility === 'COMPANY_PAYS'
          ? 'COMPANY'
          : 'GUEST'),
    }));
  }

  return [
    {
      id: booking.room?.id,
      number: (booking.room?.number || '').trim(),
      type: booking.room?.type || 'Standard Room',
      acType: booking.room?.acType || 'AC',
      bedType: booking.room?.bedType || 'Standard',
      floorLevel: booking.room?.floorLevel || '1st Floor',
      pricePerNight: booking.room?.pricePerNight || 0,
      status: defaultStatus,
      expectedCheckIn: booking.checkIn,
      expectedCheckOut: booking.checkOut,
      actualCheckInAt: booking.actualCheckInAt,
      actualCheckOutAt: booking.actualCheckOutAt,
      adults: 1,
      children: 0,
      occupants: [
        {
          id: `occ-${booking.guest.id || 'primary'}`,
          fullName: `${booking.guest.firstName} ${booking.guest.lastName}`.trim(),
          phone: booking.guest.phone,
          nationality: booking.guest.nationality || booking.guest.country,
          idType: booking.guest.idType,
          idNumber: booking.guest.idNumber,
          idDocumentImage: booking.guest.idDocumentImage,
        },
      ],
      folioResponsibility:
        booking.billingArrangement === 'COMPANY_ACCOUNT' || booking.paymentResponsibility === 'COMPANY_PAYS'
          ? 'COMPANY'
          : 'GUEST',
    },
  ];
}

export function deriveReservationStatusFromRooms(
  rooms: BookingRoomAllocation[],
  fallbackStatus: RoomBooking['status']
): RoomBooking['status'] {
  const activeRooms = rooms.filter((r) => r.status !== 'CANCELLED');
  if (activeRooms.length === 0) {
    return rooms.length > 0 ? 'CANCELLED' : fallbackStatus;
  }

  const checkedInCount = activeRooms.filter((r) => r.status === 'CHECKED_IN').length;
  const checkedOutCount = activeRooms.filter((r) => r.status === 'CHECKED_OUT').length;
  const reservedCount = activeRooms.filter((r) => r.status === 'RESERVED').length;

  if (checkedOutCount === activeRooms.length) return 'CHECKED_OUT';
  if (checkedInCount === activeRooms.length) return 'CHECKED_IN';
  if (checkedOutCount > 0 && (checkedInCount > 0 || reservedCount > 0)) return 'PARTIALLY_CHECKED_OUT';
  if (checkedInCount > 0 && reservedCount > 0) return 'PARTIALLY_CHECKED_IN';
  if (reservedCount === activeRooms.length) return 'RESERVED';
  return fallbackStatus;
}

export function appendReservationActivity(
  booking: RoomBooking,
  entry: Omit<ReservationActivityEntry, 'id' | 'timestamp'>
): ReservationActivityEntry[] {
  const now = new Date();
  const timestamp = `${getRelativeDate(0)} ${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const nextEntry: ReservationActivityEntry = {
    id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp,
    ...entry,
  };
  return [nextEntry, ...(booking.activityHistory || [])];
}

export function postChargeToGuestFolio(
  bookings: RoomBooking[],
  bookingId: string,
  charge: Omit<FolioChargeEntry, 'id' | 'timestamp'> & { timestamp?: string }
): { updatedBookings: RoomBooking[]; duplicatePrevented: boolean } {
  let duplicatePrevented = false;
  const now = new Date();
  const timestamp =
    charge.timestamp ||
    `${getRelativeDate(0)} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  const next = bookings.map((b) => {
    if (b.id !== bookingId) return b;
    const existing = b.folioEntries || [];

    // Prevent duplicate posting using externalTransactionId
    if (
      charge.externalTransactionId &&
      existing.some(
        (e) =>
          e.externalTransactionId === charge.externalTransactionId &&
          e.status !== 'VOIDED'
      )
    ) {
      duplicatePrevented = true;
      return b;
    }

    const newEntry: FolioChargeEntry = {
      id: `folio-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp,
      ...charge,
    };

    const activityHistory = appendReservationActivity(b, {
      actor: charge.billedBy || charge.department,
      action: charge.status === 'PENDING' ? 'Pending Charge Added' : 'Charge Posted',
      reference: charge.referenceNumber,
      description: `${charge.department}: ${charge.description} (Rs. ${charge.amount.toLocaleString()}) for Room ${charge.roomNumber || 'Unassigned'}`,
    });

    return {
      ...b,
      folioEntries: [...existing, newEntry],
      activityHistory,
    };
  });

  if (!duplicatePrevented) {
    saveBookingsToStorage(next);
  }
  return { updatedBookings: next, duplicatePrevented };
}

export function transferFolioChargeResponsibility(
  bookings: RoomBooking[],
  bookingId: string,
  chargeId: string,
  targetResponsibility: 'COMPANY' | 'GUEST',
  actor: string = 'Front Desk'
): RoomBooking[] {
  const next = bookings.map((b) => {
    if (b.id !== bookingId) return b;
    let targetCharge: FolioChargeEntry | undefined;
    const updatedEntries = (b.folioEntries || []).map((entry) => {
      if (entry.id === chargeId) {
        targetCharge = entry;
        return { ...entry, responsibility: targetResponsibility };
      }
      return entry;
    });

    if (!targetCharge) return b;

    const activityHistory = appendReservationActivity(b, {
      actor,
      action: 'Folio Responsibility Transferred',
      reference: targetCharge.referenceNumber,
      description: `Transferred ${targetCharge.description} (Rs. ${targetCharge.amount.toLocaleString()}) to ${
        targetResponsibility === 'COMPANY' ? 'Master Company Folio' : 'Guest Room Folio'
      }.`,
    });

    return {
      ...b,
      folioEntries: updatedEntries,
      activityHistory,
    };
  });

  saveBookingsToStorage(next);
  return next;
}

export function getBookingFinancials(booking: RoomBooking) {
  const roomCharges = booking.roomCharges || 0;
  const cafeTotal = (booking.cafeOrders || []).reduce((sum, order) => sum + (order.subtotal || 0), 0);
  const departmentChargesTotal = (booking.folioEntries || [])
    .filter((e) => e.status === 'POSTED')
    .reduce((sum, e) => sum + (e.amount || 0), 0);
  const additionalChargesTotal = cafeTotal + departmentChargesTotal;
  const discountsTotal =
    (booking.discountsAmount || 0) +
    (booking.membershipDiscountAmount || 0) +
    (booking.corporateDiscountAmount || 0);
  const taxesTotal = booking.taxesAmount || 0;
  const totalCharges = Math.max(0, roomCharges + additionalChargesTotal + taxesTotal - discountsTotal);
  const totalPaid = (booking.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0);
  const balanceDue = Math.max(0, totalCharges - totalPaid);

  // Billing arrangement & responsibility allocations
  const arrangement =
    booking.billingArrangement ||
    booking.paymentResponsibility ||
    (booking.bookingSource === 'CORPORATE' ? 'COMPANY_ACCOUNT' : 'GUEST_DIRECT');

  let companyResponsibility = 0;
  let guestResponsibility = 0;

  if (booking.bookingSource === 'CORPORATE') {
    if (arrangement === 'COMPANY_ACCOUNT' || arrangement === 'COMPANY_PAYS') {
      companyResponsibility = totalCharges;
      guestResponsibility = 0;
    } else if (arrangement === 'GUEST_DIRECT' || arrangement === 'GUEST_PAYS') {
      companyResponsibility = 0;
      guestResponsibility = totalCharges;
    } else if (arrangement === 'SPLIT_BILLING' || arrangement === 'SPLIT') {
      const companyFolioExtras = (booking.folioEntries || [])
        .filter((e) => e.status === 'POSTED' && e.responsibility === 'COMPANY')
        .reduce((sum, e) => sum + (e.amount || 0), 0);
      const guestFolioExtras = (booking.folioEntries || [])
        .filter((e) => e.status === 'POSTED' && e.responsibility !== 'COMPANY')
        .reduce((sum, e) => sum + (e.amount || 0), 0);

      companyResponsibility =
        booking.splitCompanyAmount !== undefined
          ? booking.splitCompanyAmount
          : roomCharges + companyFolioExtras;
      guestResponsibility =
        booking.splitGuestAmount !== undefined
          ? booking.splitGuestAmount
          : cafeTotal + guestFolioExtras;
    }
  } else {
    guestResponsibility = totalCharges;
  }

  // Calculate payments allocated to company account vs guest folio
  let companyPaid = 0;
  let guestPaid = 0;

  (booking.payments || []).forEach((p) => {
    if (p.allocatedTo === 'COMPANY_ACCOUNT') {
      companyPaid += p.amount || 0;
    } else if (p.allocatedTo === 'GUEST_FOLIO') {
      guestPaid += p.amount || 0;
    } else {
      if (arrangement === 'COMPANY_ACCOUNT' || arrangement === 'COMPANY_PAYS') {
        companyPaid += p.amount || 0;
      } else {
        guestPaid += p.amount || 0;
      }
    }
  });

  const companyBalanceDue = Math.max(0, companyResponsibility - companyPaid);
  const guestBalanceDue = Math.max(0, guestResponsibility - guestPaid);

  return {
    roomCharges,
    cafeTotal,
    departmentChargesTotal,
    additionalChargesTotal,
    discountsTotal,
    taxesTotal,
    totalCharges,
    totalPaid,
    balanceDue,
    isSettled: balanceDue === 0,
    companyResponsibility,
    guestResponsibility,
    companyPaid,
    guestPaid,
    companyBalanceDue,
    guestBalanceDue,
    arrangement,
  };
}

export function findBooking(bookings: RoomBooking[], identifier: string): RoomBooking | undefined {
  if (!identifier) return undefined;
  const cleanId = identifier.trim().toLowerCase();
  return bookings.find(
    (b) =>
      b.id.toLowerCase() === cleanId ||
      b.bookingCode.toLowerCase() === cleanId ||
      b.bookingCode.toLowerCase().replace('-', '') === cleanId.replace('-', '')
  );
}

// -----------------------------------------------------------------------------
// Consolidated Reporting Extractors & Helpers
// -----------------------------------------------------------------------------

export interface ConsolidatedStayRecord {
  bookingId: string;
  bookingCode: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  vipTier: 'STANDARD' | 'SILVER' | 'GOLD' | 'PLATINUM';
  roomNumber: string;
  roomType: string;
  floorLevel: string;
  pricePerNight: number;
  checkIn: string;
  checkOut: string;
  nights: number;
  roomCharges: number;
  cafeTotal: number;
  totalCharges: number;
  totalPaid: number;
  balanceDue: number;
  status: RoomBooking['status'];
  notes?: string;
}

export function getAllStayRecords(bookings: RoomBooking[]): ConsolidatedStayRecord[] {
  return bookings.map((b) => {
    const fin = getBookingFinancials(b);
    return {
      bookingId: b.id,
      bookingCode: b.bookingCode,
      guestName: `${b.guest.firstName} ${b.guest.lastName}`,
      guestPhone: b.guest.phone,
      guestEmail: b.guest.email,
      vipTier: b.guest.vipTier,
      roomNumber: b.room.number,
      roomType: b.room.type,
      floorLevel: b.room.floorLevel,
      pricePerNight: b.room.pricePerNight,
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      nights: b.nights,
      roomCharges: fin.roomCharges,
      cafeTotal: fin.cafeTotal,
      totalCharges: fin.totalCharges,
      totalPaid: fin.totalPaid,
      balanceDue: fin.balanceDue,
      status: b.status,
      notes: b.notes,
    };
  });
}

export interface ConsolidatedOrderRecord {
  id: string;
  orderNumber: string;
  timestamp: string;
  bookingId: string;
  bookingCode: string;
  roomNumber: string;
  guestName: string;
  items: CafeOrderItem[];
  itemCount: number;
  subtotal: number;
  status: 'DELIVERED' | 'PREPARING' | 'BILLED';
}

export function getAllCafeOrders(bookings: RoomBooking[]): ConsolidatedOrderRecord[] {
  const orders: ConsolidatedOrderRecord[] = [];
  bookings.forEach((b) => {
    (b.cafeOrders || []).forEach((order) => {
      const itemCount = (order.items || []).reduce((sum, item) => sum + (item.quantity || 0), 0);
      orders.push({
        id: order.id,
        orderNumber: order.orderNumber,
        timestamp: order.timestamp,
        bookingId: b.id,
        bookingCode: b.bookingCode,
        roomNumber: b.room.number,
        guestName: `${b.guest.firstName} ${b.guest.lastName}`,
        items: order.items || [],
        itemCount,
        subtotal: order.subtotal,
        status: order.status,
      });
    });
  });
  return orders;
}

export interface ConsolidatedPaymentRecord {
  id: string;
  receiptNo: string;
  date: string;
  bookingId: string;
  bookingCode: string;
  roomNumber: string;
  guestName: string;
  amount: number;
  method: 'CASH' | 'CARD' | 'UPI_QR' | 'ESEWA_KHALTI' | 'BANK_TRANSFER' | 'CHEQUE' | 'OTHER';
  type: 'ADVANCE' | 'PARTIAL' | 'SETTLEMENT';
  notes?: string;
}

export function getAllPaymentTransactions(bookings: RoomBooking[]): ConsolidatedPaymentRecord[] {
  const transactions: ConsolidatedPaymentRecord[] = [];
  bookings.forEach((b) => {
    (b.payments || []).forEach((p) => {
      transactions.push({
        id: p.id,
        receiptNo: p.receiptNo,
        date: p.date,
        bookingId: b.id,
        bookingCode: b.bookingCode,
        roomNumber: b.room.number,
        guestName: `${b.guest.firstName} ${b.guest.lastName}`,
        amount: p.amount,
        method: p.method,
        type: p.type,
        notes: p.notes,
      });
    });
  });
  return transactions;
}

export interface HotelRevenueMetrics {
  totalGrossRevenue: number;
  roomRevenue: number;
  cafeRevenue: number;
  totalCollected: number;
  totalBalanceDue: number;
  totalBookings: number;
  completedStays: number;
  inHouseStays: number;
  reservedStays: number;
  totalCancellations: number;
  cancellationRate: number;
  totalRefunds: number;
  averageDailyRate: number;
  revPar: number;
  occupancyRate: number;
  totalNightsSold: number;
  availableRoomsCount: number;
  categoryBreakdown: Array<{
    category: string;
    roomsCount: number;
    nightsSold: number;
    roomRevenue: number;
    avgRate: number;
  }>;
  paymentMethodBreakdown: {
    cash: number;
    card: number;
    upiQr: number;
    esewaKhalti: number;
    bankTransfer: number;
  };
}

export function calculateHotelRevenueMetrics(
  bookings: RoomBooking[],
  cancellations: CancellationRecord[]
): HotelRevenueMetrics {
  let roomRevenue = 0;
  let cafeRevenue = 0;
  let totalCollected = 0;
  let totalBalanceDue = 0;
  let totalNightsSold = 0;
  let completedStays = 0;
  let inHouseStays = 0;
  let reservedStays = 0;

  const paymentBreakdown = {
    cash: 0,
    card: 0,
    upiQr: 0,
    esewaKhalti: 0,
    bankTransfer: 0,
  };

  const categoryMap: Record<string, { rooms: Set<string>; nights: number; revenue: number; rates: number[] }> = {};

  bookings.forEach((b) => {
    const fin = getBookingFinancials(b);
    roomRevenue += fin.roomCharges;
    cafeRevenue += fin.cafeTotal;
    totalCollected += fin.totalPaid;
    totalBalanceDue += fin.balanceDue;
    totalNightsSold += b.nights || 0;

    if (b.status === 'CHECKED_OUT') completedStays++;
    else if (b.status === 'CHECKED_IN') inHouseStays++;
    else if (b.status === 'RESERVED') reservedStays++;

    // Category breakdown
    const cat = b.room.type || 'Standard Room';
    if (!categoryMap[cat]) {
      categoryMap[cat] = { rooms: new Set(), nights: 0, revenue: 0, rates: [] };
    }
    categoryMap[cat].rooms.add(b.room.number);
    categoryMap[cat].nights += b.nights || 0;
    categoryMap[cat].revenue += fin.roomCharges;
    categoryMap[cat].rates.push(b.room.pricePerNight);

    // Payments breakdown
    (b.payments || []).forEach((p) => {
      if (p.method === 'CASH') paymentBreakdown.cash += p.amount;
      else if (p.method === 'CARD') paymentBreakdown.card += p.amount;
      else if (p.method === 'UPI_QR') paymentBreakdown.upiQr += p.amount;
      else if (p.method === 'ESEWA_KHALTI') paymentBreakdown.esewaKhalti += p.amount;
      else if (p.method === 'BANK_TRANSFER') paymentBreakdown.bankTransfer += p.amount;
    });
  });

  const totalGrossRevenue = roomRevenue + cafeRevenue;
  const totalCancellations = cancellations.length;
  const totalBookingsAttempted = bookings.length + totalCancellations;
  const cancellationRate = totalBookingsAttempted > 0 ? Math.round((totalCancellations / totalBookingsAttempted) * 100) : 0;
  const totalRefunds = cancellations.reduce((sum, c) => sum + (c.refundAmount || 0), 0);

  const availableRoomsCount = AVAILABLE_ROOMS_CATALOG.length;
  const averageDailyRate = totalNightsSold > 0 ? Math.round(roomRevenue / totalNightsSold) : 2750;
  const occupancyRate = availableRoomsCount > 0 ? Math.round((inHouseStays / availableRoomsCount) * 100) : 75;
  const revPar = Math.round((occupancyRate / 100) * averageDailyRate);

  const categoryBreakdown = Object.keys(categoryMap).map((cat) => {
    const data = categoryMap[cat];
    const avgRate = data.rates.length > 0 ? Math.round(data.rates.reduce((a, b) => a + b, 0) / data.rates.length) : 0;
    return {
      category: cat,
      roomsCount: data.rooms.size,
      nightsSold: data.nights,
      roomRevenue: data.revenue,
      avgRate,
    };
  });

  return {
    totalGrossRevenue,
    roomRevenue,
    cafeRevenue,
    totalCollected,
    totalBalanceDue,
    totalBookings: bookings.length,
    completedStays,
    inHouseStays,
    reservedStays,
    totalCancellations,
    cancellationRate,
    totalRefunds,
    averageDailyRate,
    revPar,
    occupancyRate,
    totalNightsSold,
    availableRoomsCount,
    categoryBreakdown,
    paymentMethodBreakdown: paymentBreakdown,
  };
}
