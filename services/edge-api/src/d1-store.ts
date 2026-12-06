import { ALL_STATIONS, ALL_TRAINS } from '@rail-bd/db-schema';

export interface D1SeedBundle {
  tickets: Array<{
    pnr: string;
    userId?: string;
    trainId: string;
    trainNumber: string;
    trainNameEn: string;
    trainNameBn: string;
    fromStation?: string;
    fromStationId?: string;
    fromStationNameEn: string;
    fromStationNameBn: string;
    toStation?: string;
    toStationId?: string;
    toStationNameEn: string;
    toStationNameBn: string;
    travelDate: string;
    coachCode: string;
    seats: string[];
    passengers: Array<{
      name: string;
      nidLast4: string;
      nidHash?: string;
      mobile?: string;
      passengerType?: 'ADULT' | 'CHILD' | 'SENIOR' | string;
      seatNumber: string;
      fare?: number;
    }>;
    totalFare: number;
    vat?: number;
    beddingCharge?: number;
    status: string;
    qrPayload?: string;
    signature?: string;
    createdAt: number;
    bookedAt?: number;
    cancelledAt?: number;
  }>;
  refunds: Array<{
    id: string;
    userId: string;
    pnr: string;
    amount: number;
    reasonEn: string;
    reasonBn: string;
    refundTrxId: string;
    timestamp: number;
  }>;
  inbox: Array<{
    id: string;
    userId: string;
    pnr?: string;
    subject: string;
    body: string;
    type: string;
    timestamp: number;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    actor: string;
    pnr?: string;
    detail: string;
    timestamp: number;
  }>;
  boarded: Array<{ pnr: string; seatNumber: string; checkedBy: string }>;
}

let d1SeedChecked = false;

export async function d1EnsureSeeded(db: D1Database, buildSeed: () => D1SeedBundle): Promise<void> {
  if (d1SeedChecked) return;
  const row = await db.prepare('SELECT COUNT(*) as cnt FROM tickets').first<{ cnt: number }>();
  if (!row || Number(row.cnt) === 0) {
    await d1ResetAndSeed(db, buildSeed());
  }
  d1SeedChecked = true;
}

export async function d1ResetAndSeed(db: D1Database, bundle: D1SeedBundle): Promise<void> {
  const stmts: D1PreparedStatement[] = [
    db.prepare('DELETE FROM ticket_passengers'),
    db.prepare('DELETE FROM payments'),
    db.prepare('DELETE FROM tickets'),
    db.prepare('DELETE FROM wallet_ledger'),
    db.prepare('DELETE FROM demo_inbox'),
    db.prepare('DELETE FROM boarded_seats'),
    db.prepare('DELETE FROM audit_logs'),
    db.prepare('DELETE FROM notices'),
  ];

  // Ensure default citizen user exists
  stmts.push(
    db
      .prepare(
        `INSERT OR IGNORE INTO users (id, mobile, email, full_name_en, full_name_bn, is_identity_verified, id_type, id_hash, id_last4, dob, verified_at, created_at)
         VALUES (?, ?, ?, ?, ?, 1, 'NID', ?, '7482', '1992-08-14', ?, ?)`
      )
      .bind(
        'user_citizen_01',
        '01712345678',
        'tariqul.demo@railbd.org',
        'Md. Tariqul Islam',
        'মোঃ তরিকুল ইসলাম',
        'NID_HASH_VERIFIED_7482_SECURE',
        new Date().toISOString(),
        Date.now()
      )
  );

  for (const tk of bundle.tickets) {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO tickets
           (pnr, user_id, train_id, travel_date, from_station_id, to_station_id, segment_mask, coach_code, total_fare, vat, bedding_charge, status, booked_at, cancelled_at, qr_payload, signature, created_at)
           VALUES (?, ?, ?, ?, ?, ?, 15, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          tk.pnr,
          tk.userId || 'user_citizen_01',
          tk.trainId,
          tk.travelDate,
          tk.fromStation || tk.fromStationId || 'dhaka-kamalapur',
          tk.toStation || tk.toStationId || 'chattogram',
          tk.coachCode,
          tk.totalFare,
          tk.vat ?? 0,
          tk.beddingCharge ?? 0,
          tk.status,
          tk.bookedAt ?? tk.createdAt,
          tk.cancelledAt ?? null,
          tk.qrPayload ?? null,
          tk.signature ?? null,
          tk.createdAt
        )
    );
    for (let i = 0; i < tk.passengers.length; i++) {
      const p = tk.passengers[i];
      stmts.push(
        db
          .prepare(
            `INSERT OR REPLACE INTO ticket_passengers
             (id, ticket_pnr, seat_number, coach_code, passenger_name, passenger_type, nid_hash, nid_last4, gender, mobile_number, fare)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'MALE', '01712345678', ?)`
          )
          .bind(
            `pax_${tk.pnr}_${i}`,
            tk.pnr,
            p.seatNumber,
            tk.coachCode,
            p.name,
            p.passengerType || 'ADULT',
            p.nidHash || 'HASH',
            p.nidLast4,
            p.fare ?? 0
          )
      );
    }
  }

  for (const rf of bundle.refunds) {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO wallet_ledger (id, user_id, pnr, amount, reason_en, reason_bn, refund_trx_id, status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'COMPLETED', ?)`
        )
        .bind(rf.id, rf.userId, rf.pnr, rf.amount, rf.reasonEn, rf.reasonBn, rf.refundTrxId, rf.timestamp)
    );
  }

  for (const msg of bundle.inbox) {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO demo_inbox (id, user_id, pnr, subject, body, type, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(msg.id, msg.userId, msg.pnr ?? null, msg.subject, msg.body, msg.type, msg.timestamp)
    );
  }

  for (const log of bundle.auditLogs) {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO audit_logs (id, actor, action, details, timestamp)
           VALUES (?, ?, ?, ?, ?)`
        )
        .bind(log.id, log.actor, log.action, log.pnr ? `[${log.pnr}] ${log.detail}` : log.detail, log.timestamp)
    );
  }

  for (const b of bundle.boarded) {
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO boarded_seats (key, pnr, seat_number, checked_by, checked_at)
           VALUES (?, ?, ?, ?, ?)`
        )
        .bind(`${b.pnr}:${b.seatNumber}`, b.pnr, b.seatNumber, b.checkedBy, Date.now())
    );
  }

  stmts.push(
    db
      .prepare(
        `INSERT OR REPLACE INTO notices (id, title_bn, title_en, body_bn, body_en, severity, active, created_at)
         VALUES ('notice_demo_1', 'ওপেন-সোর্স ডেমো বিজ্ঞপ্তি', 'Open-Source Demo Notice', 'এটি একটি ওপেন-সোর্স ডেমো সিস্টেম — কোনো প্রকৃত টিকিট বা আর্থিক লেনদেন নয়।', 'This is an open-source demo system — not a real ticket or financial transaction.', 'INFO', 1, ?)`
      )
      .bind(Date.now())
  );

  // Batch in chunks of 40 to stay well under D1 batch limits
  for (let i = 0; i < stmts.length; i += 40) {
    await db.batch(stmts.slice(i, i + 40));
  }
  d1SeedChecked = true;
}

function hydrateTicketRow(row: any, passengers: any[]) {
  const train = ALL_TRAINS.find((t) => t.id === row.train_id);
  const fromStn = ALL_STATIONS.find((s) => s.id === row.from_station_id);
  const toStn = ALL_STATIONS.find((s) => s.id === row.to_station_id);
  return {
    pnr: row.pnr,
    userId: row.user_id,
    trainId: row.train_id,
    trainNumber: train?.number || row.train_id,
    trainNameEn: train?.nameEn || row.train_id,
    trainNameBn: train?.nameBn || row.train_id,
    fromStation: row.from_station_id,
    fromStationId: row.from_station_id,
    fromStationNameEn: fromStn?.nameEn || row.from_station_id,
    fromStationNameBn: fromStn?.nameBn || row.from_station_id,
    toStation: row.to_station_id,
    toStationId: row.to_station_id,
    fromStationNameEn_unused: undefined,
    toStationNameEn: toStn?.nameEn || row.to_station_id,
    toStationNameBn: toStn?.nameBn || row.to_station_id,
    travelDate: row.travel_date,
    coachCode: row.coach_code,
    coachClass: row.coach_code === 'KA' ? 'AC_B' : row.coach_code === 'CHA' ? 'SNIGDHA' : 'S_CHAIR',
    seats: passengers.map((p) => p.seat_number),
    passengers: passengers.map((p) => ({
      name: p.passenger_name,
      nidLast4: p.nid_last4,
      nidHash: p.nid_hash,
      mobile: p.mobile_number || '01712345678',
      passengerType: p.passenger_type,
      seatNumber: p.seat_number,
      fare: p.fare,
    })),
    totalFare: row.total_fare,
    vat: row.vat,
    beddingCharge: row.bedding_charge,
    status: row.status,
    holdExpiresAt: row.hold_expires_at ?? undefined,
    qrPayload: row.qr_payload ?? undefined,
    signature: row.signature ?? undefined,
    createdAt: row.created_at,
  };
}

export async function dbListTickets(db: D1Database, userId?: string, limit = 50, offset = 0) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safeOffset = Math.max(offset, 0);
  const res = userId
    ? await db
        .prepare('SELECT * FROM tickets WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
        .bind(userId, safeLimit, safeOffset)
        .all()
    : await db.prepare('SELECT * FROM tickets ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(safeLimit, safeOffset).all();

  const rows = res.results || [];
  if (rows.length === 0) return [];
  const pnrList = rows.map((r: any) => `'${String(r.pnr).replace(/'/g, "''")}'`).join(',');
  const paxRes = await db.prepare(`SELECT * FROM ticket_passengers WHERE ticket_pnr IN (${pnrList})`).all();
  const paxByPnr = new Map<string, any[]>();
  for (const p of paxRes.results || []) {
    const key = (p as any).ticket_pnr;
    const arr = paxByPnr.get(key) || [];
    arr.push(p);
    paxByPnr.set(key, arr);
  }
  return rows.map((r: any) => hydrateTicketRow(r, paxByPnr.get(r.pnr) || []));
}

export async function dbGetTicket(db: D1Database, pnr: string) {
  const row = await db.prepare('SELECT * FROM tickets WHERE pnr = ?').bind(pnr).first();
  if (!row) return null;
  const paxRes = await db.prepare('SELECT * FROM ticket_passengers WHERE ticket_pnr = ?').bind(pnr).all();
  return hydrateTicketRow(row, paxRes.results || []);
}

export async function dbInsertTicket(db: D1Database, tk: any) {
  const stmts: D1PreparedStatement[] = [
    db
      .prepare(
        `INSERT OR REPLACE INTO tickets
         (pnr, user_id, train_id, travel_date, from_station_id, to_station_id, segment_mask, coach_code, total_fare, vat, bedding_charge, status, hold_expires_at, booked_at, cancelled_at, qr_payload, signature, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        tk.pnr,
        tk.userId || 'user_citizen_01',
        tk.trainId,
        tk.travelDate,
        tk.fromStation,
        tk.toStation,
        tk.segmentMask ?? 15,
        tk.coachCode,
        tk.totalFare,
        tk.vat ?? 0,
        tk.beddingCharge ?? 0,
        tk.status,
        tk.holdExpiresAt ?? null,
        tk.bookedAt ?? null,
        tk.cancelledAt ?? null,
        tk.qrPayload ?? null,
        tk.signature ?? null,
        tk.createdAt || Date.now()
      ),
  ];

  for (let i = 0; i < (tk.passengers || []).length; i++) {
    const p = tk.passengers[i];
    stmts.push(
      db
        .prepare(
          `INSERT OR REPLACE INTO ticket_passengers
           (id, ticket_pnr, seat_number, coach_code, passenger_name, passenger_type, nid_hash, nid_last4, gender, mobile_number, fare)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'MALE', '01712345678', ?)`
        )
        .bind(
          `pax_${tk.pnr}_${i}`,
          tk.pnr,
          p.seatNumber,
          tk.coachCode,
          p.name,
          p.passengerType || 'ADULT',
          p.nidHash || 'HASH',
          p.nidLast4 || '0000',
          p.fare ?? 0
        )
    );
  }
  await db.batch(stmts);
}

export async function dbUpdateTicket(db: D1Database, pnr: string, patch: { status?: string; bookedAt?: number; cancelledAt?: number; qrPayload?: string; signature?: string }) {
  const sets: string[] = [];
  const vals: any[] = [];
  if (patch.status !== undefined) {
    sets.push('status = ?');
    vals.push(patch.status);
  }
  if (patch.bookedAt !== undefined) {
    sets.push('booked_at = ?');
    vals.push(patch.bookedAt);
  }
  if (patch.cancelledAt !== undefined) {
    sets.push('cancelled_at = ?');
    vals.push(patch.cancelledAt);
  }
  if (patch.qrPayload !== undefined) {
    sets.push('qr_payload = ?');
    vals.push(patch.qrPayload);
  }
  if (patch.signature !== undefined) {
    sets.push('signature = ?');
    vals.push(patch.signature);
  }
  if (sets.length === 0) return;
  vals.push(pnr);
  await db.prepare(`UPDATE tickets SET ${sets.join(', ')} WHERE pnr = ?`).bind(...vals).run();
}

export async function dbInsertPayment(db: D1Database, p: { id: string; pnr: string; amount: number; gateway: string; status: string; trxId?: string; refundTrxId?: string; refundReason?: string; createdAt?: number; settledAt?: number }) {
  await db
    .prepare(
      `INSERT OR REPLACE INTO payments (id, ticket_pnr, amount, gateway, status, transaction_id, refund_transaction_id, refund_reason, created_at, settled_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      p.id,
      p.pnr,
      p.amount,
      p.gateway,
      p.status,
      p.trxId ?? null,
      p.refundTrxId ?? null,
      p.refundReason ?? null,
      p.createdAt ?? Date.now(),
      p.settledAt ?? null
    )
    .run();
}

export async function dbInsertRefund(db: D1Database, rf: { id: string; userId: string; pnr: string; amount: number; reasonEn: string; reasonBn: string; refundTrxId: string; timestamp: number }) {
  await db
    .prepare(
      `INSERT OR REPLACE INTO wallet_ledger (id, user_id, pnr, amount, reason_en, reason_bn, refund_trx_id, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'COMPLETED', ?)`
    )
    .bind(rf.id, rf.userId, rf.pnr, rf.amount, rf.reasonEn, rf.reasonBn, rf.refundTrxId, rf.timestamp)
    .run();
}

export async function dbListRefunds(db: D1Database, userId?: string, limit = 50, offset = 0) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safeOffset = Math.max(offset, 0);
  const res = userId
    ? await db
        .prepare('SELECT * FROM wallet_ledger WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
        .bind(userId, safeLimit, safeOffset)
        .all()
    : await db.prepare('SELECT * FROM wallet_ledger ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(safeLimit, safeOffset).all();
  return (res.results || []).map((r: any) => ({
    id: r.id,
    userId: r.user_id,
    pnr: r.pnr,
    amount: r.amount,
    reasonEn: r.reason_en,
    reasonBn: r.reason_bn,
    refundTrxId: r.refund_trx_id,
    status: r.status,
    timestamp: r.created_at,
  }));
}

export async function dbInsertAuditLog(db: D1Database, log: { id: string; actor: string; action: string; detail: string; pnr?: string; timestamp: number }) {
  await db
    .prepare('INSERT INTO audit_logs (id, actor, action, details, timestamp) VALUES (?, ?, ?, ?, ?)')
    .bind(log.id, log.actor, log.action, log.pnr ? `[${log.pnr}] ${log.detail}` : log.detail, log.timestamp)
    .run();
}

export async function dbListAuditLogs(db: D1Database, limit = 50, offset = 0) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safeOffset = Math.max(offset, 0);
  const res = await db
    .prepare('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT ? OFFSET ?')
    .bind(safeLimit, safeOffset)
    .all();
  return (res.results || []).map((r: any) => ({
    id: r.id,
    actor: r.actor,
    action: r.action,
    detail: r.details,
    timestamp: r.timestamp,
  }));
}

export async function dbInsertInbox(db: D1Database, msg: { id: string; userId: string; pnr?: string; subject: string; body: string; type: string; timestamp: number }) {
  await db
    .prepare('INSERT INTO demo_inbox (id, user_id, pnr, subject, body, type, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(msg.id, msg.userId, msg.pnr ?? null, msg.subject, msg.body, msg.type, msg.timestamp)
    .run();
}

export async function dbListInbox(db: D1Database, userId: string, limit = 50, offset = 0) {
  const res = await db
    .prepare('SELECT * FROM demo_inbox WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?')
    .bind(userId, Math.min(limit, 100), Math.max(offset, 0))
    .all();
  return (res.results || []).map((r: any) => ({
    id: r.id,
    userId: r.user_id,
    pnr: r.pnr,
    subject: r.subject,
    body: r.body,
    type: r.type,
    timestamp: r.created_at,
  }));
}

export async function dbListStaff(db: D1Database, zone?: string, stationId?: string, limit = 50, offset = 0) {
  let sql = 'SELECT id, username, full_name, email, role, assigned_zone, assigned_station_id, status FROM staff_users WHERE 1=1';
  const binds: any[] = [];
  if (zone && zone !== 'ALL') {
    sql += ' AND (assigned_zone = ? OR assigned_zone = ?)';
    binds.push(zone, 'ALL');
  }
  if (stationId) {
    sql += ' AND assigned_station_id = ?';
    binds.push(stationId);
  }
  sql += ' ORDER BY role ASC LIMIT ? OFFSET ?';
  binds.push(Math.min(limit, 100), Math.max(offset, 0));
  const res = await db.prepare(sql).bind(...binds).all();
  return (res.results || []).map((r: any) => ({
    id: r.id,
    username: r.username,
    fullName: r.full_name,
    email: r.email,
    role: r.role,
    assignedZone: r.assigned_zone,
    assignedStationId: r.assigned_station_id,
    status: r.status,
  }));
}

export async function dbListMedia(db: D1Database, category?: string, search?: string, limit = 50, offset = 0) {
  let sql = 'SELECT * FROM media_assets WHERE 1=1';
  const binds: any[] = [];
  if (category && category !== 'ALL') {
    sql += ' AND category = ?';
    binds.push(category);
  }
  if (search) {
    sql += ' AND (LOWER(filename) LIKE ? OR LOWER(alt_text_en) LIKE ? OR alt_text_bn LIKE ?)';
    const q = `%${search.toLowerCase()}%`;
    binds.push(q, q, `%${search}%`);
  }
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  binds.push(Math.min(limit, 100), Math.max(offset, 0));
  const res = await db.prepare(sql).bind(...binds).all();
  return (res.results || []).map((r: any) => ({
    id: r.id,
    filename: r.filename,
    r2Key: r.r2_key,
    publicUrl: r.public_url,
    mimeType: r.mime_type,
    fileSizeBytes: r.file_size_bytes,
    width: r.width,
    height: r.height,
    sha256Hash: r.sha256_hash,
    altTextEn: r.alt_text_en,
    altTextBn: r.alt_text_bn,
    category: r.category,
    uploadedByUserId: r.uploaded_by_user_id,
    createdAt: r.created_at,
  }));
}

export async function dbGetSettings(db: D1Database, key: string) {
  const row = await db.prepare('SELECT value_json FROM settings WHERE key = ?').bind(key).first<{ value_json: string }>();
  if (!row) return null;
  try {
    return JSON.parse(row.value_json);
  } catch {
    return null;
  }
}

export async function dbSaveSettings(db: D1Database, key: string, value: unknown) {
  await db
    .prepare('INSERT OR REPLACE INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)')
    .bind(key, JSON.stringify(value), Date.now())
    .run();
}

export async function dbUpsertUser(db: D1Database, u: any) {
  await db
    .prepare(
      `INSERT OR REPLACE INTO users (id, mobile, email, full_name_en, full_name_bn, is_identity_verified, id_type, id_hash, id_last4, dob, verified_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      u.id,
      u.mobile,
      u.email ?? null,
      u.fullNameEn,
      u.fullNameBn,
      u.isIdentityVerified ?? 0,
      u.idType ?? null,
      u.idHash ?? null,
      u.idLast4 ?? null,
      u.dob ?? null,
      u.verifiedAt ?? null,
      u.createdAt ?? Date.now()
    )
    .run();
}

export async function dbGetUser(db: D1Database, id: string) {
  const r = await db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first<any>();
  if (!r) return null;
  return {
    id: r.id,
    mobile: r.mobile,
    email: r.email,
    fullNameEn: r.full_name_en,
    fullNameBn: r.full_name_bn,
    isIdentityVerified: r.is_identity_verified,
    idType: r.id_type,
    idHash: r.id_hash,
    idLast4: r.id_last4,
    dob: r.dob,
    verifiedAt: r.verified_at,
    createdAt: r.created_at,
  };
}

export async function dbMarkBoarded(db: D1Database, pnr: string, seatNumber: string, checkedBy: string) {
  await db
    .prepare('INSERT OR REPLACE INTO boarded_seats (key, pnr, seat_number, checked_by, checked_at) VALUES (?, ?, ?, ?, ?)')
    .bind(`${pnr}:${seatNumber}`, pnr, seatNumber, checkedBy, Date.now())
    .run();
}

export async function dbGetBoardedSet(db: D1Database): Promise<Set<string>> {
  const res = await db.prepare('SELECT key FROM boarded_seats').all();
  return new Set((res.results || []).map((r: any) => String(r.key)));
}
