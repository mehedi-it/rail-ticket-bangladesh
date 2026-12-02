export interface SeatMetadata {
  seatId: string; // e.g. "KA-12" or "12"
  seatNumber: string; // e.g. "12"
  row: number;
  col: number; // 0, 1, 2, 3, 4
  columnLabel: 'A' | 'B' | 'C' | 'D' | 'E';
  position: 'WINDOW' | 'AISLE' | 'MIDDLE';
  facingDirection: 'FORWARD' | 'BACKWARD';
  berthType?: 'LOWER' | 'UPPER';
  cabinNumber?: number;
  isCabin?: boolean;
}

export interface RenderedCoachLayout {
  templateId: string;
  coachClass: string;
  gaugeType: 'MG' | 'BG';
  rowLayout: string;
  totalSeats: number;
  columnsPerRow: number;
  hasAisleBetween: [number, number]; // e.g. column index 1 and 2
  seats: SeatMetadata[];
}

/**
 * Generate accurate Bangladesh Railway coach seat plans
 */
export function generateCoachSeatPlan(
  coachCode: string,
  coachClass: string,
  gaugeType: 'MG' | 'BG' = 'MG',
  totalSeatsCount?: number
): RenderedCoachLayout {
  const upperClass = coachClass.toUpperCase();

  // 1. CABIN LAYOUTS: AC_B & F_BERTH (Berth Compartments)
  if (['AC_B', 'F_BERTH'].includes(upperClass)) {
    const totalCabins = 8; // 6 four-berth cabins + 2 two-berth coupes = 28 berths
    const seats: SeatMetadata[] = [];
    let seatNum = 1;

    for (let c = 1; c <= totalCabins; c++) {
      const isCoupe = c === 1 || c === totalCabins; // 2-berth coupe at ends
      const berthsInCabin = isCoupe ? 2 : 4;

      for (let b = 0; b < berthsInCabin; b++) {
        const isUpper = b % 2 === 1;
        const seatStr = `${coachCode}-${seatNum}`;
        seats.push({
          seatId: seatStr,
          seatNumber: `${seatNum}`,
          row: c,
          col: b,
          columnLabel: ['A', 'B', 'C', 'D'][b] as any,
          position: isUpper ? 'WINDOW' : 'AISLE',
          facingDirection: c <= 4 ? 'FORWARD' : 'BACKWARD',
          berthType: isUpper ? 'UPPER' : 'LOWER',
          cabinNumber: c,
          isCabin: true,
        });
        seatNum++;
      }
    }

    return {
      templateId: `TEMPLATE_${gaugeType}_${upperClass}`,
      coachClass: upperClass,
      gaugeType,
      rowLayout: 'CABIN_4',
      totalSeats: seats.length,
      columnsPerRow: 4,
      hasAisleBetween: [1, 2],
      seats,
    };
  }

  // 2. BROAD GAUGE 2+3 (5 SEATS PER ROW) FOR BG S_CHAIR / SHOVON
  if (gaugeType === 'BG' && ['S_CHAIR', 'SHOVON', 'SHULOV'].includes(upperClass)) {
    const totalSeats = totalSeatsCount || 90;
    const seats: SeatMetadata[] = [];
    const rows = Math.ceil(totalSeats / 5);
    let seatNum = 1;

    for (let r = 1; r <= rows; r++) {
      for (let c = 0; c < 5; c++) {
        if (seatNum > totalSeats) break;
        const colLabel = (['A', 'B', 'C', 'D', 'E'] as const)[c];
        const position = c === 0 || c === 4 ? 'WINDOW' : c === 2 ? 'MIDDLE' : 'AISLE';
        const facingDirection = r <= Math.ceil(rows / 2) ? 'FORWARD' : 'BACKWARD';

        seats.push({
          seatId: `${coachCode}-${seatNum}`,
          seatNumber: `${seatNum}`,
          row: r,
          col: c,
          columnLabel: colLabel,
          position,
          facingDirection,
          isCabin: false,
        });
        seatNum++;
      }
    }

    return {
      templateId: `TEMPLATE_BG_2X3_${upperClass}`,
      coachClass: upperClass,
      gaugeType: 'BG',
      rowLayout: '2+3',
      totalSeats: seats.length,
      columnsPerRow: 5,
      hasAisleBetween: [1, 2], // Aisle between B and C
      seats,
    };
  }

  // 3. METER GAUGE 2+2 (4 SEATS PER ROW) OR SNIGDHA / AC_CHAIR (DEFAULT)
  const totalSeats = totalSeatsCount || (['SNIGDHA', 'AC_S', 'F_SEAT', 'F_CHAIR'].includes(upperClass) ? 55 : 60);
  const seats: SeatMetadata[] = [];
  const rows = Math.ceil(totalSeats / 4);
  let seatNum = 1;

  for (let r = 1; r <= rows; r++) {
    for (let c = 0; c < 4; c++) {
      if (seatNum > totalSeats) break;
      const colLabel = (['A', 'B', 'C', 'D'] as const)[c];
      const position = c === 0 || c === 3 ? 'WINDOW' : 'AISLE';
      const facingDirection = r <= Math.ceil(rows / 2) ? 'FORWARD' : 'BACKWARD';

      seats.push({
        seatId: `${coachCode}-${seatNum}`,
        seatNumber: `${seatNum}`,
        row: r,
        col: c,
        columnLabel: colLabel,
        position,
        facingDirection,
        isCabin: false,
      });
      seatNum++;
    }
  }

  return {
    templateId: `TEMPLATE_${gaugeType}_2X2_${upperClass}`,
    coachClass: upperClass,
    gaugeType,
    rowLayout: '2+2',
    totalSeats: seats.length,
    columnsPerRow: 4,
    hasAisleBetween: [1, 2], // Aisle between B and C
    seats,
  };
}
