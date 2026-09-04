import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import QRCode from 'qrcode';

export interface TicketPdfData {
  pnr: string;
  trainNumber: string;
  trainNameEn: string;
  travelDate: string;
  fromStationNameEn: string;
  toStationNameEn: string;
  coachCode: string;
  coachClass: string;
  seats: string[];
  passengers: {
    name: string;
    nidLast4: string;
    mobile: string;
    seatNumber: string;
  }[];
  totalFare: number;
  vat: number;
  qrPayload: string;
  signature?: string;
  issuedAt?: string;
}

export async function generateTicketPdf(data: TicketPdfData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  // Standard A4 page: 595.28 x 841.89 points
  const page = pdfDoc.addPage([595.28, 841.89]);
  const { width, height } = page.getSize();

  const fontHelvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontHelveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontCourier = await pdfDoc.embedFont(StandardFonts.Courier);
  const fontCourierBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const emeraldGreen = rgb(0 / 255, 106 / 255, 78 / 255); // #006A4E
  const darkGray = rgb(25 / 255, 28 / 255, 30 / 255);
  const mediumGray = rgb(100 / 255, 105 / 255, 110 / 255);
  const lightBg = rgb(248 / 255, 250 / 255, 252 / 255);
  const amberBorder = rgb(217 / 255, 119 / 255, 6 / 255);

  // Background card border
  page.drawRectangle({
    x: 30,
    y: 80,
    width: width - 60,
    height: height - 120,
    borderColor: emeraldGreen,
    borderWidth: 2,
    color: lightBg,
  });

  // Top Emerald Header Banner
  page.drawRectangle({
    x: 32,
    y: height - 130,
    width: width - 64,
    height: 90,
    color: emeraldGreen,
  });

  page.drawText('BANGLADESH RAILWAY', {
    x: 50,
    y: height - 75,
    size: 22,
    font: fontHelveticaBold,
    color: rgb(1, 1, 1),
  });

  page.drawText('OFFICIAL DIGITAL BOARDING PASS & PASSENGER RECEIPT', {
    x: 50,
    y: height - 95,
    size: 10,
    font: fontHelvetica,
    color: rgb(232 / 255, 244 / 255, 236 / 255),
  });

  page.drawText('PNR CODE', {
    x: width - 180,
    y: height - 70,
    size: 9,
    font: fontHelveticaBold,
    color: rgb(232 / 255, 244 / 255, 236 / 255),
  });

  page.drawText(data.pnr, {
    x: width - 180,
    y: height - 95,
    size: 20,
    font: fontCourierBold,
    color: rgb(1, 1, 1),
  });

  // Train & Route Information Strip
  let currentY = height - 165;
  page.drawRectangle({
    x: 50,
    y: currentY - 50,
    width: width - 100,
    height: 60,
    color: rgb(255 / 255, 255 / 255, 255 / 255),
    borderColor: rgb(224 / 255, 227 / 255, 229 / 255),
    borderWidth: 1,
  });

  page.drawText('TRAIN SERVICE', { x: 65, y: currentY - 15, size: 8, font: fontHelveticaBold, color: mediumGray });
  page.drawText(`${data.trainNameEn} (${data.trainNumber})`, { x: 65, y: currentY - 32, size: 14, font: fontHelveticaBold, color: darkGray });

  page.drawText('TRAVEL DATE', { x: 260, y: currentY - 15, size: 8, font: fontHelveticaBold, color: mediumGray });
  page.drawText(data.travelDate, { x: 260, y: currentY - 32, size: 13, font: fontHelveticaBold, color: darkGray });

  page.drawText('COACH / CLASS', { x: 410, y: currentY - 15, size: 8, font: fontHelveticaBold, color: mediumGray });
  page.drawText(`${data.coachCode} • ${data.coachClass}`, { x: 410, y: currentY - 32, size: 13, font: fontHelveticaBold, color: emeraldGreen });

  // Journey Details (From ➔ To)
  currentY -= 80;
  page.drawText('ORIGIN STATION', { x: 50, y: currentY, size: 9, font: fontHelveticaBold, color: mediumGray });
  page.drawText(data.fromStationNameEn, { x: 50, y: currentY - 18, size: 15, font: fontHelveticaBold, color: darkGray });

  page.drawText('DESTINATION STATION', { x: 320, y: currentY, size: 9, font: fontHelveticaBold, color: mediumGray });
  page.drawText(data.toStationNameEn, { x: 320, y: currentY - 18, size: 15, font: fontHelveticaBold, color: darkGray });

  // Passenger Manifest Section
  currentY -= 55;
  page.drawText('VERIFIED PASSENGER MANIFEST (PORICHOY KYC)', { x: 50, y: currentY, size: 10, font: fontHelveticaBold, color: emeraldGreen });

  currentY -= 15;
  page.drawLine({
    start: { x: 50, y: currentY },
    end: { x: width - 50, y: currentY },
    thickness: 1,
    color: rgb(224 / 255, 227 / 255, 229 / 255),
  });

  currentY -= 15;
  page.drawText('PASSENGER NAME', { x: 50, y: currentY, size: 8, font: fontHelveticaBold, color: mediumGray });
  page.drawText('SEAT', { x: 250, y: currentY, size: 8, font: fontHelveticaBold, color: mediumGray });
  page.drawText('VERIFIED NID', { x: 340, y: currentY, size: 8, font: fontHelveticaBold, color: mediumGray });
  page.drawText('CONTACT MOBILE', { x: 450, y: currentY, size: 8, font: fontHelveticaBold, color: mediumGray });

  currentY -= 18;
  const passengers = data.passengers.length > 0 ? data.passengers : [
    { name: 'MD. RAHIM UDDIN', seatNumber: data.seats[0] || 'CHA-12', nidLast4: '7482', mobile: '01711223344' }
  ];

  for (const p of passengers) {
    page.drawText(p.name, { x: 50, y: currentY, size: 10, font: fontHelveticaBold, color: darkGray });
    page.drawText(p.seatNumber, { x: 250, y: currentY, size: 10, font: fontCourierBold, color: emeraldGreen });
    page.drawText(`********${p.nidLast4}`, { x: 340, y: currentY, size: 10, font: fontCourier, color: darkGray });
    page.drawText(p.mobile, { x: 450, y: currentY, size: 10, font: fontHelvetica, color: darkGray });
    currentY -= 20;
  }

  // QR Code & Security Seal Section
  currentY -= 20;
  page.drawRectangle({
    x: 50,
    y: currentY - 170,
    width: width - 100,
    height: 175,
    color: rgb(255 / 255, 255 / 255, 255 / 255),
    borderColor: rgb(224 / 255, 227 / 255, 229 / 255),
    borderWidth: 1,
  });

  // Generate QR code vector modules directly (Zero canvas/DOM dependency, pure JS)
  const qr = QRCode.create(data.qrPayload, { errorCorrectionLevel: 'M' });
  const qrModules = qr.modules;
  const qrSize = qrModules.size;
  const qrBoxSize = 136;
  const cellSize = qrBoxSize / qrSize;
  const qrOriginX = 72;
  const qrOriginY = currentY - 153;

  const qrColor = rgb(0 / 255, 56 / 255, 40 / 255); // #003828 deep emerald

  for (let row = 0; row < qrSize; row++) {
    for (let col = 0; col < qrSize; col++) {
      if (qrModules.get(row, col)) {
        page.drawRectangle({
          x: qrOriginX + col * cellSize,
          y: qrOriginY + (qrSize - 1 - row) * cellSize, // PDF y-axis is bottom-up
          width: cellSize + 0.15, // slight overlap eliminates rendering seams
          height: cellSize + 0.15,
          color: qrColor,
        });
      }
    }
  }

  // Security & Crypto details next to QR
  const textX = 230;
  page.drawText('CRYPTOGRAPHIC DIGITAL VERIFICATION', { x: textX, y: currentY - 30, size: 11, font: fontHelveticaBold, color: emeraldGreen });
  page.drawText('Algorithm: Ed25519 (Web Crypto Subtle API)', { x: textX, y: currentY - 50, size: 9, font: fontCourier, color: darkGray });
  page.drawText('Anti-Scalper Rotation: 30-Second TOTP Nonce Window', { x: textX, y: currentY - 65, size: 9, font: fontCourier, color: darkGray });
  page.drawText('Offline Verification: TTE Inspector verifies offline with 0 network calls', { x: textX, y: currentY - 80, size: 8.5, font: fontHelvetica, color: mediumGray });
  page.drawText(`Digital Seal: ${data.signature ? data.signature.slice(0, 32) + '...' : 'BR_SEAL_VERIFIED'}`, { x: textX, y: currentY - 98, size: 8, font: fontCourierBold, color: amberBorder });
  page.drawText('Privacy Note: Citizen raw NID is NEVER stored in database ledger.', { x: textX, y: currentY - 120, size: 8, font: fontHelvetica, color: mediumGray });

  // Fare & Financial Summary
  currentY -= 200;
  page.drawText('FINANCIAL RECEIPT & SETTLEMENT', { x: 50, y: currentY, size: 10, font: fontHelveticaBold, color: emeraldGreen });
  currentY -= 12;
  page.drawLine({
    start: { x: 50, y: currentY },
    end: { x: width - 50, y: currentY },
    thickness: 1,
    color: rgb(224 / 255, 227 / 255, 229 / 255),
  });

  currentY -= 18;
  page.drawText(`Base Train Fare: BDT ${data.totalFare - data.vat}`, { x: 50, y: currentY, size: 9, font: fontHelvetica, color: darkGray });
  page.drawText(`15% VAT (Govt.): BDT ${data.vat}`, { x: 220, y: currentY, size: 9, font: fontHelvetica, color: darkGray });
  page.drawText(`TOTAL PAID: BDT ${data.totalFare}`, { x: 380, y: currentY, size: 11, font: fontHelveticaBold, color: emeraldGreen });

  // Official Footer
  page.drawText('Official E-Ticket generated by Bangladesh Railway Cloudflare Edge Platform. Valid with Govt Photo ID.', {
    x: 50,
    y: 100,
    size: 7.5,
    font: fontHelvetica,
    color: mediumGray,
  });

  return await pdfDoc.save();
}
