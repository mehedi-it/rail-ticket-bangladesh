export interface SeedStation {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string;
  division: string;
  zone: string;
}

export interface SeedTrain {
  id: string;
  number: string;
  nameEn: string;
  nameBn: string;
  originStationId: string;
  destinationStationId: string;
  offDay: string;
  totalCoaches: number;
  stops: {
    stationId: string;
    stopSequence: number;
    segmentIndex: number;
    arrivalTime: string;
    departureTime: string;
    distanceKm: number;
  }[];
  coaches: {
    coachCode: string;
    coachClass: 'SHOVAN' | 'SNIGDHA' | 'AC_B' | 'AC_S' | 'AC_C';
    totalSeats: number;
    layoutType: '2x2' | '2x3';
  }[];
}

export const SEED_STATIONS: SeedStation[] = [
  { id: 'DA', code: 'DA', nameEn: 'Dhaka (Kamalapur)', nameBn: 'ঢাকা (কমলাপুর)', division: 'Dhaka', zone: 'EAST' },
  { id: 'APB', code: 'APB', nameEn: 'Dhaka Airport (Biman Bandar)', nameBn: 'ঢাকা বিমানবন্দর', division: 'Dhaka', zone: 'EAST' },
  { id: 'BB', code: 'BB', nameEn: 'Bhairab Bazar', nameBn: 'ভৈরব বাজার', division: 'Dhaka', zone: 'EAST' },
  { id: 'BBR', code: 'BBR', nameEn: 'Brahmanbaria', nameBn: 'ব্রাহ্মণবাড়িয়া', division: 'Chattogram', zone: 'EAST' },
  { id: 'CUM', code: 'CUM', nameEn: 'Cumilla', nameBn: 'কুমিল্লা', division: 'Chattogram', zone: 'EAST' },
  { id: 'FEN', code: 'FEN', nameEn: 'Feni', nameBn: 'ফেনী', division: 'Chattogram', zone: 'EAST' },
  { id: 'CTG', code: 'CTG', nameEn: 'Chattogram', nameBn: 'চট্টগ্রাম', division: 'Chattogram', zone: 'EAST' },
  { id: 'COX', code: 'COX', nameEn: "Cox's Bazar", nameBn: "কক্সবাজার", division: 'Chattogram', zone: 'EAST' },
  { id: 'SYL', code: 'SYL', nameEn: 'Sylhet', nameBn: 'সিলেট', division: 'Sylhet', zone: 'EAST' },
  { id: 'SRE', code: 'SRE', nameEn: 'Sreemangal', nameBn: 'শ্রীমঙ্গল', division: 'Sylhet', zone: 'EAST' },
  { id: 'RAJ', code: 'RAJ', nameEn: 'Rajshahi', nameBn: 'রাজশাহী', division: 'Rajshahi', zone: 'WEST' },
  { id: 'KHU', code: 'KHU', nameEn: 'Khulna', nameBn: 'খুলনা', division: 'Khulna', zone: 'WEST' },
];

export const SEED_TRAINS: SeedTrain[] = [
  // 1. Suborno Express 702 (Dhaka -> Chattogram Non-stop luxury intercity)
  {
    id: 'suborno-702',
    number: '702',
    nameEn: 'Suborno Express',
    nameBn: 'সুবর্ণ এক্সপ্রেস',
    originStationId: 'DA',
    destinationStationId: 'CTG',
    offDay: 'Monday',
    totalCoaches: 18,
    stops: [
      { stationId: 'DA', stopSequence: 1, segmentIndex: 0, arrivalTime: '16:30', departureTime: '16:30', distanceKm: 0 },
      { stationId: 'APB', stopSequence: 2, segmentIndex: 1, arrivalTime: '16:55', departureTime: '17:00', distanceKm: 21 },
      { stationId: 'CTG', stopSequence: 3, segmentIndex: 2, arrivalTime: '21:50', departureTime: '21:50', distanceKm: 346 },
    ],
    coaches: [
      { coachCode: 'KA', coachClass: 'SNIGDHA', totalSeats: 60, layoutType: '2x2' },
      { coachCode: 'KHA', coachClass: 'SNIGDHA', totalSeats: 60, layoutType: '2x2' },
      { coachCode: 'GA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
      { coachCode: 'GHA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
      { coachCode: 'CHA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
    ],
  },
  // 2. Sonar Bangla Express 788 (Dhaka -> Chattogram Premier Express)
  {
    id: 'sonar-bangla-788',
    number: '788',
    nameEn: 'Sonar Bangla Express',
    nameBn: 'সোনার বাংলা এক্সপ্রেস',
    originStationId: 'DA',
    destinationStationId: 'CTG',
    offDay: 'Tuesday',
    totalCoaches: 16,
    stops: [
      { stationId: 'DA', stopSequence: 1, segmentIndex: 0, arrivalTime: '07:00', departureTime: '07:00', distanceKm: 0 },
      { stationId: 'APB', stopSequence: 2, segmentIndex: 1, arrivalTime: '07:22', departureTime: '07:27', distanceKm: 21 },
      { stationId: 'CTG', stopSequence: 3, segmentIndex: 2, arrivalTime: '12:15', departureTime: '12:15', distanceKm: 346 },
    ],
    coaches: [
      { coachCode: 'KA', coachClass: 'AC_S', totalSeats: 48, layoutType: '2x2' },
      { coachCode: 'KHA', coachClass: 'SNIGDHA', totalSeats: 60, layoutType: '2x2' },
      { coachCode: 'GA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
      { coachCode: 'GHA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
    ],
  },
  // 3. Turna Express 742 (Night Mail / Intercity with sleeper berths)
  {
    id: 'turna-742',
    number: '742',
    nameEn: 'Turna Express',
    nameBn: 'তূর্ণা এক্সপ্রেস',
    originStationId: 'DA',
    destinationStationId: 'CTG',
    offDay: 'None',
    totalCoaches: 16,
    stops: [
      { stationId: 'DA', stopSequence: 1, segmentIndex: 0, arrivalTime: '23:30', departureTime: '23:30', distanceKm: 0 },
      { stationId: 'APB', stopSequence: 2, segmentIndex: 1, arrivalTime: '23:55', departureTime: '00:00', distanceKm: 21 },
      { stationId: 'BBR', stopSequence: 3, segmentIndex: 2, arrivalTime: '01:50', departureTime: '01:55', distanceKm: 128 },
      { stationId: 'CUM', stopSequence: 4, segmentIndex: 3, arrivalTime: '03:10', departureTime: '03:15', distanceKm: 195 },
      { stationId: 'FEN', stopSequence: 5, segmentIndex: 4, arrivalTime: '04:10', departureTime: '04:15', distanceKm: 250 },
      { stationId: 'CTG', stopSequence: 6, segmentIndex: 5, arrivalTime: '06:20', departureTime: '06:20', distanceKm: 346 },
    ],
    coaches: [
      { coachCode: 'KA', coachClass: 'AC_B', totalSeats: 36, layoutType: '2x2' },
      { coachCode: 'KHA', coachClass: 'SNIGDHA', totalSeats: 60, layoutType: '2x2' },
      { coachCode: 'GA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
      { coachCode: 'GHA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
    ],
  },
  // 4. Parabat Express 709 (Dhaka -> Sylhet Scenic Tea Garden Route)
  {
    id: 'parabat-709',
    number: '709',
    nameEn: 'Parabat Express',
    nameBn: 'পাহাড়িকা / পারাবত এক্সপ্রেস',
    originStationId: 'DA',
    destinationStationId: 'SYL',
    offDay: 'Tuesday',
    totalCoaches: 16,
    stops: [
      { stationId: 'DA', stopSequence: 1, segmentIndex: 0, arrivalTime: '06:20', departureTime: '06:20', distanceKm: 0 },
      { stationId: 'APB', stopSequence: 2, segmentIndex: 1, arrivalTime: '06:45', departureTime: '06:50', distanceKm: 21 },
      { stationId: 'BB', stopSequence: 3, segmentIndex: 2, arrivalTime: '08:15', departureTime: '08:20', distanceKm: 85 },
      { stationId: 'BBR', stopSequence: 4, segmentIndex: 3, arrivalTime: '08:50', departureTime: '08:55', distanceKm: 128 },
      { stationId: 'SRE', stopSequence: 5, segmentIndex: 4, arrivalTime: '11:10', departureTime: '11:15', distanceKm: 230 },
      { stationId: 'SYL', stopSequence: 6, segmentIndex: 5, arrivalTime: '13:00', departureTime: '13:00', distanceKm: 319 },
    ],
    coaches: [
      { coachCode: 'KA', coachClass: 'SNIGDHA', totalSeats: 60, layoutType: '2x2' },
      { coachCode: 'KHA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
      { coachCode: 'GA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
    ],
  },
  // 5. Cox's Bazar Express 814 (Dhaka -> Cox's Bazar Iconic Coastal Route)
  {
    id: 'coxsbazar-814',
    number: '814',
    nameEn: "Cox's Bazar Express",
    nameBn: "কক্সবাজার এক্সপ্রেস",
    originStationId: 'DA',
    destinationStationId: 'COX',
    offDay: 'Monday',
    totalCoaches: 18,
    stops: [
      { stationId: 'DA', stopSequence: 1, segmentIndex: 0, arrivalTime: '22:30', departureTime: '22:30', distanceKm: 0 },
      { stationId: 'APB', stopSequence: 2, segmentIndex: 1, arrivalTime: '22:53', departureTime: '22:58', distanceKm: 21 },
      { stationId: 'CTG', stopSequence: 3, segmentIndex: 2, arrivalTime: '03:40', departureTime: '04:00', distanceKm: 346 },
      { stationId: 'COX', stopSequence: 4, segmentIndex: 3, arrivalTime: '07:20', departureTime: '07:20', distanceKm: 498 },
    ],
    coaches: [
      { coachCode: 'KA', coachClass: 'AC_S', totalSeats: 48, layoutType: '2x2' },
      { coachCode: 'KHA', coachClass: 'SNIGDHA', totalSeats: 60, layoutType: '2x2' },
      { coachCode: 'GA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
      { coachCode: 'GHA', coachClass: 'SHOVAN', totalSeats: 60, layoutType: '2x3' },
    ],
  },
];

export const FARE_MATRIX: Record<string, { basePerKm: number; minFare: number; vatPct: number }> = {
  SHOVAN: { basePerKm: 1.15, minFare: 345, vatPct: 0.05 },
  SNIGDHA: { basePerKm: 2.25, minFare: 680, vatPct: 0.15 },
  AC_S: { basePerKm: 2.70, minFare: 810, vatPct: 0.15 },
  AC_B: { basePerKm: 4.10, minFare: 1250, vatPct: 0.15 },
  AC_C: { basePerKm: 2.50, minFare: 750, vatPct: 0.15 },
};

export function calculateFare(coachClass: string, distanceKm: number): { fare: number; vat: number; total: number } {
  const rule = FARE_MATRIX[coachClass] || FARE_MATRIX.SHOVAN;
  const calculated = Math.round(distanceKm * rule.basePerKm);
  const fare = Math.max(rule.minFare, calculated);
  const vat = Math.round(fare * rule.vatPct);
  return { fare, vat, total: fare + vat };
}
