import { getApiBaseUrl, DESIGN_TOKENS } from '@rail-bd/core-rules';

type MobileMode = 'passenger' | 'counter' | 'inspector';

let activeMode: MobileMode = 'passenger';
let apiUrl = getApiBaseUrl();
let disclaimerAccepted = localStorage.getItem('rail_bd_demo_disclaimer_ack') === 'true';
let serverConfigured = Boolean(localStorage.getItem('rail_bd_api_url'));
let nfcStatus = 'Ready (Android WebNFC / CoreNFC Read-Only on iOS)';

async function startNfcReadHook() {
  if ('NDEFReader' in window) {
    try {
      const ndef = new (window as any).NDEFReader();
      await ndef.scan();
      nfcStatus = 'NFC Listening for Ticket Tag...';
      render();
      ndef.onreading = (event: any) => {
        const decoder = new TextDecoder();
        for (const record of event.message.records) {
          const text = decoder.decode(record.data);
          nfcStatus = `NFC Tag Read: ${text.slice(0, 48)}`;
          render();
        }
      };
    } catch (err: any) {
      nfcStatus = `NFC unavailable (${err?.message || 'permission denied'}). Use QR scanner.`;
      render();
    }
  } else {
    nfcStatus = 'NFC hardware not exposed in WebView — using QR scanner fallback.';
    render();
  }
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;

  if (!disclaimerAccepted || !serverConfigured) {
    root.innerHTML = `
      <div style="max-width:440px;margin:24px auto;padding:20px;background:#fff;border-radius:16px;border:1px solid #e2e8f0;box-shadow:0 4px 16px rgba(0,0,0,0.06);">
        <h1 style="margin:0 0 8px;font-size:20px;color:#006A4E;">Rail Ticket Bangladesh — Open-Source Demo</h1>
        <div style="background:#fffbeb;border:1px solid #fde68a;padding:12px;border-radius:10px;font-size:13px;font-weight:700;color:#78350f;margin-bottom:16px;">
          ${DESIGN_TOKENS.disclaimer.combined}
        </div>
        <label style="display:block;font-size:13px;font-weight:700;margin-bottom:6px;">Server API Base URL (LAN / Staging):</label>
        <input id="mob-api-url" type="url" value="${apiUrl}" placeholder="http://192.168.0.100:8787/api" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font-family:monospace;margin-bottom:12px;" />
        <button id="mob-save-btn" style="width:100%;padding:12px;background:#006A4E;color:#fff;border:none;border-radius:10px;font-weight:700;font-size:15px;">
          Accept Disclaimer &amp; Connect
        </button>
      </div>
    `;
    document.getElementById('mob-save-btn')?.addEventListener('click', () => {
      const inp = document.getElementById('mob-api-url') as HTMLInputElement | null;
      if (inp?.value) {
        apiUrl = inp.value.trim().replace(/\/+$/, '');
        localStorage.setItem('rail_bd_api_url', apiUrl);
      }
      localStorage.setItem('rail_bd_demo_disclaimer_ack', 'true');
      disclaimerAccepted = true;
      serverConfigured = true;
      render();
    });
    return;
  }

  const targetUrl =
    activeMode === 'passenger'
      ? 'http://localhost:5173/'
      : activeMode === 'counter'
      ? 'http://localhost:5174/'
      : 'http://localhost:5175/';

  root.innerHTML = `
    <div style="background:#fffbeb;border-bottom:1px solid #fde68a;padding:6px 12px;text-align:center;font-size:11px;font-weight:700;color:#78350f;">
      ${DESIGN_TOKENS.disclaimer.combined}
    </div>
    <header style="display:flex;gap:8px;padding:10px 12px;background:#fff;border-bottom:1px solid #e2e8f0;align-items:center;justify-content:space-between;flex-wrap:wrap;">
      <strong style="color:#006A4E;font-size:14px;">Rail BD (Open-Source Demo)</strong>
      <div style="display:flex;gap:6px;">
        <button data-mode="passenger" style="padding:6px 10px;border-radius:8px;border:1px solid #006A4E;background:${activeMode === 'passenger' ? '#006A4E' : '#fff'};color:${activeMode === 'passenger' ? '#fff' : '#006A4E'};font-size:12px;font-weight:700;">Passenger</button>
        <button data-mode="counter" style="padding:6px 10px;border-radius:8px;border:1px solid #006A4E;background:${activeMode === 'counter' ? '#006A4E' : '#fff'};color:${activeMode === 'counter' ? '#fff' : '#006A4E'};font-size:12px;font-weight:700;">Counter POS</button>
        <button data-mode="inspector" style="padding:6px 10px;border-radius:8px;border:1px solid #006A4E;background:${activeMode === 'inspector' ? '#006A4E' : '#fff'};color:${activeMode === 'inspector' ? '#fff' : '#006A4E'};font-size:12px;font-weight:700;">Inspector</button>
      </div>
    </header>
    ${
      activeMode === 'inspector'
        ? `<div style="padding:8px 12px;background:#ecfdf5;border-bottom:1px solid #a7f3d0;font-size:12px;display:flex;justify-content:space-between;align-items:center;">
            <span><strong>NFC:</strong> ${nfcStatus}</span>
            <button id="btn-nfc-scan" style="padding:4px 10px;background:#006A4E;color:#fff;border:none;border-radius:6px;font-weight:700;">Scan NFC</button>
          </div>`
        : ''
    }
    <iframe src="${targetUrl}" style="width:100%;height:calc(100vh - 110px);border:none;"></iframe>
  `;

  document.querySelectorAll('[data-mode]').forEach((el) => {
    el.addEventListener('click', (e) => {
      activeMode = (e.currentTarget as HTMLElement).getAttribute('data-mode') as MobileMode;
      render();
    });
  });

  document.getElementById('btn-nfc-scan')?.addEventListener('click', startNfcReadHook);
}

render();
