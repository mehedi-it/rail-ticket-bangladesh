/**
 * CoachSeatDO SQLite schema (running inside Cloudflare Durable Object SQLite storage)
 */

export interface DurableSeatRecord {
  seat_id: string; // "CHA-1" .. "CHA-60"
  coach_code: string; // "CHA"
  occupied_mask: number; // Integer bitmask (e.g. bit 0 = seg 0, bit 1 = seg 1)
  held_mask: number; // Segments temporarily reserved
  held_by_session: string | null; // Session or PNR token
  hold_expires_at: number | null; // Unix timestamp in ms
  cooldown_until: number | null; // 15-min anti-scalper penalty unix ms
  cooldown_user_hash: string | null;
  updated_at: number;
}

export const DO_SEATS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS seats (
  seat_id TEXT PRIMARY KEY,
  coach_code TEXT NOT NULL,
  occupied_mask INTEGER NOT NULL DEFAULT 0,
  held_mask INTEGER NOT NULL DEFAULT 0,
  held_by_session TEXT,
  hold_expires_at INTEGER,
  cooldown_until INTEGER,
  cooldown_user_hash TEXT,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_seats_hold ON seats(hold_expires_at);
CREATE INDEX IF NOT EXISTS idx_seats_cooldown ON seats(cooldown_until);
`;

/**
 * Route Segment Bitmask Helpers
 * A route with N stops has N-1 contiguous segments (indexed 0 to N-2).
 * For example:
 * Stop 0: Dhaka Kamalapur
 * Stop 1: Dhaka Biman Bandar
 * Stop 2: Bhairab Bazar
 * Stop 3: Brahmanbaria
 * Stop 4: Cumilla
 * Stop 5: Feni
 * Stop 6: Chattogram
 * Total segments = 6 (indices 0..5)
 * A booking from Dhaka (0) to Cumilla (4) occupies segments 0, 1, 2, 3 -> mask = (1<<0)|(1<<1)|(1<<2)|(1<<3) = 15.
 * A passenger from Cumilla (4) to Chattogram (6) occupies segments 4, 5 -> mask = (1<<4)|(1<<5) = 48.
 * 15 & 48 == 0, so BOTH CAN BOOK THE EXACT SAME SEAT ON THE SAME TRIP!
 */
export function computeSegmentMask(startSegmentIndex: number, endSegmentIndex: number): number {
  if (startSegmentIndex < 0 || endSegmentIndex <= startSegmentIndex) {
    throw new Error(`Invalid segment range: ${startSegmentIndex} to ${endSegmentIndex}`);
  }
  let mask = 0;
  for (let i = startSegmentIndex; i < endSegmentIndex; i++) {
    mask |= (1 << i);
  }
  return mask;
}

export function isSeatAvailable(
  occupiedMask: number,
  heldMask: number,
  desiredMask: number,
  holdExpiresAt: number | null,
  now: number = Date.now()
): boolean {
  // Check if occupied segments overlap
  if ((occupiedMask & desiredMask) !== 0) {
    return false;
  }
  // If hold has expired, the held mask is not conflicting
  if (holdExpiresAt && holdExpiresAt > now) {
    if ((heldMask & desiredMask) !== 0) {
      return false;
    }
  }
  return true;
}
