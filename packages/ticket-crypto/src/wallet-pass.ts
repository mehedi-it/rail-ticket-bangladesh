export interface WalletPassTicketInput {
  pnr: string;
  trainNumber: string;
  trainNameEn: string;
  travelDate: string;
  fromStation: string;
  toStation: string;
  coachCode: string;
  seats: string[];
  qrPayload: string;
}

export function generateAppleWalletPass(ticket: WalletPassTicketInput) {
  return {
    formatVersion: 1,
    passTypeIdentifier: 'pass.com.mehediit.railticket.demo',
    serialNumber: ticket.pnr,
    teamIdentifier: 'NEEDS_APPLE_TEAM_ID',
    organizationName: 'Rail Ticket Bangladesh — Open-Source Demo',
    description: 'Open-source demo — not a real ticket or transaction.',
    foregroundColor: 'rgb(255, 255, 255)',
    backgroundColor: 'rgb(0, 106, 78)',
    boardingPass: {
      transitType: 'PKTransitTypeTrain',
      headerFields: [{ key: 'pnr', label: 'PNR (DEMO)', value: ticket.pnr }],
      primaryFields: [
        { key: 'origin', label: 'FROM', value: ticket.fromStation },
        { key: 'destination', label: 'TO', value: ticket.toStation },
      ],
      secondaryFields: [
        { key: 'train', label: 'TRAIN', value: `${ticket.trainNameEn} (${ticket.trainNumber})` },
        { key: 'date', label: 'DATE', value: ticket.travelDate },
      ],
      auxiliaryFields: [
        { key: 'coach', label: 'COACH', value: ticket.coachCode },
        { key: 'seats', label: 'SEATS', value: ticket.seats.join(', ') },
      ],
    },
    barcode: {
      format: 'PKBarcodeFormatQR',
      message: ticket.qrPayload,
      messageEncoding: 'iso-8859-1',
    },
    _signingStatus: 'UNSIGNED_DEMO_ONLY — needs Apple Pass Type ID certificate (.p12) + WWDR cert for production .pkpass signing',
  };
}

export function generateGoogleWalletPass(ticket: WalletPassTicketInput) {
  return {
    iss: 'NEEDS_GOOGLE_WALLET_SERVICE_ACCOUNT',
    aud: 'google',
    typ: 'savetowallet',
    origins: ['https://raildemo.example.com'],
    payload: {
      transitObjects: [
        {
          id: `DEMO_ISSUER.${ticket.pnr}`,
          classId: 'DEMO_ISSUER.rail_ticket_bd_demo_v1',
          state: 'ACTIVE',
          barcode: {
            type: 'QR_CODE',
            value: ticket.qrPayload,
          },
          passengerNames: 'Demo Citizen',
          ticketLeg: {
            originStationCode: ticket.fromStation,
            destinationStationCode: ticket.toStation,
            departureDateTime: `${ticket.travelDate}T07:00:00+06:00`,
            carriage: ticket.coachCode,
            seat: ticket.seats.join(', '),
          },
        },
      ],
    },
    _signingStatus: 'UNSIGNED_DEMO_ONLY — needs Google Wallet Issuer ID & RSA service account key for production JWT signing',
  };
}
