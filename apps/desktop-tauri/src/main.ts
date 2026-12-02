// Rail Ticket Bangladesh (Open-Source Demo) Desktop Application Entry
type AppMode = 'launcher' | 'passenger' | 'counter' | 'inspector' | 'printer';

let currentMode: AppMode = 'launcher';
let apiOnline = false;
let apiBaseUrl = localStorage.getItem('rail_bd_api_url') || 'http://localhost:8787/api';
let printerTransport: 'PREVIEW' | 'USB' | 'NETWORK' = 'PREVIEW';
let printerNetworkHost = '192.168.1.200:9100';
let printerDiagOutput = 'Virtual 80mm ESC/POS Preview Mode: READY (No physical printer required)';

async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${apiBaseUrl}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

function buildEscPosPreview(pnr = 'BDDEMO01'): string {
  return [
    '========================================',
    '  RAIL TICKET BANGLADESH (DEMO)         ',
    '  Open-Source Demo — Not Real Ticket    ',
    '========================================',
    `PNR     : ${pnr}`,
    'TRAIN   : Suborno Express (702)',
    'ROUTE   : Dhaka Kamalapur -> Chattogram',
    'COACH   : GA   SEAT: GA-08 (S_CHAIR)',
    'FARE    : BDT 405.00 (VAT: 0.00)',
    '----------------------------------------',
    'ESC/POS : ESC @ | GS V 66 0 (Cut)',
    '========================================',
  ].join('\n');
}

function renderApp() {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <div style="background:#fffbeb;border-bottom:1px solid #fde68a;padding:6px 16px;text-align:center;font-size:12px;font-weight:700;color:#78350f;">
      ওপেন-সোর্স ডেমো প্রকল্প — প্রকৃত টিকিট বা লেনদেন নয় / Open-source demo — not a real ticket or transaction.
    </div>
    <header class="desktop-header">
      <div class="logo-area">
        <div class="logo-badge">🚆</div>
        <div class="title-text">
          <h1>Rail Ticket Bangladesh</h1>
          <p>Open-Source Demo — Desktop Edition</p>
        </div>
      </div>
      <nav class="top-nav">
        <button class="nav-btn ${currentMode === 'launcher' ? 'active' : ''}" data-mode="launcher">🏠 Hub</button>
        <button class="nav-btn ${currentMode === 'passenger' ? 'active' : ''}" data-mode="passenger">🎫 Passenger</button>
        <button class="nav-btn ${currentMode === 'counter' ? 'active' : ''}" data-mode="counter">🏢 Counter POS</button>
        <button class="nav-btn ${currentMode === 'inspector' ? 'active' : ''}" data-mode="inspector">📱 TTE Inspector</button>
        <button class="nav-btn ${currentMode === 'printer' ? 'active' : ''}" data-mode="printer">🖨️ ESC/POS Diagnostics</button>
      </nav>
    </header>

    <main class="main-content">
      ${
        currentMode === 'launcher'
          ? `
        <div class="launcher-view">
          <div style="text-align: center; margin-bottom: 1.5rem;">
            <h2 style="font-size: 1.65rem; color: #006a4e; margin-bottom: 0.5rem;">
              Rail Ticket Bangladesh — Unified Desktop Terminal (Open-Source Demo)
            </h2>
            <p style="color: #475569;">
              Cross-platform desktop wrapper for Passenger Booking, Station Counter POS (with ESC/POS receipt preview), and TTE Inspector.
            </p>
          </div>

          <div style="max-width:680px;margin:0 auto 1.5rem;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;">
            <label style="font-size:13px;font-weight:700;color:#1e293b;">Server API URL:</label>
            <input id="desktop-api-input" type="url" value="${apiBaseUrl}" style="flex:1;min-width:220px;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;font-family:monospace;font-size:13px;" />
            <button id="btn-save-api" class="btn-launch" style="width:auto;padding:8px 16px;">Save & Test</button>
          </div>

          <div class="launcher-cards">
            <div class="mode-card">
              <div class="mode-icon">🎫</div>
              <h3>Passenger Portal</h3>
              <p>Search trains, select seats, test demo payments, download signed PDF boarding passes, and manage refunds.</p>
              <button class="btn-launch" data-mode="passenger">Open Passenger</button>
            </div>

            <div class="mode-card">
              <div class="mode-icon">🏢</div>
              <h3>Station Counter POS</h3>
              <p>Counter ticketing, 8-role operations, load management controls, and ESC/POS thermal receipt printing.</p>
              <button class="btn-launch btn-amber" data-mode="counter">Open Counter POS</button>
            </div>

            <div class="mode-card">
              <div class="mode-icon">📱</div>
              <h3>TTE Ticket Inspector</h3>
              <p>Offline-first Ed25519 QR verification, anti-replay detection, and passenger boarding manifest sync.</p>
              <button class="btn-launch" style="background-color: #334155;" data-mode="inspector">Open Inspector</button>
            </div>
          </div>
        </div>
      `
          : currentMode === 'printer'
          ? `
        <div style="max-width:860px;margin:24px auto;background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:24px;">
          <h2 style="color:#006a4e;margin-bottom:8px;">ESC/POS Thermal Printer Diagnostics &amp; Print Preview</h2>
          <p style="color:#475569;font-size:14px;margin-bottom:16px;">Test USB/Network ESC/POS transport or preview 80mm thermal receipts without a physical printer attached.</p>
          <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:16px;">
            <select id="printer-transport" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;">
              <option value="PREVIEW" ${printerTransport === 'PREVIEW' ? 'selected' : ''}>Print Preview Without Printer (Virtual 80mm)</option>
              <option value="USB" ${printerTransport === 'USB' ? 'selected' : ''}>USB ESC/POS Printer</option>
              <option value="NETWORK" ${printerTransport === 'NETWORK' ? 'selected' : ''}>Network TCP/IP ESC/POS (Port 9100)</option>
            </select>
            <input id="printer-host" type="text" value="${printerNetworkHost}" placeholder="192.168.1.200:9100" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;font-family:monospace;" />
            <button id="btn-test-printer" class="btn-launch" style="width:auto;padding:8px 16px;">Run Diagnostics</button>
          </div>
          <div style="padding:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;font-size:13px;font-weight:700;margin-bottom:16px;">
            Status: ${printerDiagOutput}
          </div>
          <pre style="background:#0f172a;color:#e2e8f0;padding:16px;border-radius:10px;font-size:13px;overflow:auto;">${buildEscPosPreview()}</pre>
        </div>
      `
          : currentMode === 'passenger'
          ? `<iframe class="iframe-container" src="http://localhost:5173/" title="Passenger Portal"></iframe>`
          : currentMode === 'counter'
          ? `<iframe class="iframe-container" src="http://localhost:5174/" title="Station Counter POS"></iframe>`
          : `<iframe class="iframe-container" src="http://localhost:5175/" title="TTE Inspector App"></iframe>`
      }
    </main>

    <footer class="status-bar">
      <div>
        <span>API Status: </span>
        <strong style="color: ${apiOnline ? '#16a34a' : '#dc2626'}">
          ${apiOnline ? `● CONNECTED (${apiBaseUrl})` : `○ DISCONNECTED (${apiBaseUrl})`}
        </strong>
      </div>
      <div>
        <span>Tauri v2 (Auto-Update: Disabled for Demo)</span>
        <span style="margin-left: 1rem;">Support: 01788326333 | Mehedi IT Solution</span>
      </div>
    </footer>
  `;

  document.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const target = e.currentTarget as HTMLElement;
      currentMode = target.getAttribute('data-mode') as AppMode;
      renderApp();
    });
  });

  document.getElementById('btn-save-api')?.addEventListener('click', async () => {
    const input = document.getElementById('desktop-api-input') as HTMLInputElement | null;
    if (input?.value) {
      apiBaseUrl = input.value.trim().replace(/\/+$/, '');
      localStorage.setItem('rail_bd_api_url', apiBaseUrl);
      apiOnline = await checkApiHealth();
      renderApp();
    }
  });

  document.getElementById('btn-test-printer')?.addEventListener('click', () => {
    const sel = document.getElementById('printer-transport') as HTMLSelectElement | null;
    const host = document.getElementById('printer-host') as HTMLInputElement | null;
    if (sel) printerTransport = sel.value as any;
    if (host) printerNetworkHost = host.value;
    printerDiagOutput =
      printerTransport === 'PREVIEW'
        ? 'Virtual 80mm ESC/POS Preview Mode: READY (No physical printer required)'
        : printerTransport === 'USB'
        ? 'USB ESC/POS: No physical USB printer attached — falling back to Print Preview mode'
        : `TCP/IP ${printerNetworkHost}: Standby (Use Print Preview without printer)`;
    renderApp();
  });
}

async function init() {
  apiOnline = await checkApiHealth();
  renderApp();
  setInterval(async () => {
    const next = await checkApiHealth();
    if (next !== apiOnline) {
      apiOnline = next;
      renderApp();
    }
  }, 5000);
}

init();
