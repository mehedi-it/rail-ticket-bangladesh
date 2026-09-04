
DROP TABLE IF EXISTS ticket_passengers;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS coaches;
DROP TABLE IF EXISTS coach_templates;
DROP TABLE IF EXISTS train_routes;
DROP TABLE IF EXISTS trains;
DROP TABLE IF EXISTS stations;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS staff_users;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS media_assets;
DROP TABLE IF EXISTS audit_logs;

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


INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('dhaka-kamalapur', 'DA', 'Dhaka Kamalapur', 'ঢাকা কমলাপুর', 'Dhaka', 'EAST', 23.7317, 90.4258, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('dhaka-biman-bandar', 'AIR', 'Dhaka Airport', 'ঢাকা বিমানবন্দর', 'Dhaka', 'EAST', 23.8517, 90.4076, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('chattogram', 'CGP', 'Chattogram', 'চট্টগ্রাম', 'Chattogram', 'EAST', 22.3355, 91.8325, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('coxs-bazar', 'CXB', 'Cox''s Bazar Iconic Terminal', 'কক্সবাজার ঝিনুক টার্মিনাল', 'Chattogram', 'EAST', 21.4339, 91.9868, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('cumilla', 'CUM', 'Cumilla', 'কুমিল্লা', 'Chattogram', 'EAST', 23.4682, 91.1788, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('feni', 'FEN', 'Feni Junction', 'ফেনী জংশন', 'Chattogram', 'EAST', 23.0159, 91.3976, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('sylhet', 'SYL', 'Sylhet', 'সিলেট', 'Sylhet', 'EAST', 24.8898, 91.8697, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('sreemangal', 'SRM', 'Sreemangal', 'শ্রীমঙ্গল', 'Sylhet', 'EAST', 24.3065, 91.7296, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('mymensingh', 'MYM', 'Mymensingh Junction', 'ময়মনসিংহ জংশন', 'Mymensingh', 'EAST', 24.7539, 90.4073, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('jamalpur-town', 'JML', 'Jamalpur Town', 'জামালপুর টাউন', 'Mymensingh', 'EAST', 24.9375, 89.9378, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('kishoreganj', 'KSG', 'Kishoreganj', 'কিশোরগঞ্জ', 'Dhaka', 'EAST', 24.4449, 90.7766, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('noakhali', 'NOA', 'Noakhali', 'নোয়াখালী', 'Chattogram', 'EAST', 22.8696, 91.0993, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('chandpur', 'CDP', 'Chandpur Court', 'চাঁদপুর কোর্ট', 'Chattogram', 'EAST', 23.2321, 90.6631, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('bhairab-bazar', 'BBZ', 'Bhairab Bazar Junction', 'ভৈরব বাজার জংশন', 'Dhaka', 'EAST', 24.0504, 90.9856, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('akhoura', 'AKH', 'Akhaura Junction', 'আখাউড়া জংশন', 'Chattogram', 'EAST', 23.8694, 91.2117, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('narayanganj', 'NRG', 'Narayanganj', 'নারায়ণগঞ্জ', 'Dhaka', 'EAST', 23.6238, 90.5, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('dohazari', 'DHZ', 'Dohazari', 'দোহাজারী', 'Chattogram', 'EAST', 22.1611, 92.0622, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('rajshahi', 'RAJ', 'Rajshahi', 'রাজশাহী', 'Rajshahi', 'WEST', 24.3745, 88.6042, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('khulna', 'KLN', 'Khulna', 'খুলনা', 'Khulna', 'WEST', 22.8456, 89.5403, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('benapole', 'BNP', 'Benapole Border Terminal', 'বেনাপোল আন্তর্জাতিক টার্মিনাল', 'Khulna', 'WEST', 23.0422, 88.8972, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('ishwardi-junction', 'ISD', 'Ishwardi Junction', 'ঈশ্বরদী জংশন', 'Paksey', 'WEST', 24.1523, 89.0722, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('rangpur', 'RPR', 'Rangpur', 'রংপুর', 'Lalmonirhat', 'WEST', 25.7439, 89.2752, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('dinajpur', 'DNJ', 'Dinajpur', 'দিনাজপুর', 'Lalmonirhat', 'WEST', 25.6217, 88.6355, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('panchagarh', 'PCG', 'Panchagarh (Bir Muktijoddha Sirajul Islam)', 'বীর মুক্তিযোদ্ধা সিরাজুল ইসলাম (পঞ্চগড়)', 'Lalmonirhat', 'WEST', 26.3354, 88.5517, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('lalmonirhat', 'LMH', 'Lalmonirhat Junction', 'লালমনিরহাট জংশন', 'Lalmonirhat', 'WEST', 25.9189, 89.4497, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('kurigram', 'KRG', 'Kurigram', 'কুড়িগ্রাম', 'Lalmonirhat', 'WEST', 25.8072, 89.6295, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('bogura', 'BOG', 'Bogura', 'বগুড়া', 'Paksey', 'WEST', 24.851, 89.3697, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('santahar', 'SNT', 'Santahar Junction', 'সান্তাহার জংশন', 'Paksey', 'WEST', 24.7877, 88.9711, 1796137292040);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('chilahati', 'CHL', 'Chilahati Border', 'চিলাহাটি সীমান্ত', 'Lalmonirhat', 'WEST', 26.1558, 88.7997, 1796137292041);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('burimari', 'BM', 'Burimari Land Port', 'বুড়িমারী স্থলবন্দর', 'Lalmonirhat', 'WEST', 26.3883, 89.0142, 1796137292041);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('parbatipur', 'PBT', 'Parbatipur Junction', 'পার্বতীপুর জংশন', 'Lalmonirhat', 'WEST', 25.6603, 88.9197, 1796137292041);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('sirajganj-bazar', 'SRJ', 'Sirajganj Bazar', 'সিরাজগঞ্জ বাজার', 'Paksey', 'WEST', 24.4534, 89.7081, 1796137292041);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('bhanga', 'BNG', 'Bhanga Junction (Padma Rail Link)', 'ভাঙ্গা জংশন (পদ্মা রেল লিংক)', 'Dhaka', 'WEST', 23.3853, 89.9881, 1796137292041);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('kolkata-chitpur', 'KOAA', 'Kolkata Chitpur Terminal (India)', 'কলকাতা চিৎপুর টার্মিনাল (ভারত)', 'ER', 'WEST', 22.6025, 88.3756, 1796137292041);
INSERT OR REPLACE INTO stations (id, code, name_en, name_bn, division, zone, latitude, longitude, created_at) VALUES ('new-jalpaiguri', 'NJP', 'New Jalpaiguri (India)', 'নিউ জলপাইগুড়ি (ভারত)', 'NFR', 'WEST', 26.6858, 88.4419, 1796137292041);
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('suborno-express-701-702', '702', '701', '702', 'Suborno Express', 'সুবর্ণ এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'chattogram', 'Monday', 18, 1796137292041);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('suborno-express-701-702_org', 'suborno-express-701-702', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('suborno-express-701-702_dst', 'suborno-express-701-702', 'chattogram', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('suborno-express-701-702_KA', 'suborno-express-701-702', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('suborno-express-701-702_KHA', 'suborno-express-701-702', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('suborno-express-701-702_GA', 'suborno-express-701-702', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('suborno-express-701-702_GHA', 'suborno-express-701-702', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('suborno-express-701-702_UMO', 'suborno-express-701-702', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('suborno-express-701-702_CHA', 'suborno-express-701-702', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('suborno-express-701-702_CHHA', 'suborno-express-701-702', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('suborno-express-701-702_JA', 'suborno-express-701-702', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('suborno-express-701-702_JHA', 'suborno-express-701-702', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('suborno-express-701-702_TA', 'suborno-express-701-702', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('sonar-bangla-787-788', '788', '787', '788', 'Sonar Bangla Express', 'সোনার বাংলা এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'chattogram', 'Wednesday', 18, 1796137292041);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('sonar-bangla-787-788_org', 'sonar-bangla-787-788', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('sonar-bangla-787-788_dst', 'sonar-bangla-787-788', 'chattogram', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sonar-bangla-787-788_KA', 'sonar-bangla-787-788', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sonar-bangla-787-788_KHA', 'sonar-bangla-787-788', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sonar-bangla-787-788_GA', 'sonar-bangla-787-788', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sonar-bangla-787-788_GHA', 'sonar-bangla-787-788', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sonar-bangla-787-788_UMO', 'sonar-bangla-787-788', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sonar-bangla-787-788_CHA', 'sonar-bangla-787-788', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sonar-bangla-787-788_CHHA', 'sonar-bangla-787-788', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sonar-bangla-787-788_JA', 'sonar-bangla-787-788', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sonar-bangla-787-788_JHA', 'sonar-bangla-787-788', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sonar-bangla-787-788_TA', 'sonar-bangla-787-788', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('turna-express-741-742', '742', '741', '742', 'Turna Express', 'তূর্ণা এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'chattogram', 'None', 16, 1796137292041);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('turna-express-741-742_org', 'turna-express-741-742', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('turna-express-741-742_dst', 'turna-express-741-742', 'chattogram', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turna-express-741-742_KA', 'turna-express-741-742', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turna-express-741-742_KHA', 'turna-express-741-742', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turna-express-741-742_GA', 'turna-express-741-742', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turna-express-741-742_GHA', 'turna-express-741-742', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turna-express-741-742_UMO', 'turna-express-741-742', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turna-express-741-742_CHA', 'turna-express-741-742', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turna-express-741-742_CHHA', 'turna-express-741-742', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turna-express-741-742_JA', 'turna-express-741-742', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turna-express-741-742_JHA', 'turna-express-741-742', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turna-express-741-742_TA', 'turna-express-741-742', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('mahanagar-godhuli-provati-703-704', '704', '703', '704', 'Mahanagar Provati / Godhuli', 'মহানগর প্রভাতী / গোধূলী', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'chattogram', 'None', 16, 1796137292042);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('mahanagar-godhuli-provati-703-704_org', 'mahanagar-godhuli-provati-703-704', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('mahanagar-godhuli-provati-703-704_dst', 'mahanagar-godhuli-provati-703-704', 'chattogram', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-godhuli-provati-703-704_KA', 'mahanagar-godhuli-provati-703-704', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-godhuli-provati-703-704_KHA', 'mahanagar-godhuli-provati-703-704', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-godhuli-provati-703-704_GA', 'mahanagar-godhuli-provati-703-704', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-godhuli-provati-703-704_GHA', 'mahanagar-godhuli-provati-703-704', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-godhuli-provati-703-704_UMO', 'mahanagar-godhuli-provati-703-704', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-godhuli-provati-703-704_CHA', 'mahanagar-godhuli-provati-703-704', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-godhuli-provati-703-704_CHHA', 'mahanagar-godhuli-provati-703-704', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-godhuli-provati-703-704_JA', 'mahanagar-godhuli-provati-703-704', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-godhuli-provati-703-704_JHA', 'mahanagar-godhuli-provati-703-704', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-godhuli-provati-703-704_TA', 'mahanagar-godhuli-provati-703-704', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('mahanagar-express-721-722', '722', '721', '722', 'Mahanagar Express', 'মহানগর এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'chattogram', 'Sunday', 16, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('mahanagar-express-721-722_org', 'mahanagar-express-721-722', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('mahanagar-express-721-722_dst', 'mahanagar-express-721-722', 'chattogram', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-express-721-722_KA', 'mahanagar-express-721-722', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-express-721-722_KHA', 'mahanagar-express-721-722', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-express-721-722_GA', 'mahanagar-express-721-722', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-express-721-722_GHA', 'mahanagar-express-721-722', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-express-721-722_UMO', 'mahanagar-express-721-722', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-express-721-722_CHA', 'mahanagar-express-721-722', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-express-721-722_CHHA', 'mahanagar-express-721-722', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-express-721-722_JA', 'mahanagar-express-721-722', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-express-721-722_JHA', 'mahanagar-express-721-722', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mahanagar-express-721-722_TA', 'mahanagar-express-721-722', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('chattala-express-801-802', '802', '801', '802', 'Chattala Express', 'চট্টলা এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'chattogram', 'Tuesday', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('chattala-express-801-802_org', 'chattala-express-801-802', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('chattala-express-801-802_dst', 'chattala-express-801-802', 'chattogram', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattala-express-801-802_KA', 'chattala-express-801-802', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattala-express-801-802_KHA', 'chattala-express-801-802', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattala-express-801-802_GA', 'chattala-express-801-802', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattala-express-801-802_GHA', 'chattala-express-801-802', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattala-express-801-802_UMO', 'chattala-express-801-802', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattala-express-801-802_CHA', 'chattala-express-801-802', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattala-express-801-802_CHHA', 'chattala-express-801-802', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattala-express-801-802_JA', 'chattala-express-801-802', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattala-express-801-802_JHA', 'chattala-express-801-802', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattala-express-801-802_TA', 'chattala-express-801-802', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('coxs-bazar-express-813-814', '814', '813', '814', 'Cox''s Bazar Express', 'কক্সবাজার এক্সপ্রেস', 'INTERCITY', 'EAST', 'BG', 'dhaka-kamalapur', 'coxs-bazar', 'Monday', 18, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('coxs-bazar-express-813-814_org', 'coxs-bazar-express-813-814', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('coxs-bazar-express-813-814_dst', 'coxs-bazar-express-813-814', 'coxs-bazar', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('coxs-bazar-express-813-814_KA', 'coxs-bazar-express-813-814', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('coxs-bazar-express-813-814_KHA', 'coxs-bazar-express-813-814', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('coxs-bazar-express-813-814_GA', 'coxs-bazar-express-813-814', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('coxs-bazar-express-813-814_GHA', 'coxs-bazar-express-813-814', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('coxs-bazar-express-813-814_UMO', 'coxs-bazar-express-813-814', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('coxs-bazar-express-813-814_CHA', 'coxs-bazar-express-813-814', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('coxs-bazar-express-813-814_CHHA', 'coxs-bazar-express-813-814', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('coxs-bazar-express-813-814_JA', 'coxs-bazar-express-813-814', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('coxs-bazar-express-813-814_JHA', 'coxs-bazar-express-813-814', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('coxs-bazar-express-813-814_TA', 'coxs-bazar-express-813-814', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('parjatak-express-815-816', '816', '815', '816', 'Parjatak Express', 'পর্যটক এক্সপ্রেস', 'INTERCITY', 'EAST', 'BG', 'dhaka-kamalapur', 'coxs-bazar', 'Sunday', 18, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('parjatak-express-815-816_org', 'parjatak-express-815-816', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('parjatak-express-815-816_dst', 'parjatak-express-815-816', 'coxs-bazar', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parjatak-express-815-816_KA', 'parjatak-express-815-816', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parjatak-express-815-816_KHA', 'parjatak-express-815-816', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parjatak-express-815-816_GA', 'parjatak-express-815-816', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parjatak-express-815-816_GHA', 'parjatak-express-815-816', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parjatak-express-815-816_UMO', 'parjatak-express-815-816', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parjatak-express-815-816_CHA', 'parjatak-express-815-816', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parjatak-express-815-816_CHHA', 'parjatak-express-815-816', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parjatak-express-815-816_JA', 'parjatak-express-815-816', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parjatak-express-815-816_JHA', 'parjatak-express-815-816', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parjatak-express-815-816_TA', 'parjatak-express-815-816', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('shaikat-express-821-824', '821', '821', '824', 'Shaikat Express', 'সৈকত এক্সপ্রেস', 'INTERCITY', 'EAST', 'BG', 'chattogram', 'coxs-bazar', 'None', 12, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('shaikat-express-821-824_org', 'shaikat-express-821-824', 'chattogram', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('shaikat-express-821-824_dst', 'shaikat-express-821-824', 'coxs-bazar', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('shaikat-express-821-824_KA', 'shaikat-express-821-824', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('shaikat-express-821-824_KHA', 'shaikat-express-821-824', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('shaikat-express-821-824_GA', 'shaikat-express-821-824', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('shaikat-express-821-824_GHA', 'shaikat-express-821-824', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('shaikat-express-821-824_UMO', 'shaikat-express-821-824', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('shaikat-express-821-824_CHA', 'shaikat-express-821-824', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('shaikat-express-821-824_CHHA', 'shaikat-express-821-824', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('shaikat-express-821-824_JA', 'shaikat-express-821-824', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('shaikat-express-821-824_JHA', 'shaikat-express-821-824', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('shaikat-express-821-824_TA', 'shaikat-express-821-824', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('probal-express-822-823', '822', '822', '823', 'Probal Express', 'প্রবাল এক্সপ্রেস', 'INTERCITY', 'EAST', 'BG', 'chattogram', 'coxs-bazar', 'None', 12, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('probal-express-822-823_org', 'probal-express-822-823', 'chattogram', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('probal-express-822-823_dst', 'probal-express-822-823', 'coxs-bazar', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('probal-express-822-823_KA', 'probal-express-822-823', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('probal-express-822-823_KHA', 'probal-express-822-823', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('probal-express-822-823_GA', 'probal-express-822-823', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('probal-express-822-823_GHA', 'probal-express-822-823', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('probal-express-822-823_UMO', 'probal-express-822-823', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('probal-express-822-823_CHA', 'probal-express-822-823', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('probal-express-822-823_CHHA', 'probal-express-822-823', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('probal-express-822-823_JA', 'probal-express-822-823', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('probal-express-822-823_JHA', 'probal-express-822-823', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('probal-express-822-823_TA', 'probal-express-822-823', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('parabat-express-709-710', '710', '709', '710', 'Parabat Express', 'পারাবত এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'sylhet', 'Tuesday', 16, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('parabat-express-709-710_org', 'parabat-express-709-710', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('parabat-express-709-710_dst', 'parabat-express-709-710', 'sylhet', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parabat-express-709-710_KA', 'parabat-express-709-710', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parabat-express-709-710_KHA', 'parabat-express-709-710', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parabat-express-709-710_GA', 'parabat-express-709-710', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parabat-express-709-710_GHA', 'parabat-express-709-710', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parabat-express-709-710_UMO', 'parabat-express-709-710', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parabat-express-709-710_CHA', 'parabat-express-709-710', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parabat-express-709-710_CHHA', 'parabat-express-709-710', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parabat-express-709-710_JA', 'parabat-express-709-710', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parabat-express-709-710_JHA', 'parabat-express-709-710', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('parabat-express-709-710_TA', 'parabat-express-709-710', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('jayantika-express-717-718', '718', '717', '718', 'Jayantika Express', 'জয়ন্তিকা এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'sylhet', 'None', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('jayantika-express-717-718_org', 'jayantika-express-717-718', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('jayantika-express-717-718_dst', 'jayantika-express-717-718', 'sylhet', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('jayantika-express-717-718_KA', 'jayantika-express-717-718', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('jayantika-express-717-718_KHA', 'jayantika-express-717-718', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('jayantika-express-717-718_GA', 'jayantika-express-717-718', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('jayantika-express-717-718_GHA', 'jayantika-express-717-718', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('jayantika-express-717-718_UMO', 'jayantika-express-717-718', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('jayantika-express-717-718_CHA', 'jayantika-express-717-718', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('jayantika-express-717-718_CHHA', 'jayantika-express-717-718', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('jayantika-express-717-718_JA', 'jayantika-express-717-718', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('jayantika-express-717-718_JHA', 'jayantika-express-717-718', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('jayantika-express-717-718_TA', 'jayantika-express-717-718', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('paharika-express-719-720', '720', '719', '720', 'Paharika Express', 'পাহাড়িকা এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'chattogram', 'sylhet', 'Monday', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('paharika-express-719-720_org', 'paharika-express-719-720', 'chattogram', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('paharika-express-719-720_dst', 'paharika-express-719-720', 'sylhet', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('paharika-express-719-720_KA', 'paharika-express-719-720', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('paharika-express-719-720_KHA', 'paharika-express-719-720', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('paharika-express-719-720_GA', 'paharika-express-719-720', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('paharika-express-719-720_GHA', 'paharika-express-719-720', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('paharika-express-719-720_UMO', 'paharika-express-719-720', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('paharika-express-719-720_CHA', 'paharika-express-719-720', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('paharika-express-719-720_CHHA', 'paharika-express-719-720', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('paharika-express-719-720_JA', 'paharika-express-719-720', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('paharika-express-719-720_JHA', 'paharika-express-719-720', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('paharika-express-719-720_TA', 'paharika-express-719-720', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('udayan-express-723-724', '724', '723', '724', 'Udayan Express', 'উদয়ন এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'chattogram', 'sylhet', 'Sunday', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('udayan-express-723-724_org', 'udayan-express-723-724', 'chattogram', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('udayan-express-723-724_dst', 'udayan-express-723-724', 'sylhet', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('udayan-express-723-724_KA', 'udayan-express-723-724', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('udayan-express-723-724_KHA', 'udayan-express-723-724', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('udayan-express-723-724_GA', 'udayan-express-723-724', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('udayan-express-723-724_GHA', 'udayan-express-723-724', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('udayan-express-723-724_UMO', 'udayan-express-723-724', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('udayan-express-723-724_CHA', 'udayan-express-723-724', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('udayan-express-723-724_CHHA', 'udayan-express-723-724', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('udayan-express-723-724_JA', 'udayan-express-723-724', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('udayan-express-723-724_JHA', 'udayan-express-723-724', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('udayan-express-723-724_TA', 'udayan-express-723-724', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('upaban-express-739-740', '740', '739', '740', 'Upaban Express', 'উপবন এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'sylhet', 'Wednesday', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('upaban-express-739-740_org', 'upaban-express-739-740', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('upaban-express-739-740_dst', 'upaban-express-739-740', 'sylhet', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upaban-express-739-740_KA', 'upaban-express-739-740', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upaban-express-739-740_KHA', 'upaban-express-739-740', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upaban-express-739-740_GA', 'upaban-express-739-740', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upaban-express-739-740_GHA', 'upaban-express-739-740', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upaban-express-739-740_UMO', 'upaban-express-739-740', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upaban-express-739-740_CHA', 'upaban-express-739-740', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upaban-express-739-740_CHHA', 'upaban-express-739-740', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upaban-express-739-740_JA', 'upaban-express-739-740', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upaban-express-739-740_JHA', 'upaban-express-739-740', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upaban-express-739-740_TA', 'upaban-express-739-740', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('kalni-express-773-774', '774', '773', '774', 'Kalni Express', 'কালনী এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'sylhet', 'Friday', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('kalni-express-773-774_org', 'kalni-express-773-774', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('kalni-express-773-774_dst', 'kalni-express-773-774', 'sylhet', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kalni-express-773-774_KA', 'kalni-express-773-774', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kalni-express-773-774_KHA', 'kalni-express-773-774', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kalni-express-773-774_GA', 'kalni-express-773-774', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kalni-express-773-774_GHA', 'kalni-express-773-774', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kalni-express-773-774_UMO', 'kalni-express-773-774', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kalni-express-773-774_CHA', 'kalni-express-773-774', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kalni-express-773-774_CHHA', 'kalni-express-773-774', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kalni-express-773-774_JA', 'kalni-express-773-774', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kalni-express-773-774_JHA', 'kalni-express-773-774', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kalni-express-773-774_TA', 'kalni-express-773-774', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('tista-express-707-708', '708', '707', '708', 'Tista Express', 'তিস্তা এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'jamalpur-town', 'Monday', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('tista-express-707-708_org', 'tista-express-707-708', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('tista-express-707-708_dst', 'tista-express-707-708', 'jamalpur-town', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('tista-express-707-708_KA', 'tista-express-707-708', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('tista-express-707-708_KHA', 'tista-express-707-708', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('tista-express-707-708_GA', 'tista-express-707-708', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('tista-express-707-708_GHA', 'tista-express-707-708', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('tista-express-707-708_UMO', 'tista-express-707-708', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('tista-express-707-708_CHA', 'tista-express-707-708', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('tista-express-707-708_CHHA', 'tista-express-707-708', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('tista-express-707-708_JA', 'tista-express-707-708', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('tista-express-707-708_JHA', 'tista-express-707-708', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('tista-express-707-708_TA', 'tista-express-707-708', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('upakul-express-711-712', '712', '711', '712', 'Upakul Express', 'উপকূল এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'noakhali', 'Wednesday', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('upakul-express-711-712_org', 'upakul-express-711-712', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('upakul-express-711-712_dst', 'upakul-express-711-712', 'noakhali', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upakul-express-711-712_KA', 'upakul-express-711-712', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upakul-express-711-712_KHA', 'upakul-express-711-712', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upakul-express-711-712_GA', 'upakul-express-711-712', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upakul-express-711-712_GHA', 'upakul-express-711-712', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upakul-express-711-712_UMO', 'upakul-express-711-712', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upakul-express-711-712_CHA', 'upakul-express-711-712', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upakul-express-711-712_CHHA', 'upakul-express-711-712', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upakul-express-711-712_JA', 'upakul-express-711-712', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upakul-express-711-712_JHA', 'upakul-express-711-712', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('upakul-express-711-712_TA', 'upakul-express-711-712', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('meghna-express-729-730', '730', '729', '730', 'Meghna Express', 'মেঘনা এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'chattogram', 'chandpur', 'None', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('meghna-express-729-730_org', 'meghna-express-729-730', 'chattogram', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('meghna-express-729-730_dst', 'meghna-express-729-730', 'chandpur', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('meghna-express-729-730_KA', 'meghna-express-729-730', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('meghna-express-729-730_KHA', 'meghna-express-729-730', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('meghna-express-729-730_GA', 'meghna-express-729-730', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('meghna-express-729-730_GHA', 'meghna-express-729-730', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('meghna-express-729-730_UMO', 'meghna-express-729-730', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('meghna-express-729-730_CHA', 'meghna-express-729-730', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('meghna-express-729-730_CHHA', 'meghna-express-729-730', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('meghna-express-729-730_JA', 'meghna-express-729-730', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('meghna-express-729-730_JHA', 'meghna-express-729-730', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('meghna-express-729-730_TA', 'meghna-express-729-730', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('brahmaputra-express-743-744', '744', '743', '744', 'Brahmaputra Express', 'ব্রহ্মপুত্র এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'jamalpur-town', 'None', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('brahmaputra-express-743-744_org', 'brahmaputra-express-743-744', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('brahmaputra-express-743-744_dst', 'brahmaputra-express-743-744', 'jamalpur-town', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('brahmaputra-express-743-744_KA', 'brahmaputra-express-743-744', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('brahmaputra-express-743-744_KHA', 'brahmaputra-express-743-744', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('brahmaputra-express-743-744_GA', 'brahmaputra-express-743-744', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('brahmaputra-express-743-744_GHA', 'brahmaputra-express-743-744', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('brahmaputra-express-743-744_UMO', 'brahmaputra-express-743-744', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('brahmaputra-express-743-744_CHA', 'brahmaputra-express-743-744', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('brahmaputra-express-743-744_CHHA', 'brahmaputra-express-743-744', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('brahmaputra-express-743-744_JA', 'brahmaputra-express-743-744', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('brahmaputra-express-743-744_JHA', 'brahmaputra-express-743-744', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('brahmaputra-express-743-744_TA', 'brahmaputra-express-743-744', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('egarosindhur-provati-737-738', '738', '737', '738', 'Egarosindhur Provati', 'এগারসিন্ধুর প্রভাতী', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'kishoreganj', 'Wednesday', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('egarosindhur-provati-737-738_org', 'egarosindhur-provati-737-738', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('egarosindhur-provati-737-738_dst', 'egarosindhur-provati-737-738', 'kishoreganj', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-provati-737-738_KA', 'egarosindhur-provati-737-738', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-provati-737-738_KHA', 'egarosindhur-provati-737-738', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-provati-737-738_GA', 'egarosindhur-provati-737-738', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-provati-737-738_GHA', 'egarosindhur-provati-737-738', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-provati-737-738_UMO', 'egarosindhur-provati-737-738', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-provati-737-738_CHA', 'egarosindhur-provati-737-738', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-provati-737-738_CHHA', 'egarosindhur-provati-737-738', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-provati-737-738_JA', 'egarosindhur-provati-737-738', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-provati-737-738_JHA', 'egarosindhur-provati-737-738', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-provati-737-738_TA', 'egarosindhur-provati-737-738', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('egarosindhur-godhuli-749-750', '750', '749', '750', 'Egarosindhur Godhuli', 'এগারসিন্ধুর গোধূলী', 'INTERCITY', 'EAST', 'MG', 'dhaka-kamalapur', 'kishoreganj', 'None', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('egarosindhur-godhuli-749-750_org', 'egarosindhur-godhuli-749-750', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('egarosindhur-godhuli-749-750_dst', 'egarosindhur-godhuli-749-750', 'kishoreganj', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-godhuli-749-750_KA', 'egarosindhur-godhuli-749-750', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-godhuli-749-750_KHA', 'egarosindhur-godhuli-749-750', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-godhuli-749-750_GA', 'egarosindhur-godhuli-749-750', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-godhuli-749-750_GHA', 'egarosindhur-godhuli-749-750', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-godhuli-749-750_UMO', 'egarosindhur-godhuli-749-750', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-godhuli-749-750_CHA', 'egarosindhur-godhuli-749-750', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-godhuli-749-750_CHHA', 'egarosindhur-godhuli-749-750', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-godhuli-749-750_JA', 'egarosindhur-godhuli-749-750', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-godhuli-749-750_JHA', 'egarosindhur-godhuli-749-750', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('egarosindhur-godhuli-749-750_TA', 'egarosindhur-godhuli-749-750', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('bijoy-express-785-786', '786', '785', '786', 'Bijoy Express', 'বিজয় এক্সপ্রেস', 'INTERCITY', 'EAST', 'MG', 'chattogram', 'mymensingh', 'Wednesday', 14, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('bijoy-express-785-786_org', 'bijoy-express-785-786', 'chattogram', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('bijoy-express-785-786_dst', 'bijoy-express-785-786', 'mymensingh', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bijoy-express-785-786_KA', 'bijoy-express-785-786', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bijoy-express-785-786_KHA', 'bijoy-express-785-786', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bijoy-express-785-786_GA', 'bijoy-express-785-786', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bijoy-express-785-786_GHA', 'bijoy-express-785-786', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bijoy-express-785-786_UMO', 'bijoy-express-785-786', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bijoy-express-785-786_CHA', 'bijoy-express-785-786', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bijoy-express-785-786_CHHA', 'bijoy-express-785-786', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bijoy-express-785-786_JA', 'bijoy-express-785-786', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bijoy-express-785-786_JHA', 'bijoy-express-785-786', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bijoy-express-785-786_TA', 'bijoy-express-785-786', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('banalata-express-791-792', '792', '791', '792', 'Banalata Express (Non-Stop)', 'বনলতা এক্সপ্রেস (বিরতিহীন)', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'rajshahi', 'Friday', 16, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('banalata-express-791-792_org', 'banalata-express-791-792', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('banalata-express-791-792_dst', 'banalata-express-791-792', 'rajshahi', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('banalata-express-791-792_KA', 'banalata-express-791-792', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('banalata-express-791-792_KHA', 'banalata-express-791-792', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('banalata-express-791-792_GA', 'banalata-express-791-792', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('banalata-express-791-792_GHA', 'banalata-express-791-792', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('banalata-express-791-792_UMO', 'banalata-express-791-792', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('banalata-express-791-792_CHA', 'banalata-express-791-792', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('banalata-express-791-792_CHHA', 'banalata-express-791-792', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('banalata-express-791-792_JA', 'banalata-express-791-792', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('banalata-express-791-792_JHA', 'banalata-express-791-792', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('banalata-express-791-792_TA', 'banalata-express-791-792', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('silkcity-express-753-754', '754', '753', '754', 'Silkcity Express', 'সিল্কসিটি এক্সপ্রেস', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'rajshahi', 'Sunday', 16, 1796137292043);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('silkcity-express-753-754_org', 'silkcity-express-753-754', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('silkcity-express-753-754_dst', 'silkcity-express-753-754', 'rajshahi', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('silkcity-express-753-754_KA', 'silkcity-express-753-754', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('silkcity-express-753-754_KHA', 'silkcity-express-753-754', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('silkcity-express-753-754_GA', 'silkcity-express-753-754', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('silkcity-express-753-754_GHA', 'silkcity-express-753-754', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('silkcity-express-753-754_UMO', 'silkcity-express-753-754', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('silkcity-express-753-754_CHA', 'silkcity-express-753-754', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('silkcity-express-753-754_CHHA', 'silkcity-express-753-754', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('silkcity-express-753-754_JA', 'silkcity-express-753-754', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('silkcity-express-753-754_JHA', 'silkcity-express-753-754', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('silkcity-express-753-754_TA', 'silkcity-express-753-754', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('padma-express-759-760', '760', '759', '760', 'Padma Express', 'পদ্মা এক্সপ্রেস', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'rajshahi', 'Tuesday', 16, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('padma-express-759-760_org', 'padma-express-759-760', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('padma-express-759-760_dst', 'padma-express-759-760', 'rajshahi', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('padma-express-759-760_KA', 'padma-express-759-760', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('padma-express-759-760_KHA', 'padma-express-759-760', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('padma-express-759-760_GA', 'padma-express-759-760', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('padma-express-759-760_GHA', 'padma-express-759-760', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('padma-express-759-760_UMO', 'padma-express-759-760', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('padma-express-759-760_CHA', 'padma-express-759-760', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('padma-express-759-760_CHHA', 'padma-express-759-760', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('padma-express-759-760_JA', 'padma-express-759-760', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('padma-express-759-760_JHA', 'padma-express-759-760', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('padma-express-759-760_TA', 'padma-express-759-760', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('sundarban-express-725-726', '726', '725', '726', 'Sundarban Express (via Padma Bridge)', 'সুন্দরবন এক্সপ্রেস (পদ্মা সেতু হয়ে)', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'khulna', 'Wednesday', 16, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('sundarban-express-725-726_org', 'sundarban-express-725-726', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('sundarban-express-725-726_dst', 'sundarban-express-725-726', 'khulna', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sundarban-express-725-726_KA', 'sundarban-express-725-726', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sundarban-express-725-726_KHA', 'sundarban-express-725-726', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sundarban-express-725-726_GA', 'sundarban-express-725-726', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sundarban-express-725-726_GHA', 'sundarban-express-725-726', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sundarban-express-725-726_UMO', 'sundarban-express-725-726', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sundarban-express-725-726_CHA', 'sundarban-express-725-726', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sundarban-express-725-726_CHHA', 'sundarban-express-725-726', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sundarban-express-725-726_JA', 'sundarban-express-725-726', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sundarban-express-725-726_JHA', 'sundarban-express-725-726', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('sundarban-express-725-726_TA', 'sundarban-express-725-726', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('benapole-express-795-796', '796', '795', '796', 'Benapole Express (via Padma Bridge)', 'বেনাপোল এক্সপ্রেস (পদ্মা সেতু হয়ে)', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'benapole', 'Wednesday', 16, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('benapole-express-795-796_org', 'benapole-express-795-796', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('benapole-express-795-796_dst', 'benapole-express-795-796', 'benapole', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('benapole-express-795-796_KA', 'benapole-express-795-796', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('benapole-express-795-796_KHA', 'benapole-express-795-796', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('benapole-express-795-796_GA', 'benapole-express-795-796', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('benapole-express-795-796_GHA', 'benapole-express-795-796', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('benapole-express-795-796_UMO', 'benapole-express-795-796', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('benapole-express-795-796_CHA', 'benapole-express-795-796', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('benapole-express-795-796_CHHA', 'benapole-express-795-796', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('benapole-express-795-796_JA', 'benapole-express-795-796', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('benapole-express-795-796_JHA', 'benapole-express-795-796', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('benapole-express-795-796_TA', 'benapole-express-795-796', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('chitra-express-763-764', '764', '763', '764', 'Chitra Express', 'চিত্রা এক্সপ্রেস', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'khulna', 'Monday', 16, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('chitra-express-763-764_org', 'chitra-express-763-764', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('chitra-express-763-764_dst', 'chitra-express-763-764', 'khulna', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chitra-express-763-764_KA', 'chitra-express-763-764', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chitra-express-763-764_KHA', 'chitra-express-763-764', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chitra-express-763-764_GA', 'chitra-express-763-764', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chitra-express-763-764_GHA', 'chitra-express-763-764', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chitra-express-763-764_UMO', 'chitra-express-763-764', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chitra-express-763-764_CHA', 'chitra-express-763-764', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chitra-express-763-764_CHHA', 'chitra-express-763-764', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chitra-express-763-764_JA', 'chitra-express-763-764', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chitra-express-763-764_JHA', 'chitra-express-763-764', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chitra-express-763-764_TA', 'chitra-express-763-764', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('panchagarh-express-793-794', '794', '793', '794', 'Panchagarh Express (Semi Non-Stop)', 'পঞ্চগড় এক্সপ্রেস', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'panchagarh', 'None', 16, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('panchagarh-express-793-794_org', 'panchagarh-express-793-794', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('panchagarh-express-793-794_dst', 'panchagarh-express-793-794', 'panchagarh', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('panchagarh-express-793-794_KA', 'panchagarh-express-793-794', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('panchagarh-express-793-794_KHA', 'panchagarh-express-793-794', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('panchagarh-express-793-794_GA', 'panchagarh-express-793-794', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('panchagarh-express-793-794_GHA', 'panchagarh-express-793-794', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('panchagarh-express-793-794_UMO', 'panchagarh-express-793-794', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('panchagarh-express-793-794_CHA', 'panchagarh-express-793-794', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('panchagarh-express-793-794_CHHA', 'panchagarh-express-793-794', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('panchagarh-express-793-794_JA', 'panchagarh-express-793-794', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('panchagarh-express-793-794_JHA', 'panchagarh-express-793-794', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('panchagarh-express-793-794_TA', 'panchagarh-express-793-794', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('kurigram-express-797-798', '798', '797', '798', 'Kurigram Express', 'কুড়িগ্রাম এক্সপ্রেস', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'kurigram', 'Wednesday', 16, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('kurigram-express-797-798_org', 'kurigram-express-797-798', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('kurigram-express-797-798_dst', 'kurigram-express-797-798', 'kurigram', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kurigram-express-797-798_KA', 'kurigram-express-797-798', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kurigram-express-797-798_KHA', 'kurigram-express-797-798', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kurigram-express-797-798_GA', 'kurigram-express-797-798', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kurigram-express-797-798_GHA', 'kurigram-express-797-798', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kurigram-express-797-798_UMO', 'kurigram-express-797-798', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kurigram-express-797-798_CHA', 'kurigram-express-797-798', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kurigram-express-797-798_CHHA', 'kurigram-express-797-798', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kurigram-express-797-798_JA', 'kurigram-express-797-798', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kurigram-express-797-798_JHA', 'kurigram-express-797-798', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('kurigram-express-797-798_TA', 'kurigram-express-797-798', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('rangpur-express-771-772', '772', '771', '772', 'Rangpur Express', 'রংপুর এক্সপ্রেস', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'rangpur', 'Monday', 16, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('rangpur-express-771-772_org', 'rangpur-express-771-772', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('rangpur-express-771-772_dst', 'rangpur-express-771-772', 'rangpur', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('rangpur-express-771-772_KA', 'rangpur-express-771-772', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('rangpur-express-771-772_KHA', 'rangpur-express-771-772', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('rangpur-express-771-772_GA', 'rangpur-express-771-772', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('rangpur-express-771-772_GHA', 'rangpur-express-771-772', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('rangpur-express-771-772_UMO', 'rangpur-express-771-772', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('rangpur-express-771-772_CHA', 'rangpur-express-771-772', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('rangpur-express-771-772_CHHA', 'rangpur-express-771-772', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('rangpur-express-771-772_JA', 'rangpur-express-771-772', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('rangpur-express-771-772_JHA', 'rangpur-express-771-772', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('rangpur-express-771-772_TA', 'rangpur-express-771-772', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('nilsagar-express-765-766', '766', '765', '766', 'Nilsagar Express', 'নীলসাগর এক্সপ্রেস', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'chilahati', 'Sunday', 16, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('nilsagar-express-765-766_org', 'nilsagar-express-765-766', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('nilsagar-express-765-766_dst', 'nilsagar-express-765-766', 'chilahati', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('nilsagar-express-765-766_KA', 'nilsagar-express-765-766', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('nilsagar-express-765-766_KHA', 'nilsagar-express-765-766', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('nilsagar-express-765-766_GA', 'nilsagar-express-765-766', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('nilsagar-express-765-766_GHA', 'nilsagar-express-765-766', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('nilsagar-express-765-766_UMO', 'nilsagar-express-765-766', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('nilsagar-express-765-766_CHA', 'nilsagar-express-765-766', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('nilsagar-express-765-766_CHHA', 'nilsagar-express-765-766', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('nilsagar-express-765-766_JA', 'nilsagar-express-765-766', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('nilsagar-express-765-766_JHA', 'nilsagar-express-765-766', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('nilsagar-express-765-766_TA', 'nilsagar-express-765-766', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('ekota-express-705-706', '706', '705', '706', 'Ekota Express', 'একতা এক্সপ্রেস', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'panchagarh', 'None', 16, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('ekota-express-705-706_org', 'ekota-express-705-706', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('ekota-express-705-706_dst', 'ekota-express-705-706', 'panchagarh', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('ekota-express-705-706_KA', 'ekota-express-705-706', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('ekota-express-705-706_KHA', 'ekota-express-705-706', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('ekota-express-705-706_GA', 'ekota-express-705-706', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('ekota-express-705-706_GHA', 'ekota-express-705-706', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('ekota-express-705-706_UMO', 'ekota-express-705-706', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('ekota-express-705-706_CHA', 'ekota-express-705-706', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('ekota-express-705-706_CHHA', 'ekota-express-705-706', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('ekota-express-705-706_JA', 'ekota-express-705-706', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('ekota-express-705-706_JHA', 'ekota-express-705-706', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('ekota-express-705-706_TA', 'ekota-express-705-706', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('drutojan-express-757-758', '758', '757', '758', 'Drutojan Express', 'দ্রুতযান এক্সপ্রেস', 'INTERCITY', 'WEST', 'BG', 'dhaka-kamalapur', 'panchagarh', 'None', 16, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('drutojan-express-757-758_org', 'drutojan-express-757-758', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('drutojan-express-757-758_dst', 'drutojan-express-757-758', 'panchagarh', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('drutojan-express-757-758_KA', 'drutojan-express-757-758', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('drutojan-express-757-758_KHA', 'drutojan-express-757-758', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('drutojan-express-757-758_GA', 'drutojan-express-757-758', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('drutojan-express-757-758_GHA', 'drutojan-express-757-758', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('drutojan-express-757-758_UMO', 'drutojan-express-757-758', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('drutojan-express-757-758_CHA', 'drutojan-express-757-758', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('drutojan-express-757-758_CHHA', 'drutojan-express-757-758', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('drutojan-express-757-758_JA', 'drutojan-express-757-758', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('drutojan-express-757-758_JHA', 'drutojan-express-757-758', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('drutojan-express-757-758_TA', 'drutojan-express-757-758', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('dhaka-mail-1', '1', '1', '2', 'Dhaka Mail', 'ঢাকা মেইল', 'MAIL_EXPRESS', 'EAST', 'MG', 'chattogram', 'dhaka-kamalapur', 'None', 14, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('dhaka-mail-1_org', 'dhaka-mail-1', 'chattogram', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('dhaka-mail-1_dst', 'dhaka-mail-1', 'dhaka-kamalapur', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('dhaka-mail-1_KA', 'dhaka-mail-1', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('dhaka-mail-1_KHA', 'dhaka-mail-1', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('dhaka-mail-1_GA', 'dhaka-mail-1', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('dhaka-mail-1_GHA', 'dhaka-mail-1', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('dhaka-mail-1_UMO', 'dhaka-mail-1', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('dhaka-mail-1_CHA', 'dhaka-mail-1', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('dhaka-mail-1_CHHA', 'dhaka-mail-1', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('dhaka-mail-1_JA', 'dhaka-mail-1', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('dhaka-mail-1_JHA', 'dhaka-mail-1', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('dhaka-mail-1_TA', 'dhaka-mail-1', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('chattogram-mail-2', '2', '1', '2', 'Chattogram Mail', 'চট্টগ্রাম মেইল', 'MAIL_EXPRESS', 'EAST', 'MG', 'dhaka-kamalapur', 'chattogram', 'None', 14, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('chattogram-mail-2_org', 'chattogram-mail-2', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('chattogram-mail-2_dst', 'chattogram-mail-2', 'chattogram', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattogram-mail-2_KA', 'chattogram-mail-2', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattogram-mail-2_KHA', 'chattogram-mail-2', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattogram-mail-2_GA', 'chattogram-mail-2', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattogram-mail-2_GHA', 'chattogram-mail-2', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattogram-mail-2_UMO', 'chattogram-mail-2', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattogram-mail-2_CHA', 'chattogram-mail-2', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattogram-mail-2_CHHA', 'chattogram-mail-2', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattogram-mail-2_JA', 'chattogram-mail-2', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattogram-mail-2_JHA', 'chattogram-mail-2', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('chattogram-mail-2_TA', 'chattogram-mail-2', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('karnaphuli-express-3-4', '4', '3', '4', 'Karnaphuli Commuter / Express', 'কর্ণফুলী এক্সপ্রেস', 'MAIL_EXPRESS', 'EAST', 'MG', 'dhaka-kamalapur', 'chattogram', 'None', 12, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('karnaphuli-express-3-4_org', 'karnaphuli-express-3-4', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('karnaphuli-express-3-4_dst', 'karnaphuli-express-3-4', 'chattogram', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('karnaphuli-express-3-4_KA', 'karnaphuli-express-3-4', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('karnaphuli-express-3-4_KHA', 'karnaphuli-express-3-4', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('karnaphuli-express-3-4_GA', 'karnaphuli-express-3-4', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('karnaphuli-express-3-4_GHA', 'karnaphuli-express-3-4', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('karnaphuli-express-3-4_UMO', 'karnaphuli-express-3-4', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('karnaphuli-express-3-4_CHA', 'karnaphuli-express-3-4', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('karnaphuli-express-3-4_CHHA', 'karnaphuli-express-3-4', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('karnaphuli-express-3-4_JA', 'karnaphuli-express-3-4', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('karnaphuli-express-3-4_JHA', 'karnaphuli-express-3-4', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('karnaphuli-express-3-4_TA', 'karnaphuli-express-3-4', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('surma-mail-9-10', '10', '9', '10', 'Surma Mail', 'সুরমা মেইল', 'MAIL_EXPRESS', 'EAST', 'MG', 'dhaka-kamalapur', 'sylhet', 'None', 12, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('surma-mail-9-10_org', 'surma-mail-9-10', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('surma-mail-9-10_dst', 'surma-mail-9-10', 'sylhet', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('surma-mail-9-10_KA', 'surma-mail-9-10', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('surma-mail-9-10_KHA', 'surma-mail-9-10', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('surma-mail-9-10_GA', 'surma-mail-9-10', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('surma-mail-9-10_GHA', 'surma-mail-9-10', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('surma-mail-9-10_UMO', 'surma-mail-9-10', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('surma-mail-9-10_CHA', 'surma-mail-9-10', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('surma-mail-9-10_CHHA', 'surma-mail-9-10', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('surma-mail-9-10_JA', 'surma-mail-9-10', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('surma-mail-9-10_JHA', 'surma-mail-9-10', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('surma-mail-9-10_TA', 'surma-mail-9-10', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('uttara-express-31-32', '32', '31', '32', 'Uttara Express', 'উত্তরা এক্সপ্রেস', 'MAIL_EXPRESS', 'WEST', 'BG', 'rajshahi', 'parbatipur', 'None', 12, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('uttara-express-31-32_org', 'uttara-express-31-32', 'rajshahi', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('uttara-express-31-32_dst', 'uttara-express-31-32', 'parbatipur', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('uttara-express-31-32_KA', 'uttara-express-31-32', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('uttara-express-31-32_KHA', 'uttara-express-31-32', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('uttara-express-31-32_GA', 'uttara-express-31-32', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('uttara-express-31-32_GHA', 'uttara-express-31-32', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('uttara-express-31-32_UMO', 'uttara-express-31-32', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('uttara-express-31-32_CHA', 'uttara-express-31-32', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('uttara-express-31-32_CHHA', 'uttara-express-31-32', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('uttara-express-31-32_JA', 'uttara-express-31-32', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('uttara-express-31-32_JHA', 'uttara-express-31-32', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('uttara-express-31-32_TA', 'uttara-express-31-32', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('titas-commuter-33-36', '34', '33', '34', 'Titas Commuter', 'তিতাস কমিউটার', 'COMMUTER', 'EAST', 'MG', 'dhaka-kamalapur', 'akhoura', 'None', 10, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('titas-commuter-33-36_org', 'titas-commuter-33-36', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('titas-commuter-33-36_dst', 'titas-commuter-33-36', 'akhoura', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('titas-commuter-33-36_KA', 'titas-commuter-33-36', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('titas-commuter-33-36_KHA', 'titas-commuter-33-36', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('titas-commuter-33-36_GA', 'titas-commuter-33-36', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('titas-commuter-33-36_GHA', 'titas-commuter-33-36', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('titas-commuter-33-36_UMO', 'titas-commuter-33-36', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('titas-commuter-33-36_CHA', 'titas-commuter-33-36', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('titas-commuter-33-36_CHHA', 'titas-commuter-33-36', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('titas-commuter-33-36_JA', 'titas-commuter-33-36', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('titas-commuter-33-36_JHA', 'titas-commuter-33-36', 'JHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('titas-commuter-33-36_TA', 'titas-commuter-33-36', 'TA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('narayanganj-commuter-1001', '1001', '1001', '1002', 'Narayanganj Commuter', 'নারায়ণগঞ্জ কমিউটার', 'COMMUTER', 'EAST', 'DG', 'dhaka-kamalapur', 'narayanganj', 'None', 8, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('narayanganj-commuter-1001_org', 'narayanganj-commuter-1001', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('narayanganj-commuter-1001_dst', 'narayanganj-commuter-1001', 'narayanganj', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('narayanganj-commuter-1001_KA', 'narayanganj-commuter-1001', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('narayanganj-commuter-1001_KHA', 'narayanganj-commuter-1001', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('narayanganj-commuter-1001_GA', 'narayanganj-commuter-1001', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('narayanganj-commuter-1001_GHA', 'narayanganj-commuter-1001', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('narayanganj-commuter-1001_UMO', 'narayanganj-commuter-1001', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('narayanganj-commuter-1001_CHA', 'narayanganj-commuter-1001', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('narayanganj-commuter-1001_CHHA', 'narayanganj-commuter-1001', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('narayanganj-commuter-1001_JA', 'narayanganj-commuter-1001', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('turag-commuter-100', '100', '99', '100', 'Turag Commuter', 'তুরাগ কমিউটার', 'COMMUTER', 'EAST', 'DG', 'dhaka-kamalapur', 'dhaka-biman-bandar', 'None', 8, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('turag-commuter-100_org', 'turag-commuter-100', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('turag-commuter-100_dst', 'turag-commuter-100', 'dhaka-biman-bandar', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turag-commuter-100_KA', 'turag-commuter-100', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turag-commuter-100_KHA', 'turag-commuter-100', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turag-commuter-100_GA', 'turag-commuter-100', 'GA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turag-commuter-100_GHA', 'turag-commuter-100', 'GHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turag-commuter-100_UMO', 'turag-commuter-100', 'UMO', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turag-commuter-100_CHA', 'turag-commuter-100', 'CHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turag-commuter-100_CHHA', 'turag-commuter-100', 'CHHA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('turag-commuter-100_JA', 'turag-commuter-100', 'JA', 'S_CHAIR', 60, '2+2');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('maitree-express-13109', '13109', '13109', '13110', 'Maitree Express (Dhaka ⇌ Kolkata)', 'মৈত্রী এক্সপ্রেস (ঢাকা ⇌ কলকাতা)', 'INTERNATIONAL', 'WEST', 'BG', 'dhaka-kamalapur', 'kolkata-chitpur', 'Monday, Thursday', 12, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('maitree-express-13109_org', 'maitree-express-13109', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('maitree-express-13109_dst', 'maitree-express-13109', 'kolkata-chitpur', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('maitree-express-13109_KA', 'maitree-express-13109', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('maitree-express-13109_KHA', 'maitree-express-13109', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('maitree-express-13109_GA', 'maitree-express-13109', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('maitree-express-13109_GHA', 'maitree-express-13109', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('maitree-express-13109_UMO', 'maitree-express-13109', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('maitree-express-13109_CHA', 'maitree-express-13109', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('maitree-express-13109_CHHA', 'maitree-express-13109', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('maitree-express-13109_JA', 'maitree-express-13109', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('maitree-express-13109_JHA', 'maitree-express-13109', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('maitree-express-13109_TA', 'maitree-express-13109', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('bandhan-express-13129', '13129', '13129', '13130', 'Bandhan Express (Khulna ⇌ Kolkata)', 'বন্ধন এক্সপ্রেস (খুলনা ⇌ কলকাতা)', 'INTERNATIONAL', 'WEST', 'BG', 'khulna', 'kolkata-chitpur', 'Tuesday, Sunday', 10, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('bandhan-express-13129_org', 'bandhan-express-13129', 'khulna', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('bandhan-express-13129_dst', 'bandhan-express-13129', 'kolkata-chitpur', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bandhan-express-13129_KA', 'bandhan-express-13129', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bandhan-express-13129_KHA', 'bandhan-express-13129', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bandhan-express-13129_GA', 'bandhan-express-13129', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bandhan-express-13129_GHA', 'bandhan-express-13129', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bandhan-express-13129_UMO', 'bandhan-express-13129', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bandhan-express-13129_CHA', 'bandhan-express-13129', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bandhan-express-13129_CHHA', 'bandhan-express-13129', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bandhan-express-13129_JA', 'bandhan-express-13129', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bandhan-express-13129_JHA', 'bandhan-express-13129', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('bandhan-express-13129_TA', 'bandhan-express-13129', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO trains (id, number, up_train_number, down_train_number, name_en, name_bn, category, zone, gauge_type, origin_station_id, destination_station_id, off_day, total_coaches, created_at) VALUES ('mitali-express-13131', '13131', '13131', '13132', 'Mitali Express (Dhaka ⇌ New Jalpaiguri)', 'মিতালী এক্সপ্রেস (ঢাকা ⇌ নিউ জলপাইগুড়ি)', 'INTERNATIONAL', 'WEST', 'BG', 'dhaka-kamalapur', 'new-jalpaiguri', 'Tuesday, Friday', 10, 1796137292044);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('mitali-express-13131_org', 'mitali-express-13131', 'dhaka-kamalapur', 1, 0, NULL, '07:00', 0);
INSERT OR REPLACE INTO train_routes (id, train_id, station_id, stop_sequence, segment_index, arrival_time, departure_time, distance_km) VALUES ('mitali-express-13131_dst', 'mitali-express-13131', 'new-jalpaiguri', 2, 1, '12:30', NULL, 320);
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mitali-express-13131_KA', 'mitali-express-13131', 'KA', 'AC_B', 28, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mitali-express-13131_KHA', 'mitali-express-13131', 'KHA', 'SNIGDHA', 55, '2+2');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mitali-express-13131_GA', 'mitali-express-13131', 'GA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mitali-express-13131_GHA', 'mitali-express-13131', 'GHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mitali-express-13131_UMO', 'mitali-express-13131', 'UMO', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mitali-express-13131_CHA', 'mitali-express-13131', 'CHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mitali-express-13131_CHHA', 'mitali-express-13131', 'CHHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mitali-express-13131_JA', 'mitali-express-13131', 'JA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mitali-express-13131_JHA', 'mitali-express-13131', 'JHA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO coaches (id, train_id, coach_code, coach_class, total_seats, layout_type) VALUES ('mitali-express-13131_TA', 'mitali-express-13131', 'TA', 'S_CHAIR', 90, '2+3');
INSERT OR REPLACE INTO staff_users (id, username, password_hash, full_name, email, role, assigned_zone, assigned_station_id, status, created_at) VALUES ('staff_superadmin_01', 'superadmin', '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', 'Director General (Rail Bhaban HQ)', 'dg@railway.gov.bd', 'SUPER_ADMIN', 'ALL', NULL, 'ACTIVE', 1796137292044);
INSERT OR REPLACE INTO staff_users (id, username, password_hash, full_name, email, role, assigned_zone, assigned_station_id, status, created_at) VALUES ('staff_sysadmin_01', 'sysadmin', '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', 'Chief Systems Architect (IT Ops)', 'it.edge@railway.gov.bd', 'SYSTEM_ADMIN', 'ALL', NULL, 'ACTIVE', 1796137292044);
INSERT OR REPLACE INTO staff_users (id, username, password_hash, full_name, email, role, assigned_zone, assigned_station_id, status, created_at) VALUES ('staff_drm_east_01', 'drm_east', '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', 'Divisional Railway Manager (Eastern Zone)', 'drm.east@railway.gov.bd', 'ZONE_ADMIN', 'EAST', NULL, 'ACTIVE', 1796137292044);
INSERT OR REPLACE INTO staff_users (id, username, password_hash, full_name, email, role, assigned_zone, assigned_station_id, status, created_at) VALUES ('staff_drm_west_01', 'drm_west', '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', 'Divisional Railway Manager (Western Zone)', 'drm.west@railway.gov.bd', 'ZONE_ADMIN', 'WEST', NULL, 'ACTIVE', 1796137292044);
INSERT OR REPLACE INTO staff_users (id, username, password_hash, full_name, email, role, assigned_zone, assigned_station_id, status, created_at) VALUES ('staff_station_master_01', 'station_master_da', '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', 'Station Master (Kamalapur, Dhaka)', 'sm.kamalapur@railway.gov.bd', 'STATION_ADMIN', 'EAST', 'dhaka-kamalapur', 'ACTIVE', 1796137292044);
INSERT OR REPLACE INTO staff_users (id, username, password_hash, full_name, email, role, assigned_zone, assigned_station_id, status, created_at) VALUES ('staff_counter_clerk_01', 'counter_clerk_04', '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', 'Booking Clerk (Counter No. 4, Kamalapur)', 'counter4.da@railway.gov.bd', 'TICKET_COUNTER', 'EAST', 'dhaka-kamalapur', 'ACTIVE', 1796137292044);
INSERT OR REPLACE INTO staff_users (id, username, password_hash, full_name, email, role, assigned_zone, assigned_station_id, status, created_at) VALUES ('staff_tte_inspector_01', 'tte_inspector_702', '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', 'Travelling Ticket Examiner (Suborno Express 702)', 'tte.suborno@railway.gov.bd', 'TICKET_CHECKER', 'EAST', NULL, 'ACTIVE', 1796137292044);
INSERT OR REPLACE INTO staff_users (id, username, password_hash, full_name, email, role, assigned_zone, assigned_station_id, status, created_at) VALUES ('staff_finance_auditor_01', 'finance_auditor', '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918', 'Chief Accounts & Settlement Officer', 'settlement.audit@railway.gov.bd', 'FINANCE_AUDITOR', 'ALL', NULL, 'ACTIVE', 1796137292044);
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0001', 'bd-railway-logo.svg', 'media/branding/bd-railway-logo.svg', '/media/branding/bd-railway-logo.svg', 'image/svg+xml', 1436, 120, 120, '61fcfcca8c68acde38c309d901c5bd131708a3255fdfdba22a00a9aeba574492', 'Official Bangladesh Railway Emblem', 'বাংলাদেশ রেলওয়ের সরকারি প্রতীক', 'LOGO', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0002', 'hero-suborno-banner.svg', 'media/trains/hero-suborno-banner.svg', '/media/trains/hero-suborno-banner.svg', 'image/svg+xml', 4180, 1200, 600, '5d48aa7c5f20382d8f2ff8f0798fefb561b16abe5458e7c0f260a950bb4c2a48', 'Suborno Express 701/702 Premier Non-Stop Intercity Train', 'সুবর্ণ এক্সপ্রেস ৭০১/৭০২ বিরতিহীন আন্তঃনগর ট্রেন', 'HERO_BANNER', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0003', 'sonar-bangla-express.svg', 'media/trains/sonar-bangla-express.svg', '/media/trains/sonar-bangla-express.svg', 'image/svg+xml', 2223, 120, 120, 'bac3b2a4c1cf9de1a706220768592d7febdd07fc52e3ce5a6ce7fa87defbd914', 'Sonar Bangla Express 787/788 Air-Conditioned High Speed Intercity', 'সোনার বাংলা এক্সপ্রেস ৭৮৭/৭৮৮ আধুনিক আন্তঃনগর ট্রেন', 'TRAIN_PHOTO', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0004', 'padma-bridge-rail.svg', 'media/trains/padma-bridge-rail.svg', '/media/trains/padma-bridge-rail.svg', 'image/svg+xml', 2596, 120, 120, 'f7f38afb3d2ab014ed20a16d16819cb223603b168c3c403eaa91a56bbe0063ce', 'Padma Multipurpose Bridge Rail Link Connecting Dhaka to South-Western Bangladesh', 'পদ্মা সেতু রেল সংযোগ - দক্ষিণ-পশ্চিমাঞ্চলের প্রবেশদ্বার', 'TRAIN_PHOTO', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0005', 'coxs-bazar-express.svg', 'media/trains/coxs-bazar-express.svg', '/media/trains/coxs-bazar-express.svg', 'image/svg+xml', 2020, 120, 120, '64ba638a5c49e89ae9c57fd45b9b1b046a6b2278029aa99ed90f78785a207d29', 'Cox''s Bazar Express 813/814 World Iconic Oyster Station Rail Route', 'কক্সবাজার এক্সপ্রেস ৮১৩/৮১৪ ঝিনুক আকৃতির আন্তর্জাতিক স্টেশন', 'TRAIN_PHOTO', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0006', 'route-dhaka-ctg.svg', 'media/routes/route-dhaka-ctg.svg', '/media/routes/route-dhaka-ctg.svg', 'image/svg+xml', 980, 400, 240, '93fb9dcb0b20cdaeda83635f30f56bb8c7ec71fcc436f41d5d428e65b2213e27', 'Dhaka to Chattogram Premier Route', 'ঢাকা - চট্টগ্রাম প্রধান রুট', 'STATION_PHOTO', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0007', 'route-dhaka-coxsbazar.svg', 'media/routes/route-dhaka-coxsbazar.svg', '/media/routes/route-dhaka-coxsbazar.svg', 'image/svg+xml', 913, 400, 240, '42471444e552914b534a4a94395a504fe6c470f727185559dfbc832288d66c3e', 'Dhaka to Cox''s Bazar Tourist Route', 'ঢাকা - কক্সবাজার পর্যটন রুট', 'STATION_PHOTO', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0008', 'route-dhaka-sylhet.svg', 'media/routes/route-dhaka-sylhet.svg', '/media/routes/route-dhaka-sylhet.svg', 'image/svg+xml', 893, 400, 240, '057b48db31a301d7e85ad71e202ecbc4a36664db815680ab8ff40e51c916d9ce', 'Dhaka to Sylhet Tea Garden Route', 'ঢাকা - সিলেট সুরমা রুট', 'STATION_PHOTO', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0009', 'route-dhaka-rajshahi.svg', 'media/routes/route-dhaka-rajshahi.svg', '/media/routes/route-dhaka-rajshahi.svg', 'image/svg+xml', 908, 400, 240, '5ffb77e6833bc91e87003734d05a64abfa4fe2fd1be698101de8cc4be2412a71', 'Dhaka to Rajshahi Silk City Route', 'ঢাকা - রাজশাহী সিল্কসিটি রুট', 'STATION_PHOTO', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0010', 'bkash.svg', 'media/payments/bkash.svg', '/media/payments/bkash.svg', 'image/svg+xml', 472, 120, 120, 'cdb997b7f25f472d47ec89ef1a0984c0a8dd774799ff31e721c27416db62e9b5', 'bKash Mobile Financial Services', 'বিকাশ', 'PAYMENT_ICON', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0011', 'nagad.svg', 'media/payments/nagad.svg', '/media/payments/nagad.svg', 'image/svg+xml', 414, 120, 120, '811b01ab3a00325b8d01492279033d3e198e63a06152f9c213033b73a4644536', 'Nagad Post Office Digital Financial Service', 'নগদ', 'PAYMENT_ICON', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0012', 'rocket.svg', 'media/payments/rocket.svg', '/media/payments/rocket.svg', 'image/svg+xml', 417, 120, 120, 'c2a9e09c18101d26b83c7ae7097fe93223a975c1fae19652e88d04ffb29be037', 'DBBL Rocket', 'রকেট', 'PAYMENT_ICON', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0013', 'upay.svg', 'media/payments/upay.svg', '/media/payments/upay.svg', 'image/svg+xml', 403, 120, 120, 'cb452def3d8681a912d8db9507bbda8f6c54b0426aad3e75ebe75de4fb264bb9', 'UCB Upay', 'উপায়', 'PAYMENT_ICON', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0014', 'visa.svg', 'media/payments/visa.svg', '/media/payments/visa.svg', 'image/svg+xml', 355, 120, 120, 'c623cb0bf709d2c07097ab53e5d809451b643bfcbaf0d116784b9966a0b1c144', 'Visa Credit and Debit Cards', 'ভিসা কার্ড', 'PAYMENT_ICON', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0015', 'mastercard.svg', 'media/payments/mastercard.svg', '/media/payments/mastercard.svg', 'image/svg+xml', 301, 120, 120, '6b7f44cf686ceba977627bafd10a1359e95870040ad7c82f6215948936f6dafc', 'Mastercard Debit and Credit Cards', 'মাস্টারকার্ড', 'PAYMENT_ICON', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0016', 'nexus.svg', 'media/payments/nexus.svg', '/media/payments/nexus.svg', 'image/svg+xml', 321, 120, 120, '8b199fc157ad850a5e6e11c2adf8ffaccc16977c79f5cf00249e378fb3dbbbd4', 'Dutch-Bangla Bank NexusPay', 'নেক্সাস পে', 'PAYMENT_ICON', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0017', 'sslcommerz.svg', 'media/payments/sslcommerz.svg', '/media/payments/sslcommerz.svg', 'image/svg+xml', 457, 120, 120, 'b57e3f79221bfce155f88b338b5f2613d161c8730aafccff53ab28011846f813', 'SSLCommerz Unified Payment Gateway', 'এসএসএল কমার্জ', 'PAYMENT_ICON', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0018', 'trust-nid.svg', 'media/icons/trust-nid.svg', '/media/icons/trust-nid.svg', 'image/svg+xml', 314, 120, 120, 'ff74a64f3e6a4fb5de89248a7875651bc0b278bcfdc4b89fcf5198e1a38239f0', 'Govt Porichoy KYC Verified', 'পরিচয় জাতীয় পরিচয়পত্র যাচাইকৃত', 'NOTICE_ATTACHMENT', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0019', 'trust-zero-charge.svg', 'media/icons/trust-zero-charge.svg', '/media/icons/trust-zero-charge.svg', 'image/svg+xml', 334, 120, 120, '47124e63658ca7709d82a7c33896247306ef57a4cb8fb8eeb4c2e7f93f608f08', '৳0 Service Charge Public Transit', '০ টাকা সার্ভিস চার্জ', 'NOTICE_ATTACHMENT', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0020', 'trust-speed.svg', 'media/icons/trust-speed.svg', '/media/icons/trust-speed.svg', 'image/svg+xml', 259, 120, 120, '8b024b109d007ea69a9f1dc2ffbb4e98c07fbfb580d4f1aafdd16c5c78dad4b4', 'Cloudflare Edge 50ms High Speed Booking', 'ক্লাউডফ্লেয়ার এজ ৫০মি.সে দ্রুত বুকিং', 'NOTICE_ATTACHMENT', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO media_assets (id, filename, r2_key, public_url, mime_type, file_size_bytes, width, height, sha256_hash, alt_text_en, alt_text_bn, category, uploaded_by_user_id, created_at) VALUES ('media_0021', 'whatsapp.svg', 'media/icons/whatsapp.svg', '/media/icons/whatsapp.svg', 'image/svg+xml', 976, 120, 120, '1055431682091bcc65c602e80f47867d6fa1366132a3856f480683314b750d67', 'Mehedi IT Solution Technical Support WhatsApp', 'মেহেদী আইটি সলিউশন সাপোর্ট হোয়াটসঅ্যাপ', 'NOTICE_ATTACHMENT', 'staff_superadmin_01', '2026-11-30 00:00:00');
INSERT OR REPLACE INTO users (id, mobile, email, full_name_en, full_name_bn, is_identity_verified, id_type, id_hash, id_last4, dob, verified_at, created_at) VALUES ('user_citizen_01', '01712345678', 'citizen@bangladesh.gov.bd', 'Kazi Nazrul Islam', 'কাজী নজরুল ইসলাম', 1, 'NID', 'NID_HASH_VERIFIED_7482_SECURE', '7482', '1988-05-24', '2026-11-01 10:00:00', 1796137292048);
