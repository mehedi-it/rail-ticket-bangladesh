CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  mobile TEXT NOT NULL UNIQUE,
  email TEXT,
  full_name_en TEXT,
  full_name_bn TEXT,
  is_identity_verified INTEGER NOT NULL DEFAULT 0,
  id_type TEXT,
  id_hash TEXT UNIQUE,
  id_last4 TEXT,
  dob TEXT,
  verified_at TEXT,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS stations (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  division TEXT NOT NULL,
  zone TEXT NOT NULL,
  latitude REAL,
  longitude REAL,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS trains (
  id TEXT PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,
  up_train_number TEXT,
  down_train_number TEXT,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'INTERCITY',
  zone TEXT NOT NULL DEFAULT 'EAST',
  gauge_type TEXT NOT NULL DEFAULT 'MG',
  origin_station_id TEXT NOT NULL REFERENCES stations(id),
  destination_station_id TEXT NOT NULL REFERENCES stations(id),
  off_day TEXT,
  total_coaches INTEGER NOT NULL DEFAULT 14,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS train_routes (
  id TEXT PRIMARY KEY,
  train_id TEXT NOT NULL REFERENCES trains(id),
  station_id TEXT NOT NULL REFERENCES stations(id),
  stop_sequence INTEGER NOT NULL,
  segment_index INTEGER NOT NULL,
  arrival_time TEXT,
  departure_time TEXT,
  distance_km INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS coach_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  gauge_type TEXT NOT NULL,
  coach_class TEXT NOT NULL,
  total_seats INTEGER NOT NULL,
  row_layout TEXT NOT NULL,
  seats_config_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS coaches (
  id TEXT PRIMARY KEY,
  train_id TEXT NOT NULL REFERENCES trains(id),
  coach_code TEXT NOT NULL,
  coach_class TEXT NOT NULL,
  total_seats INTEGER NOT NULL DEFAULT 60,
  layout_type TEXT NOT NULL DEFAULT '2+2',
  coach_template_id TEXT REFERENCES coach_templates(id)
);

CREATE TABLE IF NOT EXISTS tickets (
  pnr TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id),
  train_id TEXT NOT NULL REFERENCES trains(id),
  travel_date TEXT NOT NULL,
  from_station_id TEXT NOT NULL REFERENCES stations(id),
  to_station_id TEXT NOT NULL REFERENCES stations(id),
  segment_mask INTEGER NOT NULL,
  coach_code TEXT NOT NULL,
  total_fare REAL NOT NULL,
  vat REAL NOT NULL DEFAULT 0,
  bedding_charge REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  hold_expires_at INTEGER,
  booked_at INTEGER,
  cancelled_at INTEGER,
  qr_payload TEXT,
  signature TEXT,
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS ticket_passengers (
  id TEXT PRIMARY KEY,
  ticket_pnr TEXT NOT NULL REFERENCES tickets(pnr),
  seat_number TEXT NOT NULL,
  coach_code TEXT NOT NULL,
  passenger_name TEXT NOT NULL,
  passenger_type TEXT NOT NULL DEFAULT 'ADULT',
  nid_hash TEXT NOT NULL,
  nid_last4 TEXT NOT NULL,
  gender TEXT NOT NULL DEFAULT 'MALE',
  mobile_number TEXT NOT NULL,
  fare REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  ticket_pnr TEXT NOT NULL REFERENCES tickets(pnr),
  amount REAL NOT NULL,
  gateway TEXT NOT NULL,
  status TEXT NOT NULL,
  transaction_id TEXT,
  refund_transaction_id TEXT,
  refund_reason TEXT,
  created_at INTEGER,
  settled_at INTEGER
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  details TEXT,
  timestamp INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  public_url TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL,
  width INTEGER,
  height INTEGER,
  sha256_hash TEXT NOT NULL UNIQUE,
  alt_text_en TEXT,
  alt_text_bn TEXT,
  category TEXT NOT NULL DEFAULT 'TRAIN_PHOTO',
  uploaded_by_user_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS staff_users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL,
  assigned_zone TEXT NOT NULL DEFAULT 'ALL',
  assigned_station_id TEXT,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at INTEGER
);

CREATE TABLE IF NOT EXISTS role_permissions (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  permission TEXT NOT NULL
);
