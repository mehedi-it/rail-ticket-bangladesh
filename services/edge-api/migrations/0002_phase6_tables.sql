CREATE TABLE IF NOT EXISTS wallet_ledger (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  pnr TEXT NOT NULL,
  amount REAL NOT NULL,
  reason_en TEXT NOT NULL,
  reason_bn TEXT NOT NULL,
  refund_trx_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'COMPLETED',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS notices (
  id TEXT PRIMARY KEY,
  title_bn TEXT NOT NULL,
  title_en TEXT NOT NULL,
  body_bn TEXT NOT NULL,
  body_en TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'INFO',
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS demo_inbox (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  pnr TEXT,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'INFO',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS counter_shifts (
  id TEXT PRIMARY KEY,
  staff_id TEXT NOT NULL,
  station_id TEXT NOT NULL,
  opened_at INTEGER NOT NULL,
  closed_at INTEGER,
  status TEXT NOT NULL DEFAULT 'OPEN',
  cash_total REAL NOT NULL DEFAULT 0,
  mfs_total REAL NOT NULL DEFAULT 0,
  ticket_count INTEGER NOT NULL DEFAULT 0,
  refund_total REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS standing_tickets (
  pnr TEXT PRIMARY KEY,
  train_id TEXT NOT NULL,
  travel_date TEXT NOT NULL,
  from_station TEXT NOT NULL,
  to_station TEXT NOT NULL,
  passenger_name TEXT NOT NULL,
  nid_last4 TEXT NOT NULL,
  fare REAL NOT NULL,
  issued_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS inspector_fines (
  id TEXT PRIMARY KEY,
  pnr TEXT,
  train_id TEXT NOT NULL,
  travel_date TEXT NOT NULL,
  seat_number TEXT,
  passenger_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  excess_kg REAL DEFAULT 0,
  amount_bdt REAL NOT NULL,
  collected_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS co_passengers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name_en TEXT NOT NULL,
  name_bn TEXT,
  id_type TEXT NOT NULL DEFAULT 'NID',
  id_last4 TEXT NOT NULL,
  id_hash TEXT NOT NULL,
  passenger_type TEXT NOT NULL DEFAULT 'ADULT',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  pnr TEXT,
  subject TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'GENERAL',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS boarded_seats (
  key TEXT PRIMARY KEY,
  pnr TEXT NOT NULL,
  seat_number TEXT NOT NULL,
  checked_by TEXT NOT NULL,
  checked_at INTEGER NOT NULL
);

-- Lookup Indexes
CREATE INDEX IF NOT EXISTS idx_tickets_user_date ON tickets(user_id, travel_date, status);
CREATE INDEX IF NOT EXISTS idx_payments_pnr_status ON payments(ticket_pnr, status);
CREATE INDEX IF NOT EXISTS idx_wallet_user_pnr ON wallet_ledger(user_id, pnr);
CREATE INDEX IF NOT EXISTS idx_audit_ts_action ON audit_logs(timestamp, action, actor);
CREATE INDEX IF NOT EXISTS idx_support_user_status ON support_tickets(user_id, status);
CREATE INDEX IF NOT EXISTS idx_copax_user ON co_passengers(user_id);
CREATE INDEX IF NOT EXISTS idx_shifts_staff ON counter_shifts(staff_id, status);
CREATE INDEX IF NOT EXISTS idx_fines_train_date ON inspector_fines(train_id, travel_date);
