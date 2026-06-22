import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

// 1. Registered Citizens & Passenger Accounts
export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  mobile: text('mobile').notNull().unique(),
  email: text('email'),
  fullNameEn: text('full_name_en'),
  fullNameBn: text('full_name_bn'),
  isIdentityVerified: integer('is_identity_verified').notNull().default(0), // 1 or 0
  idType: text('id_type'), // "NID" | "BRN"
  idHash: text('id_hash').unique(), // Salted HMAC-SHA256 - strictly 1 unique per account
  idLast4: text('id_last4'),
  dob: text('dob'), // "YYYY-MM-DD"
  verifiedAt: text('verified_at'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// 2. Railway Stations
export const stations = sqliteTable('stations', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(), // e.g. "DA", "CGP", "SYL", "CXB"
  nameEn: text('name_en').notNull(),
  nameBn: text('name_bn').notNull(),
  division: text('division').notNull(),
  zone: text('zone').notNull(), // "EAST" | "WEST"
  latitude: real('latitude'),
  longitude: real('longitude'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// 3. Trains (Full Fleet across Eastern, Western & International)
export const trains = sqliteTable('trains', {
  id: text('id').primaryKey(),
  number: text('number').notNull().unique(), // e.g. "701", "702", "788", "1", "31"
  upTrainNumber: text('up_train_number'), // e.g. "701"
  downTrainNumber: text('down_train_number'), // e.g. "702"
  nameEn: text('name_en').notNull(),
  nameBn: text('name_bn').notNull(),
  category: text('category').notNull().default('INTERCITY'), // "INTERCITY" | "MAIL_EXPRESS" | "COMMUTER" | "LOCAL" | "INTERNATIONAL"
  zone: text('zone').notNull().default('EAST'), // "EAST" | "WEST"
  gaugeType: text('gauge_type').notNull().default('MG'), // "MG" (Meter Gauge) | "BG" (Broad Gauge) | "DG" (Dual Gauge)
  originStationId: text('origin_station_id').notNull().references(() => stations.id),
  destinationStationId: text('destination_station_id').notNull().references(() => stations.id),
  offDay: text('off_day'), // "Friday", "None", etc.
  totalCoaches: integer('total_coaches').notNull().default(14),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// 4. Train Routes & Stops
export const trainRoutes = sqliteTable('train_routes', {
  id: text('id').primaryKey(),
  trainId: text('train_id').notNull().references(() => trains.id),
  stationId: text('station_id').notNull().references(() => stations.id),
  stopSequence: integer('stop_sequence').notNull(), // 1, 2, 3...
  segmentIndex: integer('segment_index').notNull(), // 0, 1, 2...
  arrivalTime: text('arrival_time'), // "07:00"
  departureTime: text('departure_time'), // "07:10"
  distanceKm: integer('distance_km').notNull().default(0),
});

// 5. Coach Layout Templates (Accurate Gauge & Class Layouts)
export const coachTemplates = sqliteTable('coach_templates', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  gaugeType: text('gauge_type').notNull(), // "MG" | "BG"
  coachClass: text('coach_class').notNull(), // "AC_B" | "AC_S" | "SNIGDHA" | "F_BERTH" | "F_SEAT" | "F_CHAIR" | "S_CHAIR" | "SHOVON" | "SHULOV" | "STANDING"
  totalSeats: integer('total_seats').notNull(),
  rowLayout: text('row_layout').notNull(), // "2+2" | "2+3" | "CABIN_4" | "CABIN_2" | "STANDING_POOL"
  seatsConfigJson: text('seats_config_json').notNull(),
});

// 6. Active Train Coaches
export const coaches = sqliteTable('coaches', {
  id: text('id').primaryKey(),
  trainId: text('train_id').notNull().references(() => trains.id),
  coachCode: text('coach_code').notNull(), // "KA", "KHA", "GA", "GHA", "UMO", "CHA", "CHHA", "JA", "JHA", "TA"
  coachClass: text('coach_class').notNull(),
  totalSeats: integer('total_seats').notNull().default(60),
  layoutType: text('layout_type').notNull().default('2+2'),
  coachTemplateId: text('coach_template_id').references(() => coachTemplates.id),
});

// 7. Tickets & Bookings
export const tickets = sqliteTable('tickets', {
  pnr: text('pnr').primaryKey(), // 8-10 char unique PNR
  userId: text('user_id').references(() => users.id),
  trainId: text('train_id').notNull().references(() => trains.id),
  travelDate: text('travel_date').notNull(), // "YYYY-MM-DD"
  fromStationId: text('from_station_id').notNull().references(() => stations.id),
  toStationId: text('to_station_id').notNull().references(() => stations.id),
  segmentMask: integer('segment_mask').notNull(),
  coachCode: text('coach_code').notNull(),
  totalFare: real('total_fare').notNull(),
  vat: real('vat').notNull().default(0),
  beddingCharge: real('bedding_charge').notNull().default(0),
  status: text('status').notNull(), // "HOLD" | "CONFIRMED" | "CANCELLED" | "REFUNDED" | "EXPIRED"
  holdExpiresAt: integer('hold_expires_at'),
  bookedAt: integer('booked_at'),
  cancelledAt: integer('cancelled_at'),
  qrPayload: text('qr_payload'),
  signature: text('signature'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// 8. Ticket Passengers
export const ticketPassengers = sqliteTable('ticket_passengers', {
  id: text('id').primaryKey(),
  ticketPnr: text('ticket_pnr').notNull().references(() => tickets.pnr),
  seatNumber: text('seat_number').notNull(),
  coachCode: text('coach_code').notNull(),
  passengerName: text('passenger_name').notNull(),
  passengerType: text('passenger_type').notNull().default('ADULT'), // "ADULT" | "CHILD" | "SENIOR" | "INFANT"
  nidHash: text('nid_hash').notNull(),
  nidLast4: text('nid_last4').notNull(),
  gender: text('gender').notNull().default('MALE'),
  mobileNumber: text('mobile_number').notNull(),
  fare: real('fare').notNull(),
});

// 9. Payments Ledger
export const payments = sqliteTable('payments', {
  id: text('id').primaryKey(),
  ticketPnr: text('ticket_pnr').notNull().references(() => tickets.pnr),
  amount: real('amount').notNull(),
  gateway: text('gateway').notNull(), // "BKASH" | "NAGAD" | "ROCKET" | "UPAY" | "SSLCOMMERZ" | "MOCK"
  status: text('status').notNull(), // "INITIATED" | "SUCCESS" | "FAILED" | "REFUNDED"
  transactionId: text('transaction_id'),
  refundTransactionId: text('refund_transaction_id'),
  refundReason: text('refund_reason'),
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
  settledAt: integer('settled_at'),
});

// 10. Audit Logs
export const auditLogs = sqliteTable('audit_logs', {
  id: text('id').primaryKey(),
  actor: text('actor').notNull(),
  action: text('action').notNull(),
  details: text('details'),
  timestamp: integer('timestamp').notNull(),
});

// 11. Media Assets (WordPress-Style Reusable Media Library)
export const mediaAssets = sqliteTable('media_assets', {
  id: text('id').primaryKey(),
  filename: text('filename').notNull(),
  r2Key: text('r2_key').notNull(),
  publicUrl: text('public_url').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSizeBytes: integer('file_size_bytes').notNull(),
  width: integer('width'),
  height: integer('height'),
  sha256Hash: text('sha256_hash').notNull().unique(), // Duplicate prevention
  altTextEn: text('alt_text_en'),
  altTextBn: text('alt_text_bn'),
  category: text('category').notNull().default('TRAIN_PHOTO'), // "LOGO" | "HERO_BANNER" | "TRAIN_PHOTO" | "STATION_PHOTO" | "PAYMENT_ICON" | "NOTICE_ATTACHMENT"
  uploadedByUserId: text('uploaded_by_user_id'),
  createdAt: text('created_at').notNull(),
});

// 12. Staff Users & Operational RBAC
export const staffUsers = sqliteTable('staff_users', {
  id: text('id').primaryKey(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  role: text('role').notNull(), // "SUPER_ADMIN" | "SYSTEM_ADMIN" | "ZONE_ADMIN" | "STATION_ADMIN" | "TICKET_COUNTER" | "TICKET_CHECKER" | "FINANCE_AUDITOR" | "PASSENGER"
  assignedZone: text('assigned_zone').notNull().default('ALL'), // "EAST" | "WEST" | "ALL"
  assignedStationId: text('assigned_station_id'),
  status: text('status').notNull().default('ACTIVE'), // "ACTIVE" | "SUSPENDED"
  createdAt: integer('created_at', { mode: 'timestamp' }).$defaultFn(() => new Date()),
});

// 13. Role Permissions
export const rolePermissions = sqliteTable('role_permissions', {
  id: text('id').primaryKey(),
  role: text('role').notNull(),
  permission: text('permission').notNull(), // e.g. "MANAGE_TRAINS", "ISSUE_COUNTER_TICKET", "VERIFY_QR_OFFLINE"
});
